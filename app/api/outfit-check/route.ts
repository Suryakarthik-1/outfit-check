import { analysisConfig, analyzeRequest } from "./service";

export const runtime = "nodejs";

let active = false;
let windowStart = 0;
let attempts = 0;

export async function POST(request: Request) {
  const config = analysisConfig();
  if (!config || request.headers.get("Origin") !== config.origin || request.headers.get("Host") !== new URL(config.origin).host) {
    return Response.json({ error: "Live outfit checks are not available here." }, { status: config ? 403 : 404, headers: { "Cache-Control": "no-store" } });
  }
  if (Date.now() - windowStart >= 60_000) { windowStart = Date.now(); attempts = 0; }
  if (active || attempts >= 6) return Response.json({ error: "Too many outfit checks. Try again in a minute." }, { status: 429, headers: { "Cache-Control": "no-store", "Retry-After": "60" } });
  active = true;
  attempts += 1;
  try {
    return await analyzeRequest(request, config);
  } finally {
    active = false;
  }
}
