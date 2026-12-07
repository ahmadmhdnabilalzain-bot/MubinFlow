import type { AuditAddition } from "../demo/audit-state";
import type { AuditCtx } from "../kernel/define";
import type { BrokerGmAction } from "./state";
import { book } from "./source";
import { say } from "./words";

/**
 * The audit line for a group medical step: who did what, for which
 * company. Never an amount, an Emirates ID or a member's date of
 * birth. An undo is its own line (the trail is append only).
 */
const KIND = { addition: "a new joiner", newborn: "a newborn",
  deletion: "a leaver" } as const;

const nameOf = (id: string): string =>
  book().clients.find((c) => c.id === id)?.name ?? id;

export function brokerGmAudit(a: BrokerGmAction, c: AuditCtx)
  : AuditAddition | null {
  const subject = (id: string): AuditAddition["subject"] =>
    ({ kind: "broker-group-medical", id, label: `${say("title")}, ${
      nameOf(id)}` });
  switch (a.type) {
    case "broker-gm-add":
    case "broker-gm-leave": {
      const e = a.endorsement;
      return c.make("people.broker-gm-endorsement-raised", "people",
        subject(e.companyId), `${c.who} recorded an endorsement for ` +
        `${KIND[e.kind]}, ${e.subjectName}, at ${nameOf(e.companyId)}, ` +
        `effective ${e.effectiveOn}.`);
    }
    case "broker-gm-undo": {
      const e = c.s.gmEndorsements.find((x) => x.id === a.id);
      return c.make("people.broker-gm-endorsement-undone", "people",
        subject(e?.companyId ?? ""), `${c.who} took back the ` +
        `endorsement for ${e?.subjectName ?? "a member"}.`);
    }
    case "broker-gm-advance": {
      const e = c.s.gmEndorsements.find((x) => x.id === a.id);
      return c.make("people.broker-gm-endorsement-advanced", "people",
        subject(e?.companyId ?? ""), `${c.who} moved the endorsement ` +
        `for ${e?.subjectName ?? "a member"} to "${say(`state.${a.to}`)
        }".`);
    }
    case "broker-gm-upload":
      return c.make("people.broker-gm-census-uploaded", "people",
        subject(a.upload.companyId), `${c.who} applied a census file ` +
        `(${a.upload.fileName}, ${String(a.upload.rows)} rows) at ` +
        `${nameOf(a.upload.companyId)}.`);
    case "broker-gm-upload-undo": {
      const u = c.s.gmUploads.find((x) => x.id === a.id);
      return c.make("people.broker-gm-census-upload-undone", "people",
        subject(u?.companyId ?? ""), `${c.who} took back a census ` +
        `upload (${u?.fileName ?? "file"}).`);
    }
  }
}
