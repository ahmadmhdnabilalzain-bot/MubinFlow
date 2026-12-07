import {
  enabled, PACKS, resolvePack, type TenantConfig,
} from "@payroll/tenant";
import { describe, expect, it } from "vitest";
import { INITIAL, type DemoState } from "../../src/demo/state";
import { setTenantConfig } from "../../src/tenant/tenant";
import { AREAS } from "../../src/broker-campaigns/areas";
import { audienceOf, filterPeople } from "../../src/broker-campaigns/audience";
import { knownPeople, prefillOf } from "../../src/broker-funnel/known";
import { eventsOfJourneys } from "../../src/broker-campaigns/results";
import { campaignsAudit } from "../../src/broker-campaigns/audit";
import { allCampaigns, campaignLinks }
  from "../../src/broker-campaigns/links";
import { journeyLeadSource }
  from "../../src/broker-campaigns/lead-source";
import {
  hasLink, personalLink, renderMessage, unknownFields,
} from "../../src/broker-campaigns/message";
import { ANY_AUDIENCE, type CampaignEvent, type Person }
  from "../../src/broker-campaigns/model";
import { buildPeople } from "../../src/broker-campaigns/people";
import { funnelOf, pct, startedNotBought }
  from "../../src/broker-campaigns/results";
import { seededCampaigns } from "../../src/broker-campaigns/seeded";
import { buildBrokerBook, BROKER_TODAY }
  from "../../src/broker-campaigns/source";
import {
  CAMPAIGNS_INITIAL, nextCampaignId, reduceCampaigns,
} from "../../src/broker-campaigns/state";
import { campaignTasks } from "../../src/broker-campaigns/tasks";
import { EN, GOAL_BODY } from "../../src/broker-campaigns/words";
import { linkOfToken, quoteHref, quoteToken }
  from "../../src/broker-funnel/link";
import { noteFromRecord } from "../../src/broker-compliance/model";
import module from "../../src/broker-campaigns/module";
import kernelExpect from "../../src/broker-campaigns/kernel.expect";

/**
 * Broker campaigns: the audience filters, the consent rule, one
 * personal link per recipient, the funnel counts, the past campaigns
 * worked out from the book, and the sector gate. Pure functions, so no
 * screen is needed.
 */
const config = (id: string): TenantConfig => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  return r.config;
};

const book = buildBrokerBook();
const consents = book.consents.map(noteFromRecord);
const people = buildPeople({ book, consents,
  leads: [{ id: "lead-1", name: "Demo Lead One", contactName: "Sara Khan",
    email: "sara@example.test", owner: "emp-017" }],
  contacts: [{ id: "con-1", name: "Omar Demo", email: "omar@example.test",
    owner: "emp-016", isCompany: false }] });

const base = (): DemoState => ({ ...INITIAL, role: "gm",
  ...CAMPAIGNS_INITIAL, brokerSent: [] } as DemoState);

const pick = (n: number): Person[] =>
  audienceOf(people, ANY_AUDIENCE).send.slice(0, n);

