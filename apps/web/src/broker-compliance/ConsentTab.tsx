import { useState, type FormEvent } from "react";
import { useDemo } from "../demo/state";
import { FilterList, StatusPill } from "../ui/templates";
import b from "../ui/button.module.css";
import { useBrokerBook, answerTime } from "./data";
import { clientLabel } from "./rows";
import {
  PURPOSES, STORED_PURPOSES, type Channel, type PurposeState,
} from "./model";
import { BROKER_NOW } from "./source";
import { snapshotOf } from "./store";
import type { BrokerClient } from "./source";

interface Row {
  c: BrokerClient;
  states: PurposeState[];
}
import { CONSENT_TONE } from "./tones";
import {
  CHANNEL_WORD, PURPOSE_WORD, STATUS_WORD, useWords,
} from "./words";
import s from "./compliance.module.css";

const CHANNELS: readonly Channel[] = ["whatsapp", "sms", "email", "call",
  "in_person", "web_form"];

/** Each client's answer in force for the three purposes. */
export function ConsentTab() {
  const { state } = useDemo();
  const say = useWords();
  const book = useBrokerBook();
  const rows: Row[] = book.clients.map((c) => {
    const snap = snapshotOf(book, state.brokerConsentAdded, c.id);
    return { c, states: PURPOSES.map((p) => snap[p]) };
  });
  return (
    <FilterList<Row> title={say("consent.title")}
      lede={say("consent.lede")} meta={<span>{say("demo")}</span>}
      rows={rows} rowKey={(r) => r.c.id}
      searchText={(r) => r.c.name}
      searchPlaceholder={say("consent.search")}
      actions={<RecordForm />}
      columns={[
        { key: "name", label: say("col.client"), render: (r) => r.c.name },
        ...PURPOSES.map((p) => ({ key: p,
          label: PURPOSE_WORD[p].replace(/^./, (x) => x.toUpperCase()),
          render: (r: Row) => {
            const st = r.states.find((x) => x.purpose === p);
            if (st === undefined) return null;
            return <StatusPill tone={CONSENT_TONE[st.status]}>
              {STATUS_WORD[st.status]}</StatusPill>;
          } })),
      ]}
      empty={say("consent.empty")}
    />
  );
}

/** Records one answer. The seat, the demo's time and the answer go
 * into the broker's own store and the audit trail. */
function RecordForm() {
  const { state, dispatch } = useDemo();
  const say = useWords();
  const book = useBrokerBook();
  const [clientId, setClient] = useState(book.clients[0]?.id ?? "");
  const [purpose, setPurpose] = useState(STORED_PURPOSES[0]!);
  const [granted, setGranted] = useState("given");
  const [channel, setChannel] = useState<Channel>("whatsapp");
  const [note, setNote] = useState("");
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const at = answerTime(BROKER_NOW, state.brokerConsentAdded.length);
    dispatch({ type: "broker-consent-record", clientId, purpose,
      granted: granted === "given", channel, at, who: state.role });
    setNote(say(granted === "given" ? "form.done.given"
      : "form.done.withdrawn", { purpose: PURPOSE_WORD[purpose],
      client: clientLabel(book, clientId) }));
  };
  return (
    <form className={s.form} onSubmit={submit}
      aria-label={say("form.label")}>
      <label>{say("form.client")}
        <select value={clientId} onChange={(e) => setClient(e.target.value)}>
          {book.clients.map((c) => <option key={c.id} value={c.id}>
            {c.name}</option>)}
        </select>
      </label>
      <label>{say("form.purpose")}
        <select value={purpose} onChange={(e) =>
          setPurpose(e.target.value as typeof purpose)}>
          {STORED_PURPOSES.map((p) => <option key={p} value={p}>
            {PURPOSE_WORD[p]}</option>)}
        </select>
      </label>
      <label>{say("form.answer")}
        <select value={granted} onChange={(e) => setGranted(e.target.value)}>
          <option value="given">{say("form.given")}</option>
          <option value="withdrawn">{say("form.withdrawn")}</option>
        </select>
      </label>
      <label>{say("form.takenBy")}
        <select value={channel} onChange={(e) =>
          setChannel(e.target.value as Channel)}>
          {CHANNELS.map((c) => <option key={c} value={c}>
            {CHANNEL_WORD[c]}</option>)}
        </select>
      </label>
      <button type="submit" className={b.btn}>{say("form.button")}</button>
      <p role="status" className={s.note}>{note}</p>
    </form>
  );
}
