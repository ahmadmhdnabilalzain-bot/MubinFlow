import { readFileSync } from "node:fs";
import { expect, test, type Page } from "@playwright/test";

/**
 * The broker document reader (DOC2), on the broker tenant. A presenter
 * downloads the SAMPLE pack, then uploads real files: the expired
 * Emirates ID on the client's Documents page shows its note and still
 * saves; a registration card whose chassis differs from its test
 * certificate shows the chassis note. Desktop and phone. A bank seat
 * never sees the pages. No money on these pages, so nothing to mask.
 */
const BROKER = "/?tenant=sahra";
const CLIENT = "cli-053";

const asClient = async (page: Page, path = "/documents") => {
  await page.addInitScript((id) => localStorage.setItem("signedIn",
    `client:${id}`), CLIENT);
  await page.goto("about:blank");
  await page.goto(`${BROKER}#/client${path}`);
  await expect(page.locator("main h1").first()).toBeVisible();
};

const asProducer = async (page: Page, hash: string) => {
  await page.goto(`${BROKER}#/`);
  await page.getByRole("heading", { level: 1 }).first().waitFor();
  await page.getByRole("button", { name: /^Signed in as/ }).click();
  await page.getByRole("menuitemradio", { name: /Account handler/ })
    .click();
  await page.goto(`${BROKER}${hash}`);
  await page.locator("main h1, main h2").first().waitFor();
};

const noSideways = async (page: Page) => {
  const wide = await page.evaluate(() =>
    document.documentElement.scrollWidth > window.innerWidth + 1);
  expect(wide).toBe(false);
};

interface Upload { name: string; mimeType: string; buffer: Buffer }
const MIME: Record<string, string> = { pdf: "application/pdf",
  png: "image/png", csv: "text/csv" };

/** Press a sample's download button and return the file as saved. */
async function sample(page: Page, title: RegExp, kind: string)
  : Promise<Upload> {
  const [dl] = await Promise.all([page.waitForEvent("download"),
    page.getByRole("button", { name: new RegExp(`${title.source}: ` +
      `${kind}`) }).click()]);
  const name = dl.suggestedFilename();
  return { name, mimeType: MIME[name.split(".").pop()!] ?? "",
    buffer: readFileSync((await dl.path())!) };
}

test("the sample pack lists every paper and downloads files",
  async ({ page }) => {
    await asProducer(page, "#/broker-docread/samples");
    await expect(page.getByRole("heading", { level: 1,
      name: "Sample documents" })).toBeVisible();
    await expect(page.getByText(/Demo reader: the live product uses a/)
      .first()).toBeVisible();
    await expect(page.getByRole("button", { name: "Download all (zip)" }))
      .toBeVisible();
    await expect(page.getByText("Emirates ID, EXPIRED")).toBeVisible();
    await noSideways(page);
    const pdf = await sample(page, /Emirates ID, EXPIRED/, "PDF");
    expect(pdf.name).toBe("eid-expired.pdf");
    const [zip] = await Promise.all([page.waitForEvent("download"),
      page.getByRole("button", { name: "Download all (zip)" }).click()]);
    expect(zip.suggestedFilename()).toBe("sample-documents.zip");
  });

test("an expired Emirates ID shows its note and still saves",
  async ({ page }) => {
    await asProducer(page, "#/broker-docread/samples");
    const file = await sample(page, /Emirates ID, EXPIRED/, "PDF");
    await asClient(page);
    await expect(page.getByRole("heading", { name: "Documents" }).first())
      .toBeVisible();
    await page.getByLabel("Choose a file: Emirates ID", { exact: false })
      .setInputFiles(file);
    const notes = page.getByRole("list", { name: "Notes on this paper" });
    await expect(notes).toContainText("expired on 3 March 2026");
    await expect(notes).toContainText("Worth checking");
    await expect(page.getByText(/Demo reader: the live product uses a/)
      .first()).toBeVisible();
    await noSideways(page);
    await page.getByRole("button", { name: "Save to the file" }).click();
    await expect(page.getByText(/Saved on the file\./)).toBeVisible();
    await expect(page.getByRole("heading", { name: "Saved papers" }))
      .toBeVisible();
    await noSideways(page);
  });

test("a picture of a paper is read too, and a photo is not",
  async ({ page }) => {
    await asProducer(page, "#/broker-docread/samples");
    const png = await sample(page, /Emirates ID, in date/, "Picture");
    await asClient(page);
    await page.getByLabel("Choose a file: Emirates ID", { exact: false })
      .setInputFiles(png);
    await expect(page.getByLabel("Name", { exact: true }).first())
      .toHaveValue("Layla Demo Rahman");
    await expect(page.getByText("No notes on this paper.")).toBeVisible();
    await expect(page.getByRole("img", { name: /\.png$/ })).toBeVisible();
    // A real photo: not read, the person is asked to type.
    await page.getByLabel("Choose a file: Emirates ID", { exact: false })
      .setInputFiles({ name: "photo.jpg", mimeType: "image/jpeg",
        buffer: Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4]) });
    await expect(page.getByText(/I could not read this part: please type it/)
      .first()).toBeVisible();
    await page.getByRole("button", { name: "Save to the file" }).click();
    await expect(page.getByText(/Saved on the file\./)).toBeVisible();
  });

