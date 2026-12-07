import { useDemo } from "../demo/state";
import { readingsOf } from "./state";
import { SavedList } from "./FileDocuments";
import { W } from "./words";

/**
 * The notes on the papers saved for a client, shown on the client,
 * policy and quote records the staff work from. Nothing when the
 * client has no saved paper with a note.
 */
export function RecordNotes(p: { clientId: string }) {
  const { state } = useDemo();
  const items = readingsOf(state, p.clientId).filter((r) =>
    r.notes.length > 0);
  return <SavedList items={items} title={W.recordNotes} />;
}
