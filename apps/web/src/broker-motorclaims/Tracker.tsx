import { formatDate } from "../i18n/format";
import { useLocale } from "../i18n/LocaleProvider";
import { CheckCircle2, CircleDashed } from "../ui/kit/icons";
import { Timeline, Card, type TimelineItem } from "../ui/kit";
import { Button } from "../ui/Button";
import {
  MILESTONES, MILESTONE_LABELS, clientMessage,
} from "../motorclaims";
import { advance, closeClaim, nextMilestone } from "./flow";
import { useStep, type Loaded } from "./hooks";
import s from "./broker-motorclaims.module.css";
import { W } from "./words";

/**
 * The repair milestones: surveyor inspection, repair order (LPO),
 * parts ordered, in repair, ready for collection. Each step sends the
 * client a WhatsApp update (simulated), shown in the list below.
 */
export function Tracker(p: { loaded: Loaded; today: string }) {
  const { linked, c } = p.loaded;
  const step = useStep();
  const { lang } = useLocale();
  const at = c.milestone === null ? -1 : MILESTONES.indexOf(c.milestone);
  const next = nextMilestone(c);
  const ready = c.garageId !== null;
  const items: TimelineItem[] = [...MILESTONES.map((m, i) => ({ id: m,
    date: i <= at ? "Done" : "To do", title: MILESTONE_LABELS[m],
    body: clientMessage(m), icon: i <= at ? CheckCircle2 : CircleDashed,
    tone: i <= at ? "positive" as const : "neutral" as const,
    informational: true })), { id: "closed", informational: true,
    date: c.closed === null ? "To do" : "Done", title: W.closedLabel,
    body: W.closedBody,
    icon: c.closed === null ? CircleDashed : CheckCircle2,
    tone: c.closed === null ? "neutral" : "positive" }];
  return (
    <Card as="section" labelledBy="mc-track" container>
      <h2 id="mc-track" className={s.h}>{W.progress}</h2>
      <Timeline label={W.milestones} items={items} />
      {next !== null ? null : c.closed !== null ? (
        <p data-mc-closed="">{W.closedOn(formatDate(c.closed.on, lang),
          c.closed.at)}</p>
      ) : (
        <>
          <p>{W.finished}</p>
          <Button variant="primary" onClick={() => step(closeClaim(c,
            p.today, linked.client.name), W.closedLabel)}>
            {W.closeClaim}</Button>
        </>
      )}
      {next === null ? null : (
        <Button variant="primary" disabled={!ready}
          onClick={() => step(advance(c, next, linked.client.name),
            `Moved to ${MILESTONE_LABELS[next]}`)}>
          {W.moveTo(MILESTONE_LABELS[next])}</Button>
      )}
      {ready ? null : <p className={s.small}>{W.garageFirst}</p>}
    </Card>
  );
}
