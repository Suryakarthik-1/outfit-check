import { expect, test } from "@playwright/test";
import sharp from "sharp";

test("compares a second photo only after separate consent and clears the result when context changes", async ({ page }) => {
  const payloads: Record<string, unknown>[] = [];
  await page.route("**/api/outfit-check", async (route) => {
    const body = route.request().postDataJSON();
    payloads.push(body);
    await route.fulfill({ json: body.mode === "shoes"
      ? { verdict: "cannot_compare", currentVisible: false, candidateVisible: true, reason: "The current shoes are out of frame." }
      : { verdict: "works", reason: "The overshirt suits a casual date.", change: null } });
  });
  await page.goto("/");
  await page.getByLabel("Choose photo", { exact: true }).setInputFiles("public/examples/overshirt.webp");
  await page.getByRole("checkbox", { name: "I agree to send this preview to OpenAI" }).check();
  await page.getByRole("button", { name: "Analyze outfit with AI" }).click();
  await page.getByRole("button", { name: "Compare another pair" }).click();
  await page.getByLabel("Choose shoe photo").setInputFiles("public/examples/boots.webp");
  const shoe = page.getByRole("img", { name: "Candidate shoe photo that will be sent" });
  await expect(shoe).toBeVisible();
  const compare = page.getByRole("button", { name: "Compare shoes with AI" });
  await expect(compare).toBeDisabled();
  expect(payloads).toHaveLength(1);
  await page.getByRole("checkbox", { name: "I agree to send both previews to OpenAI" }).check();
  await compare.click();
  await expect(page.getByRole("heading", { name: "Can’t compare from these photos" })).toBeVisible();
  expect(payloads[1]).toMatchObject({ mode: "shoes", consent: true, image: payloads[0].image, candidate: await shoe.getAttribute("src") });
  await page.getByLabel("Venue detail (optional)").fill("Rooftop bar");
  await expect(shoe).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Can’t compare from these photos" })).toHaveCount(0);
});

test("shows the crop, asks for consent, and submits only the prepared pixels", async ({ page }) => {
  const submissions: { consent: boolean; image: string; detail: string }[] = [];
  await page.route("**/api/outfit-check", async (route) => {
    submissions.push(route.request().postDataJSON());
    await route.fulfill({ json: { verdict: "works", reason: "The overshirt suits a casual date.", change: null } });
  });
  await page.goto("/");
  const buffer = await sharp({ create: { width: 100, height: 200, channels: 3, background: "#a16c40" } }).png().toBuffer();
  await page.getByLabel("Choose photo", { exact: true }).setInputFiles({ name: "fixture.png", mimeType: "image/png", buffer });
  await page.getByRole("slider", { name: "Crop from the top" }).fill("25");
  const crop = page.getByRole("img", { name: "Photo crop that will be sent" });
  await expect.poll(() => crop.evaluate((img: HTMLImageElement) => img.naturalHeight)).toBe(150);
  await page.getByLabel("Venue detail (optional)").fill("Coffee shop");
  const button = page.getByRole("button", { name: "Analyze outfit with AI" });
  await expect(button).toBeDisabled();
  expect(submissions).toEqual([]);
  await page.getByRole("checkbox", { name: "I agree to send this preview to OpenAI" }).check();
  await button.click();
  await expect(page.getByRole("heading", { name: "Works for the occasion" })).toBeVisible();
  expect(submissions).toHaveLength(1);
  expect(submissions[0]).toMatchObject({ consent: true, detail: "Coffee shop", image: await crop.getAttribute("src") });
  await page.getByLabel("Venue detail (optional)").fill("Park");
  await page.getByLabel("Venue detail (optional)").fill("Coffee shop");
  await expect(page.getByRole("checkbox", { name: "I agree to send this preview to OpenAI" })).not.toBeChecked();
  await expect(button).toBeDisabled();
  await expect(page.getByRole("heading", { name: "Works for the occasion" })).toHaveCount(0);
  await expect.poll(() => crop.evaluate((img: HTMLImageElement) => img.naturalHeight)).toBe(150);
  const consent = page.getByRole("checkbox", { name: "I agree to send this preview to OpenAI" });
  await consent.check();
  const picker = page.getByLabel("Choose photo", { exact: true });
  const other = await sharp({ create: { width: 80, height: 160, channels: 3, background: "#004466" } }).png().toBuffer();
  await picker.setInputFiles({ name: "other.png", mimeType: "image/png", buffer: other });
  await picker.setInputFiles({ name: "fixture.png", mimeType: "image/png", buffer });
  await expect(crop).toBeVisible();
  await expect(consent).not.toBeChecked();
  await expect(button).toBeDisabled();
  expect(submissions).toHaveLength(1);
});

