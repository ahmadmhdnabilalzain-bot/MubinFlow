import { useState } from "react";
import { useDemo } from "../demo/state";
import { personFor } from "../demo/time-off";
import { viewerOf } from "../desk/ctx";
import { Card } from "../ui/kit";
import b from "../ui/button.module.css";
import { DocumentUpload } from "./DocumentUpload";
import { plusDays, words } from "./dates";
import { KIND_TITLE, type DocKind } from "./kinds";
import { Notes } from "./Notes";
import { BROKER_TODAY } from "./source";
import { readingsOf, type SavedReading } from "./state";
import type { BrokerReading, CheckCtx } from "./types";
import { W } from "./words";
import s from "./broker-docread.module.css";

const keyOf = (r: BrokerReading): string => `${r.kind}|${r.fileName}`;

/**
 * Upload papers to ONE client's file: choose the paper, drop or
 * photograph it, see the notes, save. Saving is never blocked by a
 * note. A note that says "worth checking" raises a task for the
 * handler. Used by the client app's Documents page, Client 360 and the
 * motor claim intake.
 */
export function FileDocuments(p: { clientId: string | null;
  kinds: readonly DocKind[]; purpose?: CheckCtx["purpose"];
  context?: Omit<CheckCtx, "today"> }) {
  const { state, data, dispatch } = useDemo();
  const [kind, setKind] = useState<DocKind>(p.kinds[0]!);
  const [round, setRound] = useState(0);
  const [pending, setPending] = useState<Record<string, BrokerReading>>({});
  const [said, setSaid] = useState("");
  const me = viewerOf(data, state).me;
  const list = Object.values(pending);

  const save = (): void => {
    for (const r of list) {
      dispatch({ type: "broker-docread-save", reading: { kind: r.kind,
        subject: p.clientId, fileName: r.fileName, fields: r.fields,
        notes: r.notes, confidence: r.confidence, role: state.role,
        on: BROKER_TODAY } });
      const checks = r.notes.filter((n) => n.severity === "check");
      if (checks.length > 0) dispatch({ type: "task-assign", draft: {
        title: `${W.taskFor}: ${KIND_TITLE[r.kind]}`,
        assigneeId: personFor(data, "employee"), assignerId: me,
        dueDate: plusDays(BROKER_TODAY, 2), linkedTo: null, createdBy: me,
        createdOn: BROKER_TODAY, note: checks.map((n) => n.text)
          .join(" ") } });
    }
    setSaid(W.saved + (list.some((r) => r.notes.some((n) =>
      n.severity === "check")) ? ` ${W.open}` : ""));
    setPending({});
    setRound(round + 1);
  };

  const saved = readingsOf(state, p.clientId);
  return (
    <div className={s.wrap}>
      {p.kinds.length > 1 && (
        <label className={s.field}>{W.kindLabel}
          <select className={s.select} value={kind} onChange={(e) => {
            setKind(e.target.value as DocKind);
          }}>
            {p.kinds.map((k) => <option key={k} value={k}>
              {KIND_TITLE[k]}</option>)}
          </select>
        </label>
      )}
      <DocumentUpload key={round} kind={kind}
        {...(p.kinds.length > 1 ? { heading: W.dropHeading } : {})}
        context={{ ...(p.purpose === undefined ? {} : { purpose: p.purpose }),
          ...p.context }}
        onRead={(r) => setPending((was) => ({ ...was, [keyOf(r)]: r }))}
        onRemove={(r) => setPending((was) => {
          const { [keyOf(r)]: _gone, ...rest } = was;
          return rest;
        })} />
      <div className={s.row}>
        <button type="button" className={`${b["btn"]} ${b["primary"]}`}
          disabled={list.length === 0} onClick={save}>{W.save}</button>
        <span role="status" className={s.muted}>{said}</span>
      </div>
      <SavedList items={saved} />
    </div>
  );
}

/** The papers already on a file, each with the notes it carries. */
export function SavedList(p: { items: readonly SavedReading[];
  title?: string }) {
  if (p.items.length === 0) return null;
  return (
    <Card className={s.reading}>
      <h3 className={s.title}>{p.title ?? W.savedTitle}</h3>
      <ul className={s.list}>
        {p.items.map((r) => (
          <li key={r.id} className={s.item}>
            <strong>{KIND_TITLE[r.kind]}</strong>
            <small>{r.fileName}, {words(r.on)}</small>
            <Notes notes={r.notes} quiet />
          </li>
        ))}
      </ul>
    </Card>
  );
}
