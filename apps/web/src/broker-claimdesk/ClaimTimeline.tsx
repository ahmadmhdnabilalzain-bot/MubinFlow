import { useDemo } from "../demo/state";
import { useLocale } from "../i18n/LocaleProvider";
import { Empty } from "../ui/templates";
import {
  AlarmClock, FileText, Inbox, Mail, Settings, type LucideIcon,
} from "../ui/kit/icons";
import { Timeline, type TimelineItem } from "../ui/kit";
import { instantMs } from "./clock";
import { when } from "./format";
import { inboxItems, inboxView } from "./inbox";
import type { DeskRow } from "./rows";
import { stateKey } from "./stage";
import type { Desk } from "./useDesk";
import { useSay } from "./words";

interface Entry { at: string; item: Omit<TimelineItem, "date"> }

/** Everything that happened to a claim, oldest first: the insurer's
 * steps from the data set, what the desk sent, followed up and called,
 * and the replies matched to it. */
export function ClaimTimeline(p: { row: DeskRow; d: Desk }) {
  const say = useSay();
  const { lang } = useLocale();
  const { data } = useDemo();
  /** The person's name, not the staff id the story keeps. */
  const who = (id: string): string => {
    try { return data.employee(id).name[lang]; } catch { return id; }
  };
  const { claim: c } = p.row;
  const story = p.d.story;
  const filed = Object.fromEntries(Object.entries(story.bcdFiled)
    .map(([k, v]) => [k, v.claimId]));
  const view = inboxView(inboxItems(p.d.book), p.d.book.claims, filed);
  const out: Entry[] = [];
  const add = (at: string, icon: LucideIcon, title: string, body?: string,
    meta?: string, tone: TimelineItem["tone"] = "neutral"): void => {
    out.push({ at, item: { id: `${at}-${out.length}`, icon, title, tone,
      informational: true, ...(body === undefined ? {} : { body }),
      ...(meta === undefined ? {} : { meta }) } });
  };
  for (const h of c.history) {
    add(h.at, FileText, say("tl.history", { note: h.note }), undefined,
      say(stateKey(h.status)));
  }
  const dsp = story.bcdDispatches[c.id];
  if (dsp !== undefined) {
    add(dsp.at, Mail, say("tl.dispatch", { to: dsp.to }), dsp.subject,
      who(dsp.by), "accent");
  }
  for (const f of story.bcdFollowUps.filter((x) => x.claimId === c.id)) {
    add(f.at, AlarmClock, say("tl.followUp"), f.text, f.to, "attention");
  }
  for (const n of story.bcdCalls.filter((x) => x.claimId === c.id)) {
    add(n.at, Settings, say("tl.call"), n.note, who(n.by), "info");
  }
  for (const m of view.matched.filter((x) => x.claimId === c.id)) {
    add(m.item.receivedAt, Inbox, say(m.how === "filed" ? "tl.filed"
      : "tl.reply", { subject: m.item.subject }), m.item.body,
    m.item.fromName, "positive");
  }
  out.sort((a, b) => instantMs(a.at) - instantMs(b.at));
  if (out.length === 0) return <Empty title={say("tl.label")} compact />;
  return (
    <Timeline label={say("tl.label")} items={out.map((e) => ({
      ...e.item, date: when(e.at, lang) }))} />
  );
}
