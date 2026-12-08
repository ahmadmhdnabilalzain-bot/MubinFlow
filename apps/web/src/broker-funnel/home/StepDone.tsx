import { fils } from "@payroll/engine";
import { words } from "../../broker-docread/dates";
import { DownloadPdf } from "../../pdf";
import { Money } from "../../ui/Money";
import b from "../../ui/button.module.css";
import { certificateDoc, scheduleDoc } from "./docs";
import type { HomeSale } from "./model";
import { insurerName } from "./source";
import { say } from "./words";
import s from "../health/health.module.css";

/** Step seven: issued at once (Demo); schedule and certificate are
 * SAMPLES; "Set up your app" opens the client invite. */
export function StepDone(p: { sale: HomeSale; policyNo: string;
  onSetUp: () => void }) {
  const x = p.sale;
  return (
    <div data-done="issued">
      <section className={s["banner"]} role="status">
        <h2>{say("done.title")}</h2>
        <p>{say("done.text", { no: p.policyNo })}</p>
      </section>
      <section className={s["panel"]}>
        <dl className={s["sum"]}>
          <div><dt>{say("done.policy")}</dt>
            <dd data-testid="policy-no">{p.policyNo}</dd></div>
          <div><dt>{say("done.insurer")}</dt>
            <dd>{insurerName(x.insurerId)}</dd></div>
          <div><dt>{say("done.period")}</dt>
            <dd data-testid="cover-period">{say("done.periodText", {
              from: words(x.start), to: words(x.end) })}</dd></div>
          <div><dt>{say("done.receiptNo")}</dt><dd>{x.receiptNo}</dd></div>
          <div><dt>{say("done.total")}</dt><dd><Money
            value={fils(BigInt(x.totalFils))} size="lg" /></dd></div>
        </dl>
        <p className={s["hint"]}>{say("done.paid", { date:
          words(x.boughtOn), method: say(x.method === "card"
            ? "done.method.card" : "done.method.link") })}.{" "}
        {say("demo.panel")}</p>
        <div className={s["actions"]}>
          <DownloadPdf doc={() => scheduleDoc(x, p.policyNo)}
            filename={`schedule-${p.policyNo}`}
            label={say("done.schedule")} />
          <DownloadPdf doc={() => certificateDoc(x, p.policyNo)}
            filename={`certificate-${p.policyNo}`}
            label={say("done.cert")} />
        </div>
      </section>
      <section className={s["panel"]}>
        <h3 className={s["h3"]}>{say("done.setup")}</h3>
        <p>{say("done.setupHelp")}</p>
        <p className={s["hint"]}>{say("done.setupDemo")}</p>
        <div className={s["actions"]}>
          <button type="button" className={`${b["btn"]} ${b["primary"]}`}
            onClick={p.onSetUp}>{say("done.setup")}</button>
        </div>
      </section>
    </div>);
}
