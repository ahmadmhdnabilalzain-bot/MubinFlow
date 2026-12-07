import { useEffect } from "react";
import { navigate } from "../demo/route";
import { Outside } from "../pay/parts";
import type { ViewProps } from "../views";
import { Board } from "./Board";
import { ClaimPage } from "./ClaimPage";
import { Inbox } from "./Inbox";
import { Targets } from "./Targets";
import { useDesk } from "./useDesk";

/**
 * `#/broker-claimdesk/board`: the claims. `.../claim/<id>[/<tab>]`: one
 * claim. `.../inbox`: the shared claims inbox. `.../settings`: the
 * follow-up targets. The principal broker, sales managers, producers
 * and account handlers only (the Targets page: principal and managers).
 */
export function DeskView(p: ViewProps) {
  const { allowed, state } = useDesk();
  const [page, id, tab] = p.rest;
  useEffect(() => {
    if (page === undefined && allowed) navigate("broker-claimdesk",
      "board");
  }, [page, allowed]);
  if (!allowed) return <Outside />;
  switch (page) {
    case undefined: return null;
    case "board": return <Board />;
    case "claim": return id === undefined ? <Outside />
      : <ClaimPage id={id} tab={tab} />;
    case "inbox": return <Inbox />;
    case "settings": return state.role === "employee" ? <Outside />
      : <Targets />;
    default: return <Outside />;
  }
}
