import { brokerBook } from "../../broker-client/viewer";
import type { ClientView } from "../../broker-client/scope";
import { PropertyRequest } from "../../broker-property/Request";
import { FleetRequest } from "../../broker-funnel/corporate/FleetRequest";
import { GroupMedicalRequest }
  from "../../broker-funnel/corporate/GroupMedicalRequest";
import type { CompanyForm } from "../../broker-funnel/corporate/submit";
import { isLive } from "../../broker-portal/scope";
import { Empty } from "../../broker-portal/parts";
import { useRoute } from "../../demo/route";
import { useCompanyScope, useContact } from "../hooks";
import { CompanyPage } from "./Page";
import { say } from "../words";

/**
 * A company contact's own request for a quotation: the same form the
 * public page has (`#/get-quote/fleet`, `#/get-quote/group-medical`),
 * inside the company's app, with the company, the contact, the
 * emirate, the current insurer and the renewal date already filled in.
 * It makes the same opportunity and task for the handler.
 */
export function CompanyRequest(p: { v: ClientView }) {
  const line = useRoute().rest[1];
  const sc = useCompanyScope(p.v);
  const contact = useContact();
  const client = brokerBook().clients.find((c) =>
    c.id === p.v.scope.clientId);
  if (line === "property" && client !== undefined) {
    return (
      <PropertyRequest embedded prefill={{ company: client.name,
        contact: contact?.name ?? "", email: contact?.email ?? "",
        phone: contact?.phone ?? "", emirate: client.emirate,
        clientId: client.id, licenceFile: "trade-licence-sample.pdf" }} />);
  }
  if (sc === null || client === undefined ||
    (line !== "fleet" && line !== "group-medical")) {
    return (<CompanyPage title={say("request")}><Empty>
      {say("request.none")}</Empty></CompanyPage>);
  }
  const held = sc.policies.find((x) => isLive(x) &&
    x.line === (line === "fleet" ? "motor" : "medical"));
  const today = brokerBook().today;
  const prefill: Partial<CompanyForm> = { company: client.name,
    contact: contact?.name ?? "", email: contact?.email ?? "",
    phone: contact?.phone ?? "", emirate: client.emirate,
    licenceFile: "trade-licence-sample.pdf",
    ...(held === undefined ? {} : { currentInsurer: held.insurerName,
      renewalOn: held.end >= today ? held.end : "" }) };
  return line === "fleet"
    ? <FleetRequest link={null} prefill={prefill} embedded />
    : <GroupMedicalRequest link={null} prefill={prefill} embedded />;
}
