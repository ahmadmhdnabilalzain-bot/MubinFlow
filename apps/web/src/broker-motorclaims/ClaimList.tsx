import type { Fils } from "@payroll/engine";
import { Money } from "../ui/Money";
import { StatusPill, FilterList, type StatusTone } from "../ui/templates";
import { useDemo } from "../demo/state";
import { MILESTONE_LABELS } from "../motorclaims";
import { useBook } from "./hooks";
import { baseCase, link, motorClaims } from "./source";
import { SCENARIO_WORD } from "./Scenario";
import type { McCase } from "./state";
import s from "./broker-motorclaims.module.css";
import { W } from "./words";

interface Row {
  id: string; claimNo: string; client: string; plate: string;
  stage: string; tone: StatusTone; claimed: Fils | null; open: boolean;
}

const stageOf = (c: McCase): [string, StatusTone] =>
  c.route === null ? [W.stageIntake, "warn"]
    : c.milestone !== null ? [MILESTONE_LABELS[c.milestone],
      c.milestone === "ready-for-collection" ? "done" : "ok"]
      : [W.stageSubmitted(SCENARIO_WORD[c.route]), "ok"];

/** `#/broker-motorclaims/claims`: motor claims of the broker's book. */
export function ClaimList() {
  const book = useBook();
  const { state } = useDemo();
  const kept = state.brokerMc.cases;
  const rows: Row[] = [];
  for (const claim of motorClaims(book)) {
    const l = link(book, claim.policyId, claim);
    const c = kept[claim.id] ?? (l === null ? null : baseCase(l));
    if (l === null || c === null) continue;
    const [stage, tone] = stageOf(c);
    rows.push({ id: claim.id, claimNo: claim.claimNo,
      client: l.client.name, plate: l.vehicle?.plate ?? "", stage, tone,
      claimed: claim.claimedFils,
      open: c.milestone !== "ready-for-collection" });
  }
  for (const c of Object.values(kept)) {
    if (rows.some((r) => r.id === c.id)) continue;
    const l = link(book, c.policyId, null);
    const [stage, tone] = stageOf(c);
    rows.push({ id: c.id, claimNo: c.claimNo, client: l?.client.name ?? "",
      plate: l?.vehicle?.plate ?? "", stage, tone, claimed: null,
      open: true });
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
      actions={<a href="#/broker-motorclaims/intake">{W.start}</a>}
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
