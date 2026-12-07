import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { BrokerCompanyAction } from "./state";

/**
 * The trail lines for what a company asks for (corporate side): who
 * asked, for which company and what. Never an amount, a plate list or
 * an Emirates ID; the line names the kind of request and the company.
 */
export function brokerCompanyAudit(a: BrokerCompanyAction, c: AuditCtx)
  : AuditAddition | null {
  const subject = (id: string, label: string) =>
    ({ kind: "broker-company", id, label });
  switch (a.type) {
    case "bkco-fleet-request": {
      const r = a.request;
      return c.make("people.broker-company-fleet-requested", "people",
        subject(r.companyId, "Company fleet request"),
        `${r.by} (company contact) asked to ${r.kind === "fleet-add"
          ? "add" : "remove"} a vehicle, plate ${r.plate}.`);
    }
    case "bkco-fleet-take":
      return c.make("people.broker-company-fleet-taken", "people",
        subject(a.id, "Company fleet request"),
        `${c.who} took up a company fleet request.`);
    case "bkco-quote-request": {
      const r = a.request;
      return c.make("people.broker-company-quote-requested", "people",
        subject(r.company, "Company quote request"),
        `${r.company} asked for a ${r.line === "fleet" ? "motor fleet"
          : "group medical"} quotation on the public page. A task to ` +
        "prepare it was made.");
    }
  }
}
