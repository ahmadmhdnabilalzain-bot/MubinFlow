import { GARAGE_SLOTS } from "@payroll/demo-data/broker/extra-W13a";
import { addDays } from "@payroll/demo-data/broker/dates";
import { Button } from "../ui/Button";
import { Card, StatusChip } from "../ui/kit";
import { chooseGarage, chooseSlot, requestTruck } from "./flow";
import { useStep, type Loaded } from "./hooks";
import { garagesNear } from "./source";
import s from "./broker-motorclaims.module.css";

/**
 * Scenario A: the insurer's garages for the policy tier near the
 * client's emirate, nearest first. A recovery truck can be asked for
 * and a slot picked; the garage and the insurer are told (simulated).
 */
export function GaragePanel(p: { loaded: Loaded; today: string }) {
  const { linked, c } = p.loaded;
  const step = useStep();
  const near = garagesNear(linked);
  const chosen = near.find((g) => g.id === c.garageId);
  const agency = linked.terms.repairType === "agency";
  return (
    <Card as="section" labelledBy="mc-garage" container>
      <h2 id="mc-garage" className={s.h}>
        {agency ? "Agency workshops" : "The insurer's network garages"}
        {" "}near {linked.client.emirate}</h2>
      <p className={s.demo}>Demo: garages, distances and slots are sample
        data; the garage and the insurer are told in simulation only.</p>
      {chosen === undefined ? (
        <ul className={s.stack}>
          {near.map((g) => (
            <li key={g.id} className={s.row}>
              <span className={s.cell}>{g.name}<small>{g.distanceKm} km,
                {" "}{g.phone}</small></span>
              <Button size="s" onClick={() => step(chooseGarage(c, g,
                linked.insurerName, linked.client.name),
              `Chose ${g.name}`)}>Choose this garage</Button>
            </li>
          ))}
        </ul>
      ) : (
        <div className={s.stack}>
          <p><strong>{chosen.name}</strong>, {chosen.distanceKm} km</p>
          {c.truckAt === null ? (
            <Button onClick={() => step(requestTruck(c, chosen,
              linked.insurerName), "Asked for a recovery truck")}>Ask for a
              recovery truck</Button>
          ) : <StatusChip tone="info">Recovery truck asked for at {c.truckAt}
          </StatusChip>}
          {c.slot === null ? (
            <div className={s.row}>
              {GARAGE_SLOTS.map((x) => {
                const on = addDays(p.today, x.dayOffset);
                return (
                  <Button key={`${on}${x.time}`} size="s"
                    onClick={() => step(chooseSlot(c, chosen, on, x.time,
                      linked.insurerName), `Slot ${on} ${x.time}`)}>
                    {on} {x.time}</Button>
                );
              })}
            </div>
          ) : <StatusChip tone="positive">Slot {c.slot.on} {c.slot.time}
          </StatusChip>}
        </div>
      )}
    </Card>
  );
}
