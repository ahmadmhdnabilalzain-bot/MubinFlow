import { expect, test, type Page } from "@playwright/test";

/**
 * Motor claims fixes (MC1), walked as the account handler on the broker
 * demo: the intake lists every claimable policy and finds one by
 * number, stamps never pass the 10:00 demo clock, a garage claim can be
 * closed (and then offers no truck or slots), and Client 360 shows the
 * claim. Desktop and phone.
 */
test.use({ actionTimeout: 20_000 });

const HOME = "/?tenant=sahra";
const FAISAL = "OFQ-2026-00084M";

async function pickRole(page: Page, name: RegExp): Promise<void> {
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name }).click();
}

async function noSideways(page: Page): Promise<void> {
  const w = await page.evaluate(() => ({
    scroll: document.documentElement.scrollWidth,
    view: document.documentElement.clientWidth }));
  expect(w.scroll).toBeLessThanOrEqual(w.view);
}

/** Every "HH:MM" a page shows is at or before the 10:00 demo clock. */
async function noFutureTimes(page: Page): Promise<void> {
  const text = (await page.locator("main").textContent()) ?? "";
  const times = [...text.matchAll(/\b([01]\d|2[0-3]):([0-5]\d)\b/g)]
    .map((m) => m[0]);
  for (const t of times) expect(t <= "10:00").toBe(true);
}

test("the intake lists every policy and finds one by number",
  async ({ page }) => {
    await page.goto(`${HOME}#/broker-motorclaims/intake`);
    await pickRole(page, /^Account handler/);
    const list = page.getByRole("list", { name: "Start a motor claim" });
    expect(await list.getByRole("button").count()).toBeGreaterThan(12);
    const box = page.getByRole("searchbox", { name: "Find a policy" });
    const h = (await box.boundingBox())?.height ?? 0;
    expect(h).toBeGreaterThanOrEqual(44);
    await box.fill(FAISAL);
    await expect(list.getByRole("button")).toHaveCount(1);
    await expect(list.getByRole("button", { name: /Faisal Barakat/ }))
      .toBeVisible();
    const row = (await list.getByRole("button").boundingBox())?.height ?? 0;
    expect(row).toBeGreaterThanOrEqual(44);
    await box.fill("zzzz-no-such");
    await expect(page.getByText("No policy matches that search."))
      .toBeVisible();
    await noSideways(page);
  });

test("a garage claim is closed at the end, and Client 360 shows it",
  async ({ page }, info) => {
    test.setTimeout(180_000);
    await page.goto(`${HOME}#/broker-motorclaims/intake`);
    await pickRole(page, /^Account handler/);
    await page.getByRole("searchbox", { name: "Find a policy" })
      .fill(FAISAL);
    await page.getByRole("button", { name: new RegExp(FAISAL) }).click();
    await page.getByRole("button", { name: "Start the claim" }).click();
    await page.getByRole("button", { name: "Read the sample report" })
      .click();
    for (const f of ["accident date", "report number", "plate",
      "fault slip colour"]) {
      await page.getByRole("button", { name: `Confirm ${f}` }).click();
    }
    for (let i = 0; i < 6; i++) {
      await page.getByRole("button", { name: "Add photo" }).first().click();
    }
    await expect(page.getByText("All six photos are in.")).toBeVisible();
    await noFutureTimes(page);
    await page.getByLabel("Repair my car").check();
    await page.getByRole("button", { name: "Submit the claim" }).click();
    await page.getByRole("button", { name: "Choose this garage" }).first()
      .click();
    await expect(page.getByRole("button",
      { name: "Ask for a recovery truck" })).toBeVisible();
    for (const m of ["Surveyor inspection", "Repair order (LPO) issued",
      "Parts ordered", "In repair", "Ready for collection"]) {
      await page.getByRole("button", { name: `Move to "${m}"` }).click();
    }
    // Finished: no truck, no slots, and the last step is offered.
    await expect(page.getByText("The repair is finished.")).toBeVisible();
    await expect(page.getByRole("button",
      { name: "Ask for a recovery truck" })).toHaveCount(0);
    await expect(page.getByRole("button", { name: /^\d{4}-\d\d-\d\d \d/ }))
      .toHaveCount(0);
    await noFutureTimes(page);
    await page.getByRole("button", { name: "Close the claim" }).click();
    await expect(page.getByText(/^Closed on .* at \d\d:\d\d\.$/))
      .toBeVisible();
    await expect(page.getByRole("button", { name: "Close the claim" }))
      .toHaveCount(0);
    await noFutureTimes(page);
    await noSideways(page);
    // Client 360 reads the same claim: closed, none open.
    await page.evaluate(() => { window.location.hash =
      "#/broker/clients/cli-053"; });
    await expect(page.getByRole("heading", { level: 1,
      name: "Faisal Barakat" })).toBeVisible();
    await expect(page.getByRole("link", { name: /MC-0001/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /MC-0001/ })
      .getByText("Closed")).toBeVisible();
    await noSideways(page);
    info.annotations.push({ type: "size", description: info.project.name });
  });
