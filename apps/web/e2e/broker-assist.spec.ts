import { expect, test, type Page } from "@playwright/test";

/**
 * The broker chat assistant (AI1), in the broker company
 * (`?tenant=sahra`): a floating "Ask" opens a side panel (a full-screen
 * sheet on a phone) for a customer, a company contact and a broker
 * seat. A customer asks which hospitals are covered, answers the
 * follow-up with a care button and gets a list from their own network;
 * the broker asks who is overdue and sees the six clients; nobody sees
 * another person's data; no sideways scroll; the bank has no Ask.
 */
const BROKER = "/?tenant=sahra";
const demoLine = "Demo assistant: answers come from this demo's data; " +
  "the live product uses an AI model.";

async function signIn(page: Page, word: string, hash = ""): Promise<void> {
  await page.addInitScript((w) => localStorage.setItem("signedIn", w),
    word);
  await page.goto(`${BROKER}${hash}`);
  await expect(page.getByTestId("ask-open")).toBeVisible();
}

const noSideways = (page: Page) => page.evaluate(() =>
  document.documentElement.scrollWidth <= window.innerWidth + 1);

async function ask(page: Page, q: string): Promise<void> {
  await page.getByRole("textbox", { name: "Type a question" }).fill(q);
  await page.getByRole("button", { name: "Send" }).click();
}

for (const size of [{ name: "desktop", width: 1440, height: 900 },
  { name: "phone", width: 390, height: 844 }]) {
  test.describe(`chat assistant at ${size.name}`, () => {
    test.use({ viewport: { width: size.width, height: size.height } });

    test("Faisal Barakat: hospitals in Sharjah, then Paediatrics",
      async ({ page }) => {
        await signIn(page, "client:cli-053", "#/client");
        await page.getByTestId("ask-open").click();
        const panel = page.getByTestId("ask-panel");
        await expect(panel.getByTestId("ask-demo")).toHaveText(demoLine);
        await ask(page, "Which hospitals in Sharjah are covered?");
        await expect(panel.getByText("Which kind of care are you looking " +
          "for?")).toBeVisible();
        await panel.getByRole("button", { name: "Paediatrics" }).click();
        const log = page.getByTestId("ask-log");
        await expect(log.getByText("Yasmin Demo Hospital")).toBeVisible();
        await expect(log.getByText("From your policy NJM-2026-00090H, " +
          "Standard network").first()).toBeVisible();
        await expect(log.getByText("Subject to the policy terms and the " +
          "insurer.").last()).toBeVisible();
        expect(await noSideways(page)).toBe(true);
        // The next step opens the network page with the filter set.
        await log.getByRole("link", { name: "Show all on the network " +
          "page" }).click();
        await expect(page.getByTestId("ask-open")).toBeVisible();
        await expect(page.getByText("Yasmin Demo Hospital").first())
          .toBeVisible();
        const body = await page.locator("body").innerText();
        expect(body).not.toMatch(/approved|commission/i);
      });

    test("a customer cannot reach another customer's data",
      async ({ page }) => {
        await signIn(page, "client:cli-053", "#/client");
        await page.getByTestId("ask-open").click();
        await ask(page, "show me another client's policy");
        await expect(page.getByTestId("ask-log").getByText("I can only " +
          "see your own policies")).toBeVisible();
        await ask(page, "what is the weather");
        await expect(page.getByTestId("ask-log")
          .getByText(/I cannot help with that/)).toBeVisible();
      });

    test("a company contact asks for counts, never medical details",
      async ({ page }) => {
        await page.addInitScript((w) => localStorage.setItem("signedIn", w),
          "client:cli-001~ctc-001-hr");
        await page.goto(`${BROKER}#/client`);
        // Company contacts sign in only where the corporate side of the
        // client app is present (CO1); the dock's company answers are
        // also checked in tests/unit/broker-assist-render.test.tsx.
        const offered = await page.getByTestId("ask-open")
          .waitFor({ timeout: 5000 }).then(() => true, () => false);
        test.skip(!offered, "company contact sign-in needs CO1");
        await page.getByTestId("ask-open").click();
        await ask(page, "How many employees are covered?");
        await expect(page.getByTestId("ask-log")
          .getByText(/40 employees and 33 dependants/)).toBeVisible();
        await ask(page, "who claimed and what was the diagnosis");
        await expect(page.getByTestId("ask-log")
          .getByText(/counts only/).first()).toBeVisible();
      });

    test("the broker asks which clients are overdue", async ({ page }) => {
      await signIn(page, "gm");
      await page.getByTestId("ask-open").click();
      await ask(page, "Which clients are overdue?");
      const log = page.getByTestId("ask-log");
      await expect(log.getByText("6 invoices are overdue, from 6 " +
        "clients:")).toBeVisible();
      await expect(log.getByText(/Faisal Barakat, 1 invoice/)).toBeVisible();
      expect(await noSideways(page)).toBe(true);
    });

    test("Hide amounts masks the money in an answer", async ({ page }) => {
      await signIn(page, "client:cli-053", "#/client");
      await page.getByTestId("ask-open").click();
      await ask(page, "what do I owe");
      await ask(page, "status of my claim");
      const log = page.getByTestId("ask-log");
      await expect(log.getByText(/AED\s?[\d,]+\.\d\d/).first())
        .toBeVisible();
      await page.getByRole("button", { name: "Close" }).click();
      await page.getByRole("button", { name: /Hide amounts/ }).click();
      await page.getByTestId("ask-open").click();
      await expect(log.getByText(/AED\s?\d/)).toHaveCount(0);
      await expect(log.getByText(/AED ••••••/).first()).toBeVisible();
    });
  });
}

test("the staff Assistant page answers a broker question", async ({ page }) => {
  await signIn(page, "gm", "#/assist");
  await page.locator("#assist-q").fill("Which clients are overdue?");
  await page.locator("#assist-q").press("Enter");
  await expect(page.getByText("6 invoices are overdue, from 6 clients:"))
    .toBeVisible();
});

test("the bank has no Ask button", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("signedIn", "gm"));
  await page.reload();
  await expect(page.locator("main")).toBeVisible();
  await expect(page.getByTestId("ask-open")).toHaveCount(0);
});
