import { FileDocuments } from "../../broker-docread/FileDocuments";
import { CLAIM_KINDS } from "../../broker-docread/kinds";
import { navigate } from "../../demo/route";
import { RulesBanner } from "../Banner";
import { useStep, type Loaded } from "../hooks";
import { AccountCard } from "./AccountCard";
import { PhotosCard } from "./PhotosCard";
import { ReportCard } from "./ReportCard";
import { SubmitCard } from "./SubmitCard";
import s from "../broker-motorclaims.module.css";
import { W } from "../words";

/**
 * The guided claim form, for the handler (`staff`) and, from the
 * client's link or portal, for the client. The rules banner shows as
 * soon as the policy is linked; the report, photos and the choice
 * follow; submit routes the claim (flow.ts).
 */
export function IntakeForm(p: { loaded: Loaded; staff: boolean;
  today: string; onDone?: (claimNo: string) => void }) {
  const { linked, c } = p.loaded;
  const step = useStep();
  const incident = linked.claim?.incidentOn ?? p.today;
  const fault = c.report !== null && c.confirmed.fault === true
    ? c.report.fault : null;
  return (
    <div className={s.stack}>
      <p className={s.demo}>{W.demoIntake}</p>
      <RulesBanner terms={linked.terms} fault={fault} />
      <AccountCard c={c} staff={p.staff} today={p.today} onStep={step} />
      <ReportCard l={linked} c={c} staff={p.staff} incident={incident}
        onStep={step} />
      <PhotosCard c={c} onStep={step} />
      {p.staff && (
        <FileDocuments clientId={linked.client.id} kinds={CLAIM_KINDS}
          purpose="motor" context={{ formName: linked.client.name }} />
      )}
      <SubmitCard l={linked} c={c} on={p.today} onStep={step}
        staff={p.staff}
        onDone={() => p.onDone !== undefined ? p.onDone(c.claimNo)
          : navigate("broker-motorclaims", "claims", c.id)} />
    </div>
  );
}
