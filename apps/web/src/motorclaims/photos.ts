/* Guided photo list: which angles are still missing, in fixed order. */
import { PHOTO_ANGLES, type AccidentFacts, type PhotoAngle } from "./types";

export const PHOTO_LABELS: Record<PhotoAngle, string> = {
  front: "Front of the car",
  rear: "Rear of the car",
  left: "Left side",
  right: "Right side",
  "damage-close-up": "Damaged area, close up",
  odometer: "Odometer",
};

export function missingPhotos(facts: AccidentFacts): PhotoAngle[] {
  return PHOTO_ANGLES.filter((a) => facts.photos[a] !== true);
}
