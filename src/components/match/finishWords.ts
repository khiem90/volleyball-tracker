/** What finishing says: a whole match, or one game of a best-of. */
export const finishWords = (isSeries: boolean) =>
  isSeries
    ? {
        button: "Finish game",
        title: "Finish the game?",
        description: "Check the score of this game before it is saved.",
        confirm: "Save game",
      }
    : {
        button: "Finish match",
        title: "Finish the match?",
        description: "Check the final score before it is saved.",
        confirm: "Save result",
      };