describe("the audience", () => {
  it("lists clients, contacts and leads, one row per person", () => {
    const kinds = new Set(people.map((p) => p.kind));
    expect([...kinds].sort()).toEqual(["client", "contact", "lead"]);
    expect(new Set(people.map((p) => p.key)).size).toBe(people.length);
  });

  it("keeps one row for the same email, a client before a lead", () => {
    const c = book.clients[0]!;
    const twice = buildPeople({ book, consents, contacts: [],
      leads: [{ id: "lead-x", name: "Same", contactName: "", owner: "e",
        email: c.email }] });
    expect(twice.filter((p) => p.id === c.id)).toHaveLength(1);
    expect(twice.some((p) => p.id === "lead-x")).toBe(false);
  });

  it("filters by kind, cover held, emirate, owner and company", () => {
    const clients = filterPeople(people, { ...ANY_AUDIENCE,
      kinds: ["client"] });
    expect(clients.every((p) => p.kind === "client")).toBe(true);
    const motor = filterPeople(people, { ...ANY_AUDIENCE,
      holding: "motor" });
    expect(motor.length).toBeGreaterThan(0);
    expect(motor.every((p) => p.holdsMotor)).toBe(true);
    const noMotor = filterPeople(people, { ...ANY_AUDIENCE,
      holding: "no-motor" });
    expect(noMotor.every((p) => !p.holdsMotor)).toBe(true);
    expect(motor.length + noMotor.length).toBe(people.length);
    const dubai = filterPeople(people, { ...ANY_AUDIENCE,
      emirate: "Dubai" });
    expect(dubai.length).toBeGreaterThan(0);
    expect(dubai.every((p) => p.emirate === "Dubai")).toBe(true);
    const mine = filterPeople(people, { ...ANY_AUDIENCE,
      owner: "emp-016" });
    expect(mine.every((p) => p.owner === "emp-016")).toBe(true);
    const cos = filterPeople(people, { ...ANY_AUDIENCE,
      who: "companies" });
    expect(cos.every((p) => p.isCompany)).toBe(true);
  });

  it("filters by the month the cover renews", () => {
    const month = people.find((p) => p.renewalMonth !== "")!.renewalMonth;
    const got = filterPeople(people, { ...ANY_AUDIENCE,
      renewalMonth: month });
    expect(got.length).toBeGreaterThan(0);
    expect(got.every((p) => p.renewalMonth === month)).toBe(true);
  });
});

describe("marketing consent", () => {
  it("leaves out everyone whose marketing answer is withdrawn", () => {
    const a = audienceOf(people, ANY_AUDIENCE);
    expect(a.withdrawn.length).toBeGreaterThan(0);
    expect(a.withdrawn.every((p) => p.consent === "withdrawn")).toBe(true);
    expect(a.send.some((p) => p.consent === "withdrawn")).toBe(false);
    expect(a.send.length + a.withdrawn.length).toBe(a.matching.length);
  });

  it("a withdrawn answer in this session is applied at once", () => {
    const who = audienceOf(people, ANY_AUDIENCE).send
      .find((p) => p.kind === "client")!;
    const later = buildPeople({ book, leads: [], contacts: [],
      consents: [...consents, { id: "bc-9", clientId: who.id,
        purpose: "marketing", granted: false, at: `${BROKER_TODAY}T11:00`,
        channel: "email", who: "gm" }] });
    expect(later.find((p) => p.id === who.id)!.consent)
      .toBe("withdrawn");
    expect(audienceOf(later, ANY_AUDIENCE).send
      .some((p) => p.id === who.id)).toBe(false);
  });
});

