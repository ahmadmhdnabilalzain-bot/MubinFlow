import { CircleCheck, CircleX } from "lucide-react";
import { STAFF_WORD } from "../../broker-claim-words";
import type { ClaimState } from "../../broker-medical-claims/source";
import { todayOf } from "../../clock/model";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { blockers, canSubmit, checklist, eligibility }
  from "../../motorclaims";
import { DownloadPdf } from "../../pdf";
import { Button } from "../../ui/Button";
import { Money } from "../../ui/Money";
import { Card, SectionHeader, StatusChip } from "../../ui/kit";
import { motorCase, type LoadedIn } from "./case";
import { packetDoc } from "./packet";
import { reimbState, REIMB_NEXT } from "./status";
import { seedReimb } from "./seed";
import {
  EMPTY_CASE, packetRef, type ReimbAction, type ReimbReply,
} from "./state";
import { ROLE_WORD, useSay } from "./words";
import s from "./reimburse.module.css";

/**
 * Scenario B, cash reimbursement, for one motor claim. Mounted by the
 * module that owns the broker motor claim page (W13a); it needs only
 * the claim id. Order on the page: the eligibility check first, then
 * the document list that blocks the submit button, then the packet.
 */
export function ReimburseClaim(p: { loaded: LoadedIn }) {
  const say = useSay();
  const { lang } = useLocale();
  const { state, dispatch, data } = useDemo();
  const today = todayOf(data);
  const k = motorCase(p.loaded, today);
  const id = k.id;
  const seeded = seedReimb(k);
  const stored = state.brokerReimb[id];
  const cs = stored ?? seeded ?? EMPTY_CASE;
  /** A first change to a claim the data set already describes stores
   * that description first, so nothing of it is lost. */
  const act = (a: ReimbAction): void => {
    if (stored === undefined && seeded !== null) {
      dispatch({ type: "broker-reimb-seed", claimId: id, case: seeded });
    }
    dispatch(a);
  };
  const stamp = { by: state.meId ?? state.role, role: state.role,
    on: today };
  const canAct = state.role !== "it";
  const elig = eligibility(k.terms, cs.agreement === true);
  const docs = cs.docs;
  const list = checklist(docs);
  const missing = blockers(docs);
  const ready = elig.eligible && canSubmit(docs);
  const sent = cs.submitted;
  const refNow = packetRef(k.claimNo, cs.sends);
  const block = !elig.eligible ? say("rb.ineligible")
    : say("rb.blocked", { list: missing.map((m) => m.label).join(", ") });
  const who = sent === null ? "" : ROLE_WORD[sent.role];
  const st = reimbState(cs);
  /** A claim nobody has worked on here keeps the word of its own state
   * (one word per state): "received" is not "documents needed". */
  const dataState = p.loaded.linked.claim?.status;
  const stateText = stored === undefined && dataState !== undefined
    && !(dataState in REIMB_NEXT) && dataState in STAFF_WORD
    ? STAFF_WORD[dataState as ClaimState] : say(`rb.state.${st}`);
  const answer = (value: ReimbReply): void => act({
    type: "broker-reimb-reply", claimId: id,
    answer: { ...stamp, state: value } });
  return (
    <div className={s.page} data-broker-reimburse={id}>
      <SectionHeader level={2} title={say("rb.title")}
        sub={k.claimNo} />
      <p className={s.demo}>{say("demo.line")}</p>
      {!canAct && <p className={s.note}>{say("view.only")}</p>}

      <Card as="section" labelledBy="rb-next" container>
        <SectionHeader id="rb-next" level={2} title={say("rb.next.h")} />
        <div className={s.stack}>
          <StatusChip tone={st === "paid" ? "positive"
            : st === "declined" ? "critical" : "attention"}>
            <span data-reimb-state={st}>{stateText}</span>
          </StatusChip>
          <p data-reimb-next="">{say(REIMB_NEXT[st].key)}</p>
        </div>
      </Card>

      <Card as="section" labelledBy="rb-facts" container>
        <SectionHeader id="rb-facts" level={2} title={say("rb.facts.h")} />
        <dl className={s.facts}>
          <div><dt>{k.client.name}</dt><dd>{k.policyNo}</dd></div>
          <div><dt>{k.insurerName}</dt><dd>{k.summary ?? "-"}</dd></div>
          <div>
            <dt>{k.lossDate === null ? "-" : formatDate(k.lossDate, lang)}
            </dt>
            <dd>{k.claimed === null ? "-"
              : <Money value={k.claimed} size="sm" />}</dd>
          </div>
        </dl>
      </Card>

      <Card as="section" labelledBy="rb-elig" container>
        <SectionHeader id="rb-elig" level={2} title={say("rb.elig.h")} />
        <div className={s.stack}>
          <StatusChip tone={elig.eligible ? "positive" : "critical"}
            icon={elig.eligible ? CircleCheck : CircleX}>
            {elig.eligible ? say("rb.ok") : say("rb.not")}
          </StatusChip>
          <p data-reimb-reason="">{elig.reason}</p>
          {k.terms.cashSettlementAllowed
            && k.terms.insurerAgreementNeededFirst && (
            <div className={s.stack}>
              <p>{say("rb.agreement.q")}</p>
              <div className={s.row}>
                <Button variant={cs.agreement === true ? "primary"
                  : "secondary"} disabled={!canAct}
                aria-pressed={cs.agreement === true}
                onClick={() => act({ type: "broker-reimb-agreement",
                  claimId: id, value: true, stamp })}>
                  {say("rb.agreement.yes")}
                </Button>
                <Button variant={cs.agreement === false ? "primary"
                  : "secondary"} disabled={!canAct}
                aria-pressed={cs.agreement === false}
                onClick={() => act({ type: "broker-reimb-agreement",
                  claimId: id, value: false, stamp })}>
                  {say("rb.agreement.no")}
                </Button>
              </div>
            </div>
          )}
        </div>
      </Card>

      <Card as="section" labelledBy="rb-docs" container>
        <SectionHeader id="rb-docs" level={2} title={say("rb.list.h")}
          sub={say("rb.list.lede")} />
        <ul className={s.list}>
          {list.map((i) => (
            <li key={i.key} className={s.item} data-doc={i.key}
              data-present={i.present ? "1" : "0"}>
              <span className={s.label}>{i.label}
                <StatusChip tone={i.present ? "positive" : "attention"}>
                  {i.present ? say("rb.have") : say("rb.missing")}
                </StatusChip>
              </span>
              <Button variant="secondary" disabled={!canAct
                || sent !== null}
              onClick={() => act({ type: "broker-reimb-doc",
                claimId: id, key: i.key, present: !i.present,
                stamp })}>
                {i.present ? say("rb.unmark") : say("rb.mark")}
              </Button>
            </li>
          ))}
        </ul>
        <p className={s.note} data-reimb-left="">
          {missing.length === 0
            ? say("rb.complete", { total: list.length })
            : say("rb.left", { n: missing.length, total: list.length })}
        </p>
      </Card>

      <Card as="section" labelledBy="rb-packet" container>
        <SectionHeader id="rb-packet" level={2}
          title={say("rb.packet.h")} sub={say("rb.packet.lede")} />
        <div className={s.stack}>
          <p className={s.note}>{say("rb.desk")}: {k.claimsDesk}</p>
          {sent === null ? (
            <>
              <div className={s.row}>
                <Button variant="primary" disabled={!ready || !canAct}
                  data-reimb-submit=""
                  onClick={() => act({ type: "broker-reimb-submit",
                    claimId: id,
                    submission: { ...stamp, ref: refNow } })}>
                  {say("rb.submit")}
                </Button>
              </div>
              {!ready && <p className={s.note} data-reimb-blocked="">
                {block}</p>}
            </>
          ) : (
            <>
              <StatusChip tone="positive" icon={CircleCheck}>
                {say("rb.sent", { insurer: k.insurerName })}
              </StatusChip>
              <p data-reimb-ref="">{say("rb.ref")}: <strong>{sent.ref}
              </strong></p>
              <p className={s.note}>{say("rb.sentOn", {
                date: formatDate(sent.on, lang), who })}</p>
              <div className={s.row}>
                <DownloadPdf label={say("rb.packet.file")}
                  doc={() => packetDoc(k, docs, cs.agreement === true,
                    sent.ref, sent.on)} />
                <Button variant="quiet" disabled={!canAct}
                  onClick={() => act({ type: "broker-reimb-unsubmit",
                    claimId: id, stamp })}>
                  {say("rb.undo")}
                </Button>
              </div>
            </>
          )}
        </div>
      </Card>

      {sent !== null && (
        <Card as="section" labelledBy="rb-reply" container>
          <SectionHeader id="rb-reply" level={2}
            title={say("rb.reply.h")} sub={say("rb.reply.lede")} />
          <div className={s.stack}>
            {cs.reply !== null && (
              <p data-reimb-reply="">{say("rb.reply.on", {
                state: say(`rb.state.${cs.reply.state}`),
                date: formatDate(cs.reply.on, lang) })}</p>
            )}
            <div className={s.row}>
              <Button variant="secondary" disabled={!canAct}
                onClick={() => answer("insurer-reviewing")}>
                {say("rb.reply.reviewing")}
              </Button>
              <Button variant="secondary" disabled={!canAct}
                onClick={() => answer("paid")}>
                {say("rb.reply.paid")}
              </Button>
              <Button variant="secondary" disabled={!canAct}
                onClick={() => answer("declined")}>
                {say("rb.reply.declined")}
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
