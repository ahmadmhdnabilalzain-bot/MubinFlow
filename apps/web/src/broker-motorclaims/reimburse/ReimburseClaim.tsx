import { CircleCheck, CircleX } from "lucide-react";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { blockers, canSubmit, checklist, eligibility }
  from "../../motorclaims";
import { DownloadPdf } from "../../pdf";
import { Button } from "../../ui/Button";
import { Money } from "../../ui/Money";
import { Card, SectionHeader, StatusChip } from "../../ui/kit";
import { PageHeader } from "../../ui/templates";
import { motorCase, type MotorBook } from "./case";
import { packetDoc } from "./packet";
import { caseOf, packetRef } from "./state";
import { ROLE_WORD, useSay } from "./words";
import s from "./reimburse.module.css";

/**
 * Scenario B, cash reimbursement, for one motor claim. Mounted by the
 * module that owns the broker motor claim page (W13a); it needs only
 * the claim id. Order on the page: the eligibility check first, then
 * the document list that blocks the submit button, then the packet.
 */
export function ReimburseClaim(p: { claimId: string;
  /** The broker data set (or any value of its shape). */
  book: MotorBook;
  /** Where the crumb "Motor claims" goes. */
  listHref?: string }) {
  const say = useSay();
  const { lang } = useLocale();
  const { state, dispatch } = useDemo();
  const book = p.book;
  const k = motorCase(book, p.claimId);
  if (k === null) {
    return <Card informational><p>{say("not.found")}</p></Card>;
  }
  const cs = caseOf(state, p.claimId);
  const stamp = { by: state.meId ?? state.role, role: state.role, on: book.today };
  const canAct = state.role !== "it";
  const elig = eligibility(k.terms, cs.agreement === true);
  const docs = cs.docs;
  const list = checklist(docs);
  const missing = blockers(docs);
  const ready = elig.eligible && canSubmit(docs);
  const sent = cs.submitted;
  const refNow = packetRef(k.claim.claimNo, cs.sends);
  const block = !elig.eligible ? say("rb.ineligible")
    : say("rb.blocked", { list: missing.map((m) => m.label).join(", ") });
  const who = sent === null ? "" : ROLE_WORD[sent.role];
  return (
    <div className={s.page} data-broker-reimburse={p.claimId}>
      <PageHeader title={`${say("rb.title")}: ${k.claim.claimNo}`}
        crumbs={[{ label: say("rb.crumb"), ...(p.listHref === undefined
          ? {} : { href: p.listHref }) }]} />
      <p className={s.demo}>{say("demo.line")}</p>
      {!canAct && <p className={s.note}>{say("view.only")}</p>}

      <Card as="section" labelledBy="rb-facts" container>
        <SectionHeader id="rb-facts" level={2} title={say("rb.facts.h")} />
        <dl className={s.facts}>
          <div><dt>{k.client.name}</dt><dd>{k.policy.policyNo}</dd></div>
          <div><dt>{k.insurer.name}</dt><dd>{k.claim.summary}</dd></div>
          <div><dt>{formatDate(k.claim.incidentOn, lang)}</dt>
            <dd><Money value={k.claim.claimedFils} size="sm" /></dd></div>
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
                onClick={() => dispatch({ type: "broker-reimb-agreement",
                  claimId: p.claimId, value: true, stamp })}>
                  {say("rb.agreement.yes")}
                </Button>
                <Button variant={cs.agreement === false ? "primary"
                  : "secondary"} disabled={!canAct}
                aria-pressed={cs.agreement === false}
                onClick={() => dispatch({ type: "broker-reimb-agreement",
                  claimId: p.claimId, value: false, stamp })}>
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
              onClick={() => dispatch({ type: "broker-reimb-doc",
                claimId: p.claimId, key: i.key, present: !i.present,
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
          <p className={s.note}>{say("rb.desk")}: {
            k.insurer.claimsContact.name}</p>
          {sent === null ? (
            <>
              <div className={s.row}>
                <Button variant="primary" disabled={!ready || !canAct}
                  data-reimb-submit=""
                  onClick={() => dispatch({ type: "broker-reimb-submit",
                    claimId: p.claimId,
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
                {say("rb.sent", { insurer: k.insurer.name })}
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
                  onClick={() => dispatch({ type: "broker-reimb-unsubmit",
                    claimId: p.claimId, stamp })}>
                  {say("rb.undo")}
                </Button>
              </div>
            </>
          )}
        </div>
      </Card>
    </div>
  );
}
