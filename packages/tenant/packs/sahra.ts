import { buildPack, type TenantPack } from "../src/pack";

/**
 * The demo insurance broker's client layer (a pack): only what is
 * special about this client. Everything else comes from the base and
 * broker layers. Fictional company, fictional address.
 *
 * A broker places risk with insurers and earns commission; it does not
 * carry risk. The salary-file route is the broker layer's
 * `unconfirmed`, as for the insurer: the product states no value as
 * lawful. The role register holds two sample entries the company
 * keeps its own records for; the product ships no list of its own and
 * states nothing about what any authority requires.
 */
export const SAHRA: TenantPack = buildPack({
  packFormat: 1,
  manifest: {
    id: "sahra-demo",
    kind: "client",
    extends: ["base@1", "sector-broker@1"],
    version: "1.0.0",
    createdAt: "2026-12-07",
    author: "demo",
  },
  config: {
    identity: {
      name: "Sahra Demo Insurance Brokers",
      nameAr: "سحرة لوساطة التأمين التجريبية",
      legalName: "Sahra Demo Insurance Brokers (fictional)",
      emirate: "Dubai",
      address: ["Head office, Business Bay",
        "P.O. Box 0000, Dubai", "United Arab Emirates",
        "Tel +971 0 000 0000, a fictional company"],
      letterhead: { tagline: "Motor and medical cover, placed for you",
        footer: "Fictional demo data" },
    },
    words: { employer: "Sahra Demo Insurance Brokers" },
    wordsAr: { employer: "سحرة لوساطة التأمين التجريبية" },
    modules: {
      commissions: { enabled: true, flags: {},
        settings: { clawbackWindowDays: 60 } },
    },
    regulated: {
      roles: { $add: [
        { id: "principal-broker", expiryOwner: "hr",
          fields: ["Reference", "Recorded on", "Expires on"] },
        { id: "head-of-finance", expiryOwner: "hr",
          fields: ["Reference", "Recorded on", "Expires on"] },
      ] },
    },
    kind: "sandbox",
  },
  assets: {},
});
