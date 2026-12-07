import { W } from "./words";
import s from "./broker-docread.module.css";

/** The link to the sample pack, for a page that asks for a paper. */
export function SamplesLink(p: { label?: string }) {
  return (
    <a className={s.link} href="#/broker-docread/samples">
      {p.label ?? W.samplesLink}</a>
  );
}
