import { reminderVars } from "../broker-comms/vars";
import { renderTemplate, templateById } from "../broker-comms/templates";
import type { BrokerBook, BrokerClient } from "./source";
import type { RenewalRow } from "./schedule";

/**
 * The text of a renewal reminder, built from the policy that is due.
 * A lapsed policy gets its own plain sentence (the template's "in N
 * days" would be wrong). Pure: `fmt` is the app's date formatter.
 */
export function reminderText(book: BrokerBook, client: BrokerClient,
  row: RenewalRow, fmt: (iso: string) => string): string | null {
  const policy = book.policies.find((p) => p.id === row.policyId);
  if (policy === undefined) return null;
  const vars = reminderVars(book, client, policy, fmt);
  if (row.group === "lapsed") {
    return `Dear ${vars["client"]}, your ${vars["line"]} policy ` +
      `${vars["policyNo"]} ended on ${vars["endDate"]}. Shall we talk ` +
      `about renewing it? ${vars["handler"]}.`;
  }
  const r = renderTemplate(templateById("renewal-reminder").text, vars);
  return r.ok ? r.text : null;
}

/** The soonest open renewal of a client that has not lapsed. */
export const dueRowOf = (rows: readonly RenewalRow[], clientId: string)
  : RenewalRow | undefined =>
  rows.find((r) => r.clientId === clientId && r.group !== "lapsed");

export const DEMO_SENT = "Demo: nothing was sent";
