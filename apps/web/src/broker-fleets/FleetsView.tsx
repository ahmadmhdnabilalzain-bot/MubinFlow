import { useMemo } from "react";
import { hrefOf } from "../demo/route";
import { useDemo } from "../demo/state";
import { Outside } from "../pay/parts";
import { Button } from "../ui/Button";
import { Money } from "../ui/Money";
import { FilterList } from "../ui/templates";
import type { ViewProps } from "../views";
import type { BrokerBook } from "@payroll/demo-data/broker/types";
import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import { FLEET_ROLES } from "./areas";
import {
  buildFleetGroups,
  fleetByKey,
  multiCarWords,
  type FleetGroup,
} from "./rules";
import { renewalOf } from "./state";

/**
 * `#/broker-fleets`: every fleet (a company or a family with two or more
 * vehicles). `#/broker-fleets/<key>`: one fleet, its vehicles, its
 * multi-car discount and the one-step renewal. Sample data throughout:
 * the book is the broker's fictional data set.
 */
export function FleetsView(p: ViewProps) {
  const { state } = useDemo();
  const [key] = p.rest;
  const book = useMemo(() => buildBrokerBook(), []);
  if (!FLEET_ROLES.includes(state.role)) return <Outside />;
  if (key === undefined) return <FleetList book={book} />;
  return <FleetPage book={book} fleetKey={key} />;
}

const KIND_WORD = { company: "Company", family: "Family" } as const;

function FleetList({ book }: { book: BrokerBook }) {
  const groups = buildFleetGroups(book);
  return (
    <FilterList title="Fleets"
      lede={"Demo: vehicles grouped under one company or family. " +
        "Sample data, not a live policy."}
      rows={groups} rowKey={(g) => g.key}
      searchText={(g) => `${g.name} ${KIND_WORD[g.kind]}`}
      rowHref={(g) => hrefOf("broker-fleets", g.key)}
      summary={[]}
      empty={"No fleets yet. A company or family with two or more " +
        "vehicles appears here."}
      columns={[
        { key: "name", label: "Fleet", render: (g: FleetGroup) =>
          <span>{g.name}<small>{KIND_WORD[g.kind]}</small></span> },
        { key: "vehicles", label: "Vehicles", render: (g: FleetGroup) =>
          String(g.vehicleIds.length) },
        { key: "policies", label: "Motor policies", render:
          (g: FleetGroup) => String(g.policyIds.length) },
        { key: "premium", label: "Motor premium", render:
          (g: FleetGroup) => <Money value={g.motorPremiumFils} /> },
        { key: "discount", label: "Multi-car discount", render:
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
    book.policies.find((p) => p.status === "live" &&
      p.vehicleIds.includes(vehicleId))?.policyNo ?? "No live policy";
  return (
    <FilterList title={g.name}
      lede={`${KIND_WORD[g.kind]} fleet of ${count} vehicles. ` +
        `${multiCarWords(count)}.`}
      back={{ label: "All fleets", href: hrefOf("broker-fleets") }}
      meta={<span>Motor premium <Money value={g.motorPremiumFils} />
        {" "}· Discount at renewal <Money value={g.discountFils} /></span>}
      actions={started === null
        ? <Button variant="primary" onClick={() => dispatch({
          type: "broker-fleet-renew", renewal: { groupKey: g.key,
            vehicleCount: count, startedOn: book.today,
            role: state.role } })}>Start fleet renewal</Button>
        : <span>Renewal started on {started.startedOn}{" "}
          <Button variant="quiet" onClick={() => dispatch({
            type: "broker-fleet-renew-undo", groupKey: g.key })}>
            Take back</Button></span>}
      rows={rows} rowKey={(v) => v.id}
      searchText={(v) => `${v.plate} ${v.make} ${v.model} ${v.year}`}
      summary={[]}
      empty="This fleet has no vehicles."
      columns={[
        { key: "plate", label: "Plate", render: (v) => v.plate },
        { key: "vehicle", label: "Vehicle", render: (v) =>
          `${v.year} ${v.make} ${v.model}` },
        { key: "reg", label: "Registration ends", render: (v) =>
          v.registrationExpiry },
        { key: "policy", label: "Policy", render: (v) => policyOf(v.id) },
      ]} />
  );
}
