import { CheckCircle2, CircleDashed } from "../ui/kit/icons";
import { Timeline, Card } from "../ui/kit";
import { Button } from "../ui/Button";
import {
  MILESTONES, MILESTONE_LABELS, clientMessage,
} from "../motorclaims";
import { advance, nextMilestone } from "./flow";
import { useStep, type Loaded } from "./hooks";
import s from "./broker-motorclaims.module.css";
import { W } from "./words";

/**
 * The repair milestones: surveyor inspection, repair order (LPO),
 * parts ordered, in repair, ready for collection. Each step sends the
 * client a WhatsApp update (simulated), shown in the list below.
 */
export function Tracker(p: { loaded: Loaded }) {
  const { linked, c } = p.loaded;
  const step = useStep();
  const at = c.milestone === null ? -1 : MILESTONES.indexOf(c.milestone);
  const next = nextMilestone(c);
  const ready = c.garageId !== null;
  return (
    <Card as="section" labelledBy="mc-track" container>
      <h2 id="mc-track" className={s.h}>{W.progress}</h2>
      <Timeline label={W.milestones}
        items={MILESTONES.map((m, i) => ({ id: m,
        date: i <= at ? "Done" : "To do", title: MILESTONE_LABELS[m],
        body: clientMessage(m), icon: i <= at ? CheckCircle2 : CircleDashed,
        tone: i <= at ? "positive" : "neutral", informational: true }))} />
      {next === null ? <p>{W.finished}</p> : (
        <Button variant="primary" disabled={!ready}
          onClick={() => step(advance(c, next, linked.client.name),
            `Moved to ${MILESTONE_LABELS[next]}`)}>
          {W.moveTo(MILESTONE_LABELS[next])}</Button>
      )}
      {ready ? null : <p className={s.small}>{W.garageFirst}</p>}
    </Card>
  );
}