test("walks through a photo preview and a labeled example verdict without an upload", async ({ page }) => {
  await page.goto("/", { waitUntil: "networkidle" });
  await expect(page.getByRole("heading", { name: "Does this outfit work?" })).toBeVisible();
  const requests: string[] = [];
  page.on("request", (request) => {
    if (/^https?:/.test(request.url())) requests.push(request.url());
  });
  await expect(page.getByLabel("Use camera", { exact: true })).toBeAttached();
  await page.getByLabel("Choose photo", { exact: true }).setInputFiles({
    name: "fixture.png",
    mimeType: "image/png",
    buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+R9xkAAAAASUVORK5CYII=", "base64"),
  });
  await expect(page.getByRole("img", { name: "Your selected outfit" })).toBeVisible();
  await page.getByLabel("Date", { exact: true }).check();
  await page.getByLabel("Venue detail (optional)").fill("Coffee shop");
  await page.getByRole("button", { name: "See example verdict" }).click();
  await expect(page.getByText("Example only · Your photo was not analyzed")).toBeVisible();
  await expect(page.getByRole("heading", { name: "Works for a casual date" })).toBeVisible();
  await page.getByRole("button", { name: "Start over" }).click();
  await expect(page.getByRole("img", { name: "Your selected outfit" })).toHaveCount(0);
  await expect(page.getByLabel("Venue detail (optional)")).toBeEmpty();
  expect(requests).toEqual([]);
});

test("keeps the photo and occasion controls side by side on desktop without breaking narrow phones", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const photo = page.getByRole("region", { name: "01 Your outfit" });
  const occasion = page.getByRole("group", { name: "02 Where are you going?" });
  const photoBox = await photo.boundingBox();
  const occasionBox = await occasion.boundingBox();
  expect(photoBox).not.toBeNull();
  expect(occasionBox).not.toBeNull();
  expect(occasionBox!.x).toBeGreaterThanOrEqual(photoBox!.x + photoBox!.width);
  for (const width of [1024, 768, 390, 320]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await expect(page.getByRole("button", { name: "See example verdict" })).toBeVisible();
  }
});

test("tries two bundled outfit examples without selecting or uploading a personal photo", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Try overshirt and jeans" }).click();
  const photo = page.getByRole("img", { name: "Olive overshirt, cuffed blue jeans, and tan boots" });
  await expect(photo).toHaveJSProperty("complete", true);
  expect(await photo.evaluate((image: HTMLImageElement) => image.naturalWidth)).toBeGreaterThan(0);
  await page.getByRole("button", { name: "See example verdict" }).click();
  await expect(page.getByText(/olive overshirt and tan boots/i)).toBeVisible();
  await page.getByRole("button", { name: "Try tee and boots" }).click();
  await expect(page.getByRole("img", { name: "White tee, denim shorts, and black boots" })).toBeVisible();
  await expect(page.getByText(/olive overshirt and tan boots/i)).toHaveCount(0);
  await page.getByLabel("Casual night out", { exact: true }).check();
  await page.getByRole("button", { name: "See example verdict" }).click();
  await expect(page.getByText(/black boots add structure/i)).toBeVisible();
  await page.getByText("Try a shoe comparison example").click();
  await expect(page.getByRole("heading", { name: "Keep the black boots" })).toBeVisible();
});

test("confirms a landscape camera capture, offers a retake, and moves focus to the occasion", async ({ page }) => {
  await page.goto("/");
  const camera = page.getByLabel("Use camera", { exact: true });
  await expect(camera).toHaveAttribute("capture", "environment");
  const landscape = await sharp({ create: { width: 1936, height: 1452, channels: 3, background: "#a16c40" } }).jpeg().toBuffer();
  await camera.setInputFiles({ name: "camera.jpg", mimeType: "image/jpeg", buffer: landscape });
  await expect(page.getByText("Camera photo ready")).toBeVisible();
  await expect(page.getByText(/hold your phone upright/i)).toBeVisible();
  const captured = page.getByRole("img", { name: "Your selected outfit" });
  await expect(captured).toHaveCSS("object-fit", "contain");
  const box = await captured.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.width / box!.height).toBeCloseTo(1936 / 1452, 2);
  await expect(page.getByText("Your photo hasn’t been uploaded.")).toBeVisible();
  await page.getByRole("button", { name: "Continue to occasion" }).click();
  await expect(page.getByLabel("Date", { exact: true })).toBeFocused();
  await expect(page.getByRole("button", { name: "See example verdict" })).toBeEnabled();
  const portrait = await sharp({ create: { width: 60, height: 100, channels: 3, background: "#a16c40" } }).jpeg().toBuffer();
  await page.getByLabel("Retake photo", { exact: true }).setInputFiles({ name: "portrait.jpg", mimeType: "image/jpeg", buffer: portrait });
  await expect(page.getByText("Camera photo ready")).toBeVisible();
  await expect(page.getByText(/hold your phone upright/i)).toHaveCount(0);
  await page.getByLabel("Retake photo", { exact: true }).setInputFiles({ name: "broken.jpg", mimeType: "image/jpeg", buffer: Buffer.from("not a jpeg") });
  await expect(page.getByRole("region", { name: "01 Your outfit" }).getByRole("alert")).toHaveText("This image couldn't be opened. Retake it or choose a JPEG or PNG.");
  await expect(page.getByRole("button", { name: "See example verdict" })).toBeDisabled();
});

test("removes the selected photo without asking for advice", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Choose photo", { exact: true }).setInputFiles({
    name: "fixture.png",
    mimeType: "image/png",
    buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+R9xkAAAAASUVORK5CYII=", "base64"),
  });
  await expect(page.getByRole("img", { name: "Your selected outfit" })).toBeVisible();
  await page.getByRole("button", { name: "Remove photo" }).click();
  await expect(page.getByRole("img", { name: "Your selected outfit" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "See example verdict" })).toBeDisabled();
});
