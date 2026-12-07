import { expect, test, type Page } from "@playwright/test";

/* FX2: the public quote journeys, walk findings AW11 and AW12, one
 * check each. Runs on the broker company (`?tenant=sahra`), as a
 * visitor with no account. */
const BROKER = "/?tenant=sahra";
const OPEN = `${BROKER}#/get-quote/motor`;
const FIRM = "Sahra Demo Insurance Brokers";

const h1 = (page: Page, name: string | RegExp) =>
  expect(page.getByRole("heading", { level: 1, name })).toBeVisible();

const noSideways = async (page: Page): Promise<void> => {
  const over = await page.evaluate(() =>
    document.documentElement.scrollWidth - document.documentElement
      .clientWidth);
  expect(over).toBeLessThanOrEqual(0);
};

async function visitor(page: Page): Promise<void> {
  await page.addInitScript(() => {
    localStorage.setItem("opening", "seen");
    localStorage.removeItem("signedIn");
  });
}

async function aboutYou(page: Page): Promise<void> {
  await h1(page, "About you");
  await page.getByLabel("Full name").fill("Mariam Al Demo");
  await page.getByLabel("Mobile number").fill("050 123 4567");
  await page.getByLabel("Email").fill("mariam@demo.example");
  await page.getByRole("button", { name: "Continue" }).click();
}

async function carDetails(page: Page): Promise<void> {
  await h1(page, "Your car");
  await page.getByRole("button", { name: /Upload registration card/ })
    .click();
  await page.getByRole("button", { name: /Upload test certificate/ })
    .click();
  await page.getByLabel("Date of birth").fill("14/05/1990");
  await page.getByLabel("Licence issue date").fill("01/06/2010");
  await page.getByLabel("Years without a claim").fill("3");
}

/** Every address a link on the page opens. */
const hrefs = (page: Page): Promise<string[]> =>
  page.locator("a[href]").evaluateAll((as) => as.map((a) =>
    a.getAttribute("href") ?? ""));

/** A visitor's link may open the start screen or another quote link,
 * a client invite, or a file made on the page: never a sign-in page or
 * a staff route. An empty address is the app's own "Reload" link: it
 * opens the page already open. */
const allowed = (to: string): boolean =>
  to === "" || /^#\/(get-quote\/.*)?$/.test(to) ||
  /^#\/client-invite\//.test(to) ||
  to.startsWith("data:") || to.startsWith("blob:");

async function toDone(page: Page): Promise<void> {
  await page.goto(OPEN);
  await aboutYou(page);
  await carDetails(page);
  await page.getByRole("button", { name: "Continue" }).click();
  await h1(page, "Your quotes");
  await page.locator("li[data-insurer]").first()
    .getByRole("button", { name: /Choose this quote/ }).click();
  await page.getByLabel("I have read the terms").check();
  await page.getByRole("button", { name: /Pay by card/ }).first().click();
  await page.getByRole("button", { name: /^Pay AED/ }).click();
  await h1(page, "Your policy is issued");
}

