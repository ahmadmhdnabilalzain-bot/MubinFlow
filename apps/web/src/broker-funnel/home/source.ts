/**
 * The only file of the home journey that imports the broker data set
 * (the boundaries test lists it). Everything else reads through here,
 * so the data's own paths never spread.
 */
import {
  commissionRate, HOME_EMIRATES, HOME_INSURERS, HOME_LIMITS,
  HOME_PFX, HOME_SEEDS, LIABILITY_LIMITS, SECURITY_FEATURES,
  ageFactorBp, homeDetails, homeInsurerById, homeProblem, quoteAll,
  quoteHome, securityDiscountBp, EMIRATE_FACTOR_BP, VILLA_CONTENTS_BP,
} from "@payroll/demo-data/broker/home-online";
import type {
  Dwelling, HomeEmirate, HomeInput, HomeInsurer, HomeLine, HomeQuote,
  SecurityFeature, Tenure,
} from "@payroll/demo-data/broker/home-online";
import { addDays } from "@payroll/demo-data/broker/dates";
import { INSURERS } from "@payroll/demo-data/broker/reference";
import { BROKER_NOW, BROKER_VAT_BPS }
  from "@payroll/demo-data/broker/types";
import type { BrokerBook, HomeDetails } from "@payroll/demo-data/broker/types";

export {
  addDays, ageFactorBp, BROKER_NOW, BROKER_VAT_BPS, commissionRate,
  EMIRATE_FACTOR_BP, HOME_EMIRATES, HOME_INSURERS, HOME_LIMITS, HOME_PFX,
  HOME_SEEDS, homeDetails, homeInsurerById, homeProblem, INSURERS,
  LIABILITY_LIMITS, quoteAll, quoteHome, SECURITY_FEATURES,
  securityDiscountBp, VILLA_CONTENTS_BP,
};
export type {
  BrokerBook, Dwelling, HomeDetails, HomeEmirate, HomeInput, HomeInsurer,
  HomeLine, HomeQuote, SecurityFeature, Tenure,
};

/** The demo's today, `YYYY-MM-DD` (Tuesday 27 October 2026). */
export const TODAY: string = BROKER_NOW.slice(0, 10);

/** A Demo insurer's name, by id. */
export const insurerName = (id: string): string =>
  INSURERS.find((i) => i.id === id)?.name ?? id;
