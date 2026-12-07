/**
 * Unique person names for the broker data set.
 *
 * Every person in the book (client, company contact, group member and
 * prospect) has a full name that no other person in the book has. The
 * generator draws a name from the base lists (clients.ts). It is kept
 * when it is free; the first holder keeps it. A later holder of a name
 * already taken gets a variant: the same surname with a reserve given
 * name of the same gender, then the next surname with the reserve.
 *
 * The reserve lists below are disjoint from the base lists the generator
 * draws from, so a variant can never take a name a later person was
 * drawn with: no renamed person pushes another one out of its name.
 *
 * Claiming draws no random numbers, so the seeded sequence, and every
 * figure built on it, is unchanged by the renames.
 */

export type Gender = "female" | "male";

export interface PersonName {
  readonly first: string;
  readonly last: string;
  readonly name: string;
}

/** Reserve given names: never drawn by the generator, only for variants. */
export const RESERVE_FEMALE: readonly string[] = [
  "Shamma", "Moza", "Hessa", "Ghada", "Aminah", "Khawla", "Latifa",
  "Shaikha", "Fatima", "Mona", "Dana", "Zainab", "Noura", "Hind",
  "Maitha", "Rana"];
export const RESERVE_MALE: readonly string[] = [
  "Mohammed", "Hamad", "Suhail", "Abdullah", "Majid", "Ahmed",
  "Ibrahim", "Jaber", "Bader", "Hassan", "Saeed", "Yaqoub", "Sultan",
  "Ali", "Hamdi", "Tahnoon"];

export class PersonNames {
  private readonly taken = new Set<string>();

  constructor(private readonly surnames: readonly string[]) {}

  /**
   * Claims the name `given surname` for a person, or the nearest free
   * variant when it is taken. `given` may be a placeholder ("Baby").
   */
  claim(given: string, surname: string, gender: Gender): PersonName {
    const direct = `${given} ${surname}`;
    if (!this.taken.has(direct)) return this.take(given, surname);
    const reserve = gender === "female" ? RESERVE_FEMALE : RESERVE_MALE;
    for (const last of [surname, ...this.surnames]) {
      for (const first of reserve) {
        if (!this.taken.has(`${first} ${last}`)) return this.take(first, last);
      }
    }
    throw new Error(`No free name for ${given} ${surname}`);
  }

  private take(first: string, last: string): PersonName {
    const name = `${first} ${last}`;
    this.taken.add(name);
    return { first, last, name };
  }
}
