import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useEffect, useState, type ReactNode } from "react";
import { afterEach, describe, expect, it } from "vitest";
import {
  GroupMedicalView,
} from "../../src/broker-group-medical/GroupMedicalView";
import { EN } from "../../src/broker-group-medical/words";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { ToastProvider } from "../../src/ui/Toast";
import { source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

useFreshStory();

/** Signs in a seat, then shows a group medical page. */
function SeatAs(p: { role: Role; hide?: boolean; children: ReactNode }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    dispatch({ type: "sign-in", role: p.role, meId: null,
      seatGrants: [], readOnly: false } as never);
    if (p.hide === true) dispatch({ type: "toggle-amounts" });
    setReady(true);
  }, [dispatch, p.role, p.hide]);
  return ready ? <>{p.children}</> : null;
}

const show = (role: Role, rest: string[], hide = false) => render(
  <LocaleProvider>
    <DemoProvider source={source}>
      <ToastProvider>
        <SeatAs role={role} hide={hide}>
          <GroupMedicalView rest={rest} /></SeatAs>
      </ToastProvider>
    </DemoProvider>
  </LocaleProvider>);

afterEach(cleanup);

describe("who is turned away by URL", () => {
  for (const role of ["hr", "it"] as const) {
    it(`#/broker-group-medical refuses ${role}`, async () => {
      const { container } = show(role, []);
      await screen.findByRole("heading", { level: 1 });
      expect(container.textContent).not.toContain(EN["demo"]);
      expect(container.textContent).not.toContain("Demo Trading");
    });
    it(`a company page refuses ${role}`, async () => {
      const { container } = show(role, ["cli-001"]);
      await screen.findByRole("heading", { level: 1 });
      expect(container.textContent).not.toContain(EN["tab.upload"]);
      expect(container.textContent).not.toContain(EN["stat.members"]);
    });
  }
});

describe("the pages open for the seats that may see them", () => {
  for (const role of ["gm", "manager", "employee"] as const) {
    it(`${role} sees the companies with real figures`, async () => {
      const { container } = show(role, []);
      await screen.findByRole("heading", { name: EN["title"] });
      expect(container.textContent).toMatch(/AED\s?[\d,]+/);
      expect(container.textContent).toContain("Demo");
    });
  }

  it("a company page shows the census and the tabs", async () => {
    const { container } = show("gm", ["cli-001"]);
    await screen.findByRole("heading", { level: 1 });
    expect(container.textContent).toContain(EN["stat.members"]);
    for (const t of [EN["tab.census"], EN["tab.endorsements"],
      EN["tab.deadlines"], EN["tab.upload"], EN["tab.add"]]) {
      expect(screen.getAllByText(t).length).toBeGreaterThan(0);
    }
  });

  it("Hide amounts masks the money", async () => {
    const { container } = show("gm", [], true);
    await screen.findByRole("heading", { name: EN["title"] });
    expect(container.textContent).not.toMatch(/AED\s?[\d,]+\.\d\d/);
  });

  it("an unknown company says so", async () => {
    show("gm", ["cli-999"]);
    expect(await screen.findByText(EN["unknown"])).toBeTruthy();
  });

  it("the upload tab reads the sample and lists a problem", async () => {
    show("gm", ["cli-001", "upload"]);
    fireEvent.click(await screen.findByRole("button",
      { name: EN["up.sample"] }));
    fireEvent.click(screen.getByRole("button", { name: EN["up.check"] }));
    expect(await screen.findByTestId("gm-up-ok")).toBeTruthy();
    fireEvent.change(screen.getByLabelText(EN["up.paste"]),
      { target: { value: "name,relation\nA,employee" } });
    fireEvent.click(screen.getByRole("button", { name: EN["up.check"] }));
    expect((await screen.findAllByRole("alert")).length).toBeGreaterThan(0);
  });
});
