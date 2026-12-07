import { navigate } from "../../demo/route";
import { RulesBanner } from "../Banner";
import { useStep, type Loaded } from "../hooks";
import { PhotosCard } from "./PhotosCard";
import { ReportCard } from "./ReportCard";
import { SubmitCard } from "./SubmitCard";
import s from "../broker-motorclaims.module.css";

/**
 * The guided claim form, for the handler (`staff`) and, from the
 * client's link or portal, for the client. The rules banner shows as
 * soon as the policy is linked; the report, photos and the choice
 * follow; submit routes the claim (flow.ts).
 */
export function IntakeForm(p: { loaded: Loaded; staff: boolean;
  today: string }) {
  const { linked, c } = p.loaded;
  const step = useStep();
  const incident = linked.claim?.incidentOn ?? p.today;
  const fault = c.report !== null && c.confirmed.fault === true
    ? c.report.fault : null;
  return (
    <div className={s.stack}>
      <p className={s.demo}>Demo: the claims link, the police report reader
        and the messages are simulated with sample data.</p>
      <RulesBanner terms={linked.terms} fault={fault} />
      <ReportCard l={linked} c={c} staff={p.staff} incident={incident}
        onStep={step} />
      <PhotosCard c={c} onStep={step} />
      <SubmitCard l={linked} c={c} on={p.today} onStep={step}
        onDone={() => navigate("broker-motorclaims", "claims", c.id)} />
    </div>
  );
}
