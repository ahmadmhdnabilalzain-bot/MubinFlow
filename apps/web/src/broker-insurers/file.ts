import { formatMoney } from "../i18n/format";
import { insurerOf, monthOf, type Remittance } from "./model";

/**
 * The simulated bank payment file of a remittance (plain text). It is
 * built here and downloaded as a file; it is not sent to any bank, and
 * says so in its first line.
 */
export const FILE_FIRST = "DEMO PAYMENT FILE. NOT SENT TO ANY BANK.";

export function bankFile(r: Remittance, policies: number): string {
  const ins = insurerOf(r.insurerId)?.name ?? r.insurerId;
  const amount = formatMoney(r.collected, "en");
  return [FILE_FIRST,
    `Reference: ${r.no}`,
    `Beneficiary: ${ins}`,
    `Amount: ${amount}`,
    `Period: ${monthOf(`${r.month}-01`)}`,
    `Narrative: Premium remitted in full, ${policies} policy lines`,
    `Prepared on: ${r.preparedOn}`,
    r.releasedOn === null ? "Status: waiting for release"
      : `Released on: ${r.releasedOn}`].join("\n") + "\n";
}
