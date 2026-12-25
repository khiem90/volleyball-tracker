import { useEffect, useState } from "react";
import { db } from "@/lib/firebase";
import { serverAnswers } from "@/lib/serverReach";

/** How long the server gets to answer before the page says it cannot be reached, in milliseconds. */
const PATIENCE = 6000;

/**
 * Whether the server can be reached, asked once as a "not found" is about
 * to show. A phone with no signal reads an empty cache, which looks the same
 * as a tournament that is not there, so the page asks before it says so.
 * An answer that comes late still counts.
 */
export const useServerReach = (path: string): "asking" | "reached" | "unreachable" => {
  const [reach, setReach] = useState<"asking" | "reached" | "unreachable">(db ? "asking" : "reached");
  useEffect(() => {
    if (!db) return;
    let gone = false;
    const settle = (answers: boolean) => {
      if (!gone) setReach(answers ? "reached" : "unreachable");
    };
    const late = setTimeout(() => settle(false), PATIENCE);
    void serverAnswers(db, path).then((answers) => {
      clearTimeout(late);
      settle(answers);
    });
    return () => {
      gone = true;
      clearTimeout(late);
    };
  }, [path]);
  return reach;
};
