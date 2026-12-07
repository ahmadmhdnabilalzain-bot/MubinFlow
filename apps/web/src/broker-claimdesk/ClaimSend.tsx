import b from "../ui/button.module.css";
import { useLocale } from "../i18n/LocaleProvider";
import { useToast } from "../ui/Toast";
import { when } from "./format";
import { sentStatusOf } from "./sent";
import {
  attachmentsFor, missingOf, notificationFor, recipientOf,
} from "./dispatch";
import type { DeskRow } from "./rows";
import s from "./desk.module.css";
import type { Desk } from "./useDesk";
import { useSay } from "./words";
import { tenantConfig } from "../tenant/tenant";

/** The notification to the claims desk, from its template, with the
 * papers that go with it. One press sends it (simulated) and can be
 * taken back. A claim the insurer already knows about shows its record. */
export function ClaimSend(p: { row: DeskRow; d: Desk }) {
  const say = useSay();
  const { lang } = useLocale();
  const toast = useToast();
  const { claim: c, policy, insurer } = p.row;
  const { book } = p.d;
  const client = book.clients.find((x) => x.id === c.clientId)!;
  const att = attachmentsFor(c, book.documents);
  const note = notificationFor(book, c, policy, client, insurer,
    tenantConfig().identity.name, att);
  const sent = p.d.story.bcdDispatches[c.id];
  const missing = missingOf(att);
  const may = p.row.stage.step === "send" && sent === undefined
    && !p.d.readOnly;
  const send = (): void => {
    p.d.dispatch({ type: "broker-claimdesk-dispatch", dispatch: {
      ...p.d.stamp(), claimId: c.id, to: recipientOf(book, c, insurer).name,
      subject: note.subject,
      attached: att.filter((a) => a.source !== "missing")
        .map((a) => a.label), missing: missing.map((a) => a.label) },
    status: sentStatusOf(c.kind) });
    toast.show(say("toast.sent", { to: recipientOf(book, c, insurer).name }),
      () => p.d.dispatch({ type: "broker-claimdesk-undispatch",
        claimId: c.id }));
  };
  return (
    <section className={s.block} id="desk-form-send">
      <p className={s.demo}>{say("demo")}</p>
      <h2>{say("send.title")}</h2>
      <dl className={s.dl}>
        <dt>{say("send.to")}</dt>
        <dd>{note.to.name}, {note.to.email}</dd>
        {note.cc !== undefined && (<>
          <dt>{say("send.cc")}</dt><dd>{note.cc}</dd></>)}
        <dt>{say("send.subject")}</dt><dd>{note.subject}</dd>
        <dt>{say("send.attached")}</dt>
        <dd><ul className={s.list}>
          {att.map((a) => (
            <li key={a.id}>{a.label}{" "}
              <small>{a.source === "missing" ? say("send.missing")
                : say(a.source === "on-file" ? "send.on-file"
                  : "send.intake")}</small></li>))}
        </ul></dd>
      </dl>
      <pre className={s.mail}>{note.body}</pre>
      {missing.length > 0 && (
        <p>{missing.length === 1 ? say("send.missingNote.one")
          : say("send.missingNote", { n: missing.length })}</p>)}
      {sent !== undefined && (
        <p role="status">{say("send.sent", { to: sent.to,
          at: when(sent.at, lang) })}</p>)}
      {may && (
        <div className={s.row}>
          <button type="button" className={`${b.btn} ${b.primary}`}
            onClick={send}>{missing.length === 0 ? say("btn.send")
            : say("btn.sendMissing", { n: missing.length })}</button>
        </div>)}
    </section>
  );
}
