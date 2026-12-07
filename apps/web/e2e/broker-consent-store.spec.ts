import { expect, test, type Page } from "@playwright/test";

/**
 * One consent store (broker edition, W11 and W5), in the broker company.
 * A consent answer recorded on the consent page is the answer Client
 * 360 and the messages page read; a withdrawal has effect: marketing is
 * blocked with a reason, a withdrawn channel is switched off, and a
 * logged call is not marked recorded. Faisal Barakat (cli-053) has
 * marketing withdrawn and call recording given in the data set.
 */
const ID = "cli-053";
const NAME = "Faisal Barakat";

const go = (page: Page, hash: string) =>
  page.evaluate((h) => { location.hash = h; }, hash);

async function signInAs(page: Page, who: string): Promise<void> {
  await page.goto("/?tenant=sahra");
  await page.evaluate((w) => localStorage.setItem("signedIn", w), who);
  await page.reload();
  await expect(page.locator("main")).toBeVisible();
}

async function record(page: Page, purpose: string, answer: string) {
  await go(page, "#/broker/compliance/consent");
  const form = page.getByRole("form", { name: "Record a consent answer" });
  await form.getByLabel("Client").selectOption({ label: NAME });
  await form.getByLabel("Purpose").selectOption({ label: purpose });
  await form.getByLabel("Answer").selectOption({ label: answer });
  await form.getByRole("button", { name: "Record answer" }).click();
  await expect(page.getByRole("status").filter({ hasText: /Recorded:/ }))
    .toBeVisible();
}

test("a withdrawal is read the same on the three pages and has effect",
  async ({ page }) => {
    await signInAs(page, "gm");

    // Marketing is withdrawn in the data set: a promotion is blocked.
    await go(page, `#/broker/comms/client/${ID}`);
    await page.getByLabel("Start from a template")
      .selectOption({ label: "Write your own" });
    await page.getByRole("textbox", { name: "Message" })
      .fill("A promotion for you.");
    await expect(page.getByTestId("bc-blocked")).toContainText(
      "withdrew marketing consent");
    await expect(page.getByRole("button", { name: "Send (simulated)" }))
      .toBeDisabled();
    // A service message still goes.
    await page.getByLabel("This message is")
      .selectOption({ label: "A service message" });
    await expect(page.getByTestId("bc-blocked")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Send (simulated)" }))
      .toBeEnabled();

    // Withdraw call recording on the consent page.
    await record(page, "call recording", "Withdrawn");
    await go(page, `#/broker/comms/client/${ID}`);
    await expect(page.getByText(/^Withdrawn\. Recorded on/)).toBeVisible();
    await go(page, `#/broker/clients/${ID}`);
    await expect(page.getByRole("list", { name: "Consent" })
      .getByText("Withdrawn").first()).toBeVisible();

    // A logged call is not recorded, and the note says why.
    await go(page, `#/broker/comms/client/${ID}`);
    await page.getByLabel("Channel").selectOption({ label: "Call" });
    await expect(page.getByLabel("Record this call")).toBeDisabled();
    await expect(page.getByTestId("bc-record-note")).toContainText(
      "withdrew call recording consent");
    await page.getByRole("textbox", { name: "Message" })
      .fill("Called about the claim.");
    await page.getByRole("button", { name: "Log a call" }).click();
    await expect(page.getByText("Demo: nothing was sent",
      { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Not recorded").first()).toBeVisible();

    // Withdraw WhatsApp: that channel is switched off, SMS is not.
    await record(page, "WhatsApp messages", "Withdrawn");
    await go(page, `#/broker/comms/client/${ID}`);
    const off = (name: string | RegExp) => page.getByRole("option",
      { name }).evaluate((o) => (o as HTMLOptionElement).disabled);
    expect(await off(/WhatsApp \(consent/)).toBe(true);
    expect(await off("SMS")).toBe(false);
  });
