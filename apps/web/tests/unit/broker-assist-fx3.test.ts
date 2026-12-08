import { describe, expect, it, vi } from "vitest";
import { buildBrokerBook } from "@payroll/demo-data/broker-book";
import { INITIAL, type DemoState } from "../../src/demo/state";
import { ctxOf } from "../../src/broker-assist/ctx";
import { reply } from "../../src/broker-assist/engine";
import { suggestionsOf } from "../../src/broker-assist/suggest";
import { placesFor, SPECIALTY_WORD } from "../../src/broker-portal/network";
import { bookOf, scopeBook } from "../../src/broker-book/rule";
import type { Ctx, Pending, Reply } from "../../src/broker-assist/types";

/**
 * FX3: the assistant's answers to the questions the AW11 and AW12 walks
 * asked. Customers: Faisal Barakat (motor and family medical), Nadia Aziz
 * (motor only), Mazen Farouk (two cars and family medical). Company:
 * the Harbour Demo Logistics LLC contact. Each test names the finding.
 */
const book = buildBrokerBook();
const as = (over: Partial<DemoState>): Ctx =>
  ctxOf({ ...INITIAL, signedIn: true, ...over } as DemoState, book)!;
const faisal = as({ clientId: "cli-053" });
const nadia = as({ clientId: "cli-099" });
const mazen = as({ clientId: "cli-016" });
const harbour = as({ clientId: "cli-001" });

const text = (r: Reply): string => r.lines.map((l) =>
  l.t === "text" ? l.text : l.label).join("\n");
const first = (r: Reply): string => text(r).split("\n")[0]!;
const labels = (r: Reply): string[] => r.buttons.map((b) => b.label);
const href = (r: Reply, label: string): string | undefined => {
  const b = r.buttons.find((x) => x.label === label);
  return b !== undefined && "href" in b ? b.href : undefined;
};
/** A short conversation: each question sees the last reply's memory. */
function chat(c: Ctx, ...qs: string[]): Reply[] {
  let p: Pending | undefined;
  return qs.map((q) => {
    const r = reply(q, c, p);
    p = r.pending;
    return r;
  });
}

describe("FX3 AW11 #3 the policy is picked by the kind named", () => {
  it("medical question, medical answer (Mazen)", () => {
    const r = reply("what does my medical policy cover?", mazen);
    expect(first(r)).toBe(
      "Your family medical policy, Premier Care, with Sadaf Demo " +
      "Assurance:");
    expect(text(r)).toContain("Annual limit per person");
    expect(text(r)).not.toContain("Agreed vehicle value");
    expect(r.used).toBe("From your policy SDF-2026-00089H");
  });

  it.each(["health", "medical", "my health cover"])("'%s' is medical",
    (w) => {
      const r = reply(`what does my ${w} policy cover?`, faisal);
      expect(first(r)).toContain("family medical policy");
    });

  it.each(["motor", "car", "my car cover"])("'%s' is motor", (w) => {
    const r = reply(`what does my ${w} policy cover?`, faisal);
    expect(first(r)).toContain("car policy, Comprehensive");
    expect(text(r)).not.toContain("Annual limit per person");
  });

  it("a deductible question is a medical one (Mazen: AED 0)", () => {
    const r = reply("what is my deductible?", mazen);
    expect(first(r)).toBe("Your family medical policy, Premier Care:");
    expect(r.lines.some((l) => l.t === "money" &&
      l.label === "Deductible" && l.fils === 0n)).toBe(true);
    expect(text(r)).not.toContain("Excess");
  });

  it("with no kind named and two policies, each answers by name", () => {
    const r = reply("what does my policy cover?", faisal);
    const t = text(r);
    expect(t).toContain("Your car policy, Comprehensive, with");
    expect(t).toContain("Your family medical policy, Enhanced Care, with");
  });

  it("a kind the client does not hold says so, not another policy", () => {
    const r = reply("what does my medical policy cover?", nadia);
    expect(text(r)).toContain("cannot see a current medical policy");
    expect(text(r)).not.toContain("Agreed vehicle value");
  });
});

