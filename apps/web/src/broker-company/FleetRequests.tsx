import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { useDemo } from "../demo/state";
import { StatusPill } from "../ui/templates";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import s from "./company.module.css";
import { say } from "./words";

/**
 * The staff fleet page's list of changes the company asked for in the
 * client app ("Requested by the company"): add or remove a vehicle.
 * The handler takes one up here; the insurer step and the pro-rata
 * charge are the fleet endorsement's own job.
 */
export function FleetRequests(p: { companyIds: readonly string[] }) {
  const { state, dispatch } = useDemo();
  const { lang } = useLocale();
  const mine = state.bkCoFleet.filter((x) =>
    p.companyIds.includes(x.companyId));
  if (mine.length === 0) return null;
  return (
    <section aria-labelledby="fl-asked" className={s["stack"]}
      data-testid="company-fleet-requests">
      <h2 id="fl-asked" className={s["name"]}>{say("asked")}</h2>
      <ul className={s["list"]}>
        {mine.map((x) => (
          <li key={x.id} className={s["member"]} data-request={x.id}>
            <span className={s["item"]}>
              <span className={s["name"]}>{say(x.kind === "fleet-add"
                ? "add.vehicle" : "remove.vehicle")}: {x.plate}</span>
              <span className={s["sub"]}>
                {x.vehicle !== null && <>{x.vehicle.year} {x.vehicle.make}
                  {" "}{x.vehicle.model}, <Money value={x.vehicle.valueFils}
                    size="sm" />. </>}
                {say("from")} {formatDate(x.effectiveOn, lang)}.{" "}
                {say("by", { name: x.by })}
              </span></span>
            <span className={s["row"]}>
              <StatusPill tone={x.status === "requested" ? "warn"
                : "neutral"}>{x.status === "requested"
                  ? say("wait.handler") : say("taken")}</StatusPill>
              {x.status === "requested" && (
                <button type="button"
                  className={`${b["btn"]} ${b["secondary"]}`}
                  onClick={() => dispatch({ type: "bkco-fleet-take",
                    id: x.id })}>{say("take")}</button>)}
            </span>
          </li>))}
      </ul>
    </section>);
}
