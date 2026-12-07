import { Card } from "../../ui/kit";
import { Button } from "../../ui/Button";
import type { ClaimRequest } from "../../motorclaims";
import {
  clientBlockers, clientSubmit, setRequest, submit, submitBlockers,
  type Stepped,
} from "../flow";
import type { Linked } from "../source";
import type { McCase } from "../state";
import s from "../broker-motorclaims.module.css";
import { W } from "../words";

const ASKS: readonly [ClaimRequest, string][] = [
  ["repair", "Repair my car"], ["paid-already", "I have paid for the repair"],
  ["car-destroyed", "My car is destroyed"]];

/** What the client asks for, and the submit button with what blocks it. */
export function SubmitCard(p: { l: Linked; c: McCase; on: string;
  staff: boolean; onStep(x: Stepped, say: string): void;
  onDone(): void }) {
  const stop = p.staff ? submitBlockers(p.c) : clientBlockers(p.c);
  const go = (): void => {
    p.onStep(p.staff ? submit(p.c, p.l.terms, p.on, p.l.client.name)
      : clientSubmit(p.c, p.on, p.l.client.name), "Claim submitted");
    p.onDone();
  };
  return (
    <Card as="section" labelledBy="mc-submit" container>
      <h2 id="mc-submit" className={s.h}>{W.need}</h2>
      <fieldset className={s.stack}>
        <legend className={s.small}>{W.pickOne}</legend>
        {ASKS.map(([v, label]) => (
          <label key={v} className={s.field}>
            <input type="radio" name="mc-ask" value={v}
              checked={p.c.request === v}
              onChange={() => p.onStep(setRequest(p.c, v),
                "Saved what you need")} />
            <span>{label}</span>
          </label>
        ))}
      </fieldset>
      {stop.length > 0 ? (
        <ul className={s.small}>{stop.map((x) => <li key={x}>{x}</li>)}</ul>
      ) : null}
      <Button variant="primary" disabled={stop.length > 0}
        onClick={go}>{W.submit}</Button>
    </Card>
  );
}
