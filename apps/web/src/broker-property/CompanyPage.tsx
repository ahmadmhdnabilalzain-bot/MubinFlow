import { useState } from "react";
import { fils } from "@payroll/engine";
import { DownloadPdf } from "../pdf";
import { Button } from "../ui/Button";
import { Money } from "../ui/Money";
import { StatusPill } from "../ui/templates";
import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { brokerBook } from "../broker-client/viewer";
import { useContact } from "../broker-company/hooks";
import { useDemo } from "../demo/state";
import b from "../ui/button.module.css";
import { CLAIM_KINDS, claimProblem, nextClaimStatus,
  type PropertyClaimKind } from "./claims";
import { certificateDoc, scheduleDoc } from "./docs";
import { effectiveProblem, figuresForAdd, figuresForChange } from
  "./endorse";
import { aedToFils, emptyLocation, locationOf, type LocationForm } from
  "./form";
import { Field, Pick, Text } from "./Parts";
import type { PropertyPolicy } from "./policy";
import { allPolicies } from "./state";
import { SUM_KEYS, type Sums } from "./types";
import { aedText, locationTotal, policiesOf, quotesForClient } from
  "./view";
import { BUILDING_NAME, CLAIM_NAME, CLAIM_NEXT, CLAIM_STATUS,
  COVER_NAME, END_STATUS, PLAN_LINE, say, W } from "./words";
import s from "./property.module.css";

const SUM_WORD = { building: "building", contents: "contents",
  fitOut: "fit-out", stock: "stock", machinery: "machinery" } as const;

/**
 * `#/client/property`: a company's property policies per location, the
 * quotations to answer, the schedule and certificate (sample PDFs),
 * changes (add a location, change a sum, with the pro-rata charge),
 * claims (fire, water, theft, machinery breakdown, with photos) and
 * the premium to pay. Only the company's own records are read.
 */
