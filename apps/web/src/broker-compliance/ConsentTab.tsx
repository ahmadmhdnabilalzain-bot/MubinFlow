import { useState, type FormEvent } from "react";
import { useDemo } from "../demo/state";
import { FilterList, StatusPill } from "../ui/templates";
import b from "../ui/button.module.css";
import { useBrokerBook, answerTime } from "./data";
import { allNotes, clientLabel } from "./rows";
import {
  consentFor, PURPOSES, type Channel, type PurposeState,
} from "./model";
import type { BrokerClient } from "@payroll/demo-data/broker/types";

interface Row {
  c: BrokerClient;
  states: PurposeState[];
}
import { CONSENT_TONE } from "./tones";
import {
  CHANNEL_WORD, CONSENT_LEDE, DEMO_LINE, PURPOSE_WORD, RECORD_BUTTON,
  STATUS_WORD,
} from "./words";
import s from "./compliance.module.css";

const CHANNELS: readonly Channel[] = ["whatsapp", "sms", "email", "call",
  "in_person", "web_form"];

/** Each client's answer in force for the three purposes. */
export function ConsentTab() {
  const { state } = useDemo();
  const book = useBrokerBook();
  const notes = allNotes(book, state.brokerConsentAdded);
  const rows: Row[] = book.clients.map((c) => ({ c,
    states: consentFor(notes, c.id) }));
  return (
    <FilterList<Row> title="Consent" lede={CONSENT_LEDE}
      meta={<span>{DEMO_LINE}</span>}
      rows={rows} rowKey={(r) => r.c.id}
      searchText={(r) => r.c.name}
      searchPlaceholder="Search clients"
      actions={<RecordForm />}
      columns={[
        { key: "name", label: "Client", render: (r) => r.c.name },
        ...PURPOSES.map((p) => ({ key: p,
          label: PURPOSE_WORD[p].replace(/^./, (x) => x.toUpperCase()),
          render: (r: Row) => {
            const st = r.states.find((x) => x.purpose === p);
            if (st === undefined) return null;
            return <StatusPill tone={CONSENT_TONE[st.status]}>
              {STATUS_WORD[st.status]}</StatusPill>;
          } })),
      ]}
      empty="No clients on file."
    />
  );
}

/** Records one answer. The seat, the demo's time and the answer go
 * into the broker's own store and the audit trail. */
function RecordForm() {
  const { state, dispatch } = useDemo();
  const book = useBrokerBook();
  const [clientId, setClient] = useState(book.clients[0]?.id ?? "");
  const [purpose, setPurpose] = useState(PURPOSES[0]!);
  const [granted, setGranted] = useState("given");
  const [channel, setChannel] = useState<Channel>("whatsapp");
  const [note, setNote] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const at = answerTime(book.today, state.brokerConsentAdded.length);
    dispatch({ type: "broker-consent-record", clientId, purpose,
      granted: granted === "given", channel, at, who: state.role });
    setNote(`Recorded: ${PURPOSE_WORD[purpose]} ${granted} for ` +
      `${clientLabel(book, clientId)}.`);
  };
  return (
    <form className={s.form} onSubmit={submit}
      aria-label="Record a consent answer">
      <label>Client
        <select value={clientId} onChange={(e) => setClient(e.target.value)}>
          {book.clients.map((c) => <option key={c.id} value={c.id}>
            {c.name}</option>)}
        </select>
      </label>
      <label>Purpose
        <select value={purpose} onChange={(e) =>
          setPurpose(e.target.value as typeof purpose)}>
          {PURPOSES.map((p) => <option key={p} value={p}>
            {PURPOSE_WORD[p]}</option>)}
        </select>
      </label>
      <label>Answer
        <select value={granted} onChange={(e) => setGranted(e.target.value)}>
          <option value="given">Given</option>
          <option value="withdrawn">Withdrawn</option>
        </select>
      </label>
      <label>Taken by
        <select value={channel} onChange={(e) =>
          setChannel(e.target.value as Channel)}>
          {CHANNELS.map((c) => <option key={c} value={c}>
            {CHANNEL_WORD[c]}</option>)}
        </select>
      </label>
      <button type="submit" className={b.btn}>{RECORD_BUTTON}</button>
      <p role="status" className={s.note}>{note}</p>
    </form>
  );
}
