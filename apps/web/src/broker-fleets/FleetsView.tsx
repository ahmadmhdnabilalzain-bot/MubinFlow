import { useMemo } from "react";
import { FleetPage } from "./FleetPage";
import { useDemo } from "../demo/state";
import { BookRefusal } from "../broker-book/Refusal";
import { useBook } from "../broker-book/hook";
import { PhoneLabel } from "../broker-shell/PhoneLabel";
import { Outside } from "../pay/parts";
import { Money } from "../ui/Money";
import { FilterList, StatusPill } from "../ui/templates";
import type { ViewProps } from "../views";
import {
  brokerBookIfBroker,
  type BrokerBook,
} from "../demo/data/adapter";
import { FLEET_ROLES } from "./areas";
import {
  buildFleetGroups,
  fleetClientId,
  multiCarWords,
  type FleetGroup,
} from "./rules";
import { W } from "./words";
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
  const { book: mine } = useBook();
  const book = useMemo(() => brokerBookIfBroker(), []);
  if (book === null || !FLEET_ROLES.includes(state.role)) {
    return <Outside />;
  }
  if (key === undefined) return <FleetList book={book} />;
  // Another salesperson's fleet: the one refusal page (OB2).
  const owner = fleetClientId(book, key);
  if (owner !== null && !mine.client(owner)) {
    return <BookRefusal thing="fleet" clientId={owner}
      back={{ label: W.title, href: hrefOf("broker-fleets") }} />;
  }
  return <FleetPage book={book} fleetKey={key} />;
}

const KIND_WORD = { company: W.company, family: W.family } as const;

/** This module's own pages, through the shared `#/broker/<name>` alias
 * (demo/route.ts looks the `broker-<name>` section up first). */
const fleetHref = (...rest: string[]): string =>
  hrefOf("broker-fleets", ...rest);

function FleetList({ book }: { book: BrokerBook }) {
  // A fleet is in the book of the holder of its company or household
  // head: a salesperson lists their own fleets only (OB2).
  const { book: mine } = useBook();
  const groups = buildFleetGroups(book).filter((g) => {
    const owner = fleetClientId(book, g.key);
    return owner === null || mine.client(owner);
  });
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
