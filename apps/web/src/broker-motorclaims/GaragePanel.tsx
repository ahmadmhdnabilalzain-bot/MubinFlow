import { Button } from "../ui/Button";
import { dayWords } from "../broker-links/text";
import { Card, StatusChip } from "../ui/kit";
import {
  chooseGarage, chooseSlot, repairFinished, requestTruck,
} from "./flow";
import { useStep, type Loaded } from "./hooks";
import {
  addDays, GARAGE_SLOTS, garagesNear, type BrokerBook,
} from "./source";
import s from "./broker-motorclaims.module.css";
import { W } from "./words";

/**
 * Scenario A: the insurer's garages for the policy tier near the
 * client's emirate, nearest first. A recovery truck can be asked for
 * and a slot picked; the garage and the insurer are told (simulated).
 */
export function GaragePanel(p: { loaded: Loaded; book: BrokerBook;
  today: string }) {
  const { linked, c } = p.loaded;
  const step = useStep();
  const near = garagesNear(p.book, linked);
  const chosen = near.find((g) => g.id === c.garageId);
  const agency = linked.terms.repairType === "agency";
  const done = repairFinished(c);
  return (
    <Card as="section" labelledBy="mc-garage" container>
      <h2 id="mc-garage" className={s.h}>
        {agency ? W.agencyShops : W.networkGarages}{" "}
        {W.near(linked.client.emirate)}</h2>
      <p className={s.demo}>{W.demoGarage}</p>
      {chosen === undefined ? (
        <ul className={s.stack}>
          {near.map((g) => (
            <li key={g.id} className={s.row}>
              <span className={s.cell}>{g.name}
                <small>{g.distanceKm} km</small></span>
              <Button size="s" onClick={() => step(chooseGarage(c, g,
                linked.insurerName, linked.client.name),
              `Chose ${g.name}`)}>{W.choose}</Button>
            </li>
          ))}
        </ul>
      ) : (
        <div className={s.stack}>
          <p><strong>{chosen.name}</strong>, {chosen.distanceKm} km</p>
          {c.truckAt === null && done ? null : c.truckAt === null ? (
            <Button onClick={() => step(requestTruck(c, chosen,
              linked.insurerName), "Asked for a recovery truck")}>
              {W.truck}</Button>
          ) : <StatusChip tone="info">{W.truckAt(c.truckAt)}</StatusChip>}
          {c.slot === null && done ? null : c.slot === null ? (
            <div className={s.row}>
              {GARAGE_SLOTS.map((x) => {
                const on = addDays(p.today, x.dayOffset);
                return (
                  <Button key={`${on}${x.time}`} size="s"
                    onClick={() => step(chooseSlot(c, chosen, on, x.time,
                      linked.insurerName), `Slot ${dayWords(on)} ${x.time}`)}>
                    {dayWords(on)} {x.time}</Button>
                );
              })}
            </div>
          ) : <StatusChip tone="positive">
            {W.slot(dayWords(c.slot.on), c.slot.time)}</StatusChip>}
        </div>
      )}
    </Card>
  );
}