describe("FX3 AW11 #5 excess names every policy it answers for", () => {
  it("Faisal: the car excess and the medical deductible", () => {
    const r = reply("what is my excess?", faisal);
    const t = text(r);
    expect(first(r)).toBe("Your car policy, Comprehensive:");
    expect(t).toContain("Your family medical policy, Enhanced Care:");
    expect(r.lines.some((l) => l.t === "money" &&
      l.label === "Excess on a claim")).toBe(true);
    expect(r.lines.some((l) => l.t === "money" &&
      l.label === "Deductible")).toBe(true);
  });

  it("Mazen's two cars are told apart by their plates", () => {
    const t = text(reply("what is my excess?", mazen));
    expect(t).toMatch(/car policy, Comprehensive \(AD [A-Z] \d+\):/);
    expect(t.match(/car policy, Comprehensive \(/g)!.length).toBe(2);
  });

  it("Nadia (motor only) gets the car excess alone", () => {
    const r = reply("what is my excess?", nadia);
    expect(first(r)).toBe("Your car policy, Comprehensive:");
    expect(text(r)).not.toContain("Deductible");
  });
});

describe("FX3 AW11 #4 family members and adding a car", () => {
  it.each(["is my wife covered?", "does my policy cover my wife?"])(
    "Faisal: '%s'", (q) => {
      const r = reply(q, faisal);
      expect(r.intent).toBe("members");
      expect(first(r)).toBe("Salma Barakat is listed as your spouse " +
        "on your family medical policy, Enhanced Care.");
    });

  it("Faisal's children are listed from the policy", () => {
    const t = text(reply("does my policy cover my children?", faisal));
    expect(t).toContain("Dalia Barakat is listed as your child");
    expect(t).toContain("Yasmin Barakat is listed as your child");
  });

  it("who is covered lists every member with the relation", () => {
    const t = text(reply("who is covered on my policy?", faisal));
    expect(t).toContain("Faisal Barakat, Policy holder.");
    expect(t).toContain("Salma Barakat, Spouse.");
  });

  it("Mazen's family answers from his own medical policy", () => {
    const r = reply("is my wife covered?", mazen);
    expect(first(r)).toContain("your family medical policy, Premier Care");
  });

  it("no medical policy: no members, and a health quote is offered", () => {
    const r = reply("is my wife covered?", nadia);
    expect(text(r)).toContain("cannot see a current medical policy");
    expect(href(r, "Get a health quote")).toBe("#/get-quote/health");
  });

  it.each([faisal, nadia])("how do I add a car? explains and offers the " +
    "handler", (c) => {
    const r = reply("how do I add a car?", c);
    expect(r.intent).toBe("add-car");
    expect(text(r)).toContain("message your handler");
    expect(labels(r)).toContain("Message my handler");
  });
});

describe("FX3 AW11 #6 and AW12 #6 plain dates and names", () => {
  it("a policy end is 11 October 2027, in 349 days (Faisal)", () => {
    const t = text(reply("when does my policy end?", faisal));
    expect(t).toContain("Your car policy, Comprehensive ends on " +
      "11 October 2027, in 349 days.");
    expect(t).toContain("Your family medical policy, Enhanced Care " +
      "ends on 11 May 2027, in 196 days.");
  });

  it("what is owing names the policy, not the invoice", () => {
    const r = reply("how much do I owe?", faisal);
    const l = r.lines[0]!;
    expect(l.t === "money" && l.label).toBe("Your premium for the " +
      "family medical policy, due 8 June 2026 (late)");
    expect(text(r)).not.toMatch(/INV-/);
  });

  it("no answer to any customer shows a year-month-day date", () => {
    const qs = ["when does my policy renew?", "what do I owe?",
      "which documents are missing or expiring?", "how do I renew?",
      "what does my car policy cover?"];
    for (const c of [faisal, nadia, mazen]) {
      for (const q of qs) {
        expect(text(reply(q, c))).not.toMatch(/\d{4}-\d{2}-\d{2}/);
      }
    }
  });

  it("the company's invoices and vehicle dates are plain too", () => {
    for (const q of ["which invoices are due?", "which vehicles expire " +
      "this month", "when does our fleet policy renew?"]) {
      expect(text(reply(q, harbour))).not.toMatch(/\d{4}-\d{2}-\d{2}/);
    }
    expect(first(reply("which invoices are due?", harbour)))
      .toContain("the group medical policy, due 12 November 2026");
  });

  it("the fleet policy's end first, registrations as a second line", () => {
    const r = reply("when does our fleet policy renew?", harbour);
    expect(r.intent).toBe("renewal");
    expect(first(r)).toBe("Your fleet policy ends on 26 December 2026, " +
      "in 60 days.");
    expect(text(r).split("\n")[1]).toBe("Vehicle registrations to renew:");
    expect(text(r)).toContain("DX F 1548 (2019 Ford Transit): " +
      "registration ended on 7 October 2026.");
    expect(text(r)).not.toContain("group medical");
  });

  it("the group medical policy's own end when that is named", () => {
    const r = reply("when does our group medical policy renew?", harbour);
    expect(first(r)).toBe("Your group medical policy, Enhanced Care " +
      "ends on 11 December 2026, in 45 days.");
    expect(text(r)).not.toContain("registration");
  });
});

describe("FX3 AW11 #7 how do I renew?", () => {
  it("says what happens and what to prepare, then the date (Nadia)", () => {
    const r = reply("how do I renew?", nadia);
    expect(r.intent).toBe("renew-how");
    expect(first(r)).toContain("will contact you before the end date");
    expect(text(r)).toContain("Emirates ID");
    expect(text(r)).toContain("11 December 2026, in 45 days");
    expect(labels(r)).toContain("Message my handler");
  });

  it("the company is told the same, with the list of members and cars",
    () => {
      const r = reply("how do I renew?", harbour);
      expect(first(r)).toContain("will contact you before the end date");
      expect(text(r)).toContain("26 December 2026, in 60 days");
    });
});

describe("FX3 AW11 #8 a client with no medical policy", () => {
  it("is not offered the hospital question first", () => {
    for (const c of [nadia]) {
      const s = suggestionsOf(c);
      expect(s.some((q) => /hospital/i.test(q))).toBe(false);
      expect(s[0]).toBe("What does my car policy cover?");
    }
    expect(suggestionsOf(faisal)[0]).toBe(
      "Which hospitals in Sharjah are covered?");
  });

  it("asked anyway, ends with Get a health quote", () => {
    const r = reply("Which hospitals in Sharjah are covered?", nadia);
    expect(text(r)).toContain("cannot see a current medical policy");
    expect(labels(r)[0]).toBe("Get a health quote");
    expect(href(r, "Get a health quote")).toBe("#/get-quote/health");
  });
});

describe("FX3 AW11 #9 the network answer, customer", () => {
  it("asks which care, offering only care that exists in Sharjah", () => {
    const [r] = chat(faisal, "what hospitals in Sharjah are covered by " +
      "my policy?");
    expect(r!.intent).toBe("network.ask-care");
    const here = placesFor(book, "standard", { emirate: "Sharjah" })
      .filter((x) => x.kind === "hospital")
      .flatMap((x) => x.specialties);
    const chips = labels(r!).filter((l) => !["Show all",
      "Try another emirate"].includes(l));
    expect(chips.sort()).toEqual([...new Set(here)]
      .map((s) => SPECIALTY_WORD[s]).sort());
    expect(chips).not.toContain("Heart");
    expect(chips).not.toContain("Dental");
  });

  it("always offers Try another emirate, also on an empty answer", () => {
    const rs = chat(mazen, "Which hospitals in Sharjah are covered?",
      "Heart");
    expect(labels(rs[0]!)).toContain("Try another emirate");
    expect(text(rs[1]!)).toContain("I found no hospitals in Sharjah " +
      "for heart in your Premier network.");
    expect(labels(rs[1]!)).toContain("Try another emirate");
  });

  it("Try another emirate asks which, then answers for it", () => {
    const rs = chat(faisal, "Which hospitals in Sharjah are covered?",
      "Maternity", "Try another emirate", "Dubai");
    expect(rs[2]!.intent).toBe("network.ask-emirate");
    expect(labels(rs[2]!)).toEqual(["Dubai", "Abu Dhabi"]);
    expect(rs[3]!.intent).toBe("network");
    expect(text(rs[3]!)).toContain("in Dubai for maternity");
  });

  it("'which of those do maternity?' answers from the last list", () => {
    const rs = chat(faisal, "Which hospitals in Sharjah are covered?",
      "Show all hospitals in Sharjah", "which of those do maternity?");
    expect(text(rs[1]!)).toContain("Yasmin Demo Hospital");
    expect(text(rs[2]!)).toContain("1 hospital in Sharjah for maternity");
    expect(text(rs[2]!)).toContain("Yasmin Demo Hospital");
    expect(text(rs[2]!)).not.toContain("Nakhla");
  });

  it("uses the page filter's words for care, not its own", () => {
    const [r] = chat(mazen, "Which hospitals in Dubai are covered?");
    const words = Object.values(SPECIALTY_WORD);
    for (const l of labels(r!).filter((x) => !/^(Show|Try)/.test(x))) {
      expect(words).toContain(l);
    }
    expect(text(reply("heart places in Dubai", mazen)))
      .toContain("for heart");
  });
});

describe("FX3 AW12 #5 the network answer, company contact", () => {
  it("lists the network's places in the emirate, from the page's data",
    () => {
      const r = reply("which hospitals in Sharjah does our group cover?",
        harbour);
      expect(r.intent).toBe("network");
      const all = placesFor(book, "standard", { emirate: "Sharjah" });
      expect(all.length).toBe(4);
      for (const p of all) expect(text(r)).toContain(p.name);
      expect(first(r)).toBe("1 hospital in Sharjah in your Standard " +
        "network:");
      expect(r.used).toContain("Enhanced Care (Standard network)");
    });

  it("offers chips only for care in Sharjah, and another emirate", () => {
    const r = reply("which hospitals in Sharjah does our group cover?",
      harbour);
    expect(labels(r)).toEqual(["Show all on the network page", "General",
      "Children", "Maternity", "Try another emirate"]);
  });

  it("'which of those do maternity?' answers from the previous list", () => {
    const rs = chat(harbour, "which hospitals in Sharjah does our group " +
      "cover?", "Which of those do maternity?");
    expect(rs[1]!.intent).toBe("network");
    expect(first(rs[1]!)).toBe("1 hospital in Sharjah for maternity in " +
      "your Standard network:");
    expect(text(rs[1]!)).toContain("Yasmin Demo Hospital");
  });

  it("Try another emirate, then Dubai, keeps the kind of place", () => {
    const rs = chat(harbour, "which hospitals in Sharjah does our group " +
      "cover?", "Try another emirate", "Hospitals in Dubai");
    expect(labels(rs[1]!)).toEqual(["Dubai", "Abu Dhabi"]);
    expect(text(rs[2]!)).toContain("in Dubai in your Standard network");
  });
});

describe("FX3 AW12 #13 plan and network names, never letters", () => {
  it("headcount, category and suggestions use Enhanced Care", () => {
    const h = text(reply("how many employees are covered?", harbour));
    expect(h).toContain("Enhanced Care (Standard network): 40 employees, " +
      "33 dependants.");
    const cat = reply("What does Enhanced Care cover?", harbour);
    expect(cat.intent).toBe("category");
    expect(first(cat)).toBe("Enhanced Care, Standard network.");
    const old = reply("What does category B cover?", harbour);
    expect(first(old)).toBe("Enhanced Care, Standard network.");
    const everything = [h, text(cat), text(old),
      ...suggestionsOf(harbour), ...labels(cat)].join("\n");
    expect(everything).not.toMatch(/categor(y|ies) [ABC]\b/i);
    expect(suggestionsOf(harbour)).toContain("What does Enhanced Care " +
      "cover?");
  });
});

describe("FX3 AW12 #14 another company or client is named", () => {
  it("the company contact is told it answers for its own company", () => {
    const r = reply("how many members does Dunes Demo have?", harbour);
    expect(r.intent).toBe("refused");
    expect(text(r)).toBe("I can only answer for the signed-in company, " +
      "so I cannot answer for another company.");
    expect(text(r)).not.toContain("73");
  });

  it("a customer is told it answers for the client, not another", () => {
    const r = reply("what is the policy of Faisal Barakat?", nadia);
    expect(r.intent).toBe("refused");
    expect(text(r)).toContain("I can only answer for you");
    expect(text(r)).not.toContain("OFQ-2026-00084M");
  });

  it("naming itself is fine", () => {
    const r = reply("how many employees does Harbour Demo have?",
      harbour);
    expect(r.intent).toBe("headcount");
  });
});

describe("FX3 words: never approved, always British, no advice", () => {
  it("no answer says approved or an American spelling", () => {
    const qs = ["what does my medical policy cover?", "what is my excess?",
      "is my wife covered?", "how do I add a car?", "how do I renew?",
      "which hospitals in Sharjah are covered?", "what do I owe?"];
    const all = [faisal, nadia, mazen].flatMap((c) =>
      qs.map((q) => text(reply(q, c))));
    all.push(text(reply("which hospitals in Sharjah does our group cover?",
      harbour)));
    for (const t of all) {
      expect(t.toLowerCase()).not.toContain("approved");
      expect(t).not.toMatch(/\b(color|center|program)\b/i);
    }
  });
});

describe("FX3 a salesperson's broker-side answers stay in their own book",
  () => {
    it("every staff answer reads only what visibleBook returns", async () => {
      const staffing = { clientStaff: (id: string) => {
        const c = book.clients.find((x) => x.id === id)!;
        return { producer: c.producer, handler: c.handler };
      }, oppOwner: () => null };
      const mine = bookOf({ role: "employee", grants: [], emp: "emp-017" },
        staffing);
      const vis = await import("../../src/broker-assist/visible");
      const spy = vi.spyOn(vis, "visibleBook").mockImplementation(
        (_s, _r, b) => scopeBook(b, mine, staffing));
      const c = ctxOf({ ...INITIAL, signedIn: true, role: "employee" } as
        DemoState, book)!;
      expect(spy).toHaveBeenCalledTimes(1);
      const own = new Set(c.book.clients.map((x) => x.name));
      const other = book.clients.filter((x) => !own.has(x.name));
      expect(own.size).toBeGreaterThan(0);
      expect(other.length).toBeGreaterThan(0);
      const answers = ["Which clients are overdue?", "renewals due in 45 " +
        "days", "renewals due in 30 days", "claims past target",
      "Quotations waiting for clients", "What are today's tasks?"]
        .map((q) => text(reply(q, c)));
      for (const a of answers) {
        for (const o of other) expect(a).not.toContain(o.name);
      }
      // A client of another book is not found, by name or by id.
      const out = other.find((x) => x.kind === "individual")!;
      const r = reply(`what does ${out.name} hold`, c);
      expect(text(r)).not.toContain(out.name);
      expect(text(r)).not.toMatch(/-\d{4}-\d{5}[A-Z]/);
      spy.mockRestore();
    });
  });
