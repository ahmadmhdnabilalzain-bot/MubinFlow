import { expect, test, type Page } from "@playwright/test";

/**
 * Broker client messages (W5), in the broker company (`?tenant=sahra`):
 * the sales and account seats open the inbox, a client's conversation
 * and the templates; the timeline shows the channel, direction and
 * time; a send is recorded and says it was simulated; no sideways
 * scroll at phone width. A bank seat never sees the pages or the link,
 * and an HR seat is refused by address.
 */

const BROKER = "/?tenant=sahra";

/** Sign in as a persona, in the broker company. */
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
  { name: "phone", width: 428, height: 926 }]) {
  test.describe(`broker messages at ${size.name}`, () => {
    test.use({ viewport: { width: size.width, height: size.height } });

    test("the principal broker opens the inbox, a conversation and " +
      "sends a simulated message", async ({ page }) => {
      await signInAs(page, "gm");
      await page.evaluate(() => { location.hash = "#/broker-comms/client"; });
      await expect(page.getByRole("heading", { level: 1,
        name: "Client messages" })).toBeVisible();
      await expect(page.getByText(/Demo: messages are simulated/).first())
        .toBeVisible();
      expect(await noSideScroll(page)).toBe(true);

      await page.locator("a[data-row]").first().click();
      await expect(page.getByRole("heading", { name: "Send a message" }))
        .toBeVisible();
      await expect(page.getByRole("heading", { name: "Timeline" }))
        .toBeVisible();
      expect(await noSideScroll(page)).toBe(true);

      await page.getByRole("button", { name: "Send (simulated)" }).click();
      await expect(page.getByText("Demo: nothing was sent",
        { exact: true }).first()).toBeVisible();
      await expect(page.getByText("Recorded as sent").first()).toBeVisible();
    });

    test("templates list the standard messages", async ({ page }) => {
      await signInAs(page, "manager");
      await page.evaluate(() => {
        location.hash = "#/broker-comms/templates";
      });
      await expect(page.getByRole("heading", { level: 1,
        name: "Message templates" })).toBeVisible();
      await expect(page.getByRole("heading", { name: "Renewal reminder" }))
        .toBeVisible();
      await expect(page.getByRole("heading", { name: "Claim update" }))
        .toBeVisible();
      expect(await noSideScroll(page)).toBe(true);
    });
  });
}

test("a bank seat never sees the broker's pages or link", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("signedIn", "gm"));
  await page.goto("/?tenant=zarqan#/broker-comms/client");
  await expect(page.getByRole("heading", { level: 1 }).first())
    .toBeVisible();
  await expect(page.getByText("Send a message")).toHaveCount(0);
  await expect(page.getByText("Nothing is sent to a client")).toHaveCount(0);
  await expect(page.getByText(/is not on for your company/).first())
    .toBeVisible();
});

test("an HR seat is refused the broker's conversations by address",
  async ({ page }) => {
    await signInAs(page, "hr");
    await page.evaluate(() => { location.hash = "#/broker-comms/client"; });
    await expect(page.getByRole("heading", { level: 1 }).first())
      .toBeVisible();
    await expect(page.getByText("Send a message")).toHaveCount(0);
    await expect(page.locator("a[data-row]")).toHaveCount(0);
  });
