import { useState } from "react";
import b from "../../ui/button.module.css";
import { Card } from "../../ui/kit/Card";
import { SectionHeader } from "../../ui/kit/SectionHeader";
import { Money } from "../../ui/Money";
import { useToast } from "../../ui/Toast";
import { Chip, Day, Empty } from "../../broker-portal/parts";
import { isLive } from "../../broker-portal/scope";
import { brokerBook } from "../../broker-client/viewer";
import type { ClientView } from "../../broker-client/scope";
import { useDemo } from "../../demo/state";
import { formatDate } from "../../i18n/format";
import { useLocale } from "../../i18n/LocaleProvider";
import { aedToFils } from "../../broker-funnel/corporate/parse";
import { useCompanyScope, useContact } from "../hooks";
import { CompanyPage, Figure } from "./Page";
import s from "../company.module.css";

type Mode = "add" | "remove";

/**
 * Fleet for the company: the vehicles with plates and a SAMPLE
 * certificate for each, and a request to add or remove a vehicle. The
 * request is recorded and shown to the broker's staff on the fleet page
 * as a company request; the insurer is a later step of the broker's.
 */
export function Fleet(p: { v: ClientView }) {
  const sc = useCompanyScope(p.v);
  const contact = useContact();
  const { lang } = useLocale();
  const { state, dispatch } = useDemo();
  const toast = useToast();
  const today = brokerBook().today;
  const [mode, setMode] = useState<Mode | null>(null);
  const [cert, setCert] = useState<string | null>(null);
  const [f, setF] = useState({ make: "", model: "", year: "", value: "",
    plate: "", on: today, remove: "" });
  const [error, setError] = useState<string | null>(null);
  const pol = sc?.policies.find((x) => x.line === "motor" && isLive(x));
  if (sc === null || pol === undefined) {
    return (<CompanyPage title="Fleet"><Empty>Your company has no
      fleet policy in force.</Empty></CompanyPage>);
  }
  const set = (k: keyof typeof f) => (e: { target: { value: string } }):
    void => { setF({ ...f, [k]: e.target.value }); setError(null); };
  const by = contact?.name ?? "Company contact";
  const mine = state.bkCoFleet.filter((x) =>
    x.companyId === p.v.scope.clientId);
  const stamp = { by, on: today };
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
      } else if (f.on < today) {
        setError("The start date cannot be in the past.");
      } else {
        dispatch({ type: "bkco-fleet-request", request: { ...stamp,
          companyId: p.v.scope.clientId, kind: "fleet-add",
          vehicle: { make: f.make.trim(), model: f.model.trim(), year,
            valueFils: value, plate: f.plate.trim() },
          vehicleId: null, plate: f.plate.trim(), effectiveOn: f.on,
          note: "" } });
        toast.show(`Requested: add ${f.plate.trim()}. Your account ` +
          "handler takes it up.");
        setMode(null);
        setF({ ...f, make: "", model: "", year: "", value: "",
          plate: "" });
      }
      return;
    }
    const v = pol.vehicles.find((x) => x.id === f.remove);
    if (v === undefined) { setError("Choose the vehicle to remove."); return; }
    dispatch({ type: "bkco-fleet-request", request: { ...stamp,
      companyId: p.v.scope.clientId, kind: "fleet-remove", vehicle: null,
      vehicleId: v.id, plate: v.plate, effectiveOn: f.on, note: "" } });
    toast.show(`Requested: remove ${v.plate}. Your account handler ` +
      "takes it up.");
    setMode(null);
  };
  const field = (label: string, el: React.ReactNode) =>
    <label className={s["field"]}>{label}{el}</label>;
  const open = pol.vehicles.find((v) => v.id === cert);
  return (
    <CompanyPage title="Fleet"
      lede={`${pol.insurerName}, ${pol.planName}. ${pol.policyNo}.`}>
      <dl className={s["figures"]}>
        <Figure label="Vehicles" value={pol.vehicles.length} />
        <Figure label="Cover ends" value={formatDate(pol.end, lang)} />
      </dl>
      <p className={s["note"]}>Yearly cost <Money value={pol.totalFils} /></p>
      <section aria-labelledby="co-vreq" className={s["stack"]}>
        <h2 id="co-vreq" className={s["name"]}>Ask for a change</h2>
        <div className={s["tabs"]}>
          {(["add", "remove"] as const).map((m) => (
            <button key={m} type="button" className={s["pick"]}
              aria-pressed={mode === m} onClick={() => {
                setMode(mode === m ? null : m);
                setError(null);
              }}>{m === "add" ? "Request to add a vehicle"
                : "Request to remove a vehicle"}</button>))}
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
                {field("Cover from", <input type="date" value={f.on}
                  min={today} onChange={set("on")} />)}
              </div>) : (
              <div className={s["two"]}>
                {field("Vehicle to remove", <select value={f.remove}
                  onChange={set("remove")}>
                  <option value="">Choose</option>
                  {pol.vehicles.map((v) => <option key={v.id} value={v.id}>
                    {v.plate}, {v.label}</option>)}</select>)}
                {field("Cover ends", <input type="date" value={f.on}
                  min={today} onChange={set("on")} />)}
              </div>)}
            <p className={s["note"]}>Your broker works out the charge or
              credit for the rest of the policy year and asks the insurer.
              Demo: nothing is sent to an insurer.</p>
            {error !== null && <p role="alert" className={s["error"]}>
              {error}</p>}
            <div className={s["row"]}>
              <button type="submit"
                className={`${b["btn"]} ${b["primary"]}`}>
                Send the request</button></div>
          </form>)}
        {mine.length > 0 && (
          <ul className={s["list"]} data-testid="fleet-requests">
            {mine.map((x) => (
              <li key={x.id} className={s["member"]}>
                <span className={s["item"]}>
                  <span className={s["name"]}>{x.kind === "fleet-add"
                    ? "Add" : "Remove"} {x.plate}</span>
                  <span className={s["sub"]}>From <Day iso={x.effectiveOn} />
                  </span></span>
                <Chip tone="info">{x.status === "requested" ? "Requested"
                  : "With your account handler"}</Chip>
              </li>))}
          </ul>)}
      </section>
      <section aria-labelledby="co-veh" className={s["stack"]}>
        <SectionHeader id="co-veh" title="Vehicles" />
        <ul className={s["list"]} data-testid="fleet-list">
          {pol.vehicles.map((v) => (
            <li key={v.id} className={s["member"]} data-vehicle={v.id}>
              <span className={s["item"]}>
                <span className={s["name"]}>{v.label}</span>
                <span className={s["sub"]}>{v.plate} · registration ends{" "}
                  <Day iso={v.registrationExpiry} /></span></span>
              <button type="button" className={s["pick"]}
                aria-label={`Certificate of ${v.plate}`}
                onClick={() => setCert(v.id)}>Certificate</button>
            </li>))}
        </ul>
      </section>
      {open !== undefined && (
        <Card container pad="md">
          <div className={s["card"]} data-testid="vehicle-certificate">
            <span className={s["sub"]}>{pol.insurerName}</span>
            <span className={s["name"]}>Insurance certificate</span>
            <span>{open.label}, {open.plate}</span>
            <span className={s["sub"]}>{pol.policyNo}. Valid to{" "}
              <Day iso={pol.end} /></span>
          </div>
          <button type="button" className={s["pick"]}
            onClick={() => setCert(null)}>Close the certificate</button>
        </Card>)}
    </CompanyPage>);
}
