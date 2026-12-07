/**
 * "New leads to assign" (broker edition, OB1): the leads nobody owns,
 * oldest first. One list for the sales team manager's Home and for the
 * leads page, so the two always show the same number. A lead from the
 * online quote journeys or a campaign starts with no owner; a lead the
 * team turned down is not waiting for anyone. Pure.
 */
export interface QueueLead {
  id: string;
  owner: string;
  state: string;
  on: string;
}

export function unassignedLeads<L extends QueueLead>(leads: readonly L[]):
  L[] {
  return leads.filter((l) => l.owner === "" && l.state !== "disqualified")
    .sort((a, b) => a.on === b.on ? (a.id < b.id ? -1 : 1)
      : (a.on < b.on ? -1 : 1));
}
