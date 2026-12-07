import type { BrokerBook, Policy } from "../source";

/**
 * The policy picker's rows: every claimable policy with the words a
 * handler searches by (policy number, client name, plate). Pure, so the
 * search is unit tested without the screen.
 */
export interface PickRow {
  id: string;
  policyNo: string;
  client: string;
  /** Make, model and year, or "" when no vehicle is on file. */
  car: string;
  plate: string;
  kind: string;
}

export function pickRows(book: BrokerBook, policies: readonly Policy[])
  : PickRow[] {
  return policies.map((x) => {
    const v = book.vehicles.find((y) => x.vehicleIds[0] === y.id);
    return { id: x.id, policyNo: x.policyNo, kind: x.kind,
      client: book.clients.find((c) => c.id === x.clientId)?.name ?? "",
      car: v === undefined ? "" : `${v.make} ${v.model} ${v.year}`,
      plate: v?.plate ?? "" };
  });
}

const squash = (t: string): string =>
  t.toLowerCase().replace(/\s+/g, " ").trim();

/** Rows whose number, client or plate holds every word typed. A blank
 * search keeps every row. Spaces in a plate do not matter. */
export function searchRows(rows: readonly PickRow[], query: string)
  : PickRow[] {
  const words = squash(query).split(" ").filter((w) => w !== "");
  if (words.length === 0) return [...rows];
  return rows.filter((r) => {
    const hay = squash(`${r.policyNo} ${r.client} ${r.plate}`);
    const flat = hay.replace(/ /g, "");
    return words.every((w) => hay.includes(w) || flat.includes(w));
  });
}
