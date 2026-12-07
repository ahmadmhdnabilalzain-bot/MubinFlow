import { CircleCheck } from "lucide-react";
import { todayOf } from "../../clock/model";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { totalLossBlockers, totalLossChecklist } from "../../motorclaims";
import { Button } from "../../ui/Button";
import { Money } from "../../ui/Money";
import { Card, SectionHeader, StatusChip } from "../../ui/kit";
import { motorCase, type LoadedIn } from "../reimburse/case";
import { ROLE_WORD, useSay } from "../reimburse/words";
import s from "../reimburse/reimburse.module.css";
import { buildSettlement, figures, vehicleLabel } from "./settle";
import { seedTl } from "./seed";
import { EMPTY_TL, tlState, type TlAction } from "./state";
import { TL_NEXT } from "./status";

/**
 * Scenario C, total loss, for one motor claim. Mounted by the module
 * that owns the broker motor claim page (W13a); it needs only the claim
 * id. The payout calculator shows every step; the checklist blocks the
 * settle button; settling creates the replacement vehicle lead and
 * works out the unused premium of the old policy.
 */
export function TotalLossClaim(p: { loaded: LoadedIn }) {
  const say = useSay();
  const { lang } = useLocale();
  const { state, dispatch, data } = useDemo();
  const today = todayOf(data);
  const k = motorCase(p.loaded, today);
  const id = k.id;
  const seeded = seedTl(k);
  const stored = state.brokerTotalLoss[id];
  // The policy's own record says whether the vehicle is financed.
  const known = k.financeCompany === undefined ? null
    : k.financeCompany !== null;
  const cs = stored ?? seeded ?? EMPTY_TL;
  const isFinanced = cs.financed ?? known;
  /** A first change to a claim the data set already describes stores
   * that description first, so nothing of it is lost. */
  const act = (a: TlAction): void => {
    if (stored === undefined && seeded !== null) {
      dispatch({ type: "broker-tl-seed", claimId: id, case: seeded });
    }
    dispatch(a);
  };
  const stamp = { by: state.meId ?? state.role, role: state.role,
    on: today };
  const canAct = state.role !== "it" && cs.settled === null;
  const fig = figures(k, cs.settled === null ? today
    : cs.settled.on);
  const financed = isFinanced === true;
  const list = totalLossChecklist(financed, cs.docs);
  const missing = totalLossBlockers(financed, cs.docs);
  const asked = isFinanced !== null;
  const ready = asked && missing.length === 0;
  const done = cs.settled;
  const st = tlState(cs);
  const blockedText = !asked ? say("tl.blocked", { list: say("tl.fin.q") })
    : say("tl.blocked", { list: missing.map((m) => m.label).join(", ") });
  return (
    <div className={s.page} data-broker-total-loss={id}>
      <SectionHeader level={2} title={say("tl.title")}
        sub={k.claimNo} />
      <p className={s.demo}>{say("demo.line")}</p>
      {state.role === "it" && <p className={s.note}>{say("view.only")}</p>}

      <Card as="section" labelledBy="tl-next" container>
        <SectionHeader id="tl-next" level={2} title={say("tl.next.h")} />
        <div className={s.stack}>
          <StatusChip tone={st === "closed" ? "positive" : "attention"}>
            <span data-tl-state={st}>{say(`tl.state.${st}`)}</span>
          </StatusChip>
          <p data-tl-next="">{say(TL_NEXT[st].key)}</p>
        </div>
      </Card>

      <Card as="section" labelledBy="tl-facts" container>
        <SectionHeader id="tl-facts" level={2} title={say("tl.facts.h")} />
        <dl className={s.facts}>
          <div><dt>{k.client.name}</dt><dd>{k.policyNo}</dd></div>
          <div><dt>{k.insurerName}</dt><dd>{vehicleLabel(k)}</dd></div>
          <div><dt>{say("tl.age")}</dt><dd>{say(k.ageYears === 1
            ? "tl.ageYears.one" : "tl.ageYears", {
            n: k.ageYears, year: k.vehicle?.year ?? "-" })}</dd></div>
        </dl>
      </Card>

      <Card as="section" labelledBy="tl-calc" container>
        <SectionHeader id="tl-calc" level={2} title={say("tl.calc.h")}
          sub={say("tl.calc.lede")} />
        <ol className={s.steps} data-tl-steps="">
          {fig.payout.steps.map((st) => (
            <li key={st.key} className={s.step} data-key={st.key}>
              <span>{st.label}</span>
              <Money value={st.amount} size={st.key === "payout" ? "md"
                : "sm"} />
            </li>
          ))}
        </ol>
        {fig.payout.floored && <p className={s.note}>
          {say("tl.floored")}</p>}
        <p className={s.note} data-tl-why="">
          <strong>{say("tl.why")}: </strong>{say("tl.why.text")}{" "}
          {fig.payout.roundingNote}</p>
      </Card>

      <Card as="section" labelledBy="tl-list" container>
        <SectionHeader id="tl-list" level={2} title={say("tl.list.h")}
          sub={say("tl.list.lede")} />
        <div className={s.stack}>
          <p>{say("tl.fin.q")}</p>
          {k.financeCompany != null && (
            <p className={s.note} data-tl-finco="">
              {say("tl.fin.by", { company: k.financeCompany })}</p>
          )}
          <div className={s.row}>
            <Button variant={isFinanced === true ? "primary"
              : "secondary"} disabled={!canAct}
            aria-pressed={isFinanced === true}
            onClick={() => act({ type: "broker-tl-financed",
              claimId: id, value: true, stamp })}>
              {say("tl.fin.yes")}
            </Button>
            <Button variant={isFinanced === false ? "primary"
              : "secondary"} disabled={!canAct}
            aria-pressed={isFinanced === false}
            onClick={() => act({ type: "broker-tl-financed",
              claimId: id, value: false, stamp })}>
              {say("tl.fin.no")}
            </Button>
          </div>
          <ul className={s.list}>
            {list.map((i) => (
              <li key={i.key} className={s.item} data-doc={i.key}
                data-present={i.present ? "1" : "0"}>
                <span className={s.label}>{i.label}
                  <StatusChip tone={i.present ? "positive" : "attention"}>
                    {i.present ? say("tl.done") : say("tl.open")}
                  </StatusChip>
                </span>
                <Button variant="secondary" disabled={!canAct}
                  onClick={() => act({ type: "broker-tl-doc",
                    claimId: id, key: i.key, present: !i.present,
                    stamp })}>
                  {i.present ? say("tl.unmark") : say("tl.mark")}
                </Button>
              </li>
            ))}
          </ul>
        </div>
      </Card>

      <Card as="section" labelledBy="tl-refund" container>
        <SectionHeader id="tl-refund" level={2}
          title={say("tl.refund.h")} sub={say("tl.refund.lede")} />
        <div className={s.stack}>
          <p data-tl-days="">{say("tl.refund.days", {
            unused: fig.unused.unusedDays, total: fig.unused.totalDays })}
          </p>
          <p>{say("tl.refund.amount")}: <span data-tl-unused="">
            <Money value={fig.unused.amount} size="sm" /></span></p>
          <p className={s.note}>{fig.unused.roundingNote}</p>
          <p>{say("tl.refund.choice")}</p>
          <div className={s.row}>
            <Button variant={cs.refund === "refund" ? "primary"
              : "secondary"} disabled={!canAct}
            aria-pressed={cs.refund === "refund"}
            onClick={() => act({ type: "broker-tl-refund",
              claimId: id, value: "refund", stamp })}>
              {say("tl.refund.refund")}
            </Button>
            <Button variant={cs.refund === "transfer" ? "primary"
              : "secondary"} disabled={!canAct}
            aria-pressed={cs.refund === "transfer"}
            onClick={() => act({ type: "broker-tl-refund",
              claimId: id, value: "transfer", stamp })}>
              {say("tl.refund.transfer")}
            </Button>
          </div>
        </div>
      </Card>

      <Card as="section" labelledBy="tl-lead" container>
        <SectionHeader id="tl-lead" level={2} title={say("tl.lead.h")} />
        <div className={s.stack}>
          {done === null ? (
            <>
              <p className={s.note}>{say("tl.nolead")}</p>
              <div className={s.row}>
                <Button variant="primary" data-tl-settle=""
                  disabled={!ready || state.role === "it"}
                  onClick={() => act({ type: "broker-tl-settle",
                    claimId: id,
                    settlement: buildSettlement(k, stamp, cs.refund) })}>
                  {say("tl.settle")}
                </Button>
              </div>
              {!ready && <p className={s.note} data-tl-blocked="">
                {blockedText}</p>}
            </>
          ) : (
            <>
              <StatusChip tone="positive" icon={CircleCheck}>
                {say("tl.settled", { date: formatDate(done.on, lang),
                  who: ROLE_WORD[done.role] })}
              </StatusChip>
              <p data-tl-lead="">{say("tl.lead.text", {
                client: k.client.name })}</p>
              <p><strong>{say("tl.lead.title", {
                vehicle: done.lead.vehicle })}</strong>{" "}
              <StatusChip tone="critical" size="sm">
                {say("tl.lead.priority")}</StatusChip></p>
              <div className={s.row}>
                <a href={`#/broker/clients/${k.client.id}`}>
                  {say("tl.lead.open")}</a>
                {cs.closed === null ? (
                  <>
                    <Button variant="secondary"
                      disabled={state.role === "it"}
                      onClick={() => act({ type: "broker-tl-close",
                        claimId: id, stamp })}>
                      {say("tl.close")}
                    </Button>
                    <Button variant="quiet" disabled={state.role === "it"}
                      onClick={() => act({ type: "broker-tl-unsettle",
                        claimId: id, stamp })}>
                      {say("tl.undo")}
                    </Button>
                  </>
                ) : (
                  <span data-tl-closed="">{say("tl.closed", {
                    date: formatDate(cs.closed.on, lang),
                    who: ROLE_WORD[cs.closed.role] })}</span>
                )}
              </div>
            </>
          )}
        </div>
      </Card>
    </div>
  );
}
