import { useId, useRef, useState } from "react";
import { intake } from "./intake";
import { isSheetKind, KIND_TITLE, type DocKind } from "./kinds";
import { ReadingCard } from "./ReadingCard";
import { SamplePanel } from "./SamplePanel";
import { BROKER_TODAY } from "./source";
import type { BrokerReading, CheckCtx } from "./types";
import { W } from "./words";
import b from "../ui/button.module.css";
import s from "./broker-docread.module.css";

/**
 * THE upload panel for a paper the broker asks for. A person drops a
 * file, chooses one or takes a photo (a PDF, JPG, PNG, HEIC or WebP, a
 * zip of papers, or a CSV or XLSX for a census or a vehicle list). The
 * file is shown back, read by the demo reader, and the notes sit beside
 * what was read. Fields the reader could not read are typed over. The
 * panel never blocks: `onRead` is called on every reading and again on
 * every correction, and the page decides what to do with it.
 *
 *   <DocumentUpload kind="registration_card" onRead={...} />
 *
 * Nothing is stored here and nothing leaves the device. The bytes are
 * read in memory and dropped.
 */
export interface DocumentUploadProps {
  kind: DocKind;
  onRead(r: BrokerReading): void;
  /** A reading taken off the panel by the person. */
  onRemove?: ((r: BrokerReading) => void) | undefined;
  /** Known facts to compare with: the form's name, chassis, dates. */
  context?: Omit<CheckCtx, "today"> | undefined;
  /** A heading of the page's own; the paper's title by default. */
  label?: string | undefined;
  /** The visible heading when the page already names the paper (a
   * picker above says which one); the labels keep the paper's title. */
  heading?: string | undefined;
  /** Hide the "Sample documents" link (a page that shows its own). */
  hideSamples?: boolean | undefined;
}

interface Entry { id: number; file: File | null; reading: BrokerReading }

export function DocumentUpload(p: DocumentUploadProps) {
  const id = useId();
  const [entries, setEntries] = useState<Entry[]>([]);
  const [busy, setBusy] = useState(false);
  const [over, setOver] = useState(false);
  const [note, setNote] = useState("");
  const next = useRef(1);
  const pick = useRef<HTMLInputElement>(null);
  const cam = useRef<HTMLInputElement>(null);
  const sheet = isSheetKind(p.kind);

  const ctxFor = (rest: Entry[]): CheckCtx => {
    const others: CheckCtx["others"] = { ...p.context?.others };
    for (const e of rest) if (e.reading.ok) {
      others[e.reading.kind] = e.reading.fields;
    }
    return { ...p.context, today: BROKER_TODAY, others };
  };

  const run = async (files: File[]): Promise<void> => {
    if (files.length === 0) return;
    setBusy(true);
    setNote("");
    try {
      const incoming = await Promise.all(files.map(async (f) => ({
        name: f.name, mime: f.type,
        bytes: new Uint8Array(await f.arrayBuffer()) })));
      const got = await intake(p.kind, incoming, ctxFor(entries));
      const single = files.length === 1 && got.readings.length === 1;
      const made = got.readings.map((reading, i): Entry => ({
        id: next.current++, reading,
        file: single ? files[0]! : files[i] ?? null }));
      setEntries((was) => [...was, ...made]);
      for (const e of made) p.onRead(e.reading);
      if (got.skipped.length > 0) setNote(`${W.skipped} ` +
        got.skipped.join("; "));
    } catch {
      setNote(W.readNone);
    } finally {
      setBusy(false);
    }
  };

  const edited = (e: Entry, r: BrokerReading): void => {
    setEntries((was) => was.map((x) => x.id === e.id ? { ...x,
      reading: r } : x));
    p.onRead(r);
  };
  const removed = (e: Entry): void => {
    setEntries((was) => was.filter((x) => x.id !== e.id));
    p.onRemove?.(e.reading);
  };

  const title = p.label ?? KIND_TITLE[p.kind];
  return (
    <section className={s.drop} data-over={over ? "yes" : "no"}
      aria-labelledby={`${id}-t`}
      onDragOver={(e) => { e.preventDefault(); setOver(true); }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        void run(Array.from(e.dataTransfer.files));
      }}>
      <h2 id={`${id}-t`} className={s.dropTitle}>{p.heading ?? title}</h2>
      <p className={s.muted}>{W.drop}</p>
      <div className={s.row}>
        <button type="button" className={`${b["btn"]} ${b["secondary"]}`}
          disabled={busy} onClick={() => pick.current?.click()}>
          {W.choose}</button>
        {!sheet && (
          <button type="button" disabled={busy}
            className={`${b["btn"]} ${b["quiet"]} ${s.photo}`}
            onClick={() => cam.current?.click()}>
            {W.photo}</button>
        )}
      </div>
      {p.hideSamples !== true && (
        <SamplePanel kind={p.kind} onUse={(f) => void run([f])} />)}
      <input ref={pick} type="file" multiple hidden
        accept={sheet ? W.acceptSheet : W.accept}
        aria-label={`${W.choose}: ${title}`} onChange={(e) => {
          void run(Array.from(e.target.files ?? []));
          e.target.value = "";
        }} />
      <input ref={cam} type="file" accept="image/*" capture="environment"
        hidden aria-label={`${W.photo}: ${title}`} onChange={(e) => {
          void run(Array.from(e.target.files ?? []));
          e.target.value = "";
        }} />
      <p className={s.honest}>{W.demo}</p>
      <p role="status" className={s.muted}>{busy ? W.reading : note}</p>
      {entries.map((e) => (
        <ReadingCard key={e.id} reading={e.reading} file={e.file}
          ctx={ctxFor(entries.filter((x) => x.id !== e.id))}
          onEdit={(r) => edited(e, r)} onRemove={() => removed(e)} />
      ))}
    </section>
  );
}

