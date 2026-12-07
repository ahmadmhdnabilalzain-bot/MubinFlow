import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { PhoneLabel } from "../broker-shell/PhoneLabel";
import { Outside } from "../pay/parts";
import { Button } from "../ui/Button";
import { Money } from "../ui/Money";
import { FilterList, StatusPill } from "../ui/templates";
import type { ViewProps } from "../views";
import {
  brokerBookIfBroker,
  IN_FORCE,
  type BrokerBook,
} from "../demo/data/adapter";
import { FLEET_ROLES } from "./areas";
import {
  buildFleetGroups,
  fleetByKey,
  multiCarWords,
  type FleetGroup,
} from "./rules";
import { renewalOf } from "./state";
import { fleetOfText, W } from "./words";
import { hrefOf } from "../demo/route";
import { FleetRequests } from "../broker-company/FleetRequests";

/**
 * `#/broker-fleets`: every fleet (a company or a family with two or more
 * vehicles). `#/broker-fleets/<key>`: one fleet, its vehicles, its
 * multi-car discount and the one-step renewal. Sample data throughout:
 * the book is the broker's fictional data set.
 */
export function FleetsView(p: ViewProps) {
  const { state } = useDemo();
  const [key] = p.rest;
  const book = useMemo(() => brokerBookIfBroker(), []);
  if (book === null || !FLEET_ROLES.includes(state.role)) {
    return <Outside />;
  }
  if (key === undefined) return <FleetList book={book} />;
  return <FleetPage book={book} fleetKey={key} />;
}

const KIND_WORD = { company: W.company, family: W.family } as const;

/** This module's own pages, through the shared `#/broker/<name>` alias
 * (demo/route.ts looks the `broker-<name>` section up first). */
const fleetHref = (...rest: string[]): string =>
  hrefOf("broker-fleets", ...rest);

function FleetList({ book }: { book: BrokerBook }) {
  const groups = buildFleetGroups(book);
  return (
    <FilterList title={W.title} lede={W.lede} rows={groups}
      rowKey={(g) => g.key}
      searchText={(g) => `${g.name} ${KIND_WORD[g.kind]}`}
      rowHref={(g) => fleetHref(g.key)}
      summary={[]} empty={W.empty}
      columns={[
        { key: "name", label: W.fleet, render: (g: FleetGroup) =>
          <span>{g.name}{" "}<StatusPill tone="neutral">
            {KIND_WORD[g.kind]}</StatusPill></span> },
        { key: "vehicles", label: W.vehicles, render: (g: FleetGroup) =>
          <PhoneLabel label={W.vehicles}>
            {g.vehicleIds.length}</PhoneLabel> },
        { key: "policies", label: W.motorPolicies, render:
          (g: FleetGroup) => <PhoneLabel label={W.motorPolicies}>
            {g.policyIds.length}</PhoneLabel> },
        { key: "premium", label: W.motorPremium, render:
          (g: FleetGroup) => <PhoneLabel label={W.motorPremium}>
            <Money value={g.motorPremiumFils} /></PhoneLabel> },
        { key: "discount", label: W.multiCar, render:
          (g: FleetGroup) => multiCarWords(g.vehicleIds.length) },
      ]} />
  );
}

function FleetPage({ book, fleetKey }: { book: BrokerBook;
  fleetKey: string }) {
  const { state, dispatch } = useDemo();
  const g = fleetByKey(book, fleetKey);
  if (g === null) return <Outside />;
  const started = renewalOf(state, g.key);
  const count = g.vehicleIds.length;
  const rows = book.vehicles.filter((v) => g.vehicleIds.includes(v.id));
  const policyOf = (vehicleId: string): string =>
    book.policies.find((p) => IN_FORCE.includes(p.status) &&
      p.vehicleIds.includes(vehicleId))?.policyNo ?? W.noLivePolicy;
  return (<>
    <FleetRequests companyIds={[...new Set(rows.map((v) => v.ownerId))]} />
    <FilterList title={g.name}
      lede={`${fleetOfText(KIND_WORD[g.kind], count)} ` +
        `${multiCarWords(count)}.`}
      back={{ label: W.allFleets, href: fleetHref() }}
      meta={<span>{W.motorPremium} <Money value={g.motorPremiumFils} />
        {" "}· {W.discountAtRenewal} <Money value={g.discountFils} /></span>}
      actions={started === null
        ? <Button variant="primary" onClick={() => dispatch({
          type: "broker-fleet-renew", renewal: { groupKey: g.key,
            vehicleCount: count, startedOn: book.today,
            role: state.role } })}>{W.startRenewal}</Button>
        : <span>{W.renewalStarted} {started.startedOn}{" "}
          <Button variant="quiet" onClick={() => dispatch({
            type: "broker-fleet-renew-undo", groupKey: g.key })}>
            {W.takeBack}</Button></span>}
      rows={rows} rowKey={(v) => v.id}
      searchText={(v) => `${v.plate} ${v.make} ${v.model} ${v.year}`}
      summary={[]} empty={W.noVehicles}
      columns={[
        { key: "plate", label: W.plate, render: (v) => v.plate },
        { key: "vehicle", label: W.vehicle, render: (v) =>
          `${v.year} ${v.make} ${v.model}` },
        { key: "reg", label: W.registrationEnds, render: (v) =>
          v.registrationExpiry },
        { key: "policy", label: W.policy, render: (v) => policyOf(v.id) },
      ]} />
  </>);
}