export function CompanyProperty(p: { clientId: string }) {
  const { lang } = useLocale();
  const { state, dispatch } = useDemo();
  const contact = useContact();
  const who = contact?.name ?? "Company contact";
  const today = brokerBook().today;
  const day = (iso: string): string => formatDate(iso, lang);
  const policies = policiesOf(state.bkProperty, p.clientId);
  const quotes = quotesForClient(state.bkProperty, p.clientId).filter((q) =>
    q.status !== "draft");
  const mine = new Set(policies.map((x) => x.id));
  const changes = state.bkProperty.endorsements.filter((e) =>
    mine.has(e.policyId) && !e.undone);
  const claims = state.bkProperty.claims.filter((c) => mine.has(c.policyId));
  const placementOf = (pol: PropertyPolicy) =>
    state.bkProperty.placements.find((x) => x.policyId === pol.id &&
      x.source === "quote");
  const paidOn = (pol: PropertyPolicy): string | null =>
    placementOf(pol)?.paidOn ?? null;
  const dueFor = (pol: PropertyPolicy) => state.bkProperty.placements
    .find((x) => x.policyId === pol.id && x.source === "quote" &&
      x.policyNo !== null && x.paidOn === null);
  return (
    <div className={s["inner"]}>
      <div>
        <h1 className={s["title"]}>{W.appTitle}</h1>
        <p className={s["lede"]}>{W.appLede}</p>
      </div>
      <div className={s["row"]}>
        <a className={`${b["btn"]} ${b["primary"]}`}
          href="#/client/request/property">{W.askShort}</a>
      </div>
      {quotes.length > 0 && (
        <section className={s["inner"]} aria-labelledby="cp-q"
          data-testid="company-property-quotes">
          <h2 id="cp-q" className={s["h2"]}>{W.quotesWaiting}</h2>
          {quotes.map((q) => (
            <div key={q.id} className={s["card"]}>
              <div className={s["cardHead"]}>
                <span className={s["name"]}>{say("quoteTitle",
                  { id: q.id })}</span>
                <StatusPill tone={q.status === "accepted" ? "ok"
                  : "neutral"}>{q.status === "accepted"
                    ? W.acceptedOn.replace("{day}", day(q.acceptance!.on))
                    : q.validUntil === null ? "" : say("openUntil",
                      { day: day(q.validUntil) })}</StatusPill></div>
              <p className={s["sub"]}>{q.survey.required ? W.surveyFlag
                : W.surveyNoFlag}</p>
              <ul className={s["list"]}>{q.options.map((o) => {
                const net = o.netFils + q.brokerFee;
                const total = fils(net + net * 5n / 100n);
                return (
                  <li key={o.id} className={s["card"]}>
                    <span className={s["name"]}>{o.insurerName}</span>
                    <span><Money value={total} size="sm" /></span>
                    <ul className={s["recs"]}>
                      {o.deductibles.slice(0, 2).map((d) => (
                        <li key={d.label}>{d.label}: {d.text}</li>))}
                    </ul>
                    {(q.status === "issued" || q.status === "shared") &&
                      <Button variant="primary" data-testid="accept"
                        onClick={() => dispatch({ type: "bkp-accept",
                          quoteId: q.id, optionId: o.id, by: who,
                          on: today })}>{W.accept}</Button>}
                    {q.acceptance?.optionId === o.id && <StatusPill
                      tone="ok">{W.acceptedOn.replace("{day}",
                        day(q.acceptance.on))}</StatusPill>}
                  </li>);
              })}</ul>
              {(q.status === "issued" || q.status === "shared") &&
                <p className={s["note"]}>{W.accepting}</p>}
            </div>))}
        </section>)}
      <section className={s["inner"]} aria-labelledby="cp-pol">
        <h2 id="cp-pol" className={s["h2"]}>{W.policies}</h2>
        {policies.length === 0 && <p className={s["note"]}>{W.appNone}</p>}
        {policies.map((pol) => {
          const due = dueFor(pol);
          return (
            <div key={pol.id} className={s["card"]}
              data-testid="company-property-policy">
              <div className={s["cardHead"]}>
                <span className={s["name"]}>{PLAN_LINE[pol.line]}</span>
                <StatusPill tone="ok">{day(pol.start)} to {day(pol.end)}
                </StatusPill></div>
              <p className={s["sub"]}>{pol.insurerName}. {pol.policyNo}.{" "}
                {W.yearly} <Money value={pol.totalFils} size="sm" /></p>
              <ul className={s["list"]}>{pol.locations.map((l) => (
                <li key={l.id} className={s["card"]}>
                  <span className={s["name"]}>{l.label}</span>
                  <span className={s["sub"]}>{l.area}, {l.emirate}.{" "}
                    {BUILDING_NAME[l.building]}.</span>
                  <span>{say("insuredAt", { where: "" }).trim()}{" "}
                    <Money value={fils(locationTotal(l))} size="sm" />
                  </span></li>))}</ul>
              <p className={s["sub"]}>{pol.lines.map((l) =>
                COVER_NAME[l.code]).join(", ")}</p>
              <div className={s["row"]}>
                <DownloadPdf label={W.sampleSchedule} menu={false}
                  doc={() => scheduleDoc(pol)} />
                <DownloadPdf label={W.sampleCertificate} menu={false}
                  doc={() => certificateDoc(pol)} />
              </div>
              {due !== undefined && (
                <div className={s["row"]}>
                  <span>{W.premiumDue} <Money value={fils(BigInt(
                    due.totalFils))} size="sm" /></span>
                  <Button variant="primary" data-testid="pay-premium"
                    onClick={() => dispatch({ type: "bkp-paid",
                      id: due.id, by: who, on: today })}>
                    {W.payCard}</Button></div>)}
              {paidOn(pol) !== null && <p className={s["note"]}>
                {say("paid", { day: day(paidOn(pol)!) })}</p>}
            </div>);
        })}
      </section>
      <ChangeForm policies={policies} who={who} today={today} />
      {changes.length > 0 && (
        <section className={s["inner"]} aria-labelledby="cp-ch">
          <h2 id="cp-ch" className={s["h2"]}>{W.yourChanges}</h2>
          <ul className={s["list"]} data-testid="company-property-changes">
            {changes.map((e) => (
              <li key={e.id} className={s["card"]}>
                <div className={s["cardHead"]}>
                  <span className={s["name"]}>{e.kind === "add-location"
                    ? W.addLoc : W.changeSum}: {e.location.label}</span>
                  <StatusPill tone={e.status === "applied" ? "ok"
                    : "neutral"}>{END_STATUS[e.status][0]}</StatusPill>
                </div>
                <p className={s["sub"]}>{END_STATUS[e.status][1]}{" "}
                  <Money value={e.figures.totalFils} size="sm" /></p>
              </li>))}
          </ul>
        </section>)}
      <ClaimForm policies={policies} who={who} today={today}
        clientId={p.clientId} />
      <section className={s["inner"]} aria-labelledby="cp-cl">
        <h2 id="cp-cl" className={s["h2"]}>{W.yourClaims}</h2>
        {claims.length === 0 ? <p className={s["note"]}>{W.noClaims}</p> : (
          <ul className={s["list"]} data-testid="company-property-claims">
            {claims.map((c) => (
              <li key={c.id} className={s["card"]}>
                <div className={s["cardHead"]}>
                  <span className={s["name"]}>{c.id}: {CLAIM_NAME[c.kind]}
                  </span>
                  <StatusPill tone={c.status === "settled" ? "ok"
                    : "neutral"}>{CLAIM_STATUS[c.status]}</StatusPill>
                </div>
                <p className={s["sub"]}>{day(c.lossOn)}. {c.description}{" "}
                  {say("photosN", { n: c.photos.length })}.</p>
                <p className={s["sub"]}>{nextClaimStatus(c.status) === null
                  ? CLAIM_NEXT.settled : CLAIM_NEXT[c.status]}</p>
              </li>))}
          </ul>)}
      </section>
      <p className={s["note"]}>{W.demo}</p>
    </div>);
}

