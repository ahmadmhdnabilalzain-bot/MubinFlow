import type { Fils } from "@payroll/engine";
import type { PdfDoc } from "../../pdf";
import {
  checklist, eligibility, type ClaimDocs, type MotorPolicyTerms,
} from "../../motorclaims";
import type { MotorCase } from "./case";

/**
 * The claim packet for the insurer's claims desk (scenario B): one PDF
 * built from the same rows the screen shows. Marked SAMPLE; the desk
 * and the file go nowhere (the demo says so on screen and in the file).
 * Money is carried as fils so "Hide amounts" masks it in the file.
 */
export function packetDoc(k: MotorCase, docs: ClaimDocs,
  agreement: boolean, ref: string, sentOn: string): PdfDoc {
  const t: MotorPolicyTerms = k.terms;
  const elig = eligibility(t, agreement);
  return {
    kind: "list",
    title: "Cash reimbursement claim packet",
    subtitle: "SAMPLE - fictional. Demo: not sent to any insurer.",
    reference: ref,
    meta: [
      ["Tracking reference", ref],
      ["Claims desk", k.claimsDesk],
      ["Sent on", sentOn],
    ],
    sections: [
      { heading: "The claim", kvs: [
        ["Claim", k.claimNo],
        ["Client", k.client.name],
                ["Policy", k.policyNo],
        ["Insurer", k.insurerName],
        ["Vehicle", k.vehicle === null ? "Not on file"
          : `${k.vehicle.make} ${k.vehicle.model} ${k.vehicle.plate}`],
        ["Loss date", k.lossDate ?? "Not recorded"],
        ...(k.claimed === null ? [] : [["Claimed",
          { fils: k.claimed }] as [string, { fils: Fils }]]),
        ["Excess", { fils: t.excess }],
      ] },
      { heading: "Cash settlement", paragraphs: [elig.reason] },
      { heading: "Documents in this packet", table: {
        columns: ["Document", "Status"],
        rows: checklist(docs).map((i) =>
          [i.label, i.present ? "Included" : "Missing"]),
      } },
    ],
    signers: [],
  };
}
