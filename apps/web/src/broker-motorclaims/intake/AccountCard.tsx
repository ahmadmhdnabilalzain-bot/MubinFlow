import { useState } from "react";
import { Card } from "../../ui/kit";
import { Button } from "../../ui/Button";
import { accountErrors, setAccount, type Stepped } from "../flow";
import type { McCase } from "../state";
import s from "../broker-motorclaims.module.css";
import { W } from "../words";

/**
 * What happened, in the client's words: what, the date and the place.
 * The client fills it in the app; the handler reads it on the claim.
 */
export function AccountCard(p: { c: McCase; staff: boolean; today: string;
  onStep(x: Stepped, say: string): void }) {
  const { c } = p;
  const [what, setWhat] = useState(c.account?.what ?? "");
  const [on, setOn] = useState(c.account?.on ?? p.today);
  const [place, setPlace] = useState(c.account?.place ?? "");
  const [err, setErr] = useState("");
  if (p.staff) {
    return c.account === undefined ? null : (
      <Card as="section" labelledBy="mc-account" container>
        <h2 id="mc-account" className={s.h}>{W.saysClient}</h2>
        <p>{c.account.what}</p>
        <p className={s.small}>{c.account.on}, {c.account.place}</p>
      </Card>);
  }
  const save = (): void => {
    const bad = accountErrors({ what, on, place }, p.today);
    if (bad.length > 0) { setErr(bad.join(". ") + "."); return; }
    setErr("");
    p.onStep(setAccount(c, { what, on, place }, p.today), W.accountSaved);
  };
  return (
    <Card as="section" labelledBy="mc-account" container>
      <h2 id="mc-account" className={s.h}>{W.clientAccount}</h2>
      <div className={s.stack}>
        <label className={s.field}>{W.clientWhat}
          <textarea rows={3} value={what}
            onChange={(e) => setWhat(e.target.value)} /></label>
        <label className={s.field}>{W.clientOn}
          <input type="date" value={on} max={p.today}
            onChange={(e) => setOn(e.target.value)} /></label>
        <label className={s.field}>{W.clientPlace}
          <input type="text" value={place}
            onChange={(e) => setPlace(e.target.value)} /></label>
        {err !== "" && <p role="alert" className={s.small}>{err}</p>}
        <Button variant="secondary" onClick={save}>{W.saveAccount}</Button>
        {c.account !== undefined && <p role="status"
          className={s.small}>{W.accountSaved}</p>}
      </div>
    </Card>
  );
}
