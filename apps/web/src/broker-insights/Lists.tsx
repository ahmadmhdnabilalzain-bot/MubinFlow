import { ListLinks } from "../broker-links/RecordLink";
import type { ListId } from "../broker-links/targets";
import type { Ctx } from "./ctx";
import type { WordKey } from "./words";

const TEXT: Record<ListId, WordKey | null> = {
  clients: "bi.list.clients", premiums: "bi.list.premiums",
  "past-due": "bi.list.pastDue", renewals: "bi.list.renewals",
  "pipeline-renewals": null,
  "motor-claims": "bi.list.motor", "medical-claims": "bi.list.medical",
  statements: "bi.list.statements", expected: "bi.list.expected",
  quotations: "bi.list.quotations", messages: null,
};

/** The lists behind a block of figures: one link each, drawn only for
 * a seat that may open that list (never a link a seat is refused). */
export function Lists(p: { say: Ctx["say"]; ids: readonly ListId[] }) {
  return (
    <ListLinks label={p.say("bi.list.label")}
      items={p.ids.flatMap((id) => {
        const k = TEXT[id];
        return k === null ? [] : [{ id, text: p.say(k) }];
      })} />
  );
}
