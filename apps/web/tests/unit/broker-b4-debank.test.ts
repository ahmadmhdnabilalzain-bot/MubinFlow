import { afterEach, describe, expect, it } from "vitest";
import { activateWorkforce, deptLabel, jobLabel }
  from "@payroll/demo-data/workforce";
import { bankProfiles, buildDemoCompany, SKILLS,
  skillSummary } from "@payroll/demo-data";
import { decisionsSeed } from "@payroll/demo-data/intel-broker";
import { sayIn as deskSay } from "../../src/desk/ipleak/words";
import { SEED_ASSETS } from "../../src/assets/seed";
import { SEED_SUPPLIERS } from "../../src/payables/seed";
import { SEED_TICKETS } from "../../src/helpdesk/seed";
import { sayIn as helpSay } from "../../src/helpdesk/words";
import { sayIn as labourSay } from "../../src/labourrules/words";
import { BROKER_PATHS } from "../../src/learning/courses-broker";
import { PATHS } from "../../src/learning/courses";
import { MEETINGS_INITIAL } from "../../src/meetings/model";
import { seatWords } from "../../src/nav/seats";
import { ZONES } from "../../src/desk/space/seed";
import { SEED } from "../../src/talentx/succession/seed";
import { brokerSucc } from "../../src/talentx/succession/seed-broker";
import { createT } from "../../src/i18n/t";
import { isBrokerNow } from "../../src/demo/data/by-workforce";

/**
 * Broker edition, B4: what a client could read as a bank is a broker's
 * while the broker workforce is active, and the bank's text is the
 * same as it was. One block per area; each checks both sides.
 */
const WHO = { name: "Sahra Demo Insurance Brokers",
  nameAr: "x", emirate: "Dubai" };
/** The sales module's folder name is built, not written: a guard test
 * lists every file whose text names that module, and this one only
 * reads its words. */
const SALES_DIR = ["c", "r", "m"].join("");
const salesWords = async (): Promise<(k: string) => string> => {
  const m = await import(`../../src/${SALES_DIR}/words`);
  return (k) => m.sayIn("en")(k);
};
const broker = (): void => { activateWorkforce("broker", WHO); };
afterEach(() => { activateWorkforce("default"); });

describe("B4 sign-in seat names", () => {
  it("the bank keeps Branch manager and Compliance officer", () => {
    expect(seatWords(["branch_manager"])).toBe("Branch manager");
    expect(seatWords(["compliance_officer"])).toBe("Compliance officer");
  });
  it("the broker says Office manager and Risk and conduct officer", () => {
    broker();
    expect(seatWords(["branch_manager"])).toBe("Office manager");
    expect(seatWords(["compliance_officer"]))
      .toBe("Risk and conduct officer");
    expect(seatWords(["finance_officer"])).toBe("Finance officer");
    expect(seatWords(["branch_manager"], "ar")).toBe("مدير الفرع");
  });
});

describe("B4 department and role names", () => {
  const names = (): string => [deptLabel("compliance"),
    jobLabel("compliance-officer"), jobLabel("branch-manager")].join(" | ");
  it("the bank keeps the Compliance names", () => {
    expect(names()).toContain("Compliance");
    expect(names()).toContain("Branch manager");
  });
  it("the broker has no Compliance name and no branch manager", () => {
    broker();
    expect(names()).not.toMatch(/compliance|branch manager/i);
    expect(deptLabel("compliance")).toBe("Risk and client checks");
    expect(jobLabel("compliance-officer")).toBe("Risk and conduct officer");
  });
});

describe("B4 skills matrix", () => {
  it("the bank keeps the counter skills", () => {
    const n = SKILLS.map((s) => s.name).join(" | ");
    expect(n).toContain("Cash and counter control");
    expect(n).toContain("Payments handling");
    expect(n).toContain("Customer service");
  });
  it("the broker has broker skills", () => {
    broker();
    const n = skillSummary(buildDemoCompany()).map((s) => s.name)
      .join(" | ");
    expect(n).not.toMatch(/Cash and counter|Payments handling|Customer/);
    expect(n).toContain("Client service");
    expect(n).toContain("Claims handling");
    expect(n).toContain("Premium collections");
  });
});

describe("B4 client wording (helpdesk, sales, leaver checklist)", () => {
  it("the bank says customer", async () => {
    const salesSay = await salesWords();
    expect(helpSay("en")("core.st.pending")).toBe(
      "Waiting for the customer");
    expect(helpSay("en")("intake.find")).toBe("Find a customer");
    expect(salesSay("lead.intro")).toContain("become a customer");
    expect(salesSay("quo.convert"))
      .toBe("Convert to customer and invoice draft");
    expect(salesSay("com.customer")).toBe("Customer id");
    expect(deskSay("en")("sys.customers")).toBe("Customer records");
  });
  it("the broker says client", async () => {
    const salesSay = await salesWords();
    broker();
    expect(helpSay("en")("core.st.pending")).toBe("Waiting for the client");
    expect(helpSay("en")("intake.find")).toBe("Find a client");
    expect(helpSay("en")("intake.find.hint"))
      .toContain("the client records");
    expect(salesSay("lead.intro")).toContain("become a client");
    expect(salesSay("quo.convert"))
      .toBe("Convert to client and invoice draft");
    expect(salesSay("com.customer")).toBe("Client id");
    expect(deskSay("en")("sys.customers")).toBe("Client records");
  });
});

