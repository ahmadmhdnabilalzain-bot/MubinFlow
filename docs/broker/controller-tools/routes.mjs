// Open broker pages as a seat; fail on a refusal, error page or page error.
import { chromium } from "@playwright/test";
const [base, seat = "gm", ...rest] = process.argv.slice(2);
const routes = rest.length ? rest : ["#/broker/clients",
  "#/broker/renewals", "#/broker/quotes", "#/broker/quotes/new",
  "#/crm/pipeline", "#/broker-motorclaims/claims",
  "#/broker-motorclaims/intake", "#/broker-medical-claims",
  "#/broker-claimdesk/board", "#/broker-claimdesk/inbox",
  "#/broker-commissions/overview", "#/broker-commissions/statements",
  "#/bkprem/premiums", "#/bkprem/past-due", "#/broker-insights",
  "#/broker-group-medical", "#/broker-fleets", "#/broker-docs/scan",
  "#/broker/compliance"];
const BAD = new RegExp("not on for your company|outside your view|" +
  "not found|this page is for|could not open|does not exist|" +
  "^sign in to|not part of your account", "i");
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
p.on("pageerror", (e) => errs.push(String(e).slice(0, 140)));
await p.goto(base + "/?tenant=sahra");
if (seat.startsWith("as:")) {
  // Sign in through the sign-in page: "as:George" clicks "Sign in as George".
  await p.evaluate(() => localStorage.removeItem("signedIn"));
  await p.goto(base + "/?tenant=sahra");
  await p.getByRole("button", { name: new RegExp("Sign in as\\s*" +
    seat.slice(3)) }).first().click();
  await p.waitForTimeout(800);
} else {
  await p.evaluate((s) => localStorage.setItem("signedIn", s), seat);
}
let bad = 0;
for (const r of routes) {
  await p.goto(base + "/?tenant=sahra" + r);
  let h1 = "(no h1)";
  try { h1 = await p.getByRole("heading", { level: 1 }).first()
    .innerText({ timeout: 12000 }); } catch { /* keep */ }
  const isBad = h1 === "(no h1)" || BAD.test(h1);
  if (isBad) bad++;
  console.log(isBad ? "BAD " : "ok  ", r.padEnd(24), "|", h1.slice(0, 60));
}
console.log("page errors:", errs.length, errs.slice(0, 2).join(" || "));
await b.close();
console.log(bad === 0 && errs.length === 0 ? "ROUTES OK" : `ROUTES: ${bad} bad`);
