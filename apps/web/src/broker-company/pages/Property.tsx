import type { ClientView } from "../../broker-client/scope";
import { CompanyProperty } from "../../broker-property/CompanyPage";

/** The company's property page: the property module's own page, for
 * this company's records only. */
export function PropertyPage(p: { v: ClientView }) {
  return <CompanyProperty clientId={p.v.scope.clientId} />;
}