test("a registration card whose chassis differs from its test certificate",
  async ({ page }) => {
    await asProducer(page, "#/broker-docread/samples");
    const reg = await sample(page,
      /Registration card, chassis differs from its test certificate/, "PDF");
    const test_ = await sample(page, /Test certificate for the card above/,
      "PDF");
    await asClient(page);
    await page.getByLabel("Which paper").selectOption({
      label: "Vehicle registration card" });
    await page.getByLabel("Choose a file: Vehicle registration card")
      .setInputFiles(reg);
    await expect(page.getByLabel("Chassis number").first())
      .toHaveValue("MDEM7712000001122");
    await page.getByLabel("Which paper").selectOption({
      label: "Test certificate" });
    await page.getByLabel("Choose a file: Test certificate")
      .setInputFiles(test_);
    await expect(page.getByRole("list", { name: "Notes on this paper" })
      .last()).toContainText("differs from the vehicle registration card");
    await page.getByRole("button", { name: "Save to the file" }).click();
    await expect(page.getByText(/Saved on the file\./)).toBeVisible();
  });

test("a producer uploads on Client 360 and the notes stay on the record",
  async ({ page }) => {
    await asProducer(page, "#/broker-docread/samples");
    const file = await sample(page, /Emirates ID, EXPIRED/, "PDF");
    await page.goto(`${BROKER}#/broker/clients/${CLIENT}`);
    await page.locator("main h1, main h2").first().waitFor();
    await page.getByLabel("Choose a file: Emirates ID").setInputFiles(file);
    await expect(page.getByRole("list", { name: "Notes on this paper" }))
      .toContainText("expired on 3 March 2026");
    await page.getByRole("button", { name: "Save to the file" }).click();
    await expect(page.getByText(/a task was raised for the handler/))
      .toBeVisible();
    await expect(page.getByRole("heading", { name: "Saved papers" }))
      .toBeVisible();
    await noSideways(page);
  });

test("a bank seat never sees the sample documents", async ({ page }) => {
  await page.goto("/?tenant=zarqan#/");
  await page.getByRole("heading", { level: 1 }).first().waitFor();
  await page.goto("/?tenant=zarqan#/broker-docread/samples");
  await page.getByRole("heading", { level: 1 }).first().waitFor();
  await expect(page.getByRole("heading", { level: 1,
    name: "Sample documents" })).toHaveCount(0);
});

test("a visitor's own registration card and test certificate fill the " +
  "car and show the chassis note, and the journey goes on",
async ({ page }) => {
  await asProducer(page, "#/broker-docread/samples");
  const reg = await sample(page,
    /Registration card, chassis differs from its test certificate/, "PDF");
  const cert = await sample(page, /Test certificate for the card above/,
    "PDF");
  await page.evaluate(() => {
    localStorage.removeItem("signedIn");
    localStorage.setItem("staffNow", "");
  });
  await page.goto("about:blank");
  await page.goto(`${BROKER}#/get-quote/motor`);
  await page.getByLabel("Full name").fill("Omar Demo Haddad");
  await page.getByLabel("Mobile number").fill("050 123 4567");
  await page.getByLabel("Email").fill("omar@demo.example");
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { level: 1,
    name: "Your car" })).toBeVisible();
  await page.getByLabel(/Choose a file: .*registration card/)
    .setInputFiles(reg);
  await expect(page.locator("input[name='make']")).toHaveValue("Nissan");
  await expect(page.locator("input[name='chassis']")).toHaveValue(
    "MDEM7712000001122");
  await page.getByLabel(/Choose a file: .*test certificate/)
    .setInputFiles(cert);
  await expect(page.getByRole("list", { name: "Notes on this paper" })
    .last()).toContainText("differs from the form");
  await expect(page.getByText(/Notes never stop you/).last())
    .toBeVisible();
  await noSideways(page);
});

test("a company's census CSV and trade licence show their notes in the " +
  "group medical request", async ({ page }) => {
  await asProducer(page, "#/broker-docread/samples");
  const census = await sample(page, /Census sheet, one date of birth missing/,
    "CSV");
  const licence = await sample(page, /Trade licence, ends within the year/,
    "PDF");
  await page.evaluate(() => localStorage.removeItem("signedIn"));
  await page.goto("about:blank");
  await page.goto(`${BROKER}#/get-quote/group-medical`);
  await page.getByLabel("Company name").waitFor();
  await page.getByLabel("Upload your file").setInputFiles(census);
  await expect(page.getByRole("list", { name: "Notes on this paper" }))
    .toContainText("has no date of birth");
  await page.getByLabel(/Choose a file: .*trade licence/)
    .setInputFiles(licence);
  await expect(page.getByRole("list", { name: "Notes on this paper" })
    .first()).toContainText("within the policy year");
  await noSideways(page);
});
