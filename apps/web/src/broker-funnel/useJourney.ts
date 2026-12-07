import { useCallback, useMemo } from "react";
import { BROKER_TODAY } from "../broker-quotes/source";
import { useDemo } from "../demo/state";
import { useToast } from "../ui/Toast";
import { matchClient } from "./client";
import { expectedCommission } from "./commission";
import { linkFor, paid } from "./complete";
import { BLANK_CAR } from "./samples";
import { nextWorkingDay } from "./days";
import { cards, tickKey, type Card } from "./price";
import { journeyId, journeysOf, type FunnelState } from "./state";
import { clientIdOfJourney } from "./client";
import type {
  AboutForm, CarForm, CoverKind, Journey, JourneyStep, PayMethod,
} from "./types";
import type { Prefill } from "./known";
import { brokerBook } from "../broker-quotes/source";

/**
 * One visitor's journey (broker edition): the row in the store for the
 * link they opened, and the steps that change it. The day is the demo
 * clock's (BROKER_TODAY); nothing here reads a real clock. Every step
 * writes the whole row, so a reload finds the visitor where they were.
 * The desk's rows (lead, opportunity, placement) are written from the
 * same step by their own actions (crm/funnel-steps.ts).
 */
export const FUNNEL_BY = "Online quote";
export const FUNNEL_TODAY = BROKER_TODAY;

const EMPTY_ABOUT: AboutForm = { name: "", mobile: "", email: "",
  emirate: "dubai" };

export function newJourney(f: FunnelState, link: string,
  pre: Prefill | null): Journey {
  return { id: journeyId(f.next), link, leadId: pre?.leadId ?? null,
    campaignId: pre?.campaignId ?? null, step: "about", status: "open",
    about: pre === null ? EMPTY_ABOUT : { ...EMPTY_ABOUT, ...pre.about },
    car: BLANK_CAR, addOns: {}, choice: null, payMethod: null,
    startedOn: FUNNEL_TODAY, savedOn: null, paidOn: null, netFils: 0,
    vatFils: 0, totalFils: 0, insurerName: "", clientId: null,
    policyNo: null, receiptNo: null, invoiceNo: null, certificateNo: null,
    linkUrl: null };
}

/** The journey a link shows: the newest one begun from it. */
export const journeyOfLink = (f: FunnelState, link: string):
  Journey | null => {
  const mine = journeysOf(f).filter((j) => j.link === link);
  return mine[mine.length - 1] ?? null;
};

