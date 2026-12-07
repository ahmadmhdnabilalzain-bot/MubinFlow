import { act, cleanup, fireEvent, render, screen } from
  "@testing-library/react";
import { PACKS, resolvePack } from "@payroll/tenant";
import { useEffect, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { buildDemoSource } from "../../src/demo/data/adapter";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { mayUse, maySign } from "../../src/broker-commission/access";
import { VIEWS } from "../../src/views";
import { setTenantConfig } from "../../src/tenant/tenant";
import { ToastProvider } from "../../src/ui/Toast";
import { findMoney } from "../../src/ui/moneyScan";
import { useFreshStory } from "../helpers/story";
import type { GrantId } from "../../src/nav/seats";

useFreshStory();
vi.setConfig({ testTimeout: 120_000 });
const LONG = { timeout: 60_000 };
const source = buildDemoSource();

const use = (id: string): void => {
  const r = resolvePack(PACKS[id]!);
  if (!r.ok) throw new Error(JSON.stringify(r.problems));
  setTenantConfig(r.config);
};

function As(p: { role: Role; grants?: GrantId[]; hide?: boolean;
  children: ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    dispatch({ type: "sign-in", role: p.role, meId: null,
      grants: p.grants ?? [], readOnly: false });
    if (p.hide === true) dispatch({ type: "toggle-amounts" });
    setReady(true);
  }, [dispatch, p.role, p.grants, p.hide]);
  return ready ? <>{p.children}</> : null;
}

async function show(rest: string[], role: Role, o: { grants?: GrantId[];
  hide?: boolean } = {}) {
  const View = VIEWS["broker-commissions"]!;
  let r!: ReturnType<typeof render>;
  await act(async () => { r = render(
    <LocaleProvider>
      <DemoProvider source={source}>
        <ToastProvider>
          <As role={role} {...(o.grants === undefined ? {}
            : { grants: o.grants })} hide={o.hide === true}>
            <View rest={rest} /></As>
        </ToastProvider>
      </DemoProvider>
    </LocaleProvider>); });
  return r;
}

afterEach(() => { cleanup(); setTenantConfig(null); });

const PAGES: string[][] = [["overview"], ["statements"],
  ["statements", "stm-najma-2026-10"], ["expected"], ["splits"],
  ["splits", "HOUSE"], ["vat"]];

describe("who opens the pages", () => {
  it("the principal broker and the back office, nobody else", () => {
    const seat = (role: Role, grants: GrantId[] = []) =>
      ({ role, seatGrants: grants });
    expect(mayUse(seat("gm"))).toBe(true);
    expect(mayUse(seat("employee", ["finance_officer"]))).toBe(true);
    expect(mayUse(seat("employee", ["accountant"]))).toBe(true);
    for (const r of ["hr", "manager", "employee", "it"] as Role[]) {
      expect([r, mayUse(seat(r))]).toEqual([r, false]);
    }
    expect(maySign(seat("employee", ["accountant"]))).toBe(false);
    // CM1: the principal broker signs off (BROKER.md); the back office
    // prepares and marks lines but does not sign.
    expect(maySign(seat("gm"))).toBe(true);
    expect(maySign(seat("employee", ["finance_officer"]))).toBe(false);
  });
});

describe("the pages, as the broker", () => {
  for (const rest of PAGES) {
    it(`/${rest.join("/")} reads and hides every amount`, async () => {
      use("sahra");
      const { container } = await show(rest, "gm", { hide: true });
      await screen.findByRole("heading", { level: 1 }, LONG);
      const text = container.textContent ?? "";
      expect(text.length).toBeGreaterThan(80);
      expect(findMoney(text)).toEqual([]);
    });
  }

  it("the back office seat opens a page the principal also opens",
    async () => {
      use("sahra");
      const { container } = await show(["statements"], "employee",
        { grants: ["accountant"] });
      await screen.findByRole("heading", { level: 1 }, LONG);
      expect(container.textContent ?? "").toContain("Insurer statements");
    });
});

describe("seats that cannot open them", () => {
  for (const role of ["hr", "manager", "employee", "it"] as Role[]) {
    it(`${role} is refused every page`, async () => {
      use("sahra");
      for (const rest of PAGES.slice(0, 3)) {
        const { container, unmount } = await show(rest, role);
        await screen.findByRole("heading", { level: 1 }, LONG);
        expect(container.textContent ?? "").not.toContain("Expected");
        expect(findMoney(container.textContent ?? "")).toEqual([]);
        unmount();
      }
    });
  }

  it("a bank seat never sees a broker page", async () => {
    const { container } = await show(["statements"], "gm");
    await screen.findByRole("heading", { level: 1 }, LONG);
    expect(container.textContent ?? "").not.toContain("Insurer statements");
    expect(findMoney(container.textContent ?? "")).toEqual([]);
  });
});

describe("resolving and signing off", () => {
  it("signs off only once every line has a step, and undoes", async () => {
    use("sahra");
    const { container } = await show(["statements", "stm-najma-2026-10"],
      "gm");
    await screen.findByRole("heading", { level: 1 }, LONG);
    const sign = (): HTMLButtonElement => screen.getByRole("button",
      { name: "Sign off" });
    expect(sign().disabled).toBe(true);
    for (let i = 0; i < 4; i += 1) {
      const buttons = screen.queryAllByRole("button",
        { name: /Ask the insurer to pay|Dispute with the insurer/ });
      const first = buttons[0];
      if (first === undefined) break;
      await act(async () => { fireEvent.click(first); });
    }
    expect(container.textContent ?? "").toContain("Disputed with the insurer");
    expect(sign().disabled).toBe(false);
    await act(async () => { fireEvent.click(sign()); });
    await screen.findByRole("button", { name: "Take back the sign-off" });
  });
});
