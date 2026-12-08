import { useEffect, useState, type ReactNode } from "react";
import type { BrokerBook, Emirate } from "../source";
import type { Specialty } from "../source";
import { Card } from "../../ui/kit/Card";
import { SectionHeader } from "../../ui/kit/SectionHeader";
import { benefitRows } from "../cover";
import {
  EMIRATES, garagesFor, placesFor, SETTLEMENT_WORD, SPECIALTY_LIST,
  SPECIALTY_WORD, tierOf,
} from "../network";
import { Chip, Empty, PortalPage } from "../parts";
import { useNetworkPreset } from "../preset";
import { isLive, type ClientScope } from "../scope";
import { KIND_WORD, useWords } from "../words";
import s from "../portal.module.css";

type EmirateFilter = Emirate | "all";
type SpecialtyFilter = Specialty | "all";

/**
 * My network. Medical: the hospitals, clinics and pharmacies of my
 * plan's network tier, by emirate and specialty, with direct billing or
 * pay-and-claim shown. Motor: my repair type and the insurer's network
 * garages near me. Sample places only. With `only` (a policy id) the
 * page shows that policy's network and nothing else: hospitals under the
 * medical policy, garages under the motor policy.
 */
export function MyNetwork(p: { scope: ClientScope; book: BrokerBook;
  /** Inside another page (My cover): a section, not a page. */
  embedded?: boolean;
  /** One policy's network only (My cover, the policy being read). */
  only?: string | undefined }) {
  const { scope: sc, book } = p;
  const say = useWords();
  const mine = sc.policies.filter((x) => p.only === undefined
    || x.id === p.only);
  const medical = mine.filter((x) => x.line === "medical" && isLive(x));
  const motor = mine.filter((x) => x.line === "motor" && isLive(x));
  const [emirate, setEmirate] = useState<EmirateFilter>("all");
  const [spec, setSpec] = useState<SpecialtyFilter>("all");
  // The chat assistant can open this page with a filter already set.
  const preset = useNetworkPreset();
  useEffect(() => {
    if (preset.n === 0) return;
    setEmirate(preset.emirate ?? "all");
    setSpec(preset.specialty ?? "all");
  }, [preset]);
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
          <SectionHeader id="pt-med" title={say("net.medical")}
            sub={tier ? say("net.tier", {
              tier: `${tier[0]!.toUpperCase()}${tier.slice(1)}` }) : ""} />
          {medical.length > 1 && (
            <label className={s.field}>{say("net.plan")}
              <select value={med.id}
                onChange={(e) => setMedId(e.target.value)}>
                {medical.map((x) => (
                  <option key={x.id} value={x.id}>
                    {KIND_WORD[x.kind]} {x.policyNo}</option>))}
              </select></label>
          )}
          <div className={s.grid}>
            <label className={s.field}>{say("net.emirate")}
              <select value={emirate} onChange={(e) =>
                setEmirate(e.target.value as EmirateFilter)}>
                <option value="all">{say("net.allEmirates")}</option>
                {EMIRATES.map((e) => <option key={e}>{e}</option>)}
              </select></label>
            <label className={s.field}>{say("net.specialty")}
              <select value={spec} onChange={(e) =>
                setSpec(e.target.value as SpecialtyFilter)}>
                <option value="all">{say("net.anySpecialty")}</option>
                {SPECIALTY_LIST.map((x) => (
                  <option key={x} value={x}>{SPECIALTY_WORD[x]}</option>
                ))}
              </select></label>
          </div>
          <p className={s.note} aria-live="polite">
            {say(places.length === 1 ? "net.count.one"
              : "net.count.many", { n: places.length })}</p>
          {places.length === 0
            ? <Empty>{say("net.noplace")}</Empty> : (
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
                          {say(x.kind === "hospital" ? "net.hospital"
                            : x.kind === "clinic" ? "net.clinic"
                              : "net.pharmacy")}, {x.emirate}</span>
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
          <SectionHeader id="pt-mot" title={say("net.garages")} />
          {motor.map((x) => {
            const agency = benefitRows(book, x).some((r) =>
              r.text === "Agency repair");
            return (
              <div key={x.id} className={s.stack}>
                <Card informational pad="md">
                  <div className={s.item}>
                    <span className={s.title}>
                      {KIND_WORD[x.kind]}, {x.policyNo}</span>
                    <span>{say("net.repairType")}{" "}
                      {agency ? say("net.agency")
                        : say("net.insurerGarages")}</span>
                  </div>
                </Card>
                <label className={s.field}>{say("net.emirate")}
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
                          <span className={s.sub}>{g.emirate},{" "}
                            {say("net.about")} {g.km} km. {g.hours}</span>
                          <Chip tone="info">{g.repair === "agency"
                            ? say("net.agency") : say("net.garage")}</Chip>
                        </div>
                      </Card>
                    </li>
                  ))}
                </ul>
                {garagesFor(agency, garEm).length === 0
                  && <Empty>{say("net.nogarage")}</Empty>}
              </div>
            );
          })}
        </section>
      )}
      {medical.length + motor.length === 0
        && <Empty>{say("net.noactive")}</Empty>}
    </Wrap>
  );
}

function Wrap(p: { embedded: boolean; children: ReactNode }) {
  const say = useWords();
  return p.embedded ? (
    <section aria-labelledby="pt-net" className={s.stack}>
      <SectionHeader id="pt-net" title={say("net.title")}
        sub={say("net.sub")} />
      {p.children}
    </section>
  ) : (
    <PortalPage title={say("net.title")}
      lede={say("net.lede")}>
      {p.children}
    </PortalPage>
  );
}