export function useJourney(link: string, pre: Prefill | null) {
  const { state, dispatch } = useDemo();
  const toast = useToast();
  const f = state.brokerFunnel;
  const j = journeyOfLink(f, link);
  const all = useMemo(() => journeysOf(f), [f]);
  const put = useCallback((next: Journey): void => {
    dispatch({ type: "funnel-put", journey: next, by: FUNNEL_BY,
      on: FUNNEL_TODAY });
  }, [dispatch]);

  /** The desk's lead for the visitor (and the follow-up when saved). */
  const lead = useCallback((x: Journey, saved: boolean, premium: number)
    : void => {
    dispatch({ type: "broker-funnel-lead", key: x.id,
      name: x.about.name, phone: x.about.mobile, email: x.about.email,
      emirate: x.about.emirate, campaignId: x.campaignId,
      saved: saved ? { insurerName: x.insurerName, premiumFils: premium,
        followUpOn: nextWorkingDay(FUNNEL_TODAY) } : null, by: FUNNEL_BY,
      on: FUNNEL_TODAY });
  }, [dispatch]);

  /** A step of a visitor who came from a campaign's personal link,
   * counted on that campaign's results (module broker-campaigns). */
  const track = useCallback((x: Journey,
    step: "opened" | "started" | "quotes" | "bought", premium = 0,
    commission = 0): void => {
    if (x.campaignId === null || x.leadId === null) return;
    dispatch({ type: "broker-campaign-event", event: {
      campaignId: x.campaignId, leadId: x.leadId, line: "motor", step,
      at: `${FUNNEL_TODAY}T10:00`, premiumFils: premium,
      commissionFils: commission } });
  }, [dispatch]);

  const begin = useCallback((): Journey => {
    const x = newJourney(f, link, pre);
    put(x);
    track(x, "opened");
    return x;
  }, [f, link, pre, put, track]);

  const goTo = (x: Journey, step: JourneyStep, patch?: Partial<Journey>)
    : void => put({ ...x, ...patch, step });

  const saveAbout = (x: Journey, about: AboutForm): void => {
    const next = { ...x, about, step: "car" as const };
    put(next);
    lead(next, false, 0);
    track(next, "started");
  };

  const patchCar = (x: Journey, car: CarForm): void => put({ ...x, car });

  const saveCar = (x: Journey, car: CarForm): void => {
    const next = { ...x, car, step: "quotes" as const };
    put(next);
    track(x, "quotes");
    // The quotes are saved here: the handler's follow-up exists from now
    // (one task per journey, the CRM step keeps it from being doubled).
    const top = cards(car, x.about, FUNNEL_TODAY, "comprehensive",
      x.addOns)[0];
    if (top !== undefined) lead({ ...next, insurerName: top.insurerName },
      true, Number(top.rated.total));
  };

  const setTicks = (x: Journey, cover: CoverKind, insurerId: string,
    ticks: readonly string[]): void => put({ ...x, addOns: { ...x.addOns,
    [tickKey(cover, insurerId)]: ticks } });

  const choose = (x: Journey, c: Card): void => put({ ...x,
    step: "pay", choice: { insurerId: c.insurerId, cover: c.cover },
    insurerName: c.insurerName, netFils: Number(c.rated.subtotal),
    vatFils: Number(c.rated.vat), totalFils: Number(c.rated.total) });

  /** Pay by card (Demo): the policy is issued at once. */
  const pay = (x: Journey, c: Card, method: PayMethod): void => {
    const clientId = matchClient(brokerBook(), all, x.about, x.id);
    const done = paid(x, all, c, method, FUNNEL_TODAY, clientId);
    put(done);
    track(done, "bought", done.netFils,
      Number(expectedCommission(brokerBook(), done)));
    dispatch({ type: "broker-funnel-paid", key: x.id, clientId,
      name: x.about.name, phone: x.about.mobile, email: x.about.email,
      emirate: x.about.emirate, campaignId: x.campaignId,
      insurerId: c.insurerId, insurerName: c.insurerName,
      planName: c.cover === "comprehensive" ? "Comprehensive"
        : "Third party", netFils: done.netFils, vatFils: done.vatFils,
      policyNo: done.policyNo as string, invoiceNo: done.invoiceNo as string,
      certificateNo: done.certificateNo as string, checkOn: FUNNEL_TODAY,
      by: FUNNEL_BY, on: FUNNEL_TODAY });
  };

  /** "Send me a payment link": saved, unpaid, with the link. */
  const saveWithLink = (x: Journey, c: Card): void => {
    const seq = all.length + 1;
    const next: Journey = { ...x, status: "saved", payMethod: "link",
      savedOn: FUNNEL_TODAY, insurerName: c.insurerName,
      netFils: Number(c.rated.subtotal), vatFils: Number(c.rated.vat),
      totalFils: Number(c.rated.total),
      linkUrl: linkFor(x, Number(c.rated.total), seq),
      clientId: clientIdOfJourney(x.id) };
    put(next);
    lead(next, true, next.totalFils);
    toast.show("Quote saved. Demo: nothing was sent.");
  };

  return { journey: j, begin, goTo, saveAbout, patchCar, saveCar,
    setTicks, choose, pay, saveWithLink, all,
    cardsOf: (x: Journey, cover: CoverKind) =>
      cards(x.car, x.about, FUNNEL_TODAY, cover, x.addOns) };
}