test.describe("AW11 #1, AW12 #8: a visitor never reaches the sign-in",
  () => {
    test("no link on any public journey page leads to the sign-in or " +
      "a staff page", async ({ page }) => {
      await visitor(page);
      const seen: string[] = [];
      await page.goto(OPEN);
      await h1(page, "About you");
      seen.push(...await hrefs(page));
      await aboutYou(page);
      await carDetails(page);
      seen.push(...await hrefs(page));
      await page.getByRole("button", { name: "Continue" }).click();
      await h1(page, "Your quotes");
      seen.push(...await hrefs(page));
      await page.locator("li[data-insurer]").first()
        .getByRole("button", { name: /Choose this quote/ }).click();
      seen.push(...await hrefs(page));
      await page.getByLabel("I have read the terms").check();
      await page.getByRole("button", { name: /Pay by card/ }).first()
        .click();
      await page.getByRole("button", { name: /^Pay AED/ }).click();
      await h1(page, "Your policy is issued");
      seen.push(...await hrefs(page));
      for (const line of ["health", "fleet", "group-medical"]) {
        await page.goto(`${BROKER}#/get-quote/${line}`);
        await page.getByRole("heading", { level: 1 }).first().waitFor();
        seen.push(...await hrefs(page));
      }
      expect(seen.length).toBeGreaterThan(5);
      expect(seen.filter((to) => !allowed(to))).toEqual([]);
      expect(seen.filter((x) => x.includes("broker-docread"))).toEqual([]);
    });

    test("the sample files are offered right in the car step, labelled " +
      "Demo", async ({ page }) => {
      await visitor(page);
      await page.goto(OPEN);
      await aboutYou(page);
      await h1(page, "Your car");
      const panels = page.getByTestId("sample-panel");
      await expect(panels.first()).toContainText(
        "Sample documents to try");
      await expect(panels.first()).toContainText("Demo:");
      for (const name of [
        "Sample: registration card", "Sample: test certificate",
        "Sample: expired Emirates ID"]) {
        await expect(page.getByRole("button", {
          name: `Use this sample: ${name}`, exact: true })).toBeVisible();
      }
      // A visitor stays on the journey: the page is still the car step.
      await expect(page).toHaveURL(/#\/get-quote\/motor/);
    });
  });

test.describe("AW11 #23: the reader's notes can be reached", () => {
  test("an expired Emirates ID shows its note and never blocks",
    async ({ page }) => {
      await visitor(page);
      await page.goto(OPEN);
      await aboutYou(page);
      await carDetails(page);
      await page.getByRole("button", {
        name: "Use this sample: Sample: expired Emirates ID" }).click();
      await expect(page.getByRole("list", { name: "Notes on this paper" }))
        .toContainText("expired on 3 March 2026");
      await expect(page.getByText(/Notes never stop you/)).toBeVisible();
      await page.getByRole("button", { name: "Continue" }).click();
      await h1(page, "Your quotes");
    });

  test("a registration card with a different chassis shows its note " +
    "and the journey goes on", async ({ page }) => {
    await visitor(page);
    await page.goto(OPEN);
    await aboutYou(page);
    await carDetails(page);
    await page.getByRole("button", { name: "Use this sample: Sample: " +
      "registration card with a different chassis" }).click();
    await expect(page.getByRole("list", { name: "Notes on this paper" })
      .first()).toBeVisible();
    await page.getByRole("button", { name: "Use this sample: Sample: " +
      "test certificate with a different chassis" }).click();
    await expect(page.getByRole("list", { name: "Notes on this paper" })
      .last()).toContainText("differs from the form");
    await page.getByRole("button", { name: "Continue" }).click();
    await h1(page, "Your quotes");
  });
});

test.describe("AW11 #22, #25, #26, #27: the journey bar, quotes, papers",
  () => {
    test("the bar names the broker and goes back to the start screen",
      async ({ page }) => {
        await visitor(page);
        await page.goto(OPEN);
        await h1(page, "About you");
        const bar = page.locator("header").first();
        await expect(bar).toContainText(FIRM);
        await bar.getByRole("link", { name: "Back to start" }).click();
        await expect(page.getByRole("button", {
          name: /I work at the brokerage/ })).toBeVisible();
      });

    test("the quotes say plainly why agency repair is there, and " +
      "fils is plural", async ({ page }) => {
      await visitor(page);
      await page.goto(OPEN);
      await aboutYou(page);
      await carDetails(page);
      await page.getByRole("button", { name: "Continue" }).click();
      await h1(page, "Your quotes");
      const repairs = await page.locator("li[data-insurer] li")
        .filter({ hasText: /^Repairs at the agency/ }).allInnerTexts();
      for (const r of repairs) {
        expect(r).toMatch(/as you asked|includes them in the price/);
      }
      await page.locator("li[data-insurer]").first().locator("summary")
        .click();
      await expect(page.locator("li[data-insurer]").first())
        .toContainText("rounded half up to the fils");
    });

    test("every checkbox is a 44 px target at 390 px", async ({ page }) => {
      await page.setViewportSize({ width: 390, height: 844 });
      await visitor(page);
      await page.goto(OPEN);
      await aboutYou(page);
      await carDetails(page);
      const small = async (): Promise<string[]> => page.locator(
        "input[type=checkbox]").evaluateAll((xs) => xs.map((x) => {
        const r = x.getBoundingClientRect();
        return r.width < 44 || r.height < 44 ? `${r.width}x${r.height}`
          : "";
      }).filter((x) => x !== ""));
      expect(await small()).toEqual([]);
      await page.getByRole("button", { name: "Continue" }).click();
      await h1(page, "Your quotes");
      expect(await page.locator("input[type=checkbox]").count())
        .toBeGreaterThan(3);
      expect(await small()).toEqual([]);
      await noSideways(page);
      await page.locator("li[data-insurer]").first()
        .getByRole("button", { name: /Choose this quote/ }).click();
      expect(await small()).toEqual([]);
    });

    test("the done page: one numbering style, the insurer and the " +
      "dates, and the set-up hides the invite id", async ({ page }) => {
      await visitor(page);
      await toDone(page);
      await expect(page.getByTestId("policy-no")).toHaveText(
        /^[A-Z]{3}-2026-9\d{4}M$/);
      await expect(page.getByText(/^RCT-2026-9\d{4}$/)).toBeVisible();
      await expect(page.getByText(/^CERT-2026-9\d{4}$/)).toBeVisible();
      await expect(page.getByTestId("cover-period")).toHaveText(
        "27 October 2026 to 26 October 2027");
      await page.getByRole("button", { name: "Set up your app" }).click();
      await h1(page, "Set up your app account");
      expect(page.url()).not.toContain("inv_");
      await page.locator("input[type=password]").first().fill("longenough1");
      await page.locator("input[type=password]").last().fill("longenough1");
      await page.getByRole("button", { name: "Next" }).click();
      await expect(page.getByRole("heading", { level: 2,
        name: "Step 2 of 2: check your phone" })).toBeVisible();
    });
  });

const CENSUS = [
  "name,relation,gender,date_of_birth,category,employee_name",
  "Sana Demo,employee,female,1992-09-09,A,",
  "Nadim Demo,employee,male,,B,",
  "Rania Demo,employee,female,1990-02-30,B,",
  "Omar Demo,employee,male,1985-03-14,A,"].join("\n");

test.describe("AW12 #16, #18, #19, #21: the company forms' reader", () => {
  test("a census names each problem, rejects 30 February and counts " +
    "rightly", async ({ page }) => {
    await visitor(page);
    await page.goto(`${BROKER}#/get-quote/group-medical`);
    await page.getByLabel("Company name").waitFor();
    await page.getByLabel("Upload your file").setInputFiles({
      name: "census.csv", mimeType: "text/csv",
      buffer: Buffer.from(CENSUS) });
    const notes = page.getByRole("list", { name: "Notes on this paper" });
    await expect(notes).toContainText("Nadim Demo has no date of birth");
    await expect(notes).toContainText(
      "Rania Demo has a date of birth that is not a real date");
    await expect(notes).not.toContainText("2 members have no");
    const problems = page.getByRole("alert").filter({
      hasText: "These rows could not be read" });
    await expect(problems).toContainText("Row 3 (Nadim Demo)");
    await expect(problems).toContainText("Row 4 (Rania Demo)");
    await expect(page.getByTestId("census-summary")
      .locator("div").filter({ hasText: /^Members/ })).toContainText("2");
  });

  test("a vehicle list with no chassis column gets no chassis note",
    async ({ page }) => {
      await visitor(page);
      await page.goto(`${BROKER}#/get-quote/fleet`);
      await page.getByLabel("Company name").waitFor();
      await page.getByLabel("Upload your file").setInputFiles({
        name: "vehicles.csv", mimeType: "text/csv",
        buffer: Buffer.from("make,model,year,value_aed,plate\n" +
          "Toyota,Hiace,2022,84500,DX A 4821\n") });
      await expect(page.getByTestId("vehicle-rows").locator("tbody tr"))
        .toHaveCount(1);
      await expect(page.locator("main")).not.toContainText(
        "no chassis number");
    });

  test("the trade licence reader shows what it read and fills the " +
    "company; one styled upload control", async ({ page }) => {
    await visitor(page);
    await page.goto(`${BROKER}#/get-quote/fleet`);
    await page.getByLabel("Company name").waitFor();
    // No raw browser file box is on screen: every file box is hidden
    // behind a button.
    expect(await page.locator("input[type=file]:visible").count())
      .toBe(0);
    await page.getByRole("button", {
      name: "Use this sample: Sample: trade licence" }).click();
    await expect(page.getByTestId("read-values")).toContainText(
      "Company: Najma Demo Trading LLC");
    await expect(page.getByLabel("Company name")).toHaveValue(
      "Najma Demo Trading LLC");
    await expect(page.getByRole("button", {
      name: "Use this sample: Sample: vehicle list, one chassis number " +
        "missing" })).toBeVisible();
  });

  test("dates are typed day first; 30 February is refused in words",
    async ({ page }) => {
      await visitor(page);
      await page.goto(`${BROKER}#/get-quote/group-medical`);
      const renewal = page.getByLabel("Renewal date");
      await expect(renewal).toHaveAttribute("placeholder", "DD/MM/YYYY");
      await renewal.fill("30/02/2026");
      await expect(page.getByText("Write the date as day/month/year"))
        .toBeVisible();
      await renewal.fill("27/11/2026");
      await expect(page.getByText("Write the date as day/month/year"))
        .toHaveCount(0);
      await noSideways(page);
    });
});

test("AW13 #14: a second purchase in the same visit gets past the car " +
  "step with its sample papers", async ({ page }) => {
  await visitor(page);
  await toDone(page);
  await page.getByRole("button", { name: "Start another quote" }).click();
  await aboutYou(page);
  await carDetails(page);
  await expect(page.getByLabel("Chassis number")).toHaveValue(
    /^[A-HJ-NPR-Z0-9]{17}$/);
  await page.getByRole("button", { name: "Continue" }).click();
  await h1(page, "Your quotes");
});
