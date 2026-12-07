import type { SuccEvent } from "./model";

/**
 * The broker's reading of the succession seed (broker edition, B4).
 * The bank's seed (seed.ts) is untouched: for the broker its running
 * text says "office" where the bank says "branch", and the branch cash
 * course becomes a client money course. Ids, people, dates and risk
 * levels stay, so every link and count is the same.
 */
const RULES: readonly [RegExp, string][] = [
  [/\bbranch cash controls\b/g, "client money controls"],
  [/\bA branch\b/g, "An office"],
  [/\ba branch\b/g, "an office"],
  [/\bbranches\b/g, "offices"],
  [/\bbranch\b/g, "office"],
];

const words = (text: string): string =>
  RULES.reduce((t, [re, to]) => t.replace(re, to), text);

const mapStrings = <T extends object>(o: T): T => Object.fromEntries(
  Object.entries(o).map(([k, v]) => [k, k === "kind" || k === "jobKey"
    || k === "personId" || k === "poolId" || typeof v !== "string"
    ? v : words(v)])) as T;

export const brokerSucc = (seed: readonly SuccEvent[]):
  readonly SuccEvent[] => seed.map((e) => ({ ...e, p: mapStrings(e.p) }));
