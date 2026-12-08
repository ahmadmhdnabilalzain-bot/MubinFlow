import { DocumentUpload } from "../../broker-docread/DocumentUpload";
import type { BrokerReading } from "../../broker-docread/types";
import b from "../../ui/button.module.css";
import type { Form } from "./form";
import { say } from "./words";
import s from "../health/health.module.css";

const EMIRATE_NAME = { dubai: "Dubai", "abu-dhabi": "Abu Dhabi",
  sharjah: "Sharjah" } as const;

/** Step four: the title deed (an owner) or the tenancy contract (a
 * tenant), read by the document reader. Notes never stop the buyer. */
export function StepPapers(p: { form: Form; onRead: (r: BrokerReading) =>
  void; onBack: () => void; onNext: () => void }) {
  const owner = p.form.tenure === "owner";
  return (
    <section className={s["form"]}>
      <h2 className={s["h2"]}>{say("step.papers")}</h2>
      <p className={s["hint"]}>{say(owner ? "papers.lede.owner"
        : "papers.lede.tenant")}</p>
      <DocumentUpload kind={owner ? "title_deed" : "tenancy_contract"}
        onRead={p.onRead} context={{ formName: p.form.contact.name,
          formEmirate: EMIRATE_NAME[p.form.emirate],
          formArea: Number(p.form.area) || 0, purpose: "home" }} />
      <p className={s["hint"]}>{say("papers.optional")}</p>
      <div className={s["actions"]}>
        <button type="button" className={`${b["btn"]} ${b["secondary"]}`}
          onClick={p.onBack}>{say("back")}</button>
        <button type="button" className={`${b["btn"]} ${b["primary"]}`}
          onClick={p.onNext}>{say("papers.skip")}</button>
      </div>
    </section>);
}
