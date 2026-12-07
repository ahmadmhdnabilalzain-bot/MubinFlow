import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

/**
 * Every area file under src/broker-content must be imported by its
 * index.ts: a merge that drops an import line silently loses that
 * area's tables, so the check names the files that are not imported.
 */
const DIR = join(__dirname, "../src/broker-content");

describe("broker-content index", () => {
  it("imports every area file in its folder", () => {
    const index = readFileSync(join(DIR, "index.ts"), "utf8");
    const imported = new Set(
      [...index.matchAll(/^import\s+"\.\/([\w-]+)";/gm)]
        .map((m) => m[1]));
    const files = readdirSync(DIR)
      .filter((f) => f.endsWith(".ts") && f !== "index.ts")
      .map((f) => f.slice(0, -3));
    expect(files.filter((f) => !imported.has(f))).toEqual([]);
  });
});
