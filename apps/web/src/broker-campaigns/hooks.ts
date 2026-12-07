import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { noteFromRecord } from "../broker-compliance/model";
import { buildBrokerBook } from "./source";
import type { BrokerBook } from "./source";
import type { CampaignRecord, Person } from "./model";
import { buildPeople } from "./people";
import { salesPeople } from "../kernel/people-port";
import { expectedCommission } from "../broker-funnel/commission";
import { journeysOf } from "../broker-funnel/state";
import type { CampaignEvent } from "./model";
import { eventsOfJourneys } from "./results";
import { seededCampaigns, type SeededCampaign } from "./seeded";

/** The broker book, built once per screen (pure, deterministic). */
export function useBook(): BrokerBook {
  return useMemo(() => buildBrokerBook(), []);
}

/** Everyone the broker may write to now (leads, contacts, clients),
 * with the consent answers in force: the data set's and this session's. */
export function usePeople(book: BrokerBook): Person[] {
  const { state } = useDemo();
  return useMemo(() => {
    const rows = salesPeople(state);
    const consents = [...book.consents.map(noteFromRecord),
      ...state.brokerConsentAdded];
    return buildPeople({ book, ...rows, consents });
  }, [book, state]);
}

export interface CampaignRow {
  record: CampaignRecord;
  /** Past campaigns carry the steps their people reached. */
  seed: SeededCampaign["reach"] | undefined;
}

/** Past campaigns first, then this session's, oldest first. */
export function useCampaigns(book: BrokerBook): CampaignRow[] {
  const { state } = useDemo();
  const past = useMemo(() => seededCampaigns(book), [book]);
  return useMemo(() => [
    ...past.map((p) => ({ record: p.record, seed: p.reach })),
    ...state.brokerCampaigns.map((record) => ({ record,
      seed: undefined })),
  ], [past, state.brokerCampaigns]);
}

/** What the quote journey reported: the events dispatched, plus the
 * steps the journeys of this session reached from a campaign link. */
export function useEvents(book: BrokerBook): CampaignEvent[] {
  const { state } = useDemo();
  return useMemo(() => {
    const js = journeysOf(state.brokerFunnel);
    const byId = new Map(js.map((j) => [j.id, j]));
    const commission = (j: { id: string }): number => {
      const x = byId.get(j.id);
      return x === undefined ? 0 : Number(expectedCommission(book, x));
    };
    return [...state.brokerCampaignEvents,
      ...eventsOfJourneys(js, commission, "motor")];
  }, [book, state.brokerCampaignEvents, state.brokerFunnel]);
}
