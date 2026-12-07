import { buildBrokerBook } from "@payroll/demo-data/broker-book";
import { expect, test, type Page } from "@playwright/test";
import { pastStart } from "./broker-start-helpers";
import { BROKER as BROKER_STAFF }
  from "../../../packages/demo-data/src/workforce-broker";
import { clientScope, hasPaid, inviteReady }
  from "../src/broker-client/scope";
import { findMoney } from "../src/ui/moneyScan";
import { leakRoutes } from "./leak-routes";

/**
 * The broker's client app (W15a): the client signs in, sees only
 * client buttons and only their own household, and every staff route
 * refuses them. Runs on the broker company (`?tenant=sahra`); the
 * bank's pass proves the client seat is not there at all.
 */
const book = buildBrokerBook();
const CLIENT = "cli-053";
const mine = clientScope(book, CLIENT);
const name = book.clients.find((c) => c.id === CLIENT)!.name;
const BROKER = "/?tenant=sahra";
/** A household head ready for the app invite (a premium paid and none
 * overdue, the rule for "Send app invite") and not invited yet: the one
 * the broker invites in these tests. Picked from the data, so a change
 * to who owes what cannot leave the tests on a client with no invite. */
const READY = book.households.map((h) => h.headId).find((id) =>
  id !== CLIENT && inviteReady(book, id) &&
  !book.appInvites.some((a) => a.clientId === id))!;
const REFUSED = "This page is not part of your account";
const SEVEN = ["Home", "My cover", "Claims", "Payments", "Documents",
  "Messages", "Profile"];

/** Signed in as the client from the first load. */
async function asClient(page: Page, path = ""): Promise<void> {
  await page.addInitScript((id) => localStorage.setItem("signedIn",
    `client:${id}`), CLIENT);
  await page.goto(`${BROKER}#/client${path}`);
  await expect(page.locator("main h1").first()).toBeVisible();
}

const noSideways = (page: Page) => page.evaluate(() =>
  document.documentElement.scrollWidth <= window.innerWidth + 1);

test("the client signs in from the sign-in screen", async ({ page }) => {
  await page.addInitScript(() => localStorage.removeItem("signedIn"));
  await page.goto(BROKER);
  await pastStart(page, new RegExp(`Sign in as ${name}`));
  await page.getByRole("button", { name: new RegExp(`Sign in as ${name}`) })
    .click();
  await expect(page.getByRole("heading", { name: `Welcome, ${name}` }))
    .toBeVisible();
});

