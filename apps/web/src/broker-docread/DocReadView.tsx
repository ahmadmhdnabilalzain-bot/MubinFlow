import { useEffect } from "react";
import { navigate } from "../demo/route";
import { type Role, useDemo } from "../demo/state";
import { Outside } from "../pay/parts";
import type { ViewProps } from "../views";
import { SamplesPage } from "./SamplesPage";

/** The quoting seats: principal broker, sales manager, producer. */
const SEATS: readonly Role[] = ["gm", "manager", "employee"];

/**
 * `#/broker-docread/samples`: the sample documents to download. Any
 * other seat sees the shared "not for you" page.
 */
export function DocReadView(p: ViewProps) {
  const { state } = useDemo();
  const [page] = p.rest;
  const allowed = SEATS.includes(state.role);
  useEffect(() => {
    if (page === undefined && allowed) navigate("broker-docread", "samples");
  }, [page, allowed]);
  if (!allowed) return <Outside />;
  return page === "samples" ? <SamplesPage /> : page === undefined ? null
    : <Outside />;
}