describe("the message and the links", () => {
  it("fills the three merge fields and catches typos", () => {
    const p = pick(1)[0]!;
    const out = renderMessage("Hi {first name}, {link} - {handler}", p,
      "#/get-quote/x");
    expect(out).toContain(`Hi ${p.firstName}`);
    expect(out).toContain("#/get-quote/x");
    expect(out).not.toContain("{");
    expect(unknownFields("Hi {name} {link}")).toEqual(["{name}"]);
    expect(hasLink("no link")).toBe(false);
    for (const b of Object.values(GOAL_BODY)) {
      expect(hasLink(b)).toBe(true);
      expect(unknownFields(b)).toEqual([]);
    }
  });

  it("a send gives each recipient their own link and logs the message",
    () => {
      const who = pick(3);
      const id = nextCampaignId(base());
      const recipients = who.map((p) => ({ key: p.key, id: p.id,
        kind: p.kind, name: p.name, token: quoteToken({ leadId: p.id,
          campaignId: id, line: "motor" }) }));
      const messages = who.map((p) => renderMessage("Go {link}", p,
        personalLink(p, id, "motor")));
      const s = reduceCampaigns(base(), { type: "broker-campaign-send",
        campaign: { name: "Test", goal: "renewals", line: "motor",
          channel: "whatsapp", body: "Go {link}", sentOn: BROKER_TODAY,
          by: "gm", filter: ANY_AUDIENCE, recipients, withdrawn: 0 },
        messages });
      expect(s.brokerCampaigns).toHaveLength(1);
      expect(s.brokerCampaigns[0]!.id).toBe(id);
      expect(s.brokerSent).toHaveLength(3);
      who.forEach((p, i) => {
        const m = s.brokerSent[i]!;
        expect(m.clientId).toBe(p.id);
        expect(m.channel).toBe("whatsapp");
        expect(m.body).toBe(`Go ${quoteHref(recipients[i]!.token)}`);
        expect(recipients[i]!.token).toBe(quoteToken({ leadId: p.id,
          campaignId: id, line: "motor" }));
      });
      expect(new Set(recipients.map((r) => r.token)).size).toBe(3);
    });

  it("refuses a send with nobody to write to", () => {
    const s = base();
    expect(reduceCampaigns(s, { type: "broker-campaign-send",
      campaign: { name: "x", goal: "renewals", line: "motor",
        channel: "sms", body: "{link}", sentOn: BROKER_TODAY, by: "gm",
        filter: ANY_AUDIENCE, recipients: [], withdrawn: 0 },
      messages: [] })).toBe(s);
  });

  it("every recipient of every campaign resolves from its token", () => {
    const id = "cmp-0001";
    const p = pick(1)[0]!;
    const s = reduceCampaigns(base(), { type: "broker-campaign-send",
      campaign: { name: "T", goal: "new-motor", line: "motor",
        channel: "email", body: "{link}", sentOn: BROKER_TODAY, by: "gm",
        filter: ANY_AUDIENCE, recipients: [{ key: p.key, id: p.id,
          kind: p.kind, name: p.name, token: quoteToken({ leadId: p.id,
            campaignId: id, line: "motor" }) }], withdrawn: 0 },
      messages: ["x"] });
    const links = campaignLinks(s);
    expect(links.length).toBeGreaterThan(40);
    expect(links.some((l) => l.campaignId === id)).toBe(true);
    for (const l of links.slice(0, 30)) {
      expect(linkOfToken(quoteToken(l), links)).toEqual(l);
    }
    expect(allCampaigns(s).map((c) => c.id)).toContain(id);
  });

  it("a journey lead says where it came from", () => {
    expect(journeyLeadSource("Autumn")).toEqual({ source: "campaign",
      note: "Campaign: Autumn" });
    expect(journeyLeadSource(null)).toEqual({ source: "website",
      note: "Online, open link" });
  });
});

describe("the funnel", () => {
  const rec = (n: number) => {
    const who = pick(n);
    return { id: "cmp-0001", name: "T", goal: "renewals" as const,
      line: "motor" as const, channel: "email" as const, body: "{link}",
      sentOn: BROKER_TODAY, by: "gm", filter: ANY_AUDIENCE, withdrawn: 0,
      recipients: who.map((p) => ({ key: p.key, id: p.id, kind: p.kind,
        name: p.name, token: "t" + p.id })) };
  };
  const ev = (leadId: string, step: CampaignEvent["step"],
    n: number, premium = 0): CampaignEvent => ({ id: `e${n}`,
    campaignId: "cmp-0001", leadId, line: "motor", step,
    at: `${BROKER_TODAY}T10:00`, premiumFils: premium,
    commissionFils: premium === 0 ? 0 : Math.round(premium / 10) });

  it("a new campaign shows only how many it was sent to", () => {
    const f = funnelOf(rec(4), []);
    expect(f.counts).toEqual({ sent: 4, opened: 0, started: 0,
      quotes: 0, bought: 0 });
    expect(f.premium).toBe(0n);
  });

  it("counts each person at every step they reached", () => {
    const c = rec(5);
    const [a, b, d, e] = c.recipients;
    const f = funnelOf(c, [ev(a!.id, "opened", 1), ev(b!.id, "started", 2),
      ev(d!.id, "quotes", 3), ev(e!.id, "bought", 4, 123400),
      ev("someone-else", "bought", 5, 999)]);
    expect(f.counts).toEqual({ sent: 5, opened: 4, started: 3,
      quotes: 2, bought: 1 });
    expect(f.people.bought.map((r) => r.id)).toEqual([e!.id]);
    expect(f.premium).toBe(123400n);
    expect(f.commission).toBe(12340n);
    expect(startedNotBought(f).map((r) => r.id).sort())
      .toEqual([b!.id, d!.id].sort());
  });

  it("a later event never moves a person back a step", () => {
    const c = rec(2);
    const a = c.recipients[0]!;
    const f = funnelOf(c, [ev(a.id, "quotes", 1), ev(a.id, "opened", 2)]);
    expect(f.counts.quotes).toBe(1);
    expect(pct(1, 4)).toBe(25);
    expect(pct(1, 0)).toBe(0);
  });
});

