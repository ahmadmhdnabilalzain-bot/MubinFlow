import { MessageList } from "./MessageList";
import { messagesOf } from "./model";
import { Missing } from "./Missing";
import { useDemo } from "../demo/state";
import { useClientsBook } from "./live";
import { useWords } from "./words";
import s from "./clients.module.css";
import { Page, Panel } from "./parts";

/** `#/broker/clients/<id>/messages`: every message for one client. */
export function Messages(p: { clientId: string }) {
  const say = useWords();
  const book = useClientsBook();
  const { state } = useDemo();
  const client = book.clients.find((c) => c.id === p.clientId);
  if (client === undefined) return <Missing />;
  const all = messagesOf(book, p.clientId, state.brokerSent);
  return (
    <Page title={`${say("sec.messages")}: ${client.name}`}
      actions={<a className={s.link} href={`#/broker/clients/${client.id}`}>
        {say("detail.back", { name: client.name })}</a>}>
      <p className={s.muted}>{say("msg.demo")}</p>
      <Panel title={say("sec.messages")} count={all.length}>
        {all.length === 0 ? <p className={s.muted}>{say("no.messages")}</p>
          : <MessageList messages={all} />}
      </Panel>
    </Page>
  );
}
