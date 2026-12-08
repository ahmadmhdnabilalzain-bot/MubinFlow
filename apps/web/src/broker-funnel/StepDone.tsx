import { formatAed, type Fils } from "@payroll/engine";
import { inviteHref, inviteToken } from "../broker-client/invite";
import { useDemo } from "../demo/state";
import { words } from "../broker-docread/dates";
import { DownloadPdf } from "../pdf";
import b from "../ui/button.module.css";
import { addDays } from "./days";
import { certificateDoc, receiptDoc } from "./docs";
import type { Journey } from "./types";
import { addYears } from "./validate";
import { useSay } from "./words";
import s from "./funnel.module.css";

/** Step five: the policy is issued at once (Demo). Certificate and
 * receipt are SAMPLES; "Set up your app" opens the client invite, so
 * the client lands in the app and sees the new policy. */
export function StepDone(p: { j: Journey; onNew(): void }) {
  const say = useSay();
  const { state, dispatch } = useDemo();
  const { j } = p;
  const setUp = (): void => {
    const clientId = j.clientId as string;
    const token = inviteToken(clientId, j.paidOn as string);
    dispatch({ type: "broker-invite-send", clientId, token,
      on: j.paidOn as string, by: state.role });
    location.hash = inviteHref(token);
  };
  const from = j.paidOn ?? "";
  const period = from === "" ? "-" : say("done.periodText", {
    from: words(from), to: words(addDays(addYears(from, 1), -1)) });
  return (
    <section className={s["done"]}>
      <h1 className={s["title"]}>{say("done.title")}</h1>
      <p className={s["lede"]}>{say("done.lede")}</p>
      <dl className={s["sum"]}>
        <dt>{say("done.policy")}</dt>
        <dd className={s["big"]} data-testid="policy-no">{j.policyNo}</dd>
        <dt>{say("done.insurer")}</dt><dd>{j.insurerName}</dd>
        <dt>{say("done.period")}</dt>
        <dd data-testid="cover-period">{period}</dd>
        <dt>{say("done.receipt")}</dt><dd>{j.receiptNo}</dd>
        <dt>{say("done.cert")}</dt><dd>{j.certificateNo}</dd>
        <dt>{say("pay.total")}</dt>
        <dd>{formatAed(BigInt(j.totalFils) as Fils)}</dd>
      </dl>
      <div className={s["actions"]}>
        <DownloadPdf doc={() => certificateDoc(j)}
          filename={`certificate-${j.certificateNo ?? ""}`}
          label={say("done.certDoc")} />
        <DownloadPdf doc={() => receiptDoc(j)}
          filename={`receipt-${j.receiptNo ?? ""}`}
          label={say("done.receiptDoc")} />
      </div>
      <section className={s["panel"]}>
        <h2>{say("done.app")}</h2>
        <p>{say("done.appText")}</p>
        <div className={s["actions"]}>
          <button type="button" className={`${b["btn"]} ${b["primary"]}`}
            onClick={setUp}>{say("done.app")}</button>
        </div>
      </section>
      <section className={s["panel"]}>
        <h2>{say("done.next")}</h2>
        <ul className={s["facts"]}>
          <li>{say("done.next1")}</li><li>{say("done.next2")}</li>
        </ul>
      </section>
      <div className={s["actions"]}>
        <button type="button" className={`${b["btn"]} ${b["secondary"]}`}
          onClick={p.onNew}>{say("done.new")}</button>
      </div>
      <p className={s["demo"]}>{say("demo.pay")}</p>
    </section>);
}
