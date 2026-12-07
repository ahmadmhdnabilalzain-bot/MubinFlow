import { buildClaims } from "./claims";
import { buildAppInvites, buildRenewals } from "./extras";
import {
  buildGarages, buildMotorClaims, buildMotorTerms, CLAIM_SETTINGS,
} from "./motor-claims";
import { buildClients, LAST } from "./clients";
import { buildCommissions } from "./commissions";
import { buildDocuments } from "./documents";
import { buildMembers } from "./members";
import { buildPipeline } from "./pipeline";
import { buildPolicies } from "./policies";
import { buildPremiums } from "./premiums";
import { PersonNames } from "./names";
import { buildRatingFacts } from "./rating";
import { INSURERS, NETWORKS, TPAS } from "./reference";
import { buildMessages } from "./messages";
import { buildVehicles } from "./vehicles";
import type { BrokerBook } from "./types";
import { BROKER_TODAY } from "./types";

/**
 * The whole broker data set, built fresh on every call (pure and
 * deterministic: fixed seeds, no clock). Import by its own path:
 * `@payroll/demo-data/broker/book`. Callers that read it often keep
 * their own copy; this file holds no module-level state.
 */
export function buildBrokerBook(): BrokerBook {
  const rating = buildRatingFacts();
  // One registry for every person in the book (see names.ts).
  const names = new PersonNames(LAST);
  const { clients, households, consents } = buildClients(names);
  const { vehicles, fleets } = buildVehicles(clients);
  const members = buildMembers(rating.medical, names);
  const { policies, endorsements } = buildPolicies({
    clients, households, vehicles, members, rating });
  const { opportunities, quotes } = buildPipeline({
    clients, vehicles, rating, policies, names });
  const motorTerms = buildMotorTerms(policies, rating.motor);
  const garages = buildGarages();
  const motor = buildMotorClaims(clients, vehicles, policies, motorTerms,
    garages);
  const claims = [...motor.claims, ...buildClaims({ clients, policies,
    members, firstNumber: motor.claims.length + 1 })];
  const premiums = buildPremiums(policies, endorsements);
  const commissions = buildCommissions(policies, endorsements);
  const messages = buildMessages({ clients, consents, policies,
    opportunities, quotes });
  const documents = buildDocuments(clients, vehicles, policies);
  return { today: BROKER_TODAY, insurers: INSURERS, tpas: TPAS,
    networks: NETWORKS, clients, households, consents, vehicles, fleets,
    policies, endorsements, members, opportunities, quotes, claims,
    motorTerms, garages, claimSettings: CLAIM_SETTINGS,
    insurerMessages: motor.messages, renewals: buildRenewals(policies),
    appInvites: buildAppInvites(clients, premiums.invoices), ...premiums,
    ...commissions, messages, documents, rating };
}
