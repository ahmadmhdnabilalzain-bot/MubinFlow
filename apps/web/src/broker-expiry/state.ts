import type { Role } from "../demo/state";

/**
 * Steps taken on expiring documents (module `broker-expiry`): a task
 * for the handler and a reminder to the client (simulated, nothing is
 * sent). Both have an undo. One slice, append only.
 */
export interface ExpStamp {
  by: string;
  role: Role;
  /** ISO day: the demo's today. */
  on: string;
}

export interface BkExp {
  /** Item id to the task made for its handler. */
  tasks: Record<string, ExpStamp & { handler: string }>;
  /** Item id to the reminder made (channel and text). */
  reminders: Record<string, ExpStamp & { channel: string; text: string }>;
}

export interface BkExpSlice {
  bkExp: BkExp;
}

export type BkExpAction =
  | { type: "bkexp-task"; id: string; handler: string; stamp: ExpStamp }
  | { type: "bkexp-task-undo"; id: string }
  | { type: "bkexp-remind"; id: string; channel: string; text: string;
    stamp: ExpStamp }
  | { type: "bkexp-remind-undo"; id: string };

export const BKEXP_INITIAL: BkExpSlice = {
  bkExp: { tasks: {}, reminders: {} } };

export function reduceBkExp<S extends BkExpSlice>(s: S, a: BkExpAction): S {
  const e = s.bkExp;
  switch (a.type) {
    case "bkexp-task":
      return e.tasks[a.id] !== undefined ? s : { ...s, bkExp: { ...e,
        tasks: { ...e.tasks, [a.id]: { ...a.stamp,
          handler: a.handler } } } };
    case "bkexp-task-undo": {
      const { [a.id]: _gone, ...rest } = e.tasks;
      return { ...s, bkExp: { ...e, tasks: rest } };
    }
    case "bkexp-remind":
      return e.reminders[a.id] !== undefined ? s : { ...s, bkExp: { ...e,
        reminders: { ...e.reminders, [a.id]: { ...a.stamp,
          channel: a.channel, text: a.text } } } };
    case "bkexp-remind-undo": {
      const { [a.id]: _gone, ...rest } = e.reminders;
      return { ...s, bkExp: { ...e, reminders: rest } };
    }
  }
}
