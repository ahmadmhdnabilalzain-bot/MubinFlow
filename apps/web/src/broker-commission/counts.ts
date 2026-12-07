import { plural } from "../time/words";

/**
 * The count sentences of the commission pages, in one place, so one
 * line never reads "1 lines" (CM1). Each uses the shared `plural`.
 */
export const linesNeedStep = (open: number): string =>
  `${plural(open, "line needs", "lines need")} a step before sign-off.`;

export const linesToLookAt = (lines: number, statements: number): string =>
  `${plural(lines, "line", "lines")} to look at across ` +
  `${plural(statements, "statement", "statements")}.`;

export const mismatchesToResolve = (n: number): string =>
  `${plural(n, "mismatch", "mismatches")} to resolve`;

export const lineCountWord = (n: number): string =>
  plural(n, "line", "lines");

export const policyCountWord = (n: number): string =>
  plural(n, "policy", "policies");

export const statementCountWord = (n: number): string =>
  plural(n, "statement", "statements");