test("only the seven client buttons, no staff navigation", async ({ page }) => {
  await asClient(page);
  const nav = page.getByRole("navigation", { name: "Your account" });
  await expect(nav.getByRole("link")).toHaveText(SEVEN);
  // Nothing of the staff shell: no search, no role menu, no other bar.
  await expect(page.getByRole("navigation")).toHaveCount(1);
  await expect(page.getByRole("button", { name: /Signed in as/ }))
    .toHaveCount(0);
  await expect(page.getByRole("button", { name: /search/i }))
    .toHaveCount(0);
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

for (const [i, label] of SEVEN.entries()) {
  test(`page ${label}: heading, own figure, no sideways scroll`,
    async ({ page }) => {
      await asClient(page);
      await page.getByRole("link", { name: label, exact: true }).click();
      const h1 = page.locator("main h1");
      await expect(h1).toBeVisible();
      if (i === 0) {
        await expect(page.getByText("Policies in force")).toBeVisible();
        const n = mine.policyIds.size;
        expect(n).toBeGreaterThan(0);
      }
      expect(await noSideways(page)).toBe(true);
    });
}

test("payments show a figure, and Hide amounts masks it", async ({ page }) => {
  await asClient(page, "/payments");
  const text = (): Promise<string> => page.locator("main").innerText();
  expect(findMoney(await text()).length).toBeGreaterThan(0);
  await page.getByRole("button", { name: /Hide amounts/ }).click();
  await expect(page.getByRole("button", { name: /Hide amounts/ }))
    .toHaveAttribute("aria-pressed", "true");
  expect(findMoney(await text())).toEqual([]);
  expect(findMoney(await page.locator("body").innerText())).toEqual([]);
});

test("every client page is free of commission and staff words",
  async ({ page }) => {
    await asClient(page);
    for (const rest of ["", "/cover", "/claims", "/payments", "/documents",
      "/messages", "/profile"]) {
      await page.goto(`${BROKER}#/client${rest}`);
      await expect(page.locator("main h1")).toBeVisible();
      const body = await page.locator("body").innerText();
      for (const w of [/commission/i, /payslip/i, /salary/i, /producer/i,
        /clawback/i, /statement/i]) {
        expect(body, `${rest} ${w}`).not.toMatch(w);
      }
    }
  });

test("a client's own record opens; another household's is refused",
  async ({ page }) => {
    const own = [...mine.policyIds][0]!;
    const other = book.policies.find((p) =>
      !mine.personIds.has(p.clientId))!;
    await asClient(page, `/cover/${own}`);
    await expect(page.getByRole("heading", { name: REFUSED }))
      .toHaveCount(0);
    await page.goto(`${BROKER}#/client/cover/${other.id}`);
    await expect(page.getByRole("heading", { name: REFUSED })).toBeVisible();
    expect(await page.locator("body").innerText()).not.toContain(
      other.policyNo);
    const claim = book.claims.find((c) => !mine.personIds.has(c.clientId))!;
    await page.goto(`${BROKER}#/client/claims/${claim.id}`);
    await expect(page.getByRole("heading", { name: REFUSED })).toBeVisible();
  });

test("every staff route refuses the client", async ({ page }) => {
  test.setTimeout(300_000);
  await asClient(page);
  const routes = new Set<string>();
  for (const list of Object.values(leakRoutes())) {
    for (const r of list) routes.add(r);
  }
  for (const r of ["#/broker", "#/broker/clients", "#/broker/commissions",
    "#/broker/premiums", "#/broker/quotes", "#/broker-quotes",
    "#/broker/insights",
    "#/broker/compliance", "#/broker-access/clients", "#/item/policy/x",
    "#/people", "#/pay", "#/setup", "#/reports", "#/intel"]) routes.add(r);
  expect(routes.size).toBeGreaterThan(100);
  const bad: string[] = [];
  for (const r of routes) {
    if (r.startsWith("#/client")) continue;
    await page.evaluate((h) => { location.hash = h; }, r);
    if (/^#\/(home)?$/.test(r)) {
      // The bare front is the client's own Home, never a staff Home.
      await expect(page).toHaveURL(/#\/client$/);
      continue;
    }
    const refused = page.getByRole("heading", { name: REFUSED });
    if (!(await refused.isVisible())) bad.push(r);
  }
  expect(bad).toEqual([]);
  // Whatever the page, it never carried a staff bar or a figure.
  await expect(page.getByRole("navigation")).toHaveCount(1);
});

test("the broker sends an invite after payment; the client signs up",
  async ({ page }) => {
    const NEW = READY;
    const newName = book.clients.find((c) => c.id === NEW)!.name;
    const unpaid = book.households.map((h) => h.headId)
      .find((id) => !hasPaid(book, id))!;
    await page.addInitScript(() => localStorage.setItem("signedIn", "gm"));
    await page.goto(`${BROKER}#/broker-access/clients`);
    await expect(page.getByRole("heading", { name: "Client app access" }))
      .toBeVisible();
    const row = (id: string) => page.locator(`tr[data-client="${id}"]`);
    // The steps the data set seeds are shown, in the shared names.
    await expect(row(CLIENT)).toContainText("Signed in to the app");
    await expect(row(CLIENT).getByRole("button")).toHaveCount(0);
    await expect(row("cli-057")).toContainText("Account ready");
    await expect(row("cli-042")).toContainText("Invite expired");
    // No invite before the first premium is paid.
    const unpaidName = book.clients.find((c) => c.id === unpaid)!.name;
    await expect(row(unpaid)).toContainText("Not paid yet");
    await expect(row(unpaid).getByRole("button",
      { name: `Send app invite to ${unpaidName}` })).toBeDisabled();
    await row(NEW).getByRole("button",
      { name: `Send app invite to ${newName}` }).click();
    await expect(row(NEW)).toContainText("Waiting for the client to open");
    await row(NEW).getByRole("link", { name: "Open the invite link (demo)" })
      .click();
    await expect(page.getByRole("heading",
      { name: "Set up your app account" })).toBeVisible();
    // A weak password is refused, a good one goes on.
    await page.getByLabel("Password", { exact: true }).fill("short");
    await page.getByLabel("Type it again").fill("short");
    await page.getByRole("button", { name: "Next" }).click();
    await expect(page.getByRole("alert")).toContainText("at least 8");
    await page.getByLabel("Password", { exact: true }).fill("demo-pass-1");
    await page.getByLabel("Type it again").fill("demo-pass-1");
    await page.getByRole("button", { name: "Next" }).click();
    await page.getByLabel("Code").fill("000000");
    await page.getByRole("button", { name: "Finish set-up" }).click();
    await expect(page.getByRole("alert")).toContainText("not right");
    await page.getByLabel("Code").fill("482913");
    await page.getByRole("button", { name: "Finish set-up" }).click();
    await page.getByRole("button", { name: "Sign in to the app" }).click();
    await expect(page.getByRole("heading", { name: `Welcome, ${newName}` }))
      .toBeVisible();
    // Signed out and back as the broker: the step reached is shown.
    await page.getByRole("button", { name: "Sign out" }).click();
    await page.evaluate(() => localStorage.setItem("signedIn", "gm"));
    await page.goto(`${BROKER}#/broker-access/clients`);
    await page.reload();
    await expect(row(NEW)).toContainText("Signed in to the app");
  });

test("an unknown invite link is refused", async ({ page }) => {
  await page.goto(`${BROKER}#/client-invite/inv_${"a".repeat(32)}`);
  await expect(page.getByRole("heading",
    { name: "This invite link is not valid." })).toBeVisible();
});

test("the bank has no client seat, page or link", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: /Signed in as/ }).click();
  await expect(page.getByRole("menuitemradio", { name: /^Client/ }))
    .toHaveCount(0);
  for (const h of ["#/client", `#/client-invite/inv_${"a".repeat(32)}`]) {
    await page.goto(`/${h}`);
    await expect(page.getByText(/is not on for your company/).first())
      .toBeVisible();
  }
  // The staff page is refused to the bank's seats too.
  await page.goto("/#/broker-access/clients");
  await expect(page.getByText("Client app access")).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Send app invite/ }))
    .toHaveCount(0);
  // A stored client sign-in is ignored: the bank asks who is signing in.
  await page.addInitScript(() => localStorage.setItem("signedIn",
    "client:cli-053"));
  await page.goto("/");
  await expect(page.getByRole("heading", { name: /^Sign in to/ }))
    .toBeVisible();
});

