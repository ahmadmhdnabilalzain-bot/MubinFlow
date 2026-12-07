import { useMemo } from "react";
import { useDemo } from "../demo/state";
import { noteFromRecord } from "../broker-compliance/model";
import { buildBrokerBook } from "./source";
import type { BrokerBook } from "./source";
import type { CampaignRecord, Person } from "./model";
import { buildPeople } from "./people";
import { salesPeople } from "../kernel/people-port";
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
