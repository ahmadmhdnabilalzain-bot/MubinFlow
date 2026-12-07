import type { PdfDoc } from "../pdf/types";
import type { ClientScope, PortalDocument } from "./scope";

/**
 * The file behind "Download": a plain sample page, marked SAMPLE, made
 * with the pdf module. It carries the document's own title and the
 * policy it belongs to; it never carries a premium split, commission or
 * anything about staff.
 */
export function sampleDoc(d: PortalDocument, sc: ClientScope): PdfDoc {
  const pol = sc.policies.find((x) => x.id === d.policyId);
  return {
    kind: "report", title: d.title, subtitle: "SAMPLE - fictional",
    reference: d.fileName.replace(/\.sample\.pdf$/, "").toUpperCase(),
    generatedOn: sc.today,
    sections: [{ paragraphs: [
      "SAMPLE - fictional. This page stands in for the real document in "
      + "the demo.",
      ...(pol ? [`Policy ${pol.policyNo}, ${pol.insurerName}.`] : [])],
    kvs: [["Holder", sc.headName], ...(d.issuedOn
      ? [["Issued", d.issuedOn] as [string, string]] : []),
    ...(d.expiresOn ? [["Valid until", d.expiresOn] as [string, string]]
      : [])] }],
  };
}
