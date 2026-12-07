import { activeWorkforce } from "@payroll/demo-data/workforce";
import {
  MAIN_ENTITY,
  type Bi,
  type CostCentre,
  type Entity,
} from "../../entities/types";

/**
 * The insurance broker's own group of entities (broker edition, DB8):
 * the Sahra Demo group, read instead of the bank's `ENTITIES` while the
 * broker workforce is active. Same ids and same shape, so the group
 * screens, the sample recharges and the group staff (which carry no
 * bank word) work unchanged; only the names, letterheads, licences,
 * cost centres and the payroll bank are the broker's.
 *
 * Everything is invented, every company carries "Demo", and no
 * authority is named: a licence line says what the company keeps, not
 * who issues it. No Arabic is written (it stays parked): the Arabic
 * slot repeats the English words, as the project's fallback does. The
 * main company's own Arabic name comes from the tenant's identity.
 */
const bi = (en: string, ar: string = en): Bi => ({ en, ar });
const cc = (code: string, en: string): CostCentre =>
  ({ code, name: bi(en) });

const FOOT = bi("Fictional company for demonstration.");
/** The payroll bank of every broker entity: a fictional one. */
const PAYROLL_BANK = "Marina Demo Bank";

/** The head office's name and the tenant-wide mail domain. */
function head(): { name: Bi; domain: string } {
  const { identity, emailDomain } = activeWorkforce();
  return { name: bi(identity.name, identity.nameAr), domain: emailDomain };
}

/** The broker group, built when first read (the tenant is chosen after
 * the modules load). */
export function brokerEntities(): readonly Entity[] {
  const { name, domain } = head();
  const sub = (word: string): string => `Sahra Demo ${word}`;
  return [
    { id: MAIN_ENTITY, name, licence: "CN-1000001",
      authority: bi("Dubai trade licence (sample)"), baseCcy: "AED",
      calendar: { cutOffDay: 20, payDay: 28 },
      wpsEstablishment: "0000001000001", bank: PAYROLL_BANK,
      letterhead: { line1: name, line2: bi("Head office, Business Bay, Dubai"),
        phone: "+971 4 000 0001", email: `hr@${domain}`, footer: FOOT },
      costCentres: [cc("BRK-OPS", "Operations"),
        cc("BRK-CLI", "Client accounts")] },
    { id: "e-digital",
      name: bi(`${sub("Digital Services")} FZ-LLC`),
      licence: "FZ-2000417", authority: bi("Free zone licence (sample)"),
      baseCcy: "AED", calendar: { cutOffDay: 20, payDay: 23 },
      wpsEstablishment: "0000002000417", bank: PAYROLL_BANK,
      letterhead: { line1: bi(`${sub("Digital Services")} FZ-LLC`),
        line2: bi("Free zone office, Dubai"), phone: "+971 4 000 0417",
        email: `people@digital.${domain}`, footer: FOOT },
      costCentres: [cc("DIG-ENG", "Engineering"),
        cc("DIG-SUP", "Client support")] },
    { id: "e-gulf", name: bi(`${sub("Gulf Services")} LLC`),
      licence: "CR-3000582",
      authority: bi("Commercial register, Riyadh (sample)"),
      baseCcy: "SAR", calendar: { cutOffDay: 20, payDay: 23 },
      wpsEstablishment: "0000003000582", bank: PAYROLL_BANK,
      letterhead: { line1: bi(`${sub("Gulf Services")} LLC`),
        line2: bi("Riyadh office"), phone: "+966 11 000 0582",
        email: `people@gulf.${domain}`, footer: FOOT },
      costCentres: [cc("GLF-SAL", "Sales"), cc("GLF-OPS", "Operations")] },
    { id: "e-india",
      name: bi(`${sub("Technology Services")} Pvt Ltd`),
      licence: "CIN-U40000PN2020",
      authority: bi("Registrar of companies, Pune (sample)"),
      baseCcy: "INR", calendar: { cutOffDay: 20, payDay: 23 },
      wpsEstablishment: "0000004000091", bank: PAYROLL_BANK,
      letterhead: { line1: bi(`${sub("Technology Services")} Pvt Ltd`),
        line2: bi("Pune delivery centre"), phone: "+91 20 0000 0091",
        email: `people@tech.${domain}`, footer: FOOT },
      costCentres: [cc("IND-DEL", "Delivery"), cc("IND-QA", "Quality")] },
  ];
}
