import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import { expect, test, type Page } from "@playwright/test";
import { deskNow } from "../src/broker-claimdesk/clock";
import { countsOf, rowsOf } from "../src/broker-claimdesk/rows";
import { BROKER_NOW, deskBook } from "../src/broker-claimdesk/source";
import { DESK_INITIAL } from "../src/broker-claimdesk/state";

/**
 * The broker claims desk (W14): the board, one claim, the claims inbox
 * and the follow-up targets, in the broker company (`?tenant=sahra`).
 * Sending, replies and follow-ups are simulated. The bank never shows it.
 */
const BROKER = "/?tenant=sahra";
const BANK = "/?tenant=zarqan";
const DESK = `${BROKER}#/broker-claimdesk`;

/** Signs in as a seat of the broker company and opens a desk page. */
async function open(page: Page, seat: string, rest: string): Promise<void> {
  await page.goto(BROKER);
  await page.evaluate((s) => localStorage.setItem("signedIn", s), seat);
  await page.goto(`${DESK}/${rest}`);
}

const noSideways = async (page: Page): Promise<void> => {
  const over = await page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement
      .clientWidth);
  expect(over).toBeLessThanOrEqual(0);
};

const heading = (page: Page, name: string) =>
  page.getByRole("heading", { level: 1, name });

/** The employee seat is a salesperson (OB1): the desk shows the claims
 * of their own clients. Jerome Castillo is the account handler AH-01;
 * his figures are worked out from the same rows the page reads. */
const MINE = new Set(buildBrokerBook().clients
  .filter((c) => c.handler === "AH-01").map((c) => c.id));
const OWN_ROWS = rowsOf(deskBook(), DESK_INITIAL, deskNow(BROKER_NOW, 0))
  .filter((r) => MINE.has(r.claim.clientId));
const OWN = countsOf(OWN_ROWS);

test.describe("the board", () => {
  for (const seat of ["gm", "manager"]) {
    test(`${seat} sees the claims, a figure and no sideways scroll`,
      async ({ page }) => {
        await open(page, seat, "board");
        await expect(heading(page, "Claims desk")).toBeVisible();
        await expect(page.getByText("Open claims: 28")).toBeVisible();
        await expect(page.getByText("To call: 7")).toBeVisible();
        await expect(page.getByText("CLM-2026-0010").first()).toBeVisible();
        await expect(page.getByText("AED 3,600.00").first()).toBeVisible();
        await noSideways(page);
      });
  }

  test("employee sees the claims of their own clients, a figure and no " +
    "sideways scroll", async ({ page }) => {
    expect(OWN.open).toBeGreaterThan(0);
    expect(OWN.open).toBeLessThan(28);
    await open(page, "employee", "board");
    await expect(heading(page, "Claims desk")).toBeVisible();
    await expect(page.getByText(`Open claims: ${OWN.open}`)).toBeVisible();
    await expect(page.getByText(`To call: ${OWN.red}`)).toBeVisible();
    await expect(page.getByText(OWN_ROWS[0]!.claim.claimNo).first())
      .toBeVisible();
    await noSideways(page);
  });

  test("Hide amounts masks every claimed amount",
    async ({ page }, info) => {
      test.skip(info.project.name === "phone", "Hide amounts: top bar");
      await open(page, "gm", "board");
      await expect(page.getByText("AED 3,600.00").first()).toBeVisible();
      await page.getByRole("button", { name: /Hide amounts/ }).first()
        .click();
      await expect(page.locator("main")).not.toContainText(
        /AED\s*[\d,]+\.\d{2}/);
    });

  test("the filters count the claims and a row opens its claim",
    async ({ page }) => {
      await open(page, "gm", "board");
      await page.getByRole("button", { name: /^To send/ }).click();
      await expect(page.getByText("CLM-2026-0011").first()).toBeVisible();
      await expect(page.getByText("CLM-2026-0010")).toHaveCount(0);
      await page.getByText("CLM-2026-0011").first().click();
      await expect(heading(page, "CLM-2026-0011")).toBeVisible();
    });

  test("Why these figures explains each count", async ({ page }) => {
    await open(page, "gm", "board");
    await page.getByRole("button", { name: "Why these figures" }).click();
    await expect(page.getByText(/Open claims: every claim that is not/))
      .toBeVisible();
    await expect(page.getByText(/To call: the target passed/)).toBeVisible();
    await expect(page.getByText(/The demo clock reads/)).toBeVisible();
  });

  test("Send follow-ups sends one for each due claim, once",
    async ({ page }) => {
      await open(page, "gm", "board");
      await page.getByRole("button", { name: "Send 7 follow-ups" }).click();
      await expect(page.getByText("7 follow-ups sent (simulated).").first())
        .toBeVisible();
      await expect(page.getByText("Follow-ups to send: 0")).toBeVisible();
      await expect(page.getByRole("button", { name: /Send \d+ follow-ups/ }))
        .toHaveCount(0);
      // Still red: nobody has called yet.
      await expect(page.getByText("To call: 7")).toBeVisible();
    });
});

