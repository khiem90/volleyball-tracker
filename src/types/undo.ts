import type { ResultNews } from "@/lib/resultNews";
import { UNDO_DEPTH } from "@/lib/engine/rotation";

/** How many entries the toast keeps: as many as the engine keeps undoable per court. */
export const MAX_UNDO_STACK_SIZE = UNDO_DEPTH;

/**
 * The actions the undo toast can take back: a result on a rotation court,
 * which the engine's undo command puts back as it was, or an instant win in
 * Round Robin, which it reopens.
 */
export type UndoActionType = "instant_win" | "match_complete";

/**
 * One result the undo toast offers to take back. The engine keeps what the
 * result moved, so an entry only needs to name the result.
 */
export interface UndoEntry {
  /** Unique identifier for this undo entry */
  id: string;
  /** Type of action that was performed */
  actionType: UndoActionType;
  /** Human-readable description of the action */
  description: string;
  /** What it led to: the winner made champion, and who plays on that court next. */
  news?: ResultNews;
  tournamentId: string;
  /** The match whose result is undone */
  matchId: string;
  /** The team the result was given to; a Round Robin undo names it so a changed result is left alone. */
  winnerId?: string;
  /** Timestamp when action was performed */
  timestamp: number;
}

/**
 * Props for UndoToast component
 */
export interface UndoToastProps {
  /** Standing in the page and not floating over it. */
  inPage?: boolean;
  /** The most recent undo entry to display */
  entry: UndoEntry | null;
  /** Number of additional undos available after the current one */
  additionalUndos: number;
  /** Callback when undo button is clicked */
  onUndo: () => void;
  /** Callback when toast is dismissed */
  onDismiss: () => void;
  /** Whether undo is in progress */
  isUndoing?: boolean;
}

/**
 * Context value for global undo management
 */
export interface UndoContextValue {
  /** Push a new undoable action; returns the new entry's id. */
  pushUndo: (entry: Omit<UndoEntry, "id" | "timestamp">) => string;
  /** Clear all undo entries */
  clearUndo: () => void;
  /**
   * The write of the result behind entry `entryId` failed, so that result
   * has been rolled back on this phone and its entry goes: there is
   * nothing left to undo. Other entries, including an earlier game of the
   * same best-of, stay.
   */
  resultFailed: (entryId: string) => void;
  /** Stack of undo entries (most recent first) */
  undoStack: UndoEntry[];
  /** Number of available undos in the stack */
  stackSize: number;
  /** The place on the page the message stands in, or null to float it at the foot. */
  setSlot: (slot: HTMLElement | null) => void;
}
