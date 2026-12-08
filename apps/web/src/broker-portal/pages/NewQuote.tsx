import { Card } from "../../ui/kit/Card";
import { PortalPage } from "../parts";
import { useWords } from "../words";
import s from "../portal.module.css";

/**
 * "Get a new quote" for a signed-in client: the same two online quote
 * journeys a new visitor opens (motor, health, home), reached from the app.
 * Each opens prefilled with the client's own details
 * (broker-funnel/Journey.tsx). Words: words.ts `newquote.*`.
 */
const CHOICES = [
  { id: "motor", href: "#/get-quote/motor" },
  { id: "health", href: "#/get-quote/health" },
  { id: "home", href: "#/get-quote/home" },
] as const;

export function NewQuote() {
  const say = useWords();
  return (
    <PortalPage title={say("newquote.title")} lede={say("newquote.lede")}>
      <ul className={`${s.list} ${s.grid} ${s.grid3}`}>
        {CHOICES.map((c) => (
          <li key={c.id}>
            <Card href={c.href} pad="md">
              <div className={s.item}>
                <span className={s.title}>{say(`newquote.${c.id}`)}</span>
                <span className={s.sub}>{say(`newquote.${c.id}.line`)}</span>
              </div>
            </Card>
          </li>))}
      </ul>
      <p className={s.note}>{say("newquote.demo")}</p>
    </PortalPage>);
}