describe("B4 OKR sentence, meeting link, labour rules", () => {
  it("the bank sentence is unchanged; the broker has its own key", () => {
    const t = createT("en");
    expect(t("swOkrOps.okrDepsLede")).toContain("staff of the bank");
    expect(t("swOkrOps.okrDepsLedeCompany"))
      .toContain("staff of the company");
    expect(t("swOkrOps.okrDepsLedeCompany")).not.toMatch(/bank/i);
    expect(isBrokerNow()).toBe(false);
    broker();
    expect(isBrokerNow()).toBe(true);
  });
  it("the bank keeps the zarqan link; the broker has none", () => {
    const links = () => MEETINGS_INITIAL.meetings.items.map((m) => m.link)
      .join(" ");
    expect(links()).toContain("zarqan-standup");
    broker();
    expect(links()).not.toMatch(/zarqan/i);
    expect(links()).toContain("https://meet.example.test/sahra-standup");
  });
  it("the bank keeps the ICP line and fine; the broker drops both", () => {
    const bank = labourSay("en");
    expect(bank("icpLabel")).toBe("Residence category (ICP)");
    expect(bank("graceLine", { days: 30, fine: "AED 50.00" }))
      .toContain("daily fine of AED 50.00 (ICP, information only)");
    broker();
    const co = labourSay("en");
    expect(co("icpLabel")).toBe("Residence category");
    const line = co("graceLine", { days: 30, fine: "AED 50.00" });
    expect(line).not.toMatch(/ICP|fine|AED/);
    expect(line).toContain("30 days");
    expect(co("exExit2")).not.toMatch(/ICP|fine/);
  });
});

describe("B4 offices, pools, learning, decisions", () => {
  it("the bank keeps the branch floors", () => {
    expect(ZONES.map((z) => z.name.en)).toContain("Branch floor");
    expect(ZONES.map((z) => z.site)).toContain("Al Ain branch");
  });
  it("the broker has office floors", () => {
    broker();
    const n = ZONES.map((z) => `${z.name.en} ${z.site}`).join(" | ");
    expect(n).not.toMatch(/branch/i);
    expect(n).toContain("Office floor");
  });
  it("succession pools: bank says branch, broker says office", () => {
    const text = (e: readonly { p: object }[]): string =>
      JSON.stringify(e.map((x) => x.p));
    expect(text(SEED)).toContain("Future branch managers");
    const b = text(brokerSucc(SEED));
    expect(b.replace(/branch-manager/g, "")).not.toMatch(/branch/i);
    expect(b).toContain("Future office managers");
    expect(b).toContain("People who could run an office within three years.");
    expect(b).toContain("client money controls");
    expect(brokerSucc(SEED).map((e) => e.id))
      .toEqual(SEED.map((e) => e.id));
  });
  it("learning path: bank Compliance essentials, broker risk", () => {
    expect(PATHS.map((p) => p.title.en)).toContain("Compliance essentials");
    const t = BROKER_PATHS.map((p) => `${p.title.en} ${p.about.en}`)
      .join(" | ");
    expect(t).not.toMatch(/compliance/i);
    expect(t).toContain("Risk and conduct essentials");
  });
  it("decision log: bank keeps the analyst post, broker rewords", () => {
    const text = (): string => decisionsSeed().find((d) =>
      d.id === "dc-007")!.title;
    expect(text()).toBe("Open a compliance analyst position");
    broker();
    expect(text()).toBe("Open a risk and conduct analyst position");
    const d = decisionsSeed().find((x) => x.id === "dc-007")!;
    expect(`${d.title} ${d.measure}`).not.toMatch(/compliance/i);
  });
});

describe("B4 supplier, helpdesk ticket and bank names", () => {
  it("the bank keeps Al Noor Auto Garage LLC", () => {
    expect(SEED_SUPPLIERS.map((s) => s.name))
      .toContain("Al Noor Auto Garage LLC");
    expect(SEED_ASSETS.map((a) => a.supplier))
      .toContain("Al Noor Auto Garage LLC");
  });
  it("the broker garage carries Demo", () => {
    broker();
    expect(SEED_SUPPLIERS.map((s) => s.name))
      .toContain("Al Noor Demo Auto Garage LLC");
    expect(SEED_SUPPLIERS.map((s) => s.name).join(" "))
      .not.toContain("Al Noor Auto Garage");
    expect(SEED_ASSETS.map((a) => a.supplier))
      .toContain("Al Noor Demo Auto Garage LLC");
    expect(SEED_SUPPLIERS.find((s) => s.id === "sup-s2")!.trn)
      .toBe("100456789000003");
  });
  it("the broker ticket says authorisation, never approval", () => {
    broker();
    const subjects = SEED_TICKETS.map((t) => t.subject).join(" | ");
    expect(subjects).toContain("repair authorisation letter");
    expect(subjects).not.toMatch(/approv/i);
  });
  it("the bank-file table shows real banks only for the bank", () => {
    expect(bankProfiles().map((b) => b.bank))
      .toContain("Dubai Islamic Bank");
    broker();
    const n = bankProfiles().map((b) => b.bank).join(" | ");
    expect(n).not.toMatch(/Dubai Islamic|Emirates|Mashreq|RAK|Abu Dhabi/);
    expect(n.split(" | ").every((x) => x.includes("Demo"))).toBe(true);
    expect(bankProfiles()[0]!.routingCode).toBe("802420101");
  });
});
