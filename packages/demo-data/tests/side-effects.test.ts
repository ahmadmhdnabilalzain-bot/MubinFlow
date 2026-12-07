import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * The broker's content tables register themselves when their file is
 * imported (broker-content/index.ts). A package that says
 * `"sideEffects": false` lets the production build drop those imports,
 * so the broker would ship with the bank's words. The package must
 * list the folder as having side effects.
 */
describe("broker content survives a production build", () => {
  it("package.json lists broker-content as having side effects", () => {
    const pkg = JSON.parse(readFileSync(
      new URL("../package.json", import.meta.url), "utf8")) as
      { sideEffects?: boolean | string[] };
    expect(Array.isArray(pkg.sideEffects)).toBe(true);
    expect(pkg.sideEffects).toContain("./src/broker-content/*.ts");
  });

  it("every area file is imported by the index", () => {
    const dir = new URL("../src/broker-content/", import.meta.url);
    const index = readFileSync(new URL("index.ts", dir), "utf8");
    for (const f of readdirSync(dir)) {
      if (f === "index.ts") continue;
      expect(index, f).toContain(`import "./${f.replace(/\.ts$/, "")}";`);
    }
  });
});