describe("the past campaigns", () => {
  const past = seededCampaigns(book);

  it("tell a story: several campaigns, each with buyers", () => {
    expect(past.length).toBeGreaterThanOrEqual(3);
    for (const c of past) {
      const f = funnelOf(c.record, [], c.reach);
      const k = f.counts;
      expect(k.sent).toBeGreaterThan(0);
      expect(k.bought).toBeGreaterThan(0);
      expect(k.sent).toBeGreaterThanOrEqual(k.opened);
      expect(k.opened).toBeGreaterThanOrEqual(k.started);
      expect(k.started).toBeGreaterThanOrEqual(k.quotes);
      expect(k.quotes).toBeGreaterThanOrEqual(k.bought);
      expect(f.premium).toBeGreaterThan(0n);
      expect(f.commission).toBeGreaterThan(0n);
      expect(f.commission).toBeLessThan(f.premium);
    }
  });

  it("never write to a person whose marketing is withdrawn", () => {
    const out = new Set(people.filter((p) => p.consent === "withdrawn")
      .map((p) => p.id));
    for (const c of past) {
      expect(c.record.recipients.some((r) => out.has(r.id))).toBe(false);
      expect(c.record.sentOn <= BROKER_TODAY).toBe(true);
    }
  });

  it("are the same on every build and carry the right tokens", () => {
    const again = seededCampaigns(buildBrokerBook());
    expect(JSON.stringify(again)).toBe(JSON.stringify(past));
    for (const c of past) {
      for (const r of c.record.recipients) {
        expect(r.token).toBe(quoteToken({ leadId: r.id,
          campaignId: c.record.id, line: c.record.line }));
      }
    }
  });
});

describe("follow-up tasks", () => {
  it("are made once per person and shown to the handler", () => {
    const send = { type: "broker-campaign-followup" as const,
      campaignId: "cmp-0001", on: BROKER_TODAY,
      people: [{ key: "client:a", name: "Ayesha Demo",
        assignee: "emp-017" }] };
    const one = reduceCampaigns(base(), send);
    const two = reduceCampaigns(one, send);
    expect(two.brokerFollowUps).toHaveLength(1);
    expect(two.brokerFollowUps[0]).toMatchObject({ name: "Ayesha Demo",
      done: false });
    const done = reduceCampaigns(two, { type:
      "broker-campaign-followup-done", id: two.brokerFollowUps[0]!.id });
    expect(done.brokerFollowUps[0]!.done).toBe(true);
  });

  it("the audit line holds a count and never a name or a message", () => {
    const line = campaignsAudit({ type: "broker-campaign-send",
      campaign: { name: "Secret name", goal: "renewals", line: "motor",
        channel: "email", body: "Secret", sentOn: BROKER_TODAY,
        by: "gm", filter: ANY_AUDIENCE, withdrawn: 0,
        recipients: [{ key: "k", id: "i", kind: "client", name: "Amira",
          token: "t" }] }, messages: ["Secret"] },
    { s: INITIAL, d: {} as never, who: "Principal broker",
      make: (action, area, subject, summary) => ({ action, area,
        actorId: "gm", on: BROKER_TODAY, subject, summary }) })!;
    expect(line.summary).toContain("1 people");
    expect(line.summary).toContain("Simulated");
    expect(line.summary).not.toContain("Secret");
    expect(line.summary).not.toContain("Amira");
  });
});

