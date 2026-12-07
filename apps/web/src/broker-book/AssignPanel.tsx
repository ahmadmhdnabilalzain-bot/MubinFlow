import { Panel } from "../broker-clients/parts";
import { AssignBox, heldByWords } from "./AssignBox";
import { useBook } from "./hook";
import { W } from "./words";

/**
 * "Assign to" for one client, as a panel on Client 360. The sales team
 * manager and the principal broker see it; every other seat sees
 * nothing. It names who holds the client now.
 */
export function AssignPanel(p: { clientId: string }) {
  const { canAssign, staffing, nameOf } = useBook();
  if (!canAssign) return null;
  return (
    <Panel title={W.assignTo}>
      <AssignBox kind="client" recordId={p.clientId}
        heldBy={heldByWords(staffing.clientStaff(p.clientId), nameOf)} />
    </Panel>
  );
}
