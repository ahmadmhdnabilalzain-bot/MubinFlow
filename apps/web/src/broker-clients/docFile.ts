import type { PdfDoc } from "../pdf";
import { dayWords, docKindWord, plainTitle } from "../broker-links/text";
import type { ClientDocument } from "./source";

/**
 * The file behind "Open" and "Download" on a client's document page: a
 * plain sample page marked SAMPLE, with the document's own facts. It is
 * not the real paper; the demo draws no real card.
 */
export function clientDocFile(d: ClientDocument): PdfDoc {
  const kvs: [string, string][] = [["Kind", docKindWord(d.kind)],
    ["Uploaded on", dayWords(d.uploadedOn)]];
  if (d.issuedOn !== undefined) kvs.push(["Issued on", dayWords(d.issuedOn)]);
  if (d.expiresOn !== undefined) {
    kvs.push(["Expires on", dayWords(d.expiresOn)]);
  }
  return { kind: "report", label: "Document", title: plainTitle(d.title),
    subtitle: "SAMPLE - fictional",
    sections: [{ paragraphs: ["SAMPLE - fictional. This page stands in " +
      "for the real document in the demo."], kvs }] };
}
