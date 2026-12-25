# Design system: Flip

The app is a tabletop flip scorer. Scores are printed on cards that hang from
two rings, and a tap turns the card to the next number. Everything else is what
lies on the same table: smaller cards, pads, folder tabs, white sheets.

Tokens and shared classes live in `src/app/globals.css`, each with a comment
that says what it is for. This page says which one to use. The tests in
`src/__tests__/design` hold the contrast, the radius scale, the icons, and the
forbidden list.

## The idea, in four rules

1. **The card is the control.** A live score is a flip card, and the whole card adds the point. Never put a separate plus button beside a score.
2. **Cards mean numbers.** A hung card carries a score, a place, a count, or W and L. Words sit on plain sheets.
3. **Yellow is next, or the winner.** `mark` is the next thing to tap and the side that won. One yellow button to a screen, or to a scorer.
4. **Rings are for what turns over.** Score cards and a team's win card have them. A plain card, a dialog, and a pad do not.

## Role tokens

| Token | Use |
| --- | --- |
| `ground`, `ground-deep` | The teal table, and the table in shadow: shut tabs, the phone's tab bar. |
| `on-ground`, `on-ground-soft` | Text written on the table. |
| `surface` | Cards, dialogs, the open tab, a white button. |
| `ink`, `ink-soft` | Text on a surface, and the quieter kind. Ink is also the edge of every button. |
| `line`, `fill` | Rules inside a card. The scorer's grey, chips, and washes. |
| `mark` | The next thing to tap, and the winner. Always under ink. |
| `action`, `action-tint` | Links on a card, live, confirmed, a chosen edge, and the wash behind a chosen row. |
| `danger`, `danger-tint` | Destructive actions and errors, and nothing else. |

A team's own color is data, not a token. It is printed as a strip: under the
score on a flip card, along the foot of a mini card, along the foot of a pad.
Text on it goes through `printedColor` and `letterColor` in
`src/lib/teamColors.ts`, which keep it at 4.5 to 1.

The focus ring is `--focus`: yellow on the table, ink on a surface. A class
that makes a surface sets it, so nothing else has to.

## Radius and type

Corners are nearly square, since these are cut cards: `rounded-card` 6px,
`rounded-tile` 4px, `rounded-chip` 3px, `rounded-frame` 12px for the scorer's
body alone, and `rounded-pill` for dots.

The face is Sofia Sans. `font-numeral` is its extra condensed cut, for every
number printed on a card and for the figures of a table.

| Class | Size | Use |
| --- | --- | --- |
| `text-page-title` | 32 to 44px | The page's name. |
| `text-section` | 22px | A heading written on the table, a pad's name. |
| `text-title` | 19px | A card's title, a row's name. |
| `text-body`, `text-label` | 17px | Text, and the words on a control. |
| `text-caption` | 16px | Secondary text. |
| `text-tab` | 14px | A phone tab, and nothing else. |
| `text-score` | 34px | A number on a mini card. |

Headings and labels are in sentence case. No forced capitals, no letterspaced
line above a heading, no dots or dashes joining facts. Write a comma.

## The scorer

- `scorer-tray` is the scorer's body inside a dialog, with no shadow.
- `FlipCard` in `src/components/match` is one side. The caller gives it a height and the numeral and the name fit themselves. `onAdd` makes the card a button. `onTakeOff` puts the minus on its strip, which is how the full-screen page has it. A `MatchScorer` turns the strip's plus off with `plus={false}` and puts `PointKeys`, a minus and a wide yellow plus, under each card.
- `MatchScorer` is a live match on its grey `scorer` body: two cards, a minus under each, the standing between them, and Finish. Home and a court both use it. Finish turns yellow once the score looks finished (`looksFinished`), and the confirm says so when it does not. Neither decides anything.
- `CourtBoard` is a court still waiting, with its cards on nought. `CourtStrip` is the same court folded to a strip, for the courts on Home that are not the main one.
- `ScoringScreen` is the full-screen page, stacked on a phone held upright and side by side on its side.

## Smaller cards

- `MiniCard` is one number hung from staples, with the team's color at its foot. `tone="won"` is yellow. `mini-card-small` fits a table row.
- `ScoreLine` is a match on one line: name, two mini cards, name. With no score yet the cards carry the teams' two letters. A result with no points shows W and L, and a forfeit W and F.
- `BracketTile` is a match in a bracket, a side to a line. Its foot is yellow when a tap scores it.
- `OwnListCard` is an RSVP list of your own: when, a pip a spot, and the first names in.
- On a phone a tournament with several courts shows one at a time, under a row of court buttons with their scores.
- `TournamentPad` is a tournament: its name, its facts, what is happening, and a stripe for each team.
- `TeamMark` is a team's two letters on its color. Its name always sits beside it.
- `FormatPicture` draws how a format plays, in the same little cards.
- `DateTile` is a tear-off date.

## Cards and pages

`Card` is a white sheet with two more under it. Space separate cards by 32px or
more, so the sheets under one never touch the next. A heading for a group of
cards is written on the table, not on a card of its own.

