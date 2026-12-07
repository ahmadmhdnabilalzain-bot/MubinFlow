import { PDF_LABEL } from "../broker-links/text";
import { DownloadPdf, type PdfDoc } from "../pdf";
import { Drawer } from "../ui/Drawer";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import s from "./fleets.module.css";
import { W } from "./words";

/** What a vehicle's SAMPLE certificate says (fictional, labelled Demo). */
export interface CertFacts {
  policyNo: string;
  insurer: string;
  holder: string;
  vehicle: string;
  plate: string;
  start: string;
  end: string;
}

export const certNo = (c: CertFacts): string =>
  `CERT-${c.policyNo}-${c.plate.replace(/\s+/g, "")}`;

/** The file behind "Download": a plain sample page, marked SAMPLE. */
export function certDoc(c: CertFacts, today: string): PdfDoc {
  return { kind: "report", label: PDF_LABEL.certificate,
    title: `Insurance certificate ${certNo(c)}`,
    subtitle: "SAMPLE - fictional", reference: certNo(c),
    generatedOn: today,
    sections: [{ paragraphs: ["SAMPLE - fictional. Demo: this page " +
      "stands in for a certificate. It is not a cover document."],
    kvs: [["Holder", c.holder], ["Insurer", c.insurer],
      ["Policy", c.policyNo], ["Vehicle", `${c.vehicle}, ${c.plate}`],
      ["Valid from", c.start], ["Valid until", c.end]] }] };
}

/** The certificate on screen: view it, or download the sample file. */
export function Certificate(p: { c: CertFacts | null; today: string;
  onClose(): void }) {
  const { lang } = useLocale();
  const c = p.c;
  return (
    <Drawer open={c !== null} onClose={p.onClose}
      title={`${W.certificate} (${W.demoSample})`}>
      {c !== null && (
        <>
          <p className={s.mark} role="note">{W.sampleMark}</p>
          <ul className={s.list} aria-label={W.certificate}>
            {([["Certificate", certNo(c)], ["Holder", c.holder],
              ["Insurer", c.insurer], ["Policy", c.policyNo],
              ["Vehicle", `${c.vehicle}, ${c.plate}`],
              ["Valid from", formatDate(c.start, lang)],
              ["Valid until", formatDate(c.end, lang)]] as const)
              .map(([k, v]) => (
                <li key={k} className={s.line}><span>{k}</span>
                  <span>{v}</span></li>))}
          </ul>
          <DownloadPdf doc={() => certDoc(c, p.today)}
            filename={`${certNo(c)}.sample.pdf`} />
        </>)}
    </Drawer>
  );
}
