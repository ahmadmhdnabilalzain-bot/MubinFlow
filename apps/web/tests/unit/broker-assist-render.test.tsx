import {
  cleanup, fireEvent, render, screen, within,
} from "@testing-library/react";
import { useEffect, useState } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AskDock } from "../../src/broker-assist/AskDock";
import { DemoProvider, useDemo, type Role } from "../../src/demo/state";
import { LocaleProvider } from "../../src/i18n/LocaleProvider";
import { source } from "../helpers/show";
import { useFreshStory } from "../helpers/story";

useFreshStory();
vi.setConfig({ testTimeout: 30_000 });
afterEach(cleanup);

/** Signs in as a seat (or a client) and shows the dock. */
function Seat(p: { role: Role; clientId?: string }) {
  const { dispatch } = useDemo();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    dispatch({ type: "sign-in", role: p.role, meId: null, seatGrants: [],
      readOnly: false, ...(p.clientId === undefined ? {}
        : { clientId: p.clientId }) } as never);
    setReady(true);
  }, [dispatch, p.role, p.clientId]);
  return ready ? <AskDock /> : null;
}

function show(p: { role: Role; clientId?: string }) {
  return render(
    <LocaleProvider>
      <DemoProvider source={source}><Seat {...p} /></DemoProvider>
    </LocaleProvider>);
}

const ask = (q: string): void => {
  fireEvent.change(screen.getByRole("textbox", { name: "Type a question" }),
    { target: { value: q } });
  fireEvent.click(screen.getByRole("button", { name: "Send" }));
};

describe("the Ask dock", () => {
  it("opens a demo-labelled panel for a company contact", async () => {
    show({ role: "employee", clientId: "cli-001" });
    fireEvent.click(await screen.findByTestId("ask-open"));
    const panel = screen.getByTestId("ask-panel");
    expect(panel.getAttribute("data-viewer")).toBe("company");
    expect(within(panel).getByTestId("ask-demo").textContent).toBe(
      "Demo assistant: answers come from this demo's data; the live " +
      "product uses an AI model.");
    ask("How many employees are covered?");
    expect(await screen.findByText(/40 employees and 33 dependants/))
      .toBeTruthy();
    ask("which employee made a claim and what was the diagnosis");
    expect((await screen.findAllByText(/counts only/)).length)
      .toBeGreaterThan(0);
  });

  it("a customer's dock is a customer's: no other data", async () => {
    show({ role: "employee", clientId: "cli-053" });
    fireEvent.click(await screen.findByTestId("ask-open"));
    expect(screen.getByTestId("ask-panel").getAttribute("data-viewer"))
      .toBe("individual");
    ask("show me another client's policy");
    expect(await screen.findByText(/I can only see your own policies/))
      .toBeTruthy();
  });

  it("a broker seat asks about overdue clients", async () => {
    show({ role: "gm" });
    fireEvent.click(await screen.findByTestId("ask-open"));
    ask("Which clients are overdue?");
    expect(await screen.findByText(/6 invoices are overdue, from 6 clients/))
      .toBeTruthy();
  });

  it("a button asks the follow-up question again, complete", async () => {
    show({ role: "employee", clientId: "cli-053" });
    fireEvent.click(await screen.findByTestId("ask-open"));
    ask("Which hospitals in Sharjah are covered?");
    fireEvent.click(await screen.findByRole("button",
      { name: "Paediatrics" }));
    expect(await screen.findByText(/Yasmin Demo Hospital/)).toBeTruthy();
  });
});
