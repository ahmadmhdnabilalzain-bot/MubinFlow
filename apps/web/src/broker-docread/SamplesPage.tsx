import { useState } from "react";
import { Card } from "../ui/kit";
import { PageHead } from "../ui/templates";
import b from "../ui/button.module.css";
import { samplePng } from "./card-image";
import { download } from "./download";
import { KIND_TITLE } from "./kinds";
import {
  packZip, samplePack, samplePdf, sampleCsv, sampleXlsx, SAMPLE_PAPERS,
  SAMPLE_SHEETS,
} from "./samples";
import { W } from "./words";
import tp from "../ui/templates/templates.module.css";
import s from "./broker-docread.module.css";

const XLSX = "application/vnd.openxmlformats-officedocument." +
  "spreadsheetml.sheet";
const btn = `${b["btn"]} ${b["secondary"]}`;

/**
 * `#/broker-docread/samples`: the SAMPLE pack the presenter downloads
 * and then uploads on any page that asks for a paper. Everything is made
 * here, in the browser, from fictional data.
 */
export function SamplesPage() {
  const [say, setSay] = useState("");
  const zip = async (): Promise<void> => {
    setSay(W.makingZip);
    try {
      download("sample-documents.zip", packZip(await samplePack(samplePng)),
        "application/zip");
      setSay("");
    } catch {
      setSay(W.zipFailed);
    }
  };
  return (
    <div className={tp["page"]}>
      <PageHead title={W.packTitle} lede={W.packLede}
        state={{ word: W.stateWord }} />
      <p className={s.honest}>{W.demo} {W.packWhy}</p>
      <div className={s.row}>
        <button type="button" className={`${b["btn"]} ${b["primary"]}`}
          onClick={() => void zip()}>{W.packAll}</button>
        <span role="status" className={s.muted}>{say}</span>
      </div>
      <ul className={`${s.list} ${s.pack}`} aria-label={W.packTitle}>
        {SAMPLE_PAPERS.map((d) => (
          <li key={d.id}><Card className={s.item}>
            <strong>{d.title}</strong>
            <small>{KIND_TITLE[d.kind]}. {d.shows === "" ? W.clean
              : d.shows}.</small>
            <div className={s.sampleBtns}>
              <button type="button" className={btn} aria-label={
                `${d.title}: ${W.pdf}`} onClick={() => download(
                `${d.id}.pdf`, samplePdf(d), "application/pdf")}>
                {W.pdf}</button>
              <button type="button" className={btn} aria-label={
                `${d.title}: ${W.png}`} onClick={() => {
                void samplePng(d).then((x) => download(`${d.id}.png`, x,
                  "image/png"));
              }}>{W.png}</button>
            </div>
          </Card></li>
        ))}
        {SAMPLE_SHEETS.map((d) => (
          <li key={d.id}><Card className={s.item}>
            <strong>{d.title}</strong>
            <small>{KIND_TITLE[d.kind]}. {d.shows}.</small>
            <div className={s.sampleBtns}>
              <button type="button" className={btn} aria-label={
                `${d.title}: ${W.csv}`} onClick={() => download(
                `${d.id}.csv`, sampleCsv(d), "text/csv")}>{W.csv}</button>
              <button type="button" className={btn} aria-label={
                `${d.title}: ${W.xlsx}`} onClick={() => download(
                `${d.id}.xlsx`, sampleXlsx(d), XLSX)}>{W.xlsx}</button>
            </div>
          </Card></li>
        ))}
      </ul>
    </div>
  );
}
