// Load the app as the bank and as the broker; print h1 and page errors.
import { chromium } from "@playwright/test";
const base = process.argv[2];
const b = await chromium.launch();
let bad = 0;
for (const [label, path, role] of [["bank", "/?tenant=zarqan", "hr"],
  ["broker-default", "/", "hr"], ["broker", "/?tenant=sahra", "gm"],
  ["broker-employee", "/?tenant=sahra", "employee"]]) {
  const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
  const errs = [];
  p.on("pageerror", (e) => errs.push(String(e).slice(0, 160)));
  await p.goto(base + path);
  await p.evaluate((r) => localStorage.setItem("signedIn", r), role);
  await p.reload();
  let h1 = "(none)";
  try { h1 = await p.getByRole("heading", { level: 1 }).first()
    .innerText({ timeout: 15000 }); } catch { h1 = "(no h1)"; }
  const name = await p.evaluate(() => document.body.innerText
    .match(/(Zarqan Demo Bank|Sahra Demo Insurance Brokers)/)?.[0] ?? "-");
  if (errs.length || h1.startsWith("(")) bad++;
  console.log(label, "| h1:", JSON.stringify(h1), "| company:", name,
    "| errors:", errs.length, errs[0] ?? "");
  await p.close();
}
await b.close();
console.log(bad === 0 ? "SMOKE OK" : `SMOKE FAILED (${bad})`);
process.exit(bad === 0 ? 0 : 1);
