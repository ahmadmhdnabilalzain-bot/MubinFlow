import { describe, expect, it } from "vitest";
import { isPrivateLink, LINK_TOKEN } from "../../src/b3/links";
import {
  linkOfToken, quoteHref, quoteToken, QUOTE_LINES, QUOTE_SECTION,
  type QuoteLink,
} from "../../src/broker-funnel/link";
import { knownPeople, prefillOf } from "../../src/broker-funnel/known";

/** The shared link contract of the public quote journey. */
const a: QuoteLink = { leadId: "b-lead-b-opp-013", campaignId: null,
  line: "motor" };

describe("the quote link token", () => {
  it("is the same every time and fits the private link shape", () => {
    expect(quoteToken(a)).toBe(quoteToken({ ...a }));
    expect(quoteToken(a)).toMatch(LINK_TOKEN);
    expect(quoteToken(a).startsWith("qte_")).toBe(true);
  });

  it("changes with the lead, the campaign and the line", () => {
    const all = [a, { ...a, leadId: "b-lead-b-opp-014" },
      { ...a, campaignId: "cmp-001" }, { ...a, line: "health" as const }]
      .map(quoteToken);
    expect(new Set(all).size).toBe(4);
  });

  it("carries no personal data and finds its link again", () => {
    const t = quoteToken(a);
    expect(t).not.toContain("013");
    expect(linkOfToken(t, [a])).toEqual(a);
    expect(linkOfToken(t, [{ ...a, leadId: "other" }])).toBeNull();
  });

  it("makes the address of a token or a line", () => {
    expect(quoteHref("motor")).toBe(`#/${QUOTE_SECTION}/motor`);
    expect(QUOTE_LINES).toEqual(["motor", "health", "home", "fleet",
      "group-medical", "property"]);
  });
});

describe("the route is a private link", () => {
  it("opens for a token or a line, and only for one part", () => {
    expect(isPrivateLink("get-quote", [quoteToken(a)])).toBe(true);
    for (const l of QUOTE_LINES) {
      expect(isPrivateLink("get-quote", [l])).toBe(true);
    }
    expect(isPrivateLink("get-quote", ["cars"])).toBe(false);
    expect(isPrivateLink("get-quote", [])).toBe(false);
    expect(isPrivateLink("get-quote", ["motor", "x"])).toBe(false);
  });
});

describe("a personal link finds its lead", () => {
  const lead = { id: "lead-1", name: "Sara Demo", phone: "0501234567",
    email: "sara@demo.example", state: "working" };
  const s = { crm: { leads: [lead,
    { ...lead, id: "lead-2", state: "converted" }] } };
  const people = knownPeople(s);

  it("lists leads still being worked, not converted ones", () => {
    expect(people.map((p) => p.leadId)).toEqual(["lead-1"]);
  });

  it("prefills the name and mobile of the lead behind a token", () => {
    const t = quoteToken({ leadId: "lead-1", campaignId: null,
      line: "motor" });
    expect(prefillOf(t, people)).toEqual({ leadId: "lead-1",
      campaignId: null, line: "motor", about: { name: "Sara Demo",
        mobile: "0501234567", email: "sara@demo.example" } });
    expect(prefillOf(quoteToken({ ...a, leadId: "nobody" }), people))
      .toBeNull();
  });

  it("a campaign's link names its campaign and line", () => {
    const sent = [{ leadId: "cli-099", campaignId: "cmp-0007",
      line: "health" as const, name: "Nadia Aziz" }];
    const t = quoteToken({ leadId: "cli-099", campaignId: "cmp-0007",
      line: "health" });
    expect(prefillOf(t, people, sent)).toEqual({ leadId: "cli-099",
      campaignId: "cmp-0007", line: "health", about: {
        name: "Nadia Aziz", mobile: "", email: "" } });
    expect(prefillOf(quoteToken({ leadId: "cli-099",
      campaignId: "cmp-0008", line: "health" }), people, sent)).toBeNull();
  });
});
