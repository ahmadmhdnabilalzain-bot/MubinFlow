import b from "../ui/button.module.css";
import { download } from "./download";
import type { DocKind } from "./kinds";
import {
  sampleCsv, samplePdf, SAMPLE_PAPERS, SAMPLE_SHEETS,
} from "./samples";
import { SAMPLE_LABEL, W } from "./words";
import s from "./broker-docread.module.css";

const btn = `${b["btn"]} ${b["secondary"]}`;

/** One sample as a file the reader can take (a PDF, or a CSV). */
export interface SampleFile { label: string; file: File }

/** The samples that suit one kind of paper, as files to hand over. */
export function samplesOf(kind: DocKind): SampleFile[] {
  const papers = SAMPLE_PAPERS.filter((d) => d.kind === kind).map((d) => ({
    label: SAMPLE_LABEL[d.id] ?? `Sample: ${d.title}`,
    file: new File([samplePdf(d) as unknown as BlobPart], `${d.id}.pdf`,
      { type: "application/pdf" }) }));
  const sheets = SAMPLE_SHEETS.filter((d) => d.kind === kind).map((d) => ({
    label: SAMPLE_LABEL[d.id] ?? `Sample: ${d.title}`,
    file: new File([sampleCsv(d) as unknown as BlobPart], `${d.id}.csv`,
      { type: "text/csv" }) }));
  return [...papers, ...sheets];
}

/**
 * "Sample documents to try", right under an upload: the SAMPLE papers
 * of this kind, each to use at once or to download. It stays on the
 * page, so a visitor with no account never leaves the journey for the
 * staff sign-in. Everything is made in the browser from fictional data.
 */
export function SamplePanel(p: { kind: DocKind;
  onUse(file: File): void }) {
  const papers = SAMPLE_PAPERS.filter((d) => d.kind === p.kind);
  const sheets = SAMPLE_SHEETS.filter((d) => d.kind === p.kind);
  const files = samplesOf(p.kind);
  if (files.length === 0) return null;
  const save = (i: number): void => {
    const paper = papers[i];
    const sheet = sheets[i - papers.length];
    if (paper !== undefined) {
      download(`${paper.id}.pdf`, samplePdf(paper), "application/pdf");
    } else if (sheet !== undefined) {
      download(`${sheet.id}.csv`, sampleCsv(sheet), "text/csv");
    }
  };
  return (
    <section className={s.samples} aria-label={W.samplesLink}
      data-testid="sample-panel">
      <h3 className={s.samplesTitle}>{W.samplesLink}</h3>
      <p className={s.honest}>{W.panelDemo}</p>
      <ul className={s.list}>
        {files.map((x, i) => (
          <li key={x.file.name} className={s.sampleRow}>
            <span>{x.label}</span>
            <span className={s.sampleBtns}>
              <button type="button" className={btn}
                aria-label={`${W.useSample}: ${x.label}`}
                onClick={() => p.onUse(x.file)}>{W.useSample}</button>
              <button type="button" className={btn}
                aria-label={`${W.downloadSample}: ${x.label}`}
                onClick={() => save(i)}>{W.downloadSample}</button>
            </span>
          </li>))}
      </ul>
    </section>);
}
