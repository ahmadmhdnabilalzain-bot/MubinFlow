import { Drawer } from "../ui/Drawer";
import { Money } from "../ui/Money";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { stepsOf } from "./endorse";
import s from "./group-medical.module.css";
import type { GmEndorsement, GmFigures } from "./state";
import { say } from "./words";

/**
 * "Why this figure" for an endorsement: every step of the pro-rata
 * working, line by line. Amounts go through Money, so Hide amounts
 * masks them here too.
 */
export function Why(p: {
  e: (GmFigures & Pick<GmEndorsement, "kind" | "subjectName" |
    "effectiveOn"> & { band?: string; pricedOn?: string }) | null;
  onClose(): void;
}) {
  const { lang } = useLocale();
  const e = p.e;
  return (
    <Drawer open={e !== null} onClose={p.onClose} title={say("why.title")}
      {...(e === null ? {} : { lede: say("why.lede", { name: e.subjectName,
        date: formatDate(e.effectiveOn, lang) }) })}>
      {e !== null && (
        <>
          <ul className={s.list} aria-label={say("why.title")}>
            {stepsOf(e).map((x) => (
              <li key={x.key} className={s.line}>
                <span>{say(`step.${x.key}`)}{x.how !== undefined
                  ? ` (${x.how})` : ""}</span>
                {x.fils !== undefined
                  ? <Money value={x.fils} size={x.key === "total"
                    ? "md" : "sm"} />
                  : <span>{x.days}</span>}
              </li>))}
          </ul>
          {e.band !== undefined && e.pricedOn !== undefined && (
            <p className={s.note}>{say("why.band", { band: e.band,
              date: formatDate(e.pricedOn, lang) })}</p>)}
          {e.kind === "deletion" && <p className={s.note}>
            {say("step.credit")}</p>}
          <p className={s.note}>{say("step.round")}</p>
        </>)}
    </Drawer>
  );
}
