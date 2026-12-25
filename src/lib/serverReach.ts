import { doc, getDocFromServer, type Firestore } from "firebase/firestore";

/**
 * Whether Firestore's server answers at all. Any document will do, because a
 * refusal by the rules is an answer too. Only a read that cannot reach the
 * server fails this.
 */
export const serverAnswers = (db: Firestore, path: string): Promise<boolean> =>
  getDocFromServer(doc(db, path)).then(
    () => true,
    (error: { code?: string }) => error.code !== "unavailable",
  );
