import { useState } from "react";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { StatusPill } from "../ui/templates";
import { useToast } from "../ui/Toast";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { invoiceOf } from "../broker-group-medical/invoice";
import { nextStatus, type GmStatus } from "../broker-group-medical/state";
import s from "./fleets.module.css";
import type { FleetEndorsement } from "./state";
import { useFleet } from "./useFleet";
import { Why } from "./Why";
import { NEXT_WORD, STATE_WORD, W, WAIT_WORD } from "./words";

/** In the accounts already: no taking back from here. */
const LOCKED: readonly GmStatus[] = ["invoiced", "credited", "applied"];

/** The vehicle changes of one fleet: each with its next step, who acts
 * next, its invoice or credit note, and "Why this figure". "Raise the
 * charge" goes through the premium book, as group medical does. */
export function Endorsements(p: { list: readonly FleetEndorsement[] }) {
  const { lang } = useLocale();
  const { state, dispatch, stamp, readOnly } = useFleet();
  const toast = useToast();
  const [why, setWhy] = useState<FleetEndorsement | null>(null);
  const advance = (e: FleetEndorsement): void => {
    const to = nextStatus(e.status, e.totalFils);
    if (to === null) return;
    if (to === "invoiced" || to === "credited") {
      dispatch({ type: "bkprem-endorsement-invoice", endorsementId: e.id,
        clientId: e.clientId, policyId: e.policyId, netFils: e.proRataFils,
        vatFils: e.vatFils, stamp });
    }
    dispatch({ type: "broker-fleet-advance", id: e.id, to, step: stamp });
    toast.show(to === "invoiced" ? "Invoice raised in the premium book."
      : to === "credited" ? "Credit note raised in the premium book."
        : STATE_WORD[to] ?? to);
  };
  return (
    <section className={s.stack} aria-label={W.history}>
      <h2 className={s.head}>{W.history}</h2>
      {p.list.length === 0 && <p className={s.note}>{W.noHistory}</p>}
      <ul className={s.list}>
        {p.list.map((e) => {
          const inv = invoiceOf(state.bkPrem, e.id);
          const next = nextStatus(e.status, e.totalFils);
          return (
            <li key={e.id} className={s.card} data-testid="fl-endorsement">
              <div className={s.row}>
                <strong>{e.kind === "add" ? W.added : W.removed}:{" "}
                  {e.vehicle.plate}</strong>
                <StatusPill tone={e.undone ? "neutral"
                  : e.status === "applied" ? "ok" : "warn"}>
                  {e.undone ? W.undo : STATE_WORD[e.status]}</StatusPill>
                <Money value={e.totalFils} size="sm" />
              </div>
              {e.requestedBy !== undefined && (
                <span className={s.note} data-testid="fl-by-company">
                  {W.byCompany(e.requestedBy)}</span>)}
              <span className={s.note}>{W.from} {formatDate(e.effectiveOn,
                lang)}. {e.undone ? "" : WAIT_WORD[e.status]}</span>
              <span className={s.note}>{inv === null ? W.invoiceNone
                : <a href={`#/bkprem/invoice/${inv.id}`}>{inv.no}</a>}
              </span>
              <div className={s.row}>
                <button type="button" className={`${b.btn} ${b.secondary}`}
                  onClick={() => setWhy(e)}>{W.why}</button>
                {!e.undone && !readOnly && next !== null && (
                  <button type="button" className={`${b.btn} ${b.primary}`}
                    onClick={() => advance(e)}>
                    {e.status === "confirmed" && e.totalFils < 0n
                      ? W.raiseCredit : NEXT_WORD[e.status]}</button>)}
                {!e.undone && !readOnly && !LOCKED.includes(e.status) && (
                  <button type="button" className={`${b.btn} ${b.quiet}`}
                    onClick={() => dispatch({
                      type: "broker-fleet-endorse-undo", id: e.id })}>
                    {W.undo}</button>)}
              </div>
            </li>);
        })}
      </ul>
      <Why e={why} onClose={() => setWhy(null)} />
    </section>
  );
}
