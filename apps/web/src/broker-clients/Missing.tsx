import { Page } from "../crm/bits";
import { useWords } from "./words";
import s from "./clients.module.css";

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
