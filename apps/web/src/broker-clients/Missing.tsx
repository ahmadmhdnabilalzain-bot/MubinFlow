import { useWords } from "./words";
import s from "./clients.module.css";
import { Page } from "./parts";

/** A reference that names no client: a plain page with the way back. */
export function Missing() {
  const say = useWords();
  return (
    <Page title={say("notfound.title")}>
      <p className={s.muted}>{say("notfound.body")}</p>
      <a className={s.link} href="#/broker/clients">{say("back")}</a>
    </Page>
  );
}

/** A client in another salesperson's book: a plain refusal, no data. */
export function Refused(p: { text: string }) {
  const say = useWords();
  return (
    <Page title={say("refused.title")}>
      <p className={s.muted} role="status" data-testid="book-refusal">
        {p.text}</p>
      <a className={s.link} href="#/broker/clients">{say("back")}</a>
    </Page>
  );
}
