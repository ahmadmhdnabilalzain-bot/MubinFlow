import { fils } from "@payroll/engine";
import { seededRng, type Rng } from "../rng";
import { addDays } from "./dates";
import type {
  BrokerClient, Emirate, Fleet, Vehicle, VehicleClass,
} from "./types";
import { BROKER_TODAY } from "./types";
import { pad, pick, pickWeighted, SEED } from "./util";

/** About 90 vehicles: fleets of 20 and 12, and the rest by owner. */

export const FLEET_SIZES = { harbour: 20, dunes: 12 } as const;
export const VEHICLE_TOTAL = 90;

const MODELS: Record<VehicleClass, readonly (readonly [string, string])[]> = {
  saloon: [["Toyota", "Corolla"], ["Honda", "Accord"],
    ["Hyundai", "Sonata"], ["Nissan", "Altima"], ["Kia", "K5"],
    ["Mazda", "6"]],
  suv: [["Toyota", "Prado"], ["Nissan", "Patrol"],
    ["Hyundai", "Tucson"], ["Kia", "Sportage"],
    ["Mitsubishi", "Pajero"], ["Ford", "Explorer"]],
  pickup: [["Toyota", "Hilux"], ["Ford", "Ranger"],
    ["Mitsubishi", "L200"], ["Nissan", "Navara"]],
  van: [["Toyota", "Hiace"], ["Nissan", "Urvan"], ["Hyundai", "H1"],
    ["Ford", "Transit"]],
  luxury: [["Mercedes", "E-Class"], ["BMW", "5 Series"],
    ["Lexus", "ES"], ["Range Rover", "Sport"]],
  sports: [["Ford", "Mustang"], ["Chevrolet", "Camaro"],
    ["Porsche", "Cayman"], ["Nissan", "Z"]],
};

/** New-vehicle value range in dirhams, by class. */
const NEW_VALUE: Record<VehicleClass, readonly [number, number]> = {
  saloon: [75000, 130000], suv: [110000, 260000],
  pickup: [95000, 150000], van: [85000, 125000],
  luxury: [260000, 500000], sports: [220000, 460000],
};

const COLOURS = ["White", "Silver", "Black", "Grey", "Blue", "Red"];
const PLATE_CODE: Record<Emirate, string> = {
  Dubai: "DX", "Abu Dhabi": "AD", Sharjah: "SJ" };

function expiry(rng: Rng): string {
  const r = rng.int(1, 100);
  if (r <= 9) return addDays(BROKER_TODAY, -rng.int(1, 20));
  if (r <= 27) return addDays(BROKER_TODAY, rng.int(0, 30));
  if (r <= 50) return addDays(BROKER_TODAY, rng.int(31, 90));
  return addDays(BROKER_TODAY, rng.int(91, 360));
}

export interface VehicleBlock { vehicles: Vehicle[]; fleets: Fleet[] }

export function buildVehicles(clients: readonly BrokerClient[])
  : VehicleBlock {
  const rng = seededRng(SEED.vehicles);
  const vehicles: Vehicle[] = [];
  const plates = new Set<string>();
  const byId = new Map(clients.map((c) => [c.id, c]));

  const add = (ownerId: string, cls: VehicleClass,
    use: Vehicle["use"], fleetId?: string): void => {
    const owner = byId.get(ownerId)!;
    const [make, model] = pick(rng, MODELS[cls]);
    const year = rng.int(2015, 2026);
    const [lo, hi] = NEW_VALUE[cls];
    const age = 2026 - year;
    const newValue = rng.int(lo, hi);
    const pct = Math.max(40, 100 - 7 * age);
    const dirhams = Math.round((newValue * pct) / 100 / 500) * 500;
    let plate = "";
    do {
      plate = `${PLATE_CODE[owner.emirate]} ${String.fromCharCode(
        65 + rng.int(0, 25))} ${pad(rng.int(1000, 9999), 4)}`;
    } while (plates.has(plate));
    plates.add(plate);
    vehicles.push({ id: `veh-${pad(vehicles.length + 1, 3)}`, ownerId,
      ...(fleetId ? { fleetId } : {}), make, model, year, class: cls,
      use, valueFils: fils(BigInt(dirhams) * 100n), plate,
      registrationExpiry: expiry(rng), colour: pick(rng, COLOURS) });
  };

  const harbour = clients[0]!.id;
  const dunes = clients[1]!.id;
  const mix = (id: string, plan: readonly [VehicleClass, number][],
    fleetId: string): void => {
    for (const [cls, k] of plan) {
      for (let i = 0; i < k; i++) add(id, cls, "business", fleetId);
    }
  };
  mix(harbour, [["van", 12], ["pickup", 8]], "flt-harbour");
  mix(dunes, [["van", 6], ["pickup", 4], ["saloon", 2]], "flt-dunes");

  // Other companies: a few vehicles each.
  const small: readonly (readonly [number, VehicleClass, number])[] = [
    [2, "saloon", 3], [3, "van", 4], [4, "saloon", 1],
    [5, "suv", 2], [6, "van", 2]];
  for (const [idx, cls, k] of small) {
    for (let i = 0; i < k; i++) add(clients[idx]!.id, cls, "business");
  }
  // People: one car for most, a second for a few.
  const people = rng.shuffle(clients.filter((c) => c.kind === "individual"));
  const target = VEHICLE_TOTAL - vehicles.length;
  const classes: readonly (readonly [VehicleClass, number])[] = [
    ["saloon", 40], ["suv", 32], ["luxury", 12], ["sports", 6],
    ["pickup", 6], ["van", 4]];
  let k = 0;
  while (vehicles.length < VEHICLE_TOTAL) {
    const owner = people[k % (target - 6)]!;
    add(owner.id, pickWeighted(rng, classes), "private");
    k++;
  }

  const fleet = (id: string, companyId: string, name: string): Fleet =>
    ({ id, companyId, name, vehicleIds: vehicles
      .filter((v) => v.fleetId === id).map((v) => v.id) });
  return { vehicles, fleets: [
    fleet("flt-harbour", harbour, "Harbour delivery fleet"),
    fleet("flt-dunes", dunes, "Dunes service fleet")] };
}
