import { useMemo, useState } from "react";
import { brokerBook } from "../../broker-client/viewer";
import type { QuoteLink } from "../link";
import {
  FilePick, Problems, Template, Vehicles,
} from "./Parts";
import { readVehicles, VEHICLE_SAMPLE } from "./parse";
import { CompanyFields, RequestPage, useCompanyForm } from "./Request";
import { fleetRequestIn, type CompanyForm } from "./submit";
import { say } from "./words";
import s from "./corporate.module.css";

/**
 * `#/get-quote/fleet`: a company asks for a motor fleet quotation. The
 * company, its trade licence (a SAMPLE), the vehicle list (read from a
 * file by the demo's simulated reader), the current insurer and the
 * renewal date make one CRM opportunity and a task for the handler.
 */
export function FleetRequest(p: { link: QuoteLink | null;
  /** The company's own app: its details come filled in. */
  prefill?: Partial<CompanyForm>; embedded?: boolean }) {
  const today = brokerBook().today;
  const { f, set } = useCompanyForm(p.prefill);
  const [file, setFile] = useState({ text: "", name: "" });
  const read = useMemo(() => file.text === "" ? null
    : readVehicles(file.text, today), [file.text, today]);
  const rows = read?.rows ?? [];
  return (
    <RequestPage title={say("fleet.title")} lede={say("fleet.lede")}
      f={f} today={today} embedded={p.embedded === true}
      missing={rows.length === 0 ? say("needFile") : null}
      build={() => fleetRequestIn(f, rows, file.name, today,
        p.link)}>
      <CompanyFields f={f} set={set} today={today} />
      <fieldset className={s["group"]}>
        <legend>{say("vehicles")}</legend>
        <p className={s["demo"]}>{say("vehicles.help")}</p>
        <div className={s["row"]}>
          <Template text={VEHICLE_SAMPLE} fileName="vehicles-sample.csv" />
        </div>
        <FilePick kind="vehicle_list"
          sample={VEHICLE_SAMPLE} sampleName="vehicles-sample.csv"
          onText={(text, name) => setFile({ text, name })} />
        <Problems rows={read?.problems ?? []} />
        <Vehicles rows={rows} />
      </fieldset>
    </RequestPage>);
}
