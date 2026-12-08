import type { PdfDoc } from "../pdf";
import type { BrokerBook } from "../demo/data/adapter";
import type { ClientScope, PortalDocument } from "../broker-portal/scope";
import { sampleDoc } from "../broker-portal/docs";

/**
 * The files behind "Download" on a company's pages. Each is a plain
 * sample page made with the official PDF path (src/pdf), marked
 * SAMPLE and Demo, with the company's own facts. None is a real paper:
 * nothing here is issued by an authority or an insurer.
 */
const SAMPLE = "SAMPLE - fictional";
const NOTE = "Demo: this page stands in for the real document. It is " +
  "not issued by an authority or an insurer.";

/** A policy schedule or certificate of the company. */
export function companyPolicyDoc(d: PortalDocument, sc: ClientScope)
  : PdfDoc {
  const base = sampleDoc(d, sc);
  const first = base.sections[0];
  return { ...base, sections: first === undefined ? base.sections
    : [{ ...first, paragraphs: [`${SAMPLE}. ${NOTE}`,
      ...(first.paragraphs ?? []).slice(1)] }] };
}

/** The trade licence, drawn from the company's own record. */
export function tradeLicenceDoc(book: BrokerBook, companyId: string,
  today: string): PdfDoc {
  const c = book.clients.find((x) => x.id === companyId);
  const kvs: [string, string][] = [["Company", c?.name ?? ""],
    ["Licence number", c?.tradeLicenceNo ?? "Not on record"],
    ["Tax registration number", c?.trn ?? "Not on record"],
    ["Emirate", c?.emirate ?? ""]];
  if (c?.industry !== undefined) kvs.push(["Activity", c.industry]);
  return { kind: "report", label: "Document",
    title: `Trade licence: ${c?.name ?? ""}`, subtitle: SAMPLE,
    reference: `TL-${(c?.tradeLicenceNo ?? companyId).toUpperCase()}`,
    generatedOn: today,
    sections: [{ paragraphs: [`${SAMPLE}. ${NOTE}`], kvs }] };
}

