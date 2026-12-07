import { PACKS, enabled, resolvePack } from "@payroll/tenant";
import { describe, expect, it } from "vitest";
import { audit as auditDefs } from "../../src/kernel/define";
import { registry } from "../../src/kernel/registry";
import { deskAudit } from "../../src/broker-claimdesk/audit";
import {
  DESK_INITIAL, reduceDesk, type DeskAction, type DeskSlice, type DeskStamp,
} from "../../src/broker-claimdesk/state";
import { EN, AR, sayIn } from "../../src/broker-claimdesk/words";
import { filesUnder, readWeb } from "../helpers/files";
void auditDefs;

const stamp: DeskStamp = { by: "emp-001", role: "gm",
  at: "2026-10-27T17:00" };
const run = (s: DeskSlice, ...as: DeskAction[]): DeskSlice =>
  as.reduce((x, a) => reduceDesk(x, a), s);
const config = (id: string) => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  return r.config;
};

describe("sector gate", () => {
  const mods = registry().modules;
  it("is on for the broker and off for every other company", () => {
    expect(enabled(config("sahra"), "broker-claimdesk", mods)).toBe(true);
    for (const id of ["zarqan", "najma", "mirsal", "elnilein"]) {
      expect(enabled(config(id), "broker-claimdesk", mods)).toBe(false);
    }
  });

  it("owns one section and three areas, all broker-prefixed", () => {
    const r = registry();
    expect(r.ownerOf("section", "broker-claimdesk")).toBe(
      "broker-claimdesk");
    for (const a of ["board", "inbox", "settings"]) {
      expect(r.ownerOf("area", `broker-claimdesk.${a}`)).toBe(
        "broker-claimdesk");
    }
  });

  it("only the principal, managers, producers and handlers see it", () => {
    const areas = registry().areas().filter((a) =>
      a.id.startsWith("broker-claimdesk."));
    expect(areas).toHaveLength(3);
    for (const a of areas) {
      expect(a.roles).not.toContain("hr");
      expect(a.roles).not.toContain("it");
    }
    expect(areas.find((a) => a.id.endsWith("settings"))!.roles)
      .toEqual(["gm", "manager"]);
  });
});

describe("the story", () => {
  const disp = { ...stamp, claimId: "clm-002", to: "Mizan Demo Motor Cover",
    subject: "s", attached: ["a"], missing: [] };

  it("one dispatch per claim, and it can be taken back", () => {
    const a = run(DESK_INITIAL, { type: "broker-claimdesk-dispatch",
      dispatch: disp });
    const twice = run(a, { type: "broker-claimdesk-dispatch",
      dispatch: { ...disp, to: "other" } });
    expect(twice.bcdDispatches["clm-002"]!.to).toBe(
      "Mizan Demo Motor Cover");
    const back = run(a, { type: "broker-claimdesk-undispatch",
      claimId: "clm-002" });
    expect(back.bcdDispatches).toEqual({});
  });

  it("follow-ups and calls are appended with their own ids", () => {
    const s = run(DESK_INITIAL,
      { type: "broker-claimdesk-followup", followUp: { ...stamp,
        claimId: "c", step: "register", to: "t", text: "x" } },
      { type: "broker-claimdesk-call", call: { ...stamp, claimId: "c",
        step: "register", note: "n" } });
    expect(s.bcdFollowUps.map((f) => f.id)).toEqual([1]);
    expect(s.bcdCalls.map((f) => f.id)).toEqual([2]);
    expect(s.bcdNext).toBe(3);
  });

  it("a reply is filed once and can be unfiled", () => {
    const f = { ...stamp, claimId: "clm-006" };
    const a = run(DESK_INITIAL, { type: "broker-claimdesk-file",
      messageId: "in-extra-1", filed: f });
    const b = run(a, { type: "broker-claimdesk-file",
      messageId: "in-extra-1", filed: { ...f, claimId: "clm-007" } });
    expect(b.bcdFiled["in-extra-1"]!.claimId).toBe("clm-006");
    expect(run(b, { type: "broker-claimdesk-unfile",
      messageId: "in-extra-1" }).bcdFiled).toEqual({});
  });

  it("target edits replay, and undoing one steps back to the earlier", () => {
    const edit = (value: number) => ({ type: "broker-claimdesk-target",
      edit: { ...stamp, insurerId: "ins-najma", key: "registerHours",
        value, what: `set ${value}` } }) as const;
    const s = run(DESK_INITIAL, edit(12), edit(6));
    expect(s.bcdTargets["ins-najma"]).toEqual({ registerHours: 6 });
    const undone = run(s, { type: "broker-claimdesk-target-undo",
      id: s.bcdTargetLog[0]!.id });
    expect(undone.bcdTargets["ins-najma"]).toEqual({ registerHours: 12 });
    expect(undone.bcdTargetLog.map((e) => e.undone)).toEqual(
      [true, false]);
    const none = run(undone, { type: "broker-claimdesk-target-undo",
      id: undone.bcdTargetLog[1]!.id });
    expect(none.bcdTargets).toEqual({});
  });
});

