import { expect, test } from "@playwright/test";
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { analysisConfig, analyzeRequest } from "../app/api/outfit-check/service";

const origin = "http://127.0.0.1:4314";
const config = { origin, key: "test-placeholder", model: "gpt-4.1-mini" };
const verdict = { verdict: "works", reason: "The overshirt suits a casual date.", change: null };

test("enables the provider only for the loopback development launcher", () => {
  const env = { NODE_ENV: "development", OUTFIT_AI_ORIGIN: origin, OPENAI_API_KEY: "test-placeholder" };
  expect(analysisConfig(env)).toBeNull();
  expect(analysisConfig({ ...env, OUTFIT_LOOPBACK_LAUNCH: "1", NODE_ENV: "production" })).toBeNull();
  expect(analysisConfig({ ...env, OUTFIT_LOOPBACK_LAUNCH: "1", OUTFIT_AI_ORIGIN: "http://0.0.0.0:4314" })).toBeNull();
  expect(analysisConfig({ ...env, OUTFIT_LOOPBACK_LAUNCH: "1" })).toEqual(config);
});

function makeRequest(body: unknown, requestOrigin = origin) {
  return new Request(`${origin}/api/outfit-check`, { method: "POST", headers: { Origin: requestOrigin, "Content-Type": "application/json" }, body: JSON.stringify(body) });
}

function response(value: unknown) {
  return Response.json({ status: "completed", output: [{ type: "message", content: [{ type: "output_text", text: JSON.stringify(value) }] }] });
}

async function body() {
  const jpeg = await sharp(await readFile("public/examples/overshirt.webp")).jpeg().toBuffer();
  return { image: `data:image/jpeg;base64,${jpeg.toString("base64")}`, occasion: "date", detail: "Coffee shop", consent: true };
}

test("sends a valid image to OpenAI without storing the response and returns a structured verdict", async () => {
  const result = await analyzeRequest(makeRequest(await body()), config, async (url, init) => {
    expect(url).toBe("https://api.openai.com/v1/responses");
    const sent = JSON.parse(String(init?.body));
    expect(sent.store).toBe(false);
    expect(sent.text.format.strict).toBe(true);
    expect(sent.input[0].content[0].text).toContain("Coffee shop");
    const data = sent.input[0].content[1].image_url.split(",")[1];
    const meta = await sharp(Buffer.from(data, "base64")).metadata();
    expect(meta.format).toBe("jpeg");
    expect(meta.exif).toBeUndefined();
    return response(verdict);
  });
  expect(result.headers.get("Cache-Control")).toBe("no-store");
  expect(await result.json()).toEqual(verdict);
});

test("rejects disabled, cross-origin, unconsented, and invalid requests before calling the provider", async () => {
  const never = async () => { throw new Error("provider must not be called"); };
  expect((await analyzeRequest(makeRequest({}), null, never)).status).toBe(404);
  expect((await analyzeRequest(makeRequest({}, "https://unrelated.example"), config, never)).status).toBe(403);
  expect((await analyzeRequest(makeRequest({ ...await body(), consent: false }), config, never)).status).toBe(400);
  expect((await analyzeRequest(makeRequest({ ...await body(), image: "data:image/jpeg;base64,AAAA" }), config, never)).status).toBe(400);
  expect((await analyzeRequest(makeRequest({ image: "a".repeat(2_200_000) }), config, never)).status).toBe(413);
});

test("the running Next route rejects browser requests from another origin", async ({ request }) => {
  const denied = await request.post("/api/outfit-check", { headers: { Origin: "https://unrelated.example" }, data: {} });
  expect(denied.status()).toBe(403);
  const invalid = await request.post("/api/outfit-check", { headers: { Origin: origin }, data: {} });
  expect(invalid.status()).toBe(400);
  expect(invalid.headers()["cache-control"]).toBe("no-store");
});

test("compares two labeled images and refuses to rank shoes when visibility is insufficient", async () => {
  const input = await body();
  const request = () => makeRequest({ ...input, mode: "shoes", candidate: input.image });
  const unclear = { verdict: "cannot_compare", currentVisible: false, candidateVisible: true, reason: "The current shoes are out of frame." };
  const result = await analyzeRequest(request(), config, async (_, init) => {
    const sent = JSON.parse(String(init?.body));
    const content = sent.input[0].content;
    expect(sent.store).toBe(false);
    expect(sent.text.format.name).toBe("shoe_verdict");
    expect(content.map((item: { type: string }) => item.type)).toEqual(["input_text", "input_image", "input_text", "input_image"]);
    expect(content[2].text).toMatch(/candidate/i);
    return response(unclear);
  });
  expect(await result.json()).toEqual(unclear);
  for (const verdict of ["swap", "keep", "both_work"]) {
    const visible = { ...unclear, currentVisible: true, verdict, reason: "Both pairs are visible and differ in formality." };
    expect(await (await analyzeRequest(request(), config, async () => response(visible))).json()).toEqual(visible);
  }
  expect((await analyzeRequest(request(), config, async () => response({ ...unclear, verdict: "swap" }))).status).toBe(502);
  const never = async () => { throw new Error("provider must not be called"); };
  expect((await analyzeRequest(makeRequest({ ...input, mode: "shoes", candidate: "not-a-photo" }), config, never)).status).toBe(400);
});

test("does not turn provider errors or invalid output into sample advice", async () => {
  const input = await body();
  expect((await analyzeRequest(makeRequest(input), config, async () => new Response(null, { status: 429 }))).status).toBe(502);
  expect((await analyzeRequest(makeRequest(input), config, async () => response({ ...verdict, change: "Wear something else" }))).status).toBe(502);
});
