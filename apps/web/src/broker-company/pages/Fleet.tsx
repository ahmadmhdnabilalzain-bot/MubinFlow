import { useState } from "react";
import { DayInput } from "../../broker-docread/DayInput";
import b from "../../ui/button.module.css";
import { Card } from "../../ui/kit/Card";
import { SectionHeader } from "../../ui/kit/SectionHeader";
import { Money } from "../../ui/Money";
import { useToast } from "../../ui/Toast";
import { Chip, Day, Empty } from "../../broker-portal/parts";
import { isLive } from "../../broker-portal/scope";
import { brokerBook } from "../../broker-client/viewer";
import type { ClientView } from "../../broker-client/scope";
import { certDoc, certNo, type CertFacts }
  from "../../broker-fleets/Certificate";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { aedToFils } from "../../broker-funnel/corporate/parse";
import { DownloadPdf } from "../../pdf";
import { addRequest, removeRequest, startDay } from "../fleetAsk";
import { useCompanyScope, useContact } from "../hooks";
import { openRequests, registrationState } from "../view";
import { CompanyPage, Figure } from "./Page";
import s from "../company.module.css";
import { say } from "../words";

type Mode = "add" | "remove";

/**
 * Fleet for the company: the vehicles with plates, their registration
 * state and a SAMPLE certificate for each (a PDF), and a request to add
 * or remove a vehicle. A request is a fleet endorsement on the staff
 * fleet page, marked as the company's, with a task for the account
 * handler; the insurer is a later step of the broker's.
 */
