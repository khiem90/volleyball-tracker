# Flip redesign

Status: ready-for-human

The owner asked for seven redesigns to choose from, picked Flip on 2026-12-25,
and asked for it to be built and scored by a fresh reviewer after every round
until it reached 95 of 100. Vocabulary is in `GLOSSARY.md`.

## What changes

The whole look. The app becomes a tabletop flip scorer, and the design is
written down in `docs/design-system.md`. No data, rule, or engine behavior changes.

What a person does differently:

- A tap on a score card adds a point, on Home, on a court, and full screen. A minus takes one off.
- Home opens on the match being played, ready to score.
- A finished match on a rotation court can be undone from a toast, which also names who plays next and says when the winner is champion.
- A result recorded without a score shows W and L in place of 1 and 0.
- Withdraw, Edit, and Remove on a list of teams or people stay hidden until Edit.
- A live tournament is deleted from its Settings only. A draft still has its bin on Tournaments.
- History lists finished tournaments as pads, and quick matches with every other result.
- A page that finds nothing asks the server first, and says it cannot connect when no answer comes.

## Out of scope

A target score. The app still holds none, so "looks finished" is 21 with two
clear, used only to highlight Finish and word its confirm.
