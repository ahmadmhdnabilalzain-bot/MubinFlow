import { Drawer } from "../ui/Drawer";
import { Money } from "../ui/Money";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { fleetSteps, type FleetStepKey } from "./endorse";
import s from "./fleets.module.css";
import type { FleetEndorsement } from "./state";
import { W } from "./words";

const STEP_WORD: Record<FleetStepKey, string> = {
  annual: "Annual premium for the vehicle",
  discount: "Multi-car discount taken off",
  net: "Annual premium after the discount",
  "left": "Days left in the policy year", term: "Days in the policy year",
  prorata: "Pro-rata premium (annual x days left / days in the year)",
  vat: "VAT", total: "Total" };

/** "Why this figure": every step of the pro-rata working, in words. */
export function Why(p: { e: FleetEndorsement | null; onClose(): void }) {
  const { lang } = useLocale();
  const e = p.e;
  return (
    <Drawer open={e !== null} onClose={p.onClose} title={W.why}
      {...(e === null ? {} : { lede: `${e.vehicle.plate}, from ` +
        formatDate(e.effectiveOn, lang) })}>
      {e !== null && (
        <>
          <ul className={s.list} aria-label={W.why}>
            {fleetSteps(e).map((x) => (
              <li key={x.key} className={s.line}>
                <span>{STEP_WORD[x.key]}{x.how !== undefined
                  ? ` (${x.how})` : ""}</span>
                {x.fils !== undefined
                  ? <Money value={x.fils} size={x.key === "total"
                    ? "md" : "sm"} />
                  : <span>{x.days}</span>}
              </li>))}
          </ul>
          {e.kind === "remove" && <p className={s.note}>{W.creditNote}</p>}
          <p className={s.note}>{W.roundNote}</p>
        </>)}
    </Drawer>
  );
}