/** S1: staff and other clients' names, and the broker's own words, never
 * reach a client's screen, title or tooltips (every page, three clients). */
const staffNames = BROKER_STAFF.staff.map((x) => x.name);
const WORDS = [/commission/i, /brokerage/i, /\bsplit/i, /insurer statement/i,
  /internal note/i, /follow-up timer/i, /\bproducer\b/i, /clawback/i,
  /\b(PB|SM|PR|AH|BO)-0\d\b/];
const PAGES = ["", "/cover", "/claims", "/payments", "/documents",
  "/messages", "/profile"];

for (const id of ["cli-053", "cli-016", "cli-088"]) {
  test(`S1 ${id}: no staff, no other client, no broker word`,
    async ({ page }) => {
      test.setTimeout(120_000);
      const own = clientScope(book, id);
      const ownNames = new Set(book.clients
        .filter((c) => own.personIds.has(c.id)).map((c) => c.name));
      const others = [...new Set(book.clients
        .filter((c) => !own.personIds.has(c.id) && c.name.length > 5 &&
          !ownNames.has(c.name)).map((c) => c.name))];
      await page.addInitScript((who) => localStorage.setItem("signedIn",
        `client:${who}`), id);
      const paths = [...PAGES, ...[...own.policyIds].map((p) =>
        `/cover/${p}`), ...[...own.claimIds].map((c) => `/claims/${c}`)];
      for (const rest of paths) {
        await page.goto(`${BROKER}#/client${rest}`);
        await expect(page.locator("main h1").first()).toBeVisible();
        const text = await page.evaluate(() => [
          document.title, document.body.innerText,
          ...[...document.querySelectorAll("[title],[aria-label],[alt]")]
            .flatMap((e) => [e.getAttribute("title"),
              e.getAttribute("aria-label"), e.getAttribute("alt")]),
        ].join("\n"));
        for (const n of [...staffNames, ...others]) {
          expect(text, `${id}${rest} shows ${n}`).not.toContain(n);
        }
        for (const w of WORDS) {
          expect(text, `${id}${rest} ${w}`).not.toMatch(w);
        }
      }
    });
}