`PageHeader` opens every page: the title, a line, and the page's main action.
The shell's tabs, and a tournament's own, are folder tabs. The open one is white
and stands on what it opens.

## Buttons

| Class | Use |
| --- | --- |
| `btn btn-action` | The next thing to do. Yellow with an ink edge. `<Button>` is this by default. |
| `btn btn-fill` | Everything else. White with an ink edge. |
| `btn btn-ink` | A switch that is on, such as Edit while it is editing. |
| `btn btn-ground` | Straight on the table, for what is not to be tapped yet, such as Finish before anyone has won. |
| `btn btn-danger-quiet` | Opens a destructive confirm. |
| `btn btn-danger` | The confirm itself, in its dialog. |

`minus-key` takes a point off and `plus-key` beside it adds one. Every control is 44px tall or more. An action
that removes something from a list stays off its rows until Edit is on.

## Form controls

`field` is the box around a bare `<input>`, on a `<label>` or a `<span>`.
`field-area`, `field-select`, `field-search`, and `field-check` are the rest.
Text in them is 16px or more, so a phone does not zoom. A label is `LABEL`. A
problem adds `border-danger` and a `text-danger` line with `role="alert"`.

## Dialogs, the toast, and loading

- A dialog is `src/components/ui/dialog.tsx`: a white sheet on the dimmed table. Its confirm is the yellow button, or `btn-danger`, and the way out is a white one before it.
- The undo toast reports a result and what it led to: who plays there next, and the title when the winner is champion, which turns it yellow. Home and the Courts tab give it a place in the page with `UndoSlot`, so it covers nothing. Elsewhere it floats at the foot, above a phone's tab bar.
- `PageLoadingSpinner` is two blank cards turning over. After six seconds it says the connection may be slow. A page asks the server (`useServerReach`) before it says something is not found, and shows `CannotConnect` when nobody answers.
- An error is a `CardError` beside what failed. There is no toast for one.

## Menus

`src/components/ui/dropdown-menu.tsx` is the one menu. Radix keeps the arrow
keys, Escape, and the return of focus to the trigger.

```tsx
<DropdownMenu>
  <DropdownMenuTrigger aria-label="Tournament actions">...</DropdownMenuTrigger>
  <DropdownMenuContent align="end">
    <DropdownMenuItem onSelect={onDuplicate}>
      <Icon id="clipboard" size={16} />
      Duplicate
    </DropdownMenuItem>
    <DropdownMenuSeparator />
    <DropdownMenuItem variant="destructive" onSelect={onDelete}>
      <Icon id="trash" size={16} />
      Delete
    </DropdownMenuItem>
  </DropdownMenuContent>
</DropdownMenu>
```

- The content is the `menu` class with `lift`: `surface`, square corners at the tile radius, and 4px of padding around the rows.
- A row is `menu-item`: 44px tall, semibold ink, and a 16px glyph before the words. The row under the pointer or the arrow keys is washed with `fill`. A keyboard user also gets the focus ring, drawn inside the row.
- A destructive row takes `variant="destructive"`, which adds `menu-item-danger`: red text, and white on red once the row has the focus. Red text fails on the grey wash, and the danger tint is too near white to show on a white menu.
- `DropdownMenuLabel` is text that heads the menu, such as who is signed in. `DropdownMenuSeparator` is a `line` rule.
- A menu holds actions. A status or a choice between values is a chip or a form control.

## Motion

A card turns when its number changes, and drops back when a point is taken off.
Nothing else moves on its own except the live dot and the loader. All of it stops under
`prefers-reduced-motion`.

## Icons

Every icon is a `<symbol>` in `public/assets/icons/sprite.svg`, rendered with
`<Icon id="trash" size={14} />` from `@/components/shared/Icon`. The icon is `aria-hidden`, and a button that is only an icon carries the
`aria-label`. Color comes from `currentColor`, so set a text color on the icon
or its parent. There is no bare tick, and `check` is a circled tick. A left
chevron is `chevron-left`, not a rotated `chevron-right`.

Sizes run from 14 inside a line of caption text to 28 beside a page title: 16
or 18 in a button, 20 in a card's head or a tab, 24 for the plus and the minus
on a score card.

The drawings are the regular weight of Phosphor Icons, copied into the sprite.
Phosphor is MIT licensed and its notice is `PHOSPHOR-LICENSE.txt` beside the
sprite. The app has no icon package and fetches no icon from another host.
Each of the five tab icons also has a filled drawing for the active tab, under
the tab's id plus `-fill`: `overview-fill`, `teams-fill`, `compete-fill`,
`history-fill`, and `rsvp-fill`. No other glyph is filled.

Each id and the Phosphor glyph it draws:

