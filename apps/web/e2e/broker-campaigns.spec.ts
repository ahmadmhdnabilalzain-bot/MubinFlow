import { expect, test, type Page } from "@playwright/test";

/**
 * Broker campaigns, in the broker company (`?tenant=sahra`): the
 * principal broker writes a campaign, sees how many will get it and how
 * many are left out for withdrawn marketing consent, sends it (simulated),
 * lands on its results with the sent count, and finds the message with
 * the person's own link on that person's messages. Past campaigns tell
 * a story. A producer is refused by address; a bank seat never sees it.
 */
const BROKER = "/?tenant=sahra";

async function signInAs(page: Page, who: string): Promise<void> {
  await page.goto(BROKER);
  await page.evaluate((w) => localStorage.setItem("signedIn", w), who);
  await page.reload();
  await expect(page.locator("main")).toBeVisible();
}

const noSideScroll = (page: Page) => page.evaluate(() =>
  document.documentElement.scrollWidth <=
    document.documentElement.clientWidth + 1);

for (const size of [{ name: "desktop", width: 1366, height: 768 },
  { name: "phone", width: 390, height: 844 }]) {
  test.describe(`broker campaigns at ${size.name}`, () => {
    test.use({ viewport: { width: size.width, height: size.height } });

    test("past campaigns are listed with their results", async ({ page }) => {
      await signInAs(page, "gm");
      await page.evaluate(() => { location.hash = "#/broker-campaigns"; });
      await expect(page.getByRole("heading", { level: 1,
        name: "Campaigns" })).toBeVisible();
      await expect(page.getByText("Motor renewal reminder, autumn").first())
        .toBeVisible();
      await expect(page.getByText(/Demo: nothing was sent/).first())
        .toBeVisible();
      expect(await noSideScroll(page)).toBe(true);
      await page.getByText("Motor renewal reminder, autumn").first().click();
      await expect(page.getByText("Started the form").first())
        .toBeVisible();
      await expect(page.getByText("Expected commission")).toBeVisible();
      expect(await noSideScroll(page)).toBe(true);
    });

    test("create and send a campaign; the message is on the person's " +
      "messages; results show the sent count", async ({ page }) => {
      await signInAs(page, "gm");
      await page.evaluate(() => {
        location.hash = "#/broker-campaigns/new";
      });
      await expect(page.getByRole("heading", { level: 1,
        name: "New campaign" })).toBeVisible();
      await page.getByLabel("Campaign name").fill("Winter motor offer");
      await page.getByLabel("Goal").selectOption("new-motor");
      const counts = page.getByTestId("cmp-counts");
      await expect(counts).toContainText("will get the message");
      await expect(counts).toContainText("left out");
      await expect(page.getByText(/Marketing consent withdrawn/).first())
        .toBeVisible();
      await expect(page.getByTestId("cmp-preview"))
        .toContainText("#/get-quote/qte_");
      expect(await noSideScroll(page)).toBe(true);

      await page.getByRole("button", { name: /^Send/ }).click();
      await expect(page.getByRole("heading", { level: 1,
        name: "Winter motor offer" })).toBeVisible();
      await expect(page.getByText("Started the form").first())
        .toBeVisible();
      await page.getByRole("button", { name: /^Sent \(/ }).click();
      const first = page.locator("li").filter({ hasText: "#/get-quote/qte_" })
        .first();
      await expect(first).toBeVisible();
      const link = (await first.locator("code").textContent()) ?? "";
      expect(link).toMatch(/^#\/get-quote\/qte_[0-9a-f]{32}$/);
      expect(await noSideScroll(page)).toBe(true);

      // The message, with that person's link, is on their messages.
      const msg = first.getByRole("link", { name: "Messages" });
      await expect(msg).toBeVisible();
      await msg.click();
      await expect(page.getByText(link).first()).toBeVisible();
      await expect(page.getByText("Demo: nothing was sent").first())
        .toBeVisible();

      // The personal link opens the quote journey with them prefilled.
      await page.evaluate((l) => { location.hash = l; }, link);
      await expect(page.getByLabel("Full name")).not.toHaveValue("");
      expect(await noSideScroll(page)).toBe(true);
    });
  });
}

test("a producer is refused the campaigns by address", async ({ page }) => {
  await signInAs(page, "employee");
  await page.evaluate(() => { location.hash = "#/broker-campaigns"; });
  await expect(page.getByText(/principal broker and the sales team manager/)
    .first()).toBeVisible();
  await expect(page.getByRole("link", { name: "New campaign" }))
    .toHaveCount(0);
});

test("a bank seat never sees campaigns", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("signedIn", "gm"));
  await page.goto("/?tenant=zarqan#/broker-campaigns");
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
  await expect(page.getByText("New campaign")).toHaveCount(0);
  await expect(page.getByText(/is not on for your company/).first())
    .toBeVisible();
});
