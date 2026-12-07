import { fils } from "@payroll/engine";
import { clientScope } from "../../src/broker-client/scope";
import { brokerBook } from "../../src/broker-quotes/source";
import { optionFor, panel } from "../../src/broker-quotes/panel";
import {
  BQ_INITIAL, reduceBq, type BqState, type BrokerQuotesSlice,
} from "../../src/broker-quotes/state";
import {
  addOption, create, issue, setRecommended, share, type MotorRisk,
  type Quotation,
} from "../../src/quotebuilder";

/** Shared by the client quotation tests: a shared motor quotation in
 * the demo's quotation store, for a client id. */
export const book = brokerBook();
export const TODAY = "2026-10-27";
export const ME = "cli-053";
export const OTHER = "cli-001";
const risk: MotorRisk = { line: "motor", vehicleClass: "sedan",
  valueFils: fils(7_000_000n), year: 2024, use: "private", driverAge: 35,
  yearsNoClaim: 2, cover: "comprehensive", emirate: "dubai" };

export function quote(id: string, who: string, o: { shared?: boolean;
  until?: string } = {}): Quotation {
  const picks = panel().motor.slice(0, 3).map((t) => t.insurerId);
  let q = create({ id, clientRef: who, risk, createdOn: TODAY });
  for (const p of picks) {
    q = addOption(q, optionFor(id, risk, p, 2026)!);
  }
  q = setRecommended(q, q.options[1]!.id);
  q = issue(q, { on: o.until === undefined ? TODAY : "2026-10-01",
    validUntil: o.until ?? "2026-11-12" });
  return o.shared === false ? q : share(q, { on: TODAY, channel: "email" });
}

export const store = (...qs: Quotation[]): BqState => qs.reduce((s, q) =>
  reduceBq<BrokerQuotesSlice>({ brokerQuotes: s }, { type: "bq-put",
    step: "issue", q, by: "emp-001", on: TODAY }).brokerQuotes,
BQ_INITIAL);

export const mine = (): ReadonlySet<string> =>
  clientScope(book, ME).personIds;