describe("the module and its places", () => {
  it("is on for the broker sector and off for the others", () => {
    expect(module.sectors).toEqual(["broker"]);
    expect(enabled(config("sahra"), module.id, [module])).toBe(true);
    for (const id of ["zarqan", "najma", "mirsal", "elnilein"]) {
      expect([id, enabled(config(id), module.id, [module])])
        .toEqual([id, false]);
    }
    setTenantConfig(null);
  });

  it("is for the principal broker and the sales team manager only", () => {
    for (const a of AREAS) {
      expect(a.roles).toEqual(["gm", "manager"]);
      expect(a.module).toBe("broker-campaigns");
    }
  });

  it("registers exactly what its kernel expectation names", () => {
    expect(kernelExpect.areas).toEqual(AREAS.map((a) => a.id));
    expect(kernelExpect.stateKeys).toEqual(["brokerCampaigns",
      "brokerCampaignEvents", "brokerFollowUps"]);
    expect(campaignTasks).toBeTypeOf("function");
  });

  it("the words say Demo, promise nothing and never say 'approved'",
    () => {
      expect(EN.demo).toContain("Demo: nothing was sent");
      expect(EN.sentToast).toContain("Demo: nothing was sent");
      const all = [...Object.values(EN), ...Object.values(GOAL_BODY)]
        .join(" ").toLowerCase();
      for (const bad of ["approv", "guarantee", "complian", "cheapest"]) {
        expect(all).not.toContain(bad);
      }
    });
});

describe("the quote journey and campaigns", () => {
  const st = (): DemoState => {
    const who = people.find((p) => p.kind === "client"
      && p.consent !== "withdrawn")!;
    const id = "cmp-0001";
    return reduceCampaigns(base(), { type: "broker-campaign-send",
      campaign: { name: "Winter", goal: "new-motor", line: "motor",
        channel: "sms", body: "{link}", sentOn: BROKER_TODAY, by: "gm",
        filter: ANY_AUDIENCE, withdrawn: 0, recipients: [{ key: who.key,
          id: who.id, kind: who.kind, name: who.name,
          token: quoteToken({ leadId: who.id, campaignId: id,
            line: "motor" }) }] }, messages: ["x"] });
  };

  it("a personal link from a campaign prefills the person and keeps " +
    "the campaign", () => {
    const s = st();
    const r = s.brokerCampaigns[0]!.recipients[0]!;
    const got = prefillOf(r.token, knownPeople(s));
    expect(got).not.toBeNull();
    expect(got!.campaignId).toBe("cmp-0001");
    expect(got!.leadId).toBe(r.id);
    expect(got!.about.name).toBe(r.name);
    expect(got!.about.email).toContain("@");
  });

  it("a past campaign's link still opens", () => {
    const c = allCampaigns(base())[0]!;
    const r = c.recipients[0]!;
    expect(prefillOf(r.token, knownPeople(base()))?.campaignId)
      .toBe(c.id);
  });

  it("counts the steps journeys reached from a campaign link", () => {
    const s = st();
    const r = s.brokerCampaigns[0]!.recipients[0]!;
    const j = (step: string, status: string) => ({ id: "j1",
      campaignId: "cmp-0001", leadId: r.id, step, status, netFils: 50000,
      paidOn: null, startedOn: BROKER_TODAY });
    const f = (step: string, status: string) => funnelOf(
      s.brokerCampaigns[0]!, eventsOfJourneys([j(step, status)],
        () => 5000, "motor"));
    expect(f("about", "open").counts.opened).toBe(1);
    expect(f("about", "open").counts.started).toBe(0);
    expect(f("car", "open").counts.started).toBe(1);
    expect(f("quotes", "open").counts.quotes).toBe(1);
    const won = f("done", "paid");
    expect(won.counts.bought).toBe(1);
    expect(won.premium).toBe(50000n);
    expect(won.commission).toBe(5000n);
    expect(eventsOfJourneys([{ ...j("about", "open"), campaignId: null }],
      () => 0, "motor")).toEqual([]);
  });
});
