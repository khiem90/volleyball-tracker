import { describe, expect, it, vi } from "vitest";
import { createScorebook, type ScorebookStore } from "@/lib/scorebook";

const score = (home: number, away: number) => ({ home, away });

const memoryStore = (): ScorebookStore => {
  const items = new Map<string, string>();
  return {
    getItem: (key) => items.get(key) ?? null,
    setItem: (key, value) => void items.set(key, value),
  };
};

describe("the scorebook", () => {
  it("takes back one change at a time, down to the score it opened on", () => {
    const book = createScorebook();
    book.wrote("m", score(3, 2), score(4, 2));
    book.wrote("m", score(4, 2), score(4, 3));
    expect(book.takeBack("m")).toEqual(score(4, 2));
    expect(book.takeBack("m")).toEqual(score(3, 2));
    expect(book.takeBack("m")).toBeNull();
  });

  it("keeps one book per match", () => {
    const book = createScorebook();
    book.wrote("m", score(0, 0), score(1, 0));
    expect(book.takeBack("other")).toBeNull();
  });

  it("forgets a write once the subscription shows it", () => {
    const book = createScorebook();
    book.wrote("m", score(0, 0), score(1, 0));
    book.wrote("m", score(1, 0), score(2, 0));
    book.shown("m", score(1, 0));
    expect(book.read("m").pending).toEqual([score(2, 0)]);
    book.shown("m", score(2, 0));
    expect(book.read("m").pending).toEqual([]);
  });

  it("starts again when it is cleared, and tells whoever is listening", () => {
    const book = createScorebook();
    const heard = vi.fn();
    const stop = book.subscribe(heard);
    book.wrote("m", score(0, 0), score(1, 0));
    book.clear("m");
    expect(book.takeBack("m")).toBeNull();
    expect(heard).toHaveBeenCalledTimes(2);
    stop();
    book.wrote("m", score(0, 0), score(1, 0));
    expect(heard).toHaveBeenCalledTimes(2);
  });

  it("can still take a point back after a reload", () => {
    const store = memoryStore();
    createScorebook(store).wrote("m", score(7, 7), score(8, 7));
    const reloaded = createScorebook(store);
    expect(reloaded.read("m").pending).toEqual([]);
    expect(reloaded.takeBack("m")).toEqual(score(7, 7));
  });

  it("works without the store when it is broken", () => {
    const broken: ScorebookStore = {
      getItem: () => "{",
      setItem: () => {
        throw new Error("full");
      },
    };
    const book = createScorebook(broken);
    book.wrote("m", score(0, 0), score(1, 0));
    expect(book.takeBack("m")).toEqual(score(0, 0));
  });
});
