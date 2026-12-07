import { useState } from "react";
import { ClaimIntake } from "../../broker-motorclaims";
import { Button } from "../../ui/Button";
import { Card } from "../../ui/kit/Card";
import { isLive, type ClientScope } from "../scope";
import { CLAIM_STATUS, useWords } from "../words";
import s from "../portal.module.css";

/**
 * A motor claim started by the client: pick one of their own live
 * motor policies, then the claims form (the same form the handler
 * uses, in its client mode) takes what happened, the sample report and
 * the sample photos. Submitting it makes a motor claim in state
 * `submitted` in the shared store; the client is told the handler
 * checks it today and sees nothing of how it is routed.
 */
export function MotorStart(p: { scope: ClientScope }) {
  const say = useWords();
  const pols = p.scope.policies.filter((x) => x.line === "motor"
    && isLive(x));
  const [polId, setPolId] = useState(pols[0]?.id ?? "");
  const [done, setDone] = useState<string | null>(null);
  const pol = pols.find((x) => x.id === polId);
  if (pol === undefined) {
    return <Card informational pad="md"><p className={s.note}>
      {say("claims.needMotor")}</p></Card>;
  }
  if (done !== null) {
    return (
      <Card container pad="md">
        <div className={s.stack}>
          <p role="status" className={s.title}>
            {CLAIM_STATUS.submitted.tell}</p>
          <p className={s.note}>{say("claims.motorDone", { no: done })}</p>
          <Button variant="secondary" onClick={() => setDone(null)}>
            {say("claims.another")}</Button>
        </div>
      </Card>);
  }
  const car = pol.vehicles[0];
  return (
    <div className={s.stack}>
      <label className={s.field}>{say("claims.motorPolicy")}
        <select value={polId} onChange={(e) => setPolId(e.target.value)}>
          {pols.map((x) => <option key={x.id} value={x.id}>
            {x.vehicles[0]?.label ?? x.planName}, {x.policyNo}</option>)}
        </select></label>
      {car !== undefined && <p className={s.sub}>{car.label}, {car.plate}</p>}
      <p className={s.note}>{say("claims.motorDemo")}</p>
      <ClaimIntake key={pol.id} policyId={pol.id} staff={false}
        onSubmitted={setDone} />
    </div>
  );
}