export function Fleet(p: { v: ClientView }) {
  const sc = useCompanyScope(p.v);
  const contact = useContact();
  const { lang } = useLocale();
  const { state, dispatch } = useDemo();
  const toast = useToast();
  const book = brokerBook();
  const today = book.today;
  const clientId = p.v.scope.clientId;
  const [mode, setMode] = useState<Mode | null>(null);
  const [cert, setCert] = useState<string | null>(null);
  const [f, setF] = useState({ make: "", model: "", year: "", value: "",
    plate: "", on: startDay(book, clientId, today), remove: "" });
  const [error, setError] = useState<string | null>(null);
  const pol = sc?.policies.find((x) => x.line === "motor" && isLive(x));
  if (sc === null || pol === undefined) {
    return (<CompanyPage title={say("fleet")}><Empty>
      {say("fleet.none")}</Empty></CompanyPage>);
  }
  const set = (k: keyof typeof f) => (e: { target: { value: string } }):
    void => { setF({ ...f, [k]: e.target.value }); setError(null); };
  const by = contact?.name ?? "Company contact";
  const mine = state.bkCoFleet.filter((x) => x.companyId === clientId);
  const asks = openRequests(state, mine, clientId,
    state.brokerFleetEndorsements).filter((r) =>
    mine.some((x) => x.id === r.id));
  const ask = { clientId, by, role: state.role, today,
    effectiveOn: f.on, endorsements: state.brokerFleetEndorsements };
  const sent = (what: string): void => {
    toast.show(say("fleet.sent", { what }));
    setMode(null);
    setError(null);
  };
  const send = (): void => {
    if (mode === "add") {
      const value = aedToFils(f.value);
      const year = /^\d{4}$/.test(f.year) ? Number(f.year) : 0;
      if (f.make.trim() === "" || f.model.trim() === "" ||
        f.plate.trim() === "") {
        setError("Enter the make, model and plate.");
      } else if (year < 1990 || year > 2027 || value === null ||
        value <= 0n) {
        setError("Enter a valid year and value in AED.");
      } else {
        const r = addRequest(book, ask, { make: f.make.trim(),
          model: f.model.trim(), year, valueFils: value,
          plate: f.plate.trim() });
        if ("error" in r) { setError(r.error); return; }
        dispatch({ type: "bkco-fleet-request", request: r.request });
        sent(`add ${f.plate.trim()}`);
        setF({ ...f, make: "", model: "", year: "", value: "",
          plate: "" });
      }
      return;
    }
    const v = pol.vehicles.find((x) => x.id === f.remove);
    if (v === undefined) { setError("Choose the vehicle to remove."); return; }
    const r = removeRequest(book, ask, v.id);
    if ("error" in r) { setError(r.error); return; }
    dispatch({ type: "bkco-fleet-request", request: r.request });
    sent(`remove ${v.plate}`);
  };
  const field = (label: string, el: React.ReactNode) =>
    <label className={s["field"]}>{label}{el}</label>;
  const open = pol.vehicles.find((v) => v.id === cert);
  const facts: CertFacts | null = open === undefined ? null
    : { policyNo: pol.policyNo, holder: sc.headName,
      insurer: pol.insurerName, vehicle: open.label, plate: open.plate,
      start: pol.start, end: pol.end };
  return (
    <CompanyPage title={say("fleet")}
      lede={`${pol.insurerName}, ${pol.planName}. ${pol.policyNo}.`}>
      <dl className={s["figures"]}>
        <Figure label={say("fleet.vehicles")} value={pol.vehicles.length} />
        <Figure label={say("fleet.ends")} value={formatDate(pol.end, lang)} />
      </dl>
      <p className={s["note"]}>{say("fleet.cost")}{" "}
        <Money value={pol.totalFils} /></p>
      <section aria-labelledby="co-vreq" className={s["stack"]}>
        <h2 id="co-vreq" className={s["name"]}>{say("ask")}</h2>
        <div className={s["tabs"]}>
          {(["add", "remove"] as const).map((m) => (
            <button key={m} type="button" className={s["pick"]}
              aria-pressed={mode === m} onClick={() => {
                setMode(mode === m ? null : m);
                setError(null);
              }}>{m === "add" ? say("fleet.ask.add")
                : say("fleet.ask.remove")}</button>))}
        </div>
        {mode !== null && (
          <form className={s["form"]} onSubmit={(e) => {
            e.preventDefault();
            send();
          }}>
            {mode === "add" ? (
              <div className={s["two"]}>
                {field("Make", <input value={f.make}
                  onChange={set("make")} />)}
                {field("Model", <input value={f.model}
                  onChange={set("model")} />)}
                {field("Year", <input inputMode="numeric" value={f.year}
                  onChange={set("year")} />)}
                {field("Value (AED)", <input inputMode="decimal"
                  value={f.value} onChange={set("value")} />)}
                {field("Plate", <input value={f.plate}
                  onChange={set("plate")} />)}
                {field("Cover from", <DayInput value={f.on}
                  onChange={(v) => set("on")({ target: { value: v } })}
                />)}
              </div>) : (
              <div className={s["two"]}>
                {field("Vehicle to remove", <select value={f.remove}
                  onChange={set("remove")}>
                  <option value="">{say("choose")}</option>
                  {pol.vehicles.map((v) => <option key={v.id} value={v.id}>
                    {v.plate}, {v.label}</option>)}</select>)}
                {field("Cover ends", <DayInput value={f.on}
                  onChange={(v) => set("on")({ target: { value: v } })}
                />)}
              </div>)}
            <p className={s["note"]}>{say("fleet.note")}</p>
            {error !== null && <p role="alert" className={s["error"]}>
              {error}</p>}
            <div className={s["row"]}>
              <button type="submit"
                className={`${b["btn"]} ${b["primary"]}`}>
                {say("send")}</button></div>
          </form>)}
        {mine.length > 0 && (
          <ul className={s["list"]} data-testid="fleet-requests">
            {asks.map((r) => (
              <li key={r.id} className={s["member"]}>
                <span className={s["item"]}>
                  <span className={s["name"]}>{r.what}</span>
                  <span className={s["sub"]}>{r.next}</span></span>
                <Chip tone="info">{r.stand}</Chip>
              </li>))}
          </ul>)}
      </section>
      <section aria-labelledby="co-veh" className={s["stack"]}>
        <SectionHeader id="co-veh" title={say("fleet.vehicles")} />
        <ul className={s["list"]} data-testid="fleet-list">
          {pol.vehicles.map((v) => {
            const reg = registrationState(v.registrationExpiry, today);
            return (
              <li key={v.id} className={s["member"]} data-vehicle={v.id}>
                <span className={s["item"]}>
                  <span className={s["name"]}>{v.label}</span>
                  <span className={s["sub"]}>{v.plate} · {say("reg.ends")}{" "}
                    <Day iso={v.registrationExpiry} />
                    {reg !== null && (<>{" "}
                      <span data-testid="reg-tag" data-reg={reg}>
                        <Chip tone={reg === "expired" ? "critical"
                          : "attention"}>{reg === "expired"
                          ? say("reg.expired") : say("reg.renew")}</Chip>
                      </span></>)}</span></span>
                <button type="button" className={s["pick"]}
                  aria-label={`Certificate of ${v.plate}`}
                  onClick={() => setCert(v.id)}>{say("certificate")}
                </button>
              </li>);
          })}
        </ul>
      </section>
      {open !== undefined && facts !== null && (
        <Card container pad="md">
          <div className={s["card"]} data-testid="vehicle-certificate">
            <span className={s["sub"]}>{pol.insurerName}</span>
            <span className={s["name"]}>{say("certificate.title")}</span>
            <span>{open.label}, {open.plate}</span>
            <span className={s["sub"]}>{pol.policyNo}. Valid to{" "}
              <Day iso={pol.end} /></span>
          </div>
          <p className={s["note"]}>{say("cert.sample")}.{" "}
            {say("cert.demo")}</p>
          <div className={s["row"]}>
            <DownloadPdf menu={false} label={say("certificate.open")}
              filename={`${certNo(facts)}.sample.pdf`}
              doc={() => certDoc(facts, today)} />
            <button type="button" className={s["pick"]}
              onClick={() => setCert(null)}>{say("certificate.close")}
            </button>
          </div>
        </Card>)}
    </CompanyPage>);
}