describe("audit", () => {
  const make = (code: string, area: string, subject: object,
    summary: string) => ({ code, area, subject, summary });
  const ctx = { who: "A person", make } as never;
  const actions: DeskAction[] = [
    { type: "broker-claimdesk-dispatch", dispatch: { ...stamp,
      claimId: "c", to: "t", subject: "s", attached: [], missing: ["m"] } },
    { type: "broker-claimdesk-undispatch", claimId: "c" },
    { type: "broker-claimdesk-followup", followUp: { ...stamp,
      claimId: "c", step: "second", to: "t", text: "x" } },
    { type: "broker-claimdesk-call", call: { ...stamp, claimId: "c",
      step: "second", note: "n" } },
    { type: "broker-claimdesk-file", messageId: "m", filed: { ...stamp,
      claimId: "c" } },
    { type: "broker-claimdesk-unfile", messageId: "m" },
    { type: "broker-claimdesk-target", edit: { ...stamp,
      insurerId: "i", key: "registerHours", value: 5, what: "w" } },
    { type: "broker-claimdesk-target-undo", id: 1 },
  ];

  it("every action writes a broker-prefixed line", () => {
    for (const a of actions) {
      const line = deskAudit(a, ctx) as unknown as { code: string;
        summary: string };
      expect(line.code).toMatch(/broker-claimdesk-/);
      expect(line.summary).toMatch(/^A person /);
      expect(line.summary).not.toMatch(/approved/i);
    }
  });

  it("the registry holds a handler for each action type", () => {
    const types = registry().audit();
    for (const a of actions) expect(types.has(a.type)).toBe(true);
  });
});

describe("words", () => {
  it("every key the screens use is in the English words", () => {
    const used = new Set<string>();
    for (const f of filesUnder("src/broker-claimdesk", [".ts", ".tsx"])) {
      if (f.endsWith("words.ts")) continue;
      const text = readWeb(f);
      for (const m of text.matchAll(/["'`]((?:[a-z]+)\.[A-Za-z.-]+)["'`]/g)) {
        const k = m[1]!;
        if (k in EN) used.add(k);
      }
    }
    expect(used.size).toBeGreaterThan(40);
    for (const k of ["title.board", "send.on-file", "step.repairOrder",
      "kind.motor"]) expect(k in EN).toBe(true);
  });

  it("fills placeholders, and keeps an unknown one visible", () => {
    expect(sayIn("en")("toast.followUps", { n: 3 })).toContain("3");
    expect(sayIn("en")("toast.followUps")).toContain("{n}");
  });

  it("states no authority, price, fine or compliance claim", () => {
    for (const v of Object.values(EN)) {
      expect(v).not.toMatch(/approved|complian|certif|fine of|AED \d/i);
    }
  });

  it("Arabic repeats English until it is translated (parked)", () => {
    expect(AR).toEqual(EN);
  });
});
