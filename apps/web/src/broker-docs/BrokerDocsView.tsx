import { useEffect } from "react";
import { navigate } from "../demo/route";
import { type Role, useDemo } from "../demo/state";
import { Outside } from "../pay/parts";
import type { ViewProps } from "../views";
import { OnboardingDetail } from "./OnboardingDetail";
import { OnboardingList } from "./OnboardingList";
import { ScanPage } from "./ScanPage";

/** The quoting seats: principal broker, sales manager, producer. */
const SEATS: readonly Role[] = ["gm", "manager", "employee"];

/**
 * `#/broker-docs/scan`: scan a sample paper and file it on the client.
 * `#/broker-docs/onboarding`: clients at binding and their checklist.
 * `#/broker-docs/onboarding/<clientId>`: one client's checklist and log.
 * Any other seat sees the shared "not for you" page.
 */
export function BrokerDocsView(p: ViewProps) {
  const { state } = useDemo();
  const [page, id] = p.rest;
  const allowed = SEATS.includes(state.role);
  useEffect(() => {
    if (page === undefined && allowed) navigate("broker-docs", "scan");
  }, [page, allowed]);
  if (!allowed) return <Outside />;
  switch (page) {
    case undefined: return null;
    case "scan": return <ScanPage />;
    case "onboarding": return id === undefined
      ? <OnboardingList /> : <OnboardingDetail clientId={id} />;
    default: return <Outside />;
  }
}
