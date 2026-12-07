import { useDemo } from "../demo/state";
import { Outside } from "../pay/parts";
import { tenantConfig } from "../tenant/tenant";
import type { ViewProps } from "../views";
import { mayOpenMedicalClaims } from "./access";
import { MedicalDetail } from "./MedicalDetail";
import { MedicalList } from "./MedicalList";
import { defineUi } from "../kernel/ui";

/**
 * The screens of `broker-medical-claims`: `#/broker-medical-claims` (the
 * list) and `#/broker-medical-claims/<id>` (one claim). A seat that may
 * not open the page, and any company that is not the broker, sees the
 * shared "outside your view" page.
 */
function MedicalClaimsView(p: ViewProps) {
  const { state } = useDemo();
  const [id] = p.rest;
  if (!mayOpenMedicalClaims(state.role, tenantConfig().sector.profile)) {
    return <Outside />;
  }
  return id === undefined ? <MedicalList /> : <MedicalDetail id={id} />;
}

export default defineUi({
  id: "broker-medical-claims",
  views: () => ({ "broker-medical-claims": MedicalClaimsView }),
});
