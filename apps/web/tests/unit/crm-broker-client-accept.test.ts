import { PACKS, resolvePack, type TenantConfig } from "@payroll/tenant";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { crmStart } from "../../src/crm/start";
import { readyToPlace } from "../../src/crm/issue-logic";
import { reduceCrm, type CrmHost } from "../../src/crm/state";
import { world } from "../../src/crm/world";
import { deskOf } from "../../src/broker-quotes/desk";
import { metaOf, quoteOf } from "../../src/broker-quotes/model";
import type { BqState } from "../../src/broker-quotes/state";
import type { Quotation } from "../../src/quotebuilder";
import { setTenantConfig } from "../../src/tenant/tenant";
import { ME, OTHER, TODAY, quote, store } from "../helpers/bq-quotes";

/** A client's own acceptance reaches the sales desk (Bind and issue)
 * as the staff accept does, and opens no other CRM step to a client. */
describe("the acceptance reaches the sales desk", () => {
  beforeEach(() => {
    const r = resolvePack(PACKS["sahra"]!);
    if (!r.ok) throw new Error(JSON.stringify(r.problems));
    setTenantConfig(r.config as TenantConfig);
  });
  afterEach(() => setTenantConfig(null));
  const client = (id: string | null): CrmHost => ({ role: "employee",
    seatGrants: [], readOnly: false, clientId: id, crm: crmStart() });
  const ready = (s: CrmHost) => readyToPlace(world(s.crm),
    s.crm.placements ?? []);
  const accepted = (): { q: Quotation; s: BqState } => {
    const s = store(quote("bq-0001", ME));
    return { q: quoteOf(s, "bq-0001")!, s };
  };

  it("the client's own accept puts the work at binding", () => {
    const { q, s } = accepted();
    const d = deskOf(q, q.options[1]!, metaOf(s, q.id), `client:${ME}`,
      TODAY, ME);
    const s0 = client(ME);
    const s1 = reduceCrm(s0, d.accept);
    expect(ready(s1)).toHaveLength(ready(s0).length + 1);
    const opp = ready(s1).find((x) => x.opp.id === "bq-opp-bq-0001")!;
    expect(opp.opp.stage).toBe("binding");
    expect(opp.quote.current.lines[0]!.description)
      .toContain(q.options[1]!.insurerName);
  });

  it("a client cannot send it for anyone else, or without saying so", () => {
    const { q, s } = accepted();
    const forOther = deskOf(q, q.options[0]!, metaOf(s, q.id), "client:x",
      TODAY, OTHER);
    const s0 = client(ME);
    expect(reduceCrm(s0, forOther.accept)).toBe(s0);
    const plain = deskOf(q, q.options[0]!, metaOf(s, q.id), "client:x",
      TODAY);
    expect(reduceCrm(s0, plain.accept)).toBe(s0);
    // A client seat has no other desk step: a plain CRM write is refused.
    const note = { type: "crm-attach" as const, recordKind:
      "opportunity" as const, recordId: "opp-001", kind: "x",
    name: "x.pdf", by: "client:x", on: TODAY };
    expect(reduceCrm(s0, note)).toBe(s0);
  });
});