function ChangeForm(p: { policies: readonly PropertyPolicy[];
  who: string; today: string }) {
  const { dispatch } = useDemo();
  const [pid, setPid] = useState(p.policies[0]?.id ?? "");
  const [kind, setKind] = useState<"add-location" | "change-sum">(
    "add-location");
  const [on, setOn] = useState(p.today);
  const [loc, setLoc] = useState<LocationForm>(emptyLocation(1, "factory"));
  const [pick, setPick] = useState("");
  const [sums, setSums] = useState<Record<string, string>>({});
  const [msg, setMsg] = useState("");
  const state = useDemo().state;
  const pol = allPolicies(state.bkProperty).find((x) => x.id ===
    (pid === "" ? p.policies[0]?.id : pid));
  if (pol === undefined) return (
    <section className={s["inner"]}><h2 className={s["h2"]}>
      {W.changeTitle}</h2><p className={s["note"]}>{W.noPolicies}</p>
    </section>);
  const bad = effectiveProblem(pol, on, p.today);
  const target = pol.locations.find((l) => l.id === pick) ??
    pol.locations[0]!;
  const nextSums = (): Sums => {
    const out = { ...target.sums };
    for (const k of SUM_KEYS) {
      const v = sums[k];
      if (v !== undefined && v !== "") out[k] = aedToFils(v) ?? out[k];
    }
    return out;
  };
  const added = locationOf({ ...loc, id: `loc-${pol.id}-${String(
    pol.locations.length + 1)}`, building$: loc.building$ }, pol.locations
    .length);
  const preview = bad !== null ? null : kind === "add-location"
    ? { figures: figuresForAdd(pol, added, on), location: added }
    : figuresForChange(pol, target.id, nextSums(), on);
  const send = (): void => {
    if (preview === null) { setMsg(W.needChange); return; }
    if (kind === "add-location" && (loc.label.trim() === "" ||
      SUM_KEYS.every((k) => (aedToFils(loc[`${k}$`]) ?? 0n) === 0n))) {
      setMsg(W.needChange);
      return;
    }
    dispatch({ type: "bkp-endorse", endorsement: { policyId: pol.id,
      clientId: pol.clientId, kind, effectiveOn: on,
      location: preview.location,
      previousSums: kind === "change-sum" ? target.sums : null,
      figures: preview.figures, requestedBy: p.who, by: p.who,
      role: "employee", on: p.today } });
    setMsg(W.changeSent);
  };
  const f = preview?.figures;
  return (
    <section className={s["inner"]} aria-labelledby="cp-chg"
      data-testid="change-form">
      <h2 id="cp-chg" className={s["h2"]}>{W.changeTitle}</h2>
      <div className={s["two"]}>
        <Pick label={W.chooseOne} value={pol.id}
          options={p.policies.map((x) => x.id)}
          name={(v) => p.policies.find((x) => x.id === v)?.policyNo ?? v}
          onChange={setPid} />
        <Pick label={W.changeKind} value={kind}
          options={["add-location", "change-sum"] as const}
          name={(v) => v === "add-location" ? W.addLoc : W.changeSum}
          onChange={setKind} id="change-kind" />
        <Text label={W.effective} value={on} type="date"
          onChange={setOn} />
      </div>
      {kind === "add-location" ? (<>
        <div className={s["two"]}>
          <Text label={W.newLocationName} value={loc.label}
            onChange={(v) => setLoc({ ...loc, label: v })} />
          <Text label={W.locArea} value={loc.area}
            onChange={(v) => setLoc({ ...loc, area: v })} />
        </div>
        <div className={s["three"]}>{SUM_KEYS.map((k) => (
          <Text key={k} label={say("newSum", { what: SUM_WORD[k] })}
            value={loc[`${k}$`]} inputMode="numeric"
            onChange={(v) => setLoc({ ...loc, [`${k}$`]: v })} />))}
        </div></>) : (<>
        <Pick label={W.chooseLocation} value={target.id}
          options={pol.locations.map((l) => l.id)}
          name={(v) => pol.locations.find((l) => l.id === v)?.label ?? v}
          onChange={setPick} />
        <div className={s["three"]}>{SUM_KEYS.map((k) => (
          <Field key={k} label={say("newSum", { what: SUM_WORD[k] })}>
            <input inputMode="numeric" value={sums[k] ?? ""}
              placeholder={String(Number(target.sums[k] / 100n))}
              onChange={(e) => setSums({ ...sums,
                [k]: e.target.value })} /></Field>))}</div></>)}
      {bad !== null && <p className={s["sub"]} role="status">{bad}</p>}
      {f !== undefined && (
        <div className={s["card"]} data-testid="change-preview">
          <span className={s["name"]}>{W.previewTitle}</span>
          <p>{f.totalFils < 0n ? say("credit", { amount: aedText(
            fils(-f.totalFils)) }) : say("charge", { amount: aedText(
            f.totalFils) })}</p>
          <p className={s["sub"]}>{say("workingLine", {
            annual: aedText(fils(f.annualFils < 0n ? -f.annualFils
              : f.annualFils)), days: f.daysRemaining,
            term: f.termDays, pro: aedText(fils(f.proRataFils < 0n
              ? -f.proRataFils : f.proRataFils)),
            vat: aedText(fils(f.vatFils < 0n ? -f.vatFils
              : f.vatFils)) })}</p></div>)}
      {msg !== "" && <p role="status" className={s["note"]}>{msg}</p>}
      <div className={s["row"]}>
        <Button variant="primary" onClick={send}
          data-testid="send-change">{W.sendChange}</Button></div>
    </section>);
}

