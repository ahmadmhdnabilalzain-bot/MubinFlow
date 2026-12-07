import { whenWords } from "../broker-links/text";
import { Card } from "../ui/kit";
import { claimMessages, STATE_WORD, type BrokerBook, type Claim,
  type MotorClaimState } from "./source";
import { W } from "./words";
import s from "./broker-motorclaims.module.css";

/**
 * A data-set claim's steps so far, each with its time and who took it,
 * and the insurer replies matched to it by reference (simulated).
 */
export function History(p: { book: BrokerBook; claim: Claim }) {
  const replies = claimMessages(p.book, p.claim.id);
  return (
    <Card as="section" labelledBy="mc-hist" container>
      <h2 id="mc-hist" className={s.h}>{W.history}</h2>
      <p className={s.demo}>{W.demoHistory}</p>
      <ul className={s.stack}>
        {p.claim.history.map((h) => (
          <li key={`${h.status}${h.at}`} className={s.msg}>
            <strong>{STATE_WORD[h.status as MotorClaimState]},
              {" "}{whenWords(h.at)}</strong>
            <span>{h.note}</span>
          </li>
        ))}
        {replies.map((m) => (
          <li key={m.id} className={s.msg}>
            <strong>{m.subject}, {whenWords(m.at)}</strong>
            <span>{m.body}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}
