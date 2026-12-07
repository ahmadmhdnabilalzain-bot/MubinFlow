import { FleetRequests } from "../broker-company/FleetRequests";
import { useState } from "react";
import { Outside } from "../pay/parts";
import { Button } from "../ui/Button";
import { Money } from "../ui/Money";
import { FilterList, StatusPill } from "../ui/templates";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { useBq } from "../broker-quotes/useBq";
import { nextId } from "../broker-quotes/model";
import type { BrokerBook } from "../demo/data/adapter";
import { hrefOf } from "../demo/route";
import { AddVehicle } from "./AddVehicle";
import { Certificate, type CertFacts } from "./Certificate";
import { Endorsements } from "./Endorsements";
import { RemoveVehicle } from "./RemoveVehicle";
import { renewalNext, renewalQuotation } from "./renewal";
import {
  discountRuleWords, fleetByKey, multiCarWords, registrationExpired,
} from "./rules";
import { renewalOf } from "./state";
import { fleetView, type FleetRow } from "./view";
import { fleetOfText, W } from "./words";
import s from "./fleets.module.css";
import { useFleet } from "./useFleet";

const KIND_WORD = { company: W.company, family: W.family } as const;
const READY = ["confirmed", "invoiced", "credited", "applied"];

/** One fleet: its vehicles, the multi-car discount and its rule, the
 * add and remove actions, a certificate per vehicle and the renewal. */
export function FleetPage({ book, fleetKey }: { book: BrokerBook;
  fleetKey: string }) {
  const { lang } = useLocale();
  const { state, dispatch, stamp, readOnly } = useFleet();
  const bqx = useBq();
  const [open, setOpen] = useState<"add" | "remove" | null>(null);
  const [cert, setCert] = useState<CertFacts | null>(null);
  const g = fleetByKey(book, fleetKey);
  if (g === null) return <Outside />;
  const view = fleetView(book, g, state.brokerFleetEndorsements);
  const started = renewalOf(state, g.key);
  const mine = state.brokerFleetEndorsements.filter((e) =>
    e.groupKey === g.key);
  const lead = book.policies.find((p) => p.id === view.policyId);
  const factsOf = (r: FleetRow): CertFacts | null => {
    const pol = book.policies.find((p) => p.id === r.policyId);
    if (pol === undefined) return null;
    return { policyNo: pol.policyNo, holder: g.name, plate: r.plate,
      insurer: book.insurers.find((i) => i.id === pol.insurerId)?.name ??
        "Insurer", vehicle: r.label, start: pol.start, end: pol.end };
  };
  const startRenewal = (): void => {
    const quoteId = nextId(bqx.bq);
    const q = lead === undefined ? null : renewalQuotation({ id: quoteId,
      book, view, policy: lead, today: book.today, name: g.name });
    if (q !== null) {
      bqx.put("create", q, `Renewal quotation ${quoteId} drafted.`, {
        meta: { oppId: null, renewOf: lead?.id ?? null, by: bqx.by } });
    }
    dispatch({ type: "broker-fleet-renew", renewal: { groupKey: g.key,
      vehicleCount: view.count, startedOn: book.today, role: state.role,
      ...(q === null ? {} : { quoteId }) } });
  };
  const takeBack = (): void => {
    if (started?.quoteId !== undefined) {
      dispatch({ type: "bq-undo", id: started.quoteId, prev: null });
    }
    dispatch({ type: "broker-fleet-renew-undo", groupKey: g.key });
  };
  const owners = [...new Set(book.vehicles.filter((v) =>
    g.vehicleIds.includes(v.id)).map((v) => v.ownerId))];
  return (
    <>
      <FleetRequests companyIds={owners} />
      <FilterList title={g.name}
        lede={`${fleetOfText(KIND_WORD[g.kind], view.count)} ` +
          `${multiCarWords(view.count)}.`}
        back={{ label: W.allFleets, href: hrefOf("broker-fleets") }}
        meta={<span>{W.motorPremium} <Money value={view.motorPremiumFils} />
          {" "}· {W.discountAtRenewal} <Money value={view.discountFils} />
          <br />{W.ruleTitle}: {discountRuleWords()}</span>}
        actions={<span className={s.row}>
          {!readOnly && <Button variant="secondary"
            onClick={() => setOpen("add")}>{W.addVehicle}</Button>}
          {!readOnly && <Button variant="secondary"
            onClick={() => setOpen("remove")}>{W.removeVehicle}</Button>}
          {started === null
            ? <Button variant="primary" onClick={startRenewal}>
              {W.startRenewal}</Button>
            : <span>{W.renewalStarted} {formatDate(started.startedOn, lang)}
              {started.quoteId !== undefined && <>. {W.quotation}{" "}
                <a href={hrefOf("broker", "quotes", started.quoteId)}>
                  {started.quoteId}</a> {W.draftCarried}{" "}
                {renewalNext(lead?.producer ?? "PR-01")}</>}{" "}
              <Button variant="quiet" onClick={takeBack}>
                {W.takeBack}</Button></span>}
        </span>}
        rows={view.rows} rowKey={(r) => r.id}
        searchText={(r) => `${r.plate} ${r.label}`}
        summary={[]} empty={W.noVehicles}
        columns={[
          { key: "plate", label: W.plate, render: (r: FleetRow) => (
            <span className={s.plate}>{r.plate}
              {registrationExpired(r.registrationExpiry, book.today) &&
                <StatusPill tone="stop">{W.registrationExpired}{" "}
                  {formatDate(r.registrationExpiry, lang)}
                </StatusPill>}</span>) },
          { key: "vehicle", label: W.vehicle, render: (r) => r.label },
          { key: "reg", label: W.registrationEnds, render: (r) =>
            formatDate(r.registrationExpiry, lang) },
          { key: "policy", label: W.policy, render: (r) =>
            r.policyNo ?? W.noLivePolicy },
        ]}
        rowActions={(r) => {
          const f = factsOf(r);
          const wait = r.addedBy !== null &&
            !READY.includes(r.addedBy.status);
          return f === null ? <span>{W.noCertificate}</span>
            : wait ? <span>{W.certificateWait}</span>
              : <Button variant="secondary" onClick={() => setCert(f)}>
                {W.certificate}</Button>;
        }} />
      <Endorsements list={mine} />
      <AddVehicle open={open === "add"} onClose={() => setOpen(null)}
        g={g} view={view} />
      <RemoveVehicle open={open === "remove"} onClose={() => setOpen(null)}
        g={g} view={view} />
      <Certificate c={cert} today={book.today}
        onClose={() => setCert(null)} />
    </>
  );
}