function ClaimForm(p: { policies: readonly PropertyPolicy[]; who: string;
  today: string; clientId: string }) {
  const { dispatch, state } = useDemo();
  const [pid, setPid] = useState(p.policies[0]?.id ?? "");
  const pol = p.policies.find((x) => x.id === pid) ?? p.policies[0];
  const [loc, setLoc] = useState("");
  const [kind, setKind] = useState<PropertyClaimKind>("water");
  const [lossOn, setLossOn] = useState(p.today);
  const [what, setWhat] = useState("");
  const [est, setEst] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [msg, setMsg] = useState("");
  if (pol === undefined) return null;
  const locationId = loc === "" ? pol.locations[0]!.id : loc;
  const send = (): void => {
    const why = claimProblem({ lossOn, description: what, photos,
      locationId }, p.today, pol.start);
    if (why !== null) { setMsg(why); return; }
    const id = `pclm-${String(state.bkProperty.next.claim).padStart(3,
      "0")}`;
    dispatch({ type: "bkp-claim", claim: { policyId: pol.id,
      clientId: p.clientId, locationId, kind, lossOn, description:
      what.trim(), estimateFils: aedToFils(est) ?? 0n, photos,
      reportedBy: p.who, on: p.today } });
    setMsg(say("claimSent", { id }));
    setWhat(""); setPhotos([]); setEst("");
  };
  return (
    <section className={s["inner"]} aria-labelledby="cp-new"
      data-testid="claim-form">
      <h2 id="cp-new" className={s["h2"]}>{W.claimTitle}</h2>
      <div className={s["two"]}>
        <Pick label={W.chooseOne} value={pol.id}
          options={p.policies.map((x) => x.id)}
          name={(v) => p.policies.find((x) => x.id === v)?.policyNo ?? v}
          onChange={setPid} />
        <Pick label={W.chooseLocation} value={locationId}
          options={pol.locations.map((l) => l.id)}
          name={(v) => pol.locations.find((l) => l.id === v)?.label ?? v}
          onChange={setLoc} />
        <Pick label={W.claimKind} value={kind} options={CLAIM_KINDS}
          name={(v) => CLAIM_NAME[v]} onChange={setKind} id="claim-kind" />
        <Text label={W.claimDay} value={lossOn} type="date"
          onChange={setLossOn} />
      </div>
      <Field label={W.claimWhat}>
        <textarea value={what} data-testid="claim-what"
          onChange={(e) => setWhat(e.target.value)} /></Field>
      <Text label={W.claimEstimate} value={est} inputMode="numeric"
        onChange={setEst} />
      <div className={s["row"]}>
        <Button variant="secondary" data-testid="add-photo"
          onClick={() => setPhotos([...photos,
            `photo-${String(photos.length + 1)}-sample.jpg`])}>
          {W.addPhoto}</Button>
        <span className={s["sub"]}>{say("photosN", { n: photos.length })}
        </span></div>
      <p className={s["note"]}>{W.photoNote}</p>
      {msg !== "" && <p role="status" className={s["note"]}
        data-testid="claim-msg">{msg}</p>}
      <div className={s["row"]}>
        <Button variant="primary" data-testid="send-claim" onClick={send}>
          {W.startClaim}</Button></div>
    </section>);
}
