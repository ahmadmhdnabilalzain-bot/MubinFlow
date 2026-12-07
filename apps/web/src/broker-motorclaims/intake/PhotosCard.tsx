import { Card, StatusChip } from "../../ui/kit";
import { Button } from "../../ui/Button";
import { missingPhotos, PHOTO_ANGLES, PHOTO_LABELS } from "../../motorclaims";
import { addPhoto, factsOf, removePhoto, type Stepped } from "../flow";
import type { McCase } from "../state";
import s from "../broker-motorclaims.module.css";

/**
 * Guided photos: front, rear, each side, the damage close up and the
 * odometer, each with the time it was taken, and the list of those
 * still missing. Demo: the button adds a sample photo; nothing is
 * uploaded.
 */
export function PhotosCard(p: { c: McCase; onStep(x: Stepped,
  say: string): void }) {
  const gone = missingPhotos(factsOf(p.c));
  return (
    <Card as="section" labelledBy="mc-photos" container>
      <h2 id="mc-photos" className={s.h}>Photos of the car</h2>
      <p className={s.demo}>Demo: a sample photo is added; nothing is
        uploaded.</p>
      <p role="status">{gone.length === 0 ? "All six photos are in."
        : `Still missing: ${gone.map((a) => PHOTO_LABELS[a].toLowerCase())
          .join(", ")}.`}</p>
      <ul className={s.photos}>
        {PHOTO_ANGLES.map((a) => {
          const at = p.c.photos[a];
          return (
            <li key={a} className={s.photo}>
              <strong>{PHOTO_LABELS[a]}</strong>
              {at === undefined ? (
                <Button size="s" onClick={() => p.onStep(addPhoto(p.c, a),
                  `Added the ${PHOTO_LABELS[a].toLowerCase()} photo`)}>
                  Add photo</Button>
              ) : (
                <>
                  <StatusChip tone="positive">Taken at {at}</StatusChip>
                  <Button size="s" variant="quiet" onClick={() => p.onStep(
                    removePhoto(p.c, a), "Removed the photo")}>Remove</Button>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
