import { useState } from "react";
import { useLocale } from "../i18n/LocaleProvider";
import b from "../ui/button.module.css";
import { Card } from "../ui/kit";
import { Empty, PageFoot, PageHead } from "../ui/templates";
import tpl from "../ui/templates/templates.module.css";
import { useToast } from "../ui/Toast";
import { claimHref, DESK_HOME, when } from "./format";
import { inboxView, seededInbox, type InboxItem } from "./inbox";
import { isOpen } from "./stage";
import s from "./desk.module.css";
import { useDesk, type Desk } from "./useDesk";
import { useSay } from "./words";

/**
 * `#/broker-claimdesk/inbox`: the shared claims@ inbox (simulated).
 * Each reply is matched to its claim by reference and shown on that
 * claim's timeline; a reply with no match waits here in "to file" until
 * a person files it on a claim.
 */
export function Inbox() {
  const d = useDesk();
  const say = useSay();
  const { lang } = useLocale();
  const filed = Object.fromEntries(Object.entries(d.story.bcdFiled)
    .map(([k, v]) => [k, v.claimId]));
  const view = inboxView(seededInbox(d.book), d.book.claims, filed);
  const refOf = (id: string): string => d.book.claims
    .find((c) => c.id === id)?.claimNo ?? id;
  return (
    <div className={tpl.page}>
      <PageHead title={say("inbox.title")}
        lede={`${say("inbox.lede")} ${say("demo")}`}
        back={{ label: say("claim.back"), href: DESK_HOME }} />
      <section className={s.block} aria-label={say("inbox.toFile")}>
        <h2>{say("inbox.toFile")} ({view.toFile.length})</h2>
        {view.toFile.length === 0
          ? <Empty title={say("inbox.noToFile")}
            why={say("inbox.noToFileWhy")} compact />
          : <ul className={s.list}>
            {view.toFile.map((m) => <ToFile key={m.id} m={m} d={d} />)}
          </ul>}
      </section>
      <section className={s.block} aria-label={say("inbox.matched")}>
        <h2>{say("inbox.matched")} ({view.matched.length})</h2>
        {view.matched.length === 0
          ? <Empty title={say("inbox.noMatched")} compact />
          : <ul className={s.list}>
            {view.matched.map((m) => (
              <li key={m.item.id}>
                <Card as="div" container>
                  <div className={s.item}>
                    <strong>{m.item.subject}</strong>
                    <small>{say("inbox.from", { name: m.item.fromName })}
                      {" · "}{when(m.item.receivedAt, lang)}</small>
                    <span>{m.item.body}</span>
                    <span className={s.row}>
                      <span>{say(m.how === "filed" ? "inbox.by.filed"
                        : "inbox.by.reference")}: {refOf(m.claimId)}</span>
                      <a href={claimHref(m.claimId)}>
                        {say("inbox.open")}</a>
                      {m.how === "filed" && !d.readOnly && (
                        <button type="button"
                          className={`${b.btn} ${b.secondary}`}
                          onClick={() => d.dispatch({
                            type: "broker-claimdesk-unfile",
                            messageId: m.item.id })}>
                          {say("inbox.unfile")}</button>)}
                    </span>
                  </div>
                </Card>
              </li>))}
          </ul>}
      </section>
      <PageFoot />
    </div>
  );
}

/** One reply that could not be matched, with the choice of claim. */
function ToFile(p: { m: InboxItem; d: Desk }) {
  const say = useSay();
  const { lang } = useLocale();
  const toast = useToast();
  const [pick, setPick] = useState("");
  const open = p.d.book.claims.filter(isOpen).sort((a, b) =>
    Number(b.insurerId === sameInsurer(p.d, p.m)) -
    Number(a.insurerId === sameInsurer(p.d, p.m))
    || a.claimNo.localeCompare(b.claimNo));
  const file = (): void => {
    const claim = open.find((c) => c.id === pick);
    if (claim === undefined) return;
    p.d.dispatch({ type: "broker-claimdesk-file", messageId: p.m.id,
      filed: { ...p.d.stamp(), claimId: claim.id } });
    toast.show(say("inbox.toast", { claim: claim.claimNo }), () =>
      p.d.dispatch({ type: "broker-claimdesk-unfile",
        messageId: p.m.id }));
  };
  return (
    <li>
      <Card as="div" container>
        <div className={s.item}>
          <strong>{p.m.subject}</strong>
          <small>{say("inbox.from", { name: p.m.fromName })}{" · "}
            {when(p.m.receivedAt, lang)}</small>
          <span>{p.m.body}</span>
          {!p.d.readOnly && (
            <span className={s.row}>
              <select className={s.pick} value={pick}
                aria-label={say("inbox.file")}
                onChange={(e) => setPick(e.target.value)}>
                <option value="">{say("inbox.pick")}</option>
                {open.map((c) => (
                  <option key={c.id} value={c.id}>{c.claimNo}</option>))}
              </select>
              <button type="button" className={`${b.btn} ${b.secondary}`}
                disabled={pick === ""} onClick={file}>
                {say("inbox.fileBtn")}</button>
            </span>)}
        </div>
      </Card>
    </li>
  );
}

/** The insurer whose address sent the reply, for the order of choices. */
function sameInsurer(d: Desk, m: InboxItem): string | undefined {
  return d.book.insurers.find((i) => i.claimsContact.email === m.from)?.id;
}
