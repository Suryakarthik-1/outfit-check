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
