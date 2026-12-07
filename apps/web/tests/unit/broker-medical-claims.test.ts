import { describe, expect, it } from "vitest";
import { buildBrokerBook } from "@payroll/demo-data/broker/book";
import type { MedicalClaimState as ClaimStatus }
  from "@payroll/demo-data/broker/types";
import {
  mayOpenMedicalClaims,
  MEDICAL_ROLES,
} from "../../src/broker-medical-claims/access";
import mod from "../../src/broker-medical-claims/module";
import {
  claimedTotal,
  followUpState,
  isOpen,
  medicalClaimRows,
  openMedicalClaims,
} from "../../src/broker-medical-claims/source";
import {
  CLIENT_PRE_AUTH_SENT,
  CLIENT_WORDS,
  handlerWord,
  STATUS_WORD,
} from "../../src/broker-medical-claims/words";

/**
 * W6, medical claims and pre-authorisations. The rows come from the F0b
 * broker data set; these tests pin what the screens and W14 rely on.
 */
const book = buildBrokerBook();
const rows = medicalClaimRows(book);

describe("medical claim rows", () => {
  it("lists only the medical kinds, every claim of them", () => {
    const medical = book.claims.filter((c) =>
      c.kind === "medical_reimbursement" || c.kind === "pre_auth");
    expect(rows).toHaveLength(medical.length);
    expect(rows.every((r) => r.kind !== "motor")).toBe(true);
    expect(rows.length).toBeGreaterThan(0);
  });

  it("is deterministic and newest change first", () => {
    expect(medicalClaimRows(buildBrokerBook())).toEqual(rows);
    for (let i = 1; i < rows.length; i++) {
      const prev = rows[i - 1]!.lastChangeAt;
      const cur = rows[i]!.lastChangeAt;
      expect(prev >= cur).toBe(true);
    }
  });

  it("names the client, insurer and administrator, all fictional", () => {
    for (const r of rows) {
      expect(r.clientName).not.toBe("");
      expect(r.insurerName).toContain("Demo");
      expect(r.tpaName).toContain("Demo");
    }
  });

  it("shows a facility name for every reimbursement and pre-auth", () => {
    expect(rows.every((r) => r.facilityName !== "")).toBe(true);
  });

  it("states the open flag from the status", () => {
    for (const r of rows) expect(r.open).toBe(isOpen(r.status));
    expect(openMedicalClaims(book).every((r) => r.open)).toBe(true);
  });

  it("counts overdue follow-ups from the follow-up states", () => {
    for (const r of rows) {
      const n = r.followUps.filter((f) => f.state === "overdue").length;
      expect(r.overdueCount).toBe(n);
    }
  });

  it("sums claimed amounts in fils, exactly", () => {
    const sum = rows.reduce((a, r) => a + r.claimedFils, 0n);
    expect(claimedTotal(rows)).toBe(sum);
    expect(claimedTotal([])).toBe(0n);
  });
});

describe("follow-up state on a given day", () => {
  const f = (dueOn: string, doneOn?: string) => ({
    id: "x", dueOn, owner: "PR-01" as const, note: "n",
    ...(doneOn === undefined ? {} : { doneOn }),
  });
  const today = "2026-10-27";

  it("is done once it has a done day, whatever its due day", () => {
    expect(followUpState(f("2026-10-01", "2026-10-02"), today))
      .toBe("done");
  });
  it("is overdue when the due day has passed", () => {
    expect(followUpState(f("2026-10-20"), today)).toBe("overdue");
  });
  it("is due on the day itself and later after it", () => {
    expect(followUpState(f(today), today)).toBe("due");
    expect(followUpState(f("2026-10-30"), today)).toBe("later");
  });
});

describe("status wording", () => {
  const statuses = Object.keys(STATUS_WORD) as ClaimStatus[];

  it("never says the word approved, in any line", () => {
    const all = [
      ...statuses.map((s) => STATUS_WORD[s].en),
      ...statuses.map((s) => CLIENT_WORDS[s].en),
      CLIENT_PRE_AUTH_SENT.en,
    ].join(" ");
    expect(all.toLowerCase()).not.toContain("approv");
  });

  it("uses British spelling for authorisation", () => {
    expect(STATUS_WORD.authorised.en).toBe("Pre-authorisation given");
    expect(CLIENT_WORDS.authorised.en).toMatch(/pre-authorised/);
    const all = statuses.map((s) => CLIENT_WORDS[s].en).join(" ");
    expect(all).not.toMatch(/authorized/i);
  });

  it("gives the client a line for every status, with no date", () => {
    for (const s of statuses) {
      const line = CLIENT_WORDS[s].en;
      expect(line.length).toBeGreaterThan(10);
      expect(line).not.toMatch(/\d{1,2}\s*(days?|hours?|weeks?)/i);
    }
  });

  it("reads staff codes as their job", () => {
    expect(handlerWord("PR-02")).toBe("Producer 02");
    expect(handlerWord("PB-01")).toBe("Principal broker 01");
    expect(handlerWord("XX-09")).toBe("Staff 09");
  });
});

describe("who may open the pages", () => {
  it("lets the principal broker, sales manager and producer in", () => {
    expect([...MEDICAL_ROLES].sort()).toEqual(["employee", "gm",
      "manager"]);
    for (const role of MEDICAL_ROLES) {
      expect(mayOpenMedicalClaims(role, "broker")).toBe(true);
    }
  });

  it("keeps the IT seat and HR out, even in the broker sector", () => {
    expect(mayOpenMedicalClaims("it", "broker")).toBe(false);
    expect(mayOpenMedicalClaims("hr", "broker")).toBe(false);
  });

  it("never opens for the bank, the insurer or the SME", () => {
    for (const sector of ["bank", "insurer", "sme"]) {
      expect(mayOpenMedicalClaims("gm", sector)).toBe(false);
      expect(mayOpenMedicalClaims("employee", sector)).toBe(false);
    }
  });
});

describe("the module manifest", () => {
  it("is for the broker sector only, and its id is its folder", () => {
    expect(mod.id).toBe("broker-medical-claims");
    expect(mod.sectors).toEqual(["broker"]);
    expect(mod.sections).toEqual(["broker-medical-claims"]);
  });

  it("has one nav area under Requests, for the staff seats only", () => {
    const areas = mod.areas?.() ?? [];
    const list = areas.flatMap((g) => g.areas);
    expect(list.map((a) => a.id)).toEqual(["broker-medical-claims.list"]);
    expect(list[0]?.roles).toEqual(MEDICAL_ROLES);
    expect(list[0]?.section).toBe("requests");
  });
});
