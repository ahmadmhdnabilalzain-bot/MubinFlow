import { fils } from "@payroll/engine";
import { Card, StatusChip } from "../ui/kit";
import { Money } from "../ui/Money";
import { useMaskText } from "../ui/mask";
import { policyBanner, type FaultLabel, type MotorPolicyTerms }
  from "../motorclaims";
import s from "./broker-motorclaims.module.css";

/**
 * The policy rules banner: repair type, excess (and whether it applies
 * given the fault), replacement car and roadside help. Shown to the
 * client and the broker as soon as the policy is linked. The fault is
 * the confirmed fault slip colour, or null until it is confirmed.
 */
export function RulesBanner(p: { terms: MotorPolicyTerms;
  fault: FaultLabel | null }) {
  const b = policyBanner(p.terms, p.fault);
  const mask = useMaskText();
  const applies = { yes: "Excess applies", no: "Excess does not apply",
    "to-confirm": "Excess to be confirmed" }[b.excess.applies];
  return (
    <Card as="section" labelledBy="mc-rules" variant="tinted" tone="info"
      container>
      <h2 id="mc-rules" className={s.h}>What your policy says</h2>
      <div className={s.stack}>
        <p>{b.repair.type === "agency" ? "Agency repair" :
          "The insurer's network garage"}. {b.repair.reason}</p>
        <p className={s.row}>
          <span>Excess <Money value={fils(b.excess.amount)} size="sm" />
          </span>
          <StatusChip tone={b.excess.applies === "yes" ? "attention"
            : "neutral"}>{applies}</StatusChip>
        </p>
        <p className={s.small}>{mask(b.excess.reason)}</p>
        <p>{b.addOns.replacementCar.reason}</p>
        <p>{b.addOns.roadsideHelp.reason}</p>
      </div>
    </Card>
  );
}
