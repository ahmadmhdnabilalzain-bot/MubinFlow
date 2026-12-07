import { readFileSync } from "node:fs";
import { join } from "node:path";
import { enabled as enabledIn, PACKS, resolvePack } from "@payroll/tenant";
import { describe, expect, it } from "vitest";
import { discoverModules } from "../../src/kernel/registry";

/**
 * docs/broker/SECTORS.md names every registered module once, under the
 * heading that says what it is for the insurance broker (off, on but
 * needing broker data, on). The doc is checked against the real answer
 * for the Sahra company, so it cannot drift from the code.
 */
const DOC = readFileSync(join(__dirname, "../../../../docs/broker/" +
  "SECTORS.md"), "utf8");

const r = resolvePack(PACKS["sahra"]!);
if (!r.ok) throw new Error(JSON.stringify(r.problems));
const broker = r.config;
const modules = discoverModules();

/** Module id to the "## " heading its line sits under. */
function listed(): Map<string, string[]> {
  const out = new Map<string, string[]>();
  let heading = "";
  for (const line of DOC.split("\n")) {
    const h = /^## (.*)$/.exec(line);
    if (h !== null) heading = h[1]!;
    const m = /^- `([a-z0-9-]+)` \(/.exec(line);
    if (m !== null) out.set(m[1]!, [...(out.get(m[1]!) ?? []), heading]);
  }
  return out;
}

describe("docs/broker/SECTORS.md", () => {
  const doc = listed();

  it("names every registered module exactly once", () => {
    const ids = modules.map((m) => m.id);
    expect(ids.filter((id) => !doc.has(id))).toEqual([]);
    expect([...doc.keys()].filter((id) => !ids.includes(id))).toEqual([]);
    expect([...doc].filter(([, h]) => h.length !== 1).map(([id]) => id))
      .toEqual([]);
  });

  it("agrees with the broker's real module flags", () => {
    const wrong: string[] = [];
    for (const m of modules) {
      const on = enabledIn(broker, m.id, modules);
      const heading = doc.get(m.id)?.[0] ?? "";
      if (heading.startsWith("Off") === on) wrong.push(`${m.id}: ${heading}`);
    }
    expect(wrong).toEqual([]);
  });

  it("keeps lines within 80 characters", () => {
    expect(DOC.split("\n").filter((l) => l.length > 80)).toEqual([]);
  });
});