| id | glyph | id | glyph | id | glyph |
| --- | --- | --- | --- | --- | --- |
| `overview` | house | `teams` | users-three | `quick` | lightning |
| `compete` | trophy | `history` | clock-counter-clockwise | `tools` | wrench |
| `settings` | gear | `help` | question | `bell` | bell |
| `plus` | plus | `export` | upload-simple | `import` | download-simple |
| `share` | share-network | `print` | printer | `save` | floppy-disk |
| `search` | magnifying-glass | `filter` | funnel | `calendar` | calendar-blank |
| `clock` | clock | `location` | map-pin | `volleyball` | volleyball |
| `bracket` | tree-structure, mirrored | `chart` | chart-bar | `swap` | arrows-left-right |
| `court` | drawn by hand | `check` | check-circle | `warning` | warning |
| `live` | broadcast | `menu` | list | `chevron-right` | caret-right |
| `chevron-down` | caret-down | `clipboard` | clipboard-text | `star` | star |
| `mail` | envelope-simple | `lock` | lock | `login` | sign-in |
| `cloud` | cloud-arrow-up | `close` | x | `trash` | trash |
| `chevron-left` | caret-left | `flag` | flag | `maximize` | arrows-out-simple |
| `minimize` | arrows-in-simple | `undo` | arrow-u-up-left | `crown` | crown |
| `minus` | minus | `trophy` | trophy | `play` | play |
| `pencil` | pencil-simple | `remove-user` | user-minus | `logout` | sign-out |
| `eye` | eye | `eye-off` | eye-slash | `rsvp` | calendar-check |

To add a glyph, reuse first: the table above lists every id. If none carries
the meaning, copy the path from Phosphor's regular SVG file into one line
before the closing `</svg>`: `<symbol id="..." viewBox="0 0 256 256"><path fill="currentColor"
d="..."/></symbol>`. If Phosphor has no fitting glyph, draw one on the same
256 grid with `fill="none" stroke="currentColor" stroke-width="16"` and round
caps and joins, which is the weight of Phosphor's outlines. `court` is drawn
that way. Then add the id and its glyph to the table above.

The guard test in `src/__tests__/design/tokens.test.ts` fails when source asks
for an id the sprite lacks, when one of the 54 ids goes missing, and when a
drawing leaves the grid, the weight, or `currentColor`. The sprite's URL
carries a hash of the file, so an installed copy of the app fetches a changed
sprite instead of its cached one.

## Forbidden

The guard in `src/__tests__/design/tokens.test.ts` fails on the first five.

- The old token classes, such as `bg-background`, `text-muted-foreground`, and `border-border`, and any name or color from the theme before last.
- A radius off the scale, in a class, a declaration, or an inline style. The word alone in a comment fails too, so write "round corners".
- `dark:` utilities. The design is light only.
- An icon id the sprite lacks, and any other icon package.
- Text under 4.5 to 1 on its ground.
- Colors outside the role tokens, apart from team colors and the court's palette.
- Red on anything but a destructive action or an error. A loss is not red.
- Two yellow buttons side by side.
- Text on the table inside a box of its own, and a card inside a card.
- Forced capitals, letterspaced labels, middle dots, and arrows in button text.

## The court's palette

The rotation tool tells seven player roles apart by color, and two kinds of
overlap line. Those nine colors live in `src/lib/volleyball/constants.ts` as
hex values and are painted as inline styles and SVG attributes, the same way
a team color is. Nothing else reads them.

| Name | Value | What it is |
| --- | --- | --- |
| `PLAYER_COLORS.S` | `#d40924` | Setter, white label. |
| `PLAYER_COLORS.OPP` | `#0f74c5` | Opposite, white label. |
| `PLAYER_COLORS.OH1` | `#1e7729` | Outside hitter 1, white label. |
| `PLAYER_COLORS.OH2` | `#71c575` | Outside hitter 2, ink label. |
| `PLAYER_COLORS.MB1` | `#ef7926` | Middle blocker 1, ink label. |
| `PLAYER_COLORS.MB2` | `#fdbc6f` | Middle blocker 2, ink label. |
| `PLAYER_COLORS.L` | `#9543c6` | Libero, white label. |
| `OVERLAP_COLORS["front-back"]` | `#2563eb` | The dashed front and back overlap line, and its name in the help. |
| `OVERLAP_COLORS["left-right"]` | `#c2410c` | The dotted left and right overlap line, and its name in the help. |

Each player's label is ink or white, whichever `letterColor` in
`src/lib/teamColors.ts` picks for the color under it.
`src/__tests__/volleyball/courtColors.test.ts` fails when a label drops under
4.5 to 1 on its color, when two roles share a color, or when an overlap color
drops under 4.5 to 1 on white.

Everything else on the court is a role token: the floor is `fill`, the lines
and the arrows are `ink-soft`, the net and a selected player's ring are `ink`.
The setter's red is the hue the tool has always given that role. It marks a
player and is not the `danger` token, so the rule that red means a
destructive action or an error does not reach it.

The rotation tool's one bar of rotations, and Serving and Receiving, are
segmented: one box, ink under the segment that is on. What the court draws is
three checkboxes. A tile that picks a formation is `choiceTileClass`: the teal
tint and a teal edge when chosen.

## A phone on its side

The `short:` variant covers a phone in landscape. There the back link, title and status share one row, the tab bar puts each label beside its glyph, and the score cards are lower, so both scores stay above the tab bar. Give any new score card a `short:` height.

## Counts

A count that a page is about hangs on a `MiniCard`: who is in on an RSVP list, the teams entered in a tournament being set up, the rules in Settings.
