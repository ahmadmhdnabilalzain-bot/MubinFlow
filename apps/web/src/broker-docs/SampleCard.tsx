import type { SampleField, ScanKind } from "./sample";
import { SAMPLE_NOTE } from "./words";
import s from "./broker-docs.module.css";

/**
 * A plain drawing of a sample paper: a box, a title, one line per field
 * and "SAMPLE - fictional" across it. It copies no official card's
 * artwork, emblem or layout.
 */
export function SampleCard(p: { kind: ScanKind; title: string;
  fields: readonly SampleField[]; values: Readonly<Record<string,
  string>> }) {
  return (
    <figure className={s.sample} data-testid="sample-card"
      data-kind={p.kind}>
      <figcaption className={s.sampleTitle}>{p.title}</figcaption>
      <dl className={s.sampleLines}>
        {p.fields.map((f) => (
          <div key={f.key}><dt>{f.label}</dt>
            <dd>{p.values[f.key] ?? ""}</dd></div>
        ))}
      </dl>
      <span className={s.sampleMark} aria-hidden="true">{SAMPLE_NOTE}
      </span>
    </figure>
  );
}
