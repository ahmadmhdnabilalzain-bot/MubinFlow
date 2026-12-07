import { expect, test, type Page } from "@playwright/test";

/**
 * Medical claim steps (broker edition, MD1), desktop and phone: a
 * handler moves one pre-authorisation from "Received" to "Closed", the
 * administrator's answer is its own section and its own step, "more
 * information needed" keeps the history, and the claims desk reads the
 * same status. The bank company never sees the page.
 */
const BROKER = "sahra";
const CLAIM = "#/broker-medical-claims/clm-027";

async function open(page: Page, role: string, hash: string)
  : Promise<void> {
  await page.goto(`/?tenant=${BROKER}`);
  await page.evaluate((r) => localStorage.setItem("signedIn", r), role);
  await page.goto(`/?tenant=${BROKER}${hash}`);
}

const press = async (page: Page, name: string): Promise<void> => {
  await page.getByRole("button", { name }).click();
};

test("a handler takes a claim from received to closed", async ({ page }) => {
  await open(page, "employee", CLAIM);
  const main = page.locator("main");
  await expect(main).toContainText("What happens next");
  await expect(main).toContainText("Acts now: the handler.");
  await press(page, "Send to the administrator");
  await expect(main).toContainText("Acts now: the administrator");
  await expect(main).toContainText("Record the administrator's answer");
  await expect(main).not.toContainText("Send to the administrator");
  await press(page, "It needs more information");
  await expect(main).toContainText("More information needed");
  await expect(main).toContainText("The history is kept");
  await expect(main).toContainText("Acts now: the handler.");
  await press(page, "Send the information on");
  await press(page, "It accepted the claim");
  const finish = await page.getByRole("button",
    { name: /It (paid the claim|gave the pre-authorisation)/ });
  await finish.click();
  await press(page, "Close the claim");
  await expect(main).toContainText("Nobody acts now");
  /* The history keeps every step, each with its own time. */
  const items = page.getByRole("list").filter({
    hasText: "Sent to the administrator" }).first().locator("li");
  expect(await items.count()).toBeGreaterThan(6);
  const wide = await page.evaluate(() =>
    document.documentElement.scrollWidth > window.innerWidth);
  expect(wide).toBe(false);
});

test("the claims desk reads the status the claim page left",
  async ({ page }) => {
    await open(page, "employee", CLAIM);
    await press(page, "Send to the administrator");
    await page.goto(`/?tenant=${BROKER}#/broker-claimdesk/claim/clm-027`);
    await expect(page.locator("main")).toContainText(
      "Sent to the administrator");
  });

test("a pre-authorisation says Authorised amount, never Paid",
  async ({ page }) => {
    await open(page, "gm", "#/broker-medical-claims/clm-036");
    const main = page.locator("main");
    await expect(main).toContainText("Authorised amount");
    await expect(main).not.toContainText(/Paid\s*AED/);
  });

test("the bank company has no medical claim page", async ({ page }) => {
  await page.goto("/?tenant=zarqan");
  await page.evaluate(() => localStorage.setItem("signedIn", "gm"));
  await page.goto(`/?tenant=zarqan${CLAIM}`);
  await expect(page.locator("main")).not.toContainText("What happens next");
});
