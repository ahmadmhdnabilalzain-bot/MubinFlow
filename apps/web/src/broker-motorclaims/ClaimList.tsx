import type { Fils } from "@payroll/engine";
import b from "../ui/button.module.css";
import { Money } from "../ui/Money";
import { StatusPill, FilterList, type StatusTone } from "../ui/templates";
import { useDemo } from "../demo/state";
import { MILESTONE_LABELS } from "../motorclaims";
import { useBook } from "./hooks";
import {
  CLOSED, link, motorClaims, STATE_WORD, type MotorClaimState,
} from "./source";
import type { McCase } from "./state";
import { W } from "./words";
import s from "./broker-motorclaims.module.css";

interface Row {
  id: string; claimNo: string; client: string; plate: string;
  stage: string; tone: StatusTone; claimed: Fils | null; open: boolean;
}

/** The stage of a claim touched here: intake, submitted or a step. */
const stageOfCase = (c: McCase): [string, StatusTone, boolean] =>
  c.route === null && c.submittedOn !== null
    ? [W.submittedByClient, "warn", true]
    : c.route === null ? [W.stageIntake, "warn", true]
    : c.closed !== null ? [W.stageClosed, "done", false]
    : c.milestone !== null
      ? [MILESTONE_LABELS[c.milestone],
        c.milestone === "ready-for-collection" ? "done" : "ok", true]
      : [STATE_WORD.submitted, "ok", true];

function stageOfState(st: MotorClaimState): [string, StatusTone, boolean] {
  const closed = CLOSED.includes(st);
  return [STATE_WORD[st], st === "declined" ? "neutral"
    : closed ? "done" : "ok", !closed];
}

/** `#/broker-motorclaims/claims`: motor claims of the broker's book. */
export function ClaimList() {
  const book = useBook();
  const { state } = useDemo();
  const kept = state.brokerMc.cases;
  const rows: Row[] = [];
  for (const claim of motorClaims(book)) {
    const l = link(book, claim.policyId, claim);
    if (l === null) continue;
    const mine = kept[claim.id];
    const [stage, tone, open] = mine !== undefined
      && !(mine.sent !== undefined && mine.milestone === null)
      ? stageOfCase(mine) : stageOfState(claim.status as MotorClaimState);
    rows.push({ id: claim.id, claimNo: claim.claimNo,
      client: l.client.name, plate: l.vehicle?.plate ?? "", stage, tone,
      claimed: claim.claimedFils, open });
  }
  for (const c of Object.values(kept)) {
    if (rows.some((r) => r.id === c.id)) continue;
    const l = link(book, c.policyId, null);
    const [stage, tone, open] = c.sent !== undefined
      && c.milestone === null ? stageOfState("sent-to-insurer")
      : stageOfCase(c);
    rows.push({ id: c.id, claimNo: c.claimNo, client: l?.client.name ?? "",
      plate: l?.vehicle?.plate ?? "", stage, tone, claimed: null, open });
  }
  return (
    <FilterList title={W.listTitle}
      lede={W.listLede}
      rows={rows} rowKey={(r) => r.id}
      searchText={(r) => `${r.claimNo} ${r.client} ${r.plate} ${r.stage}`}
      rowHref={(r) => `#/broker-motorclaims/claims/${r.id}`}
      segments={[{ id: "all", label: W.segAll, match: () => true },
        { id: "open", label: W.segOpen, match: (r) => r.open }]}
      empty={W.empty}
      actions={<a className={`${b.btn} ${b.primary}`}
        href="#/broker-motorclaims/intake">{W.start}</a>}
      columns={[
        { key: "no", label: W.colClaim, render: (r) => (
          <span className={s.cell}>{r.claimNo}<small>{r.client}</small>
          </span>) },
        { key: "plate", label: W.colVehicle, render: (r) => r.plate },
        { key: "stage", label: W.colStage, render: (r) => (
          <StatusPill tone={r.tone}>{r.stage}</StatusPill>) },
        { key: "amt", label: W.colClaimed, end: true, render: (r) =>
          r.claimed === null ? "-" : <Money value={r.claimed}
            size="sm" /> },
      ]} />
  );
}
