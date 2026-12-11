import { expect, test } from "@playwright/test";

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
