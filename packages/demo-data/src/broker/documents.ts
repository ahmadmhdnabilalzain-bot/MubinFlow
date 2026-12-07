import { seededRng } from "../rng";
import { addDays } from "./dates";
import type {
  BrokerClient, ClientDocument, DocumentKind, Policy, Vehicle,
} from "./types";
import { BROKER_TODAY } from "./types";
import { pad, SEED } from "./util";

/** Document metadata per client; images are drawn later (SAMPLE). */

export function buildDocuments(clients: readonly BrokerClient[],
  vehicles: readonly Vehicle[], policies: readonly Policy[])
  : ClientDocument[] {
  const rng = seededRng(SEED.documents);
  const out: ClientDocument[] = [];
  const add = (c: BrokerClient, kind: DocumentKind, title: string,
    file: string, extra: Partial<ClientDocument>): void => {
    out.push({ id: `doc-${pad(out.length + 1, 4)}`, clientId: c.id, kind,
      title: `${title} (SAMPLE)`, fileName: `${file}.sample.pdf`,
      uploadedOn: addDays(BROKER_TODAY, -rng.int(1, 300)),
      uploadedBy: c.handler, sample: true, ...extra });
  };
  for (const c of clients) {
    if (c.kind === "individual" && c.emiratesIdExpiry) {
      add(c, "emirates_id", "Emirates ID", `eid-${c.id}`,
        { expiresOn: c.emiratesIdExpiry });
    }
    const cars = vehicles.filter((v) => v.ownerId === c.id);
    if (c.kind === "individual" && cars.length) {
      add(c, "licence", "Driving licence", `licence-${c.id}`,
        { issuedOn: addDays(BROKER_TODAY, -rng.int(400, 3000)),
          expiresOn: addDays(BROKER_TODAY, rng.int(60, 1800)) });
    }
    for (const v of cars) {
      add(c, "registration_card", "Vehicle registration card",
        `registration-${v.id}`, { vehicleId: v.id,
          expiresOn: v.registrationExpiry });
    }
    for (const p of policies.filter((x) => x.clientId === c.id
      && !x.id.endsWith("-prev") && x.status !== "lapsed")) {
      add(c, "policy_schedule", `Policy schedule ${p.policyNo}`,
        `schedule-${p.id}`, { policyId: p.id, issuedOn: p.issuedOn });
      add(c, "certificate", p.kind.startsWith("motor")
        ? `Insurance certificate ${p.policyNo}`
        : `Medical cover certificate ${p.policyNo}`,
        `certificate-${p.id}`, { policyId: p.id, issuedOn: p.issuedOn,
          expiresOn: p.end });
    }
  }
  return out;
}