test.describe("one claim", () => {
  test("sending the notification starts the insurer's timer",
    async ({ page }) => {
      await open(page, "gm", "claim/clm-011/send");
      await expect(heading(page, "CLM-2026-0011")).toBeVisible();
      await expect(page.getByText("Police accident report (sample)")
        .first()).toBeVisible();
      await expect(page.getByText(/Please quote the claim reference/))
        .toBeVisible();
      await page.getByRole("tabpanel").getByRole("button",
        { name: /^Send (to insurer|without)/ }).click();
      await expect(page.getByRole("status").filter({
        hasText: /Sent to Ofuq Demo Insurance/ })).toBeVisible();
      await page.getByRole("tab", { name: "Timeline" }).click();
      await expect(page.getByText(/Notification sent to Ofuq Demo Insurance/))
        .toBeVisible();
      await noSideways(page);
    });

  test("a late claim: follow up, then log a call, then it is no longer red",
    async ({ page }) => {
      await open(page, "gm", "claim/clm-010/follow");
      await expect(page.getByText("Call the insurer").first()).toBeVisible();
      const panel = page.getByRole("tabpanel");
      await panel.getByRole("button", { name: "Send follow-up" }).click();
      await expect(page.getByText(/A follow-up went out on/)).toBeVisible();
      await panel.getByRole("button", { name: "Log a call" }).click();
      await expect(page.getByText("Called, waiting").first()).toBeVisible();
      await page.getByRole("tab", { name: "Timeline" }).click();
      await expect(page.getByText("Follow-up sent", { exact: true }))
        .toBeVisible();
      await expect(page.getByText("Call logged", { exact: true }))
        .toBeVisible();
    });

  test("Why this target shows the sum and the clock", async ({ page }) => {
    await open(page, "gm", "claim/clm-010");
    await page.getByRole("button", { name: "Why this target" }).click();
    await expect(page.getByText(/The target for Wahat Demo Takaful is 48 /))
      .toBeVisible();
    await expect(page.getByText(/so the target has passed/)).toBeVisible();
  });

  test("Hide amounts masks the amount in Why this figure",
    async ({ page }, info) => {
      test.skip(info.project.name === "phone", "Hide amounts: top bar");
      await open(page, "gm", "claim/clm-010");
      await page.getByRole("button", { name: /Hide amounts/ }).first()
        .click();
      await page.getByRole("button", { name: "Why this figure" }).click();
      await expect(page.getByRole("dialog")).not.toContainText(
        /AED\s*[\d,]+\.\d{2}/);
    });

  test("a medical claim goes to the health administrator, copying the " +
    "insurer", async ({ page }) => {
    await open(page, "gm", "claim/clm-027/send");
    await expect(page.getByText(/Copy/).first()).toBeVisible();
    await expect(page.getByText(/Reimbursement claim form/).first())
      .toBeVisible();
  });

  test("a claim that does not exist is not a blank page",
    async ({ page }) => {
      await open(page, "gm", "claim/nope");
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    });
});

test.describe("the claims inbox", () => {
  test("matched replies sit on their claim, the rest wait to be filed",
    async ({ page }) => {
      await open(page, "gm", "inbox");
      await expect(heading(page, "Claims inbox")).toBeVisible();
      await expect(page.getByRole("heading", { name: "To file (3)" }))
        .toBeVisible();
      await expect(page.getByRole("heading",
        { name: /Matched to a claim \(\d+\)/ })).toBeVisible();
      await noSideways(page);
    });

  test("filing a reply by hand moves it to its claim, and back",
    async ({ page }) => {
      await open(page, "gm", "inbox");
      const first = page.getByRole("combobox", { name: "File on claim" })
        .first();
      await first.selectOption({ index: 1 });
      await page.getByRole("button", { name: "File", exact: true })
        .first().click();
      await expect(page.getByRole("heading", { name: "To file (2)" }))
        .toBeVisible();
      await page.getByRole("button", { name: "Take back" }).first().click();
      await expect(page.getByRole("heading", { name: "To file (3)" }))
        .toBeVisible();
    });
});

test.describe("follow-up targets", () => {
  test("a manager changes a target and takes it back", async ({ page }) => {
    await open(page, "manager", "settings");
    await expect(heading(page, "Follow-up targets")).toBeVisible();
    await expect(page.getByText("Mizan Demo Motor Cover").first())
      .toBeVisible();
    await page.getByRole("button", { name: /^Edit/ }).first().click();
    await page.getByRole("textbox").fill("6");
    await page.getByRole("button", { name: "Save" }).click();
    await expect(page.getByText(/set to 6 hours/).first()).toBeVisible();
    await expect(page.getByText("6 hours").first()).toBeVisible();
  });

  test("a producer is refused the targets page", async ({ page }) => {
    await open(page, "employee", "settings");
    await expect(page.getByRole("heading",
      { name: "Follow-up targets" })).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  });
});

test.describe("who can open it", () => {
  for (const seat of ["hr", "it"]) {
    for (const rest of ["board", "inbox", "settings", "claim/clm-010"]) {
      test(`the ${seat} seat cannot open ${rest}`, async ({ page }) => {
        await open(page, seat, rest);
        await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
        await expect(page.getByText("Claims desk", { exact: true }))
          .toHaveCount(0);
        await expect(page.getByText("CLM-2026-0010")).toHaveCount(0);
      });
    }
  }

  test("the bank never shows it: not on for the company", async ({ page }) => {
    await page.goto(BANK);
    await page.evaluate(() => localStorage.setItem("signedIn", "gm"));
    for (const rest of ["board", "inbox", "settings", "claim/clm-010"]) {
      await page.goto(`${BANK}#/broker-claimdesk/${rest}`);
      await expect(page.getByRole("heading", { level: 1,
        name: /is not on for your company/ })).toBeVisible();
      await expect(page.getByText("CLM-2026-0010")).toHaveCount(0);
    }
  });

  test("the bank's navigation has no claims desk link", async ({ page }) => {
    await page.goto(BANK);
    await page.evaluate(() => localStorage.setItem("signedIn", "gm"));
    await page.goto(`${BANK}#/people`);
    await expect(page.getByRole("link", { name: "Claims inbox" }))
      .toHaveCount(0);
    await expect(page.getByRole("link", { name: "Follow-up targets" }))
      .toHaveCount(0);
  });
});
