import { afterSnapshot, type Score } from "./scoring";

/**
 * What this device has scored, one book per match, kept while the tab is
 * open, a reload included. Every screen that scores a match reads the same book, so a point
 * tapped on Home can be taken back full screen. Nothing here touches the
 * database or React.
 */
export interface ScoreBook {
  /** Every score this device has left the match at, oldest first. */
  history: readonly Score[];
  /**
   * Scores written that the subscription has not shown yet. Two taps in
   * quick succession both count because the second builds on the first's
   * write rather than on the last snapshot.
   */
  pending: Score[];
}

export const emptyBook: ScoreBook = { history: [], pending: [] };

/** The two calls a book needs to outlive a reload. */
export type ScorebookStore = Pick<Storage, "getItem" | "setItem">;

const keyOf = (matchId: string) => `scorebook:${matchId}`;

/** The history a reload left behind. Pending writes are not kept: the subscription brings them back. */
const savedBook = (store: ScorebookStore | undefined, matchId: string): ScoreBook => {
  try {
    const saved: unknown = JSON.parse(store?.getItem(keyOf(matchId)) ?? "null");
    return Array.isArray(saved) ? { history: saved as Score[], pending: [] } : emptyBook;
  } catch {
    return emptyBook;
  }
};

export const createScorebook = (store?: ScorebookStore) => {
  const books = new Map<string, ScoreBook>();
  const listeners = new Set<() => void>();
  const read = (matchId: string): ScoreBook => {
    const open = books.get(matchId);
    if (open) return open;
    const book = savedBook(store, matchId);
    books.set(matchId, book);
    return book;
  };
  const put = (matchId: string, book: ScoreBook) => {
    if (book.history !== books.get(matchId)?.history) {
      try {
        store?.setItem(keyOf(matchId), JSON.stringify(book.history));
      } catch {
        // Storage is full or switched off: the book still works until a reload.
      }
    }
    books.set(matchId, book);
    for (const listener of listeners) listener();
  };

  return {
    subscribe: (listener: () => void) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    read,
    /** The subscription shows `score`, so everything written up to it has landed. */
    shown: (matchId: string, score: Score) => {
      const book = read(matchId);
      if (book.pending.length === 0) return;
      put(matchId, { ...book, pending: afterSnapshot(book.pending, score) });
    },
    /** This device moved the match from `before` to `after`. */
    wrote: (matchId: string, before: Score, after: Score) => {
      const book = read(matchId);
      put(matchId, {
        history: [...(book.history.length === 0 ? [before] : book.history), after],
        pending: [...book.pending, after],
      });
    },
    /** Drops the last change and gives the score before it, or null when there is none. */
    takeBack: (matchId: string): Score | null => {
      const book = read(matchId);
      if (book.history.length < 2) return null;
      const history = book.history.slice(0, -1);
      const previous = history[history.length - 1];
      put(matchId, { history, pending: [...book.pending, previous] });
      return previous;
    },
    /** Starts the book again, with `pending` still to come back. */
    clear: (matchId: string, pending: Score[] = []) => put(matchId, { history: [], pending }),
  };
};

/** The tab's own storage, where a browser has it and lets the page use it. */
const tabStore = (): ScorebookStore | undefined => {
  try {
    return typeof window === "undefined" ? undefined : window.sessionStorage;
  } catch {
    return undefined;
  }
};

export const scorebook = createScorebook(tabStore());
