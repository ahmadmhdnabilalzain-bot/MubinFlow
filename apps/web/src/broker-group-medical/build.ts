import type { BrokerGmAction, GmAdded, GmEndorsement, GmStamp }
  from "./state";
import {
  additionFigures, kindOfJoiner, leaverFigures, memberOf,
  type NewMemberInput,
} from "./endorse";
import type { CensusRow } from "./census";
import type { GroupCompany } from "./source";
import type { UploadResult } from "./upload";

type Body = Omit<GmEndorsement, "id" | "undone">;

const addedId = (n: number): string => `gma-${String(n).padStart(3, "0")}`;

/** The endorsement for one added member. */
function additionBody(c: GroupCompany, m: GmAdded, stamp: GmStamp): Body {
  return { companyId: c.client.id, policyId: c.policy.id,
    kind: kindOfJoiner(m, m.joinedOn), effectiveOn: m.joinedOn,
    subjectId: m.id, subjectName: m.name, ...additionFigures(c, m),
    ...stamp };
}

/** One joiner or newborn: the member and the endorsement for them.
 * `n` is the store's next endorsement number (it makes the id). */
export function addAction(c: GroupCompany, input: NewMemberInput, n: number,
  stamp: GmStamp): Extract<BrokerGmAction, { type: "broker-gm-add" }> {
  const member = memberOf(c, addedId(n), input);
  return { type: "broker-gm-add", member,
    endorsement: additionBody(c, member, stamp) };
}

/** A leaver: the credit for the days not used. */
export function leaveAction(c: GroupCompany, row: CensusRow, leftOn: string,
  stamp: GmStamp): Extract<BrokerGmAction, { type: "broker-gm-leave" }> {
  return { type: "broker-gm-leave", endorsement: { companyId: c.client.id,
    policyId: c.policy.id, kind: "deletion", effectiveOn: leftOn,
    subjectId: row.id, subjectName: row.name,
    ...leaverFigures(c, row, leftOn), ...stamp } };
}

/** The whole file as one action: a member and an endorsement per row.
 * A dependant named by an employee in the same file points at the id
 * that employee is given here. */
export function uploadAction(c: GroupCompany, r: UploadResult,
  fileName: string, n: number, stamp: GmStamp)
  : Extract<BrokerGmAction, { type: "broker-gm-upload" }> {
  const ids = new Map<string, string>();
  r.rows.forEach((x, i) => {
    if (x.input.relation === "employee") {
      ids.set(`file:${x.input.name}`, addedId(n + i));
    }
  });
  const members = r.rows.map((x, i) => memberOf(c, addedId(n + i),
    { ...x.input, ...(x.input.dependantOfId !== undefined
      ? { dependantOfId: ids.get(x.input.dependantOfId) ??
        x.input.dependantOfId } : {}) }));
  const endorsements = members.map((m) => additionBody(c, m, stamp));
  return { type: "broker-gm-upload", members, endorsements,
    upload: { companyId: c.client.id, fileName, rows: members.length,
      ...stamp } };
}
