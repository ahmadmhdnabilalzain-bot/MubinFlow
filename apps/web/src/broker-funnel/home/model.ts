import type { HomeDetails, HomeInput, HomeLine } from "./source";

/**
 * The home journey's plain types. Money in a stored sale is whole fils
 * as a plain number (the story is kept as JSON).
 */
export interface Contact {
  name: string;
  email: string;
  phone: string;
}

/** How the buyer paid. Simulated: nothing is charged. */
export type PayMethod = "card" | "link";

/** What a finished purchase leaves in the story. */
export interface HomeSale {
  id: string;
  clientId: string;
  contact: Contact;
  address: string;
  /** What was asked for: the home and the sums. */
  input: HomeInput;
  insurerId: string;
  lines: readonly HomeLine[];
  netFils: number;
  vatFils: number;
  totalFils: number;
  details: HomeDetails;
  boughtOn: string;
  start: string;
  end: string;
  method: PayMethod;
  receiptNo: string;
  campaignId: string | null;
  leadId: string | null;
  oppId: string | null;
  placementId: string | null;
}

/** A started quote that did not finish (listed with a follow-up). */
export interface Draft {
  id: string;
  name: string;
  email: string;
  phone: string;
  savedOn: string;
  campaignId: string | null;
  leadId: string | null;
  followUpId: string | null;
  /** True once the person bought. */
  done: boolean;
}

/** What went wrong at home: the four kinds of home claim. */
export type HomeClaimKind = "water" | "theft" | "fire" | "accidental";
export const HOME_CLAIM_KINDS: readonly HomeClaimKind[] =
  ["water", "theft", "fire", "accidental"];

/** A home claim the client started in the app (Demo). Photos are file
 * names only: nothing is uploaded anywhere. */
export interface HomeClaim {
  id: string;
  claimNo: string;
  policyId: string;
  policyNo: string;
  clientId: string;
  kind: HomeClaimKind;
  incidentOn: string;
  description: string;
  photos: readonly string[];
  filedOn: string;
  status: "submitted";
}