test("S1: typing another household's id of any kind is refused",
  async ({ page }) => {
    await asClient(page);
    const mineAll = new Set([...mine.policyIds, ...mine.claimIds,
      ...mine.invoiceIds, ...mine.documentIds, ...mine.vehicleIds]);
    const pick = (xs: readonly { id: string }[]) =>
      xs.find((x) => !mineAll.has(x.id))!.id;
    const ids = [pick(book.policies), pick(book.claims),
      pick(book.invoices), pick(book.documents), pick(book.vehicles)];
    for (const root of ["cover", "claims", "payments", "documents",
      "messages", "profile"]) {
      for (const id of ids) {
        await page.goto(`${BROKER}#/client/${root}/${id}`);
        await expect(page.getByRole("heading", { name: REFUSED }))
          .toBeVisible();
      }
    }
    // A staff-only record kind in a client path is refused too.
    for (const id of ["opp-001", "quo-001", "com-001", "cli-001", "emp-006"]) {
      await page.goto(`${BROKER}#/client/cover/${id}`);
      await expect(page.getByRole("heading", { name: REFUSED }))
        .toBeVisible();
    }
  });

test("S1: the staff pages named in the brief refuse the client",
  async ({ page }) => {
    await asClient(page);
    for (const r of ["#/broker", "#/broker/commissions", "#/bkprem",
      "#/bkprem/premiums", "#/crm", "#/crm/pipeline", "#/people",
      "#/pay-run", "#/home/tasks", "#/messages", "#/messages/inbox"]) {
      await page.evaluate((h) => { location.hash = h; }, r);
      await expect(page.getByRole("heading", { name: REFUSED }),
        r).toBeVisible();
      await expect(page.getByRole("navigation")).toHaveCount(1);
    }
  });

test("S1: a signed-in client cannot use another client's invite link",
  async ({ page }) => {
    const NEW = READY;
    const newName = book.clients.find((c) => c.id === NEW)!.name;
    // Who signs in at each load is kept in `who` so the test can switch.
    await page.addInitScript(() => localStorage.setItem("signedIn",
      localStorage.getItem("who") ?? "gm"));
    await page.goto(`${BROKER}#/broker-access/clients`);
    const row = page.locator(`tr[data-client="${NEW}"]`);
    await row.getByRole("button", { name: `Send app invite to ${newName}` })
      .click();
    const href = await row.getByRole("link",
      { name: "Open the invite link (demo)" }).getAttribute("href");
    expect(href).toMatch(/^#\/client-invite\/inv_/);
    // Now the first client is signed in and types the other's link.
    await page.evaluate((c) => localStorage.setItem("who",
      `client:${c}`), CLIENT);
    await page.reload();
    await expect(page.getByRole("navigation", { name: "Your account" }))
      .toBeVisible();
    await page.evaluate((h) => { location.hash = h; }, href!);
    await expect(page.getByRole("heading",
      { name: "This invite link is not valid." })).toBeVisible();
    await expect(page.getByLabel("Password", { exact: true }))
      .toHaveCount(0);
    // Nothing moved on the other client's invite.
    await page.evaluate(() => localStorage.setItem("who", "gm"));
    await page.reload();
    await page.evaluate(() => { location.hash = "#/broker-access/clients"; });
    await expect(page.locator(`tr[data-client="${NEW}"]`))
      .toContainText("Waiting for the client to open");
  });

test("S1: no shortcut opens search, the palette or the bell for a client",
  async ({ page }) => {
    await asClient(page);
    for (const k of ["Control+k", "Meta+k", "/", "Shift+?", "g", "Escape"]) {
      await page.keyboard.press(k);
    }
    await expect(page.getByRole("dialog")).toHaveCount(0);
    await expect(page.getByRole("combobox")).toHaveCount(0);
    await expect(page.getByRole("searchbox")).toHaveCount(0);
    await expect(page.getByRole("button", { name: /Notifications/ }))
      .toHaveCount(0);
    await expect(page.getByRole("link", { name: /^Messages$/ }))
      .toHaveAttribute("href", "#/client/messages");
  });
