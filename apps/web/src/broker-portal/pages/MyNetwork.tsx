import { useState, type ReactNode } from "react";
import type { BrokerBook, Emirate } from "@payroll/demo-data/broker/types";
import type { Specialty } from "@payroll/demo-data/broker/extra-w15b";
import { Card } from "../../ui/kit/Card";
import { SectionHeader } from "../../ui/kit/SectionHeader";
import { benefitRows } from "../cover";
import {
  EMIRATES, garagesFor, placesFor, SETTLEMENT_WORD, SPECIALTY_LIST,
  SPECIALTY_WORD, tierOf,
} from "../network";
import { Chip, Empty, PortalPage } from "../parts";
import type { ClientScope } from "../scope";
import { KIND_WORD } from "../words";
import s from "../portal.module.css";

type EmirateFilter = Emirate | "all";
type SpecialtyFilter = Specialty | "all";

/**
 * My network. Medical: the hospitals, clinics and pharmacies of my
 * plan's network tier, by emirate and specialty, with direct billing or
 * pay-and-claim shown. Motor: my repair type and the insurer's network
 * garages near me. Sample places only.
 */
export function MyNetwork(p: { scope: ClientScope; book: BrokerBook;
  /** Inside another page (My cover): a section, not a page. */
  embedded?: boolean }) {
  const { scope: sc, book } = p;
  const medical = sc.policies.filter((x) => x.line === "medical"
    && x.status === "live");
  const motor = sc.policies.filter((x) => x.line === "motor"
    && x.status === "live");
  const [emirate, setEmirate] = useState<EmirateFilter>("all");
  const [spec, setSpec] = useState<SpecialtyFilter>("all");
  const [medId, setMedId] = useState(medical[0]?.id ?? "");
  const med = medical.find((x) => x.id === medId) ?? medical[0];
  const tier = med ? tierOf(book, med) : undefined;
  const places = tier ? placesFor(book, tier, {
    emirate: emirate === "all" ? undefined : emirate,
    specialty: spec === "all" ? undefined : spec }) : [];
  const [garEm, setGarEm] = useState<Emirate>(sc.emirate);
  return (
    <Wrap embedded={p.embedded === true}>
      {medical.length > 0 && med && (
        <section aria-labelledby="pt-med" className={s.stack}>
          <SectionHeader id="pt-med" title="Medical network"
            sub={tier ? `${tier[0]!.toUpperCase()}${tier.slice(1)} `
              + `network` : ""} />
          {medical.length > 1 && (
            <label className={s.field}>Plan
              <select value={med.id}
                onChange={(e) => setMedId(e.target.value)}>
                {medical.map((x) => (
                  <option key={x.id} value={x.id}>
                    {KIND_WORD[x.kind]} {x.policyNo}</option>))}
              </select></label>
          )}
          <div className={s.grid}>
            <label className={s.field}>Emirate
              <select value={emirate} onChange={(e) =>
                setEmirate(e.target.value as EmirateFilter)}>
                <option value="all">All emirates</option>
                {EMIRATES.map((e) => <option key={e}>{e}</option>)}
              </select></label>
            <label className={s.field}>Specialty
              <select value={spec} onChange={(e) =>
                setSpec(e.target.value as SpecialtyFilter)}>
                <option value="all">Any specialty</option>
                {SPECIALTY_LIST.map((x) => (
                  <option key={x} value={x}>{SPECIALTY_WORD[x]}</option>
                ))}
              </select></label>
          </div>
          <p className={s.note} aria-live="polite">
            {places.length} place{places.length === 1 ? "" : "s"}.
            Co-pay and limits are under My cover.</p>
          {places.length === 0
            ? <Empty>No place matches. Try another emirate or
              specialty.</Empty> : (
              <ul className={`${s.list} ${s.grid}`}>
                {places.map((x) => (
                  <li key={x.id}>
                    <Card informational pad="md">
                      <div className={s.item}>
                        <div className={s.itemHead}>
                          <span className={s.title}>{x.name}</span>
                          <Chip tone={x.settlement === "direct_billing"
                            ? "positive" : "info"}>
                            {SETTLEMENT_WORD[x.settlement]}</Chip>
                        </div>
                        <span className={s.sub}>
                          {x.kind === "hospital" ? "Hospital"
                            : x.kind === "clinic" ? "Clinic"
                              : "Pharmacy"}, {x.emirate}</span>
                        {x.specialties.length > 0 && (
                          <span className={s.sub}>{x.specialties
                            .map((y) => SPECIALTY_WORD[y]).join(", ")}
                          </span>)}
                      </div>
                    </Card>
                  </li>
                ))}
              </ul>
            )}
        </section>
      )}
      {motor.length > 0 && (
        <section aria-labelledby="pt-mot" className={s.stack}>
          <SectionHeader id="pt-mot" title="Garages near me" />
          {motor.map((x) => {
            const agency = benefitRows(book, x).some((r) =>
              r.text === "Agency repair");
            return (
              <div key={x.id} className={s.stack}>
                <Card informational pad="md">
                  <div className={s.item}>
                    <span className={s.title}>
                      {KIND_WORD[x.kind]}, {x.policyNo}</span>
                    <span>Repair type:{" "}
                      {agency ? "Agency repair"
                        : "The insurer's network garages"}</span>
                  </div>
                </Card>
                <label className={s.field}>Emirate
                  <select value={garEm} onChange={(e) =>
                    setGarEm(e.target.value as Emirate)}>
                    {EMIRATES.map((e) => <option key={e}>{e}</option>)}
                  </select></label>
                <ul className={`${s.list} ${s.grid}`}>
                  {garagesFor(agency, garEm).map((g) => (
                    <li key={g.id}>
                      <Card informational pad="md">
                        <div className={s.item}>
                          <span className={s.title}>{g.name}</span>
                          <span className={s.sub}>{g.emirate}, about{" "}
                            {g.km} km. {g.hours}</span>
                          <Chip tone="info">{g.repair === "agency"
                            ? "Agency repair" : "Network garage"}</Chip>
                        </div>
                      </Card>
                    </li>
                  ))}
                </ul>
                {garagesFor(agency, garEm).length === 0
                  && <Empty>No garage in this emirate in the sample
                    list.</Empty>}
              </div>
            );
          })}
        </section>
      )}
      {medical.length + motor.length === 0
        && <Empty>No active policy, so no network to show.</Empty>}
    </Wrap>
  );
}

function Wrap(p: { embedded: boolean; children: ReactNode }) {
  return p.embedded ? (
    <section aria-labelledby="pt-net" className={s.stack}>
      <SectionHeader id="pt-net" title="My network"
        sub="Where to use your cover. Sample places." />
      {p.children}
    </section>
  ) : (
    <PortalPage title="My network"
      lede="Where to use your cover. Sample places for the demo.">
      {p.children}
    </PortalPage>
  );
}
