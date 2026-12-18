# How the cards were picked

Each card in the game is one thing a person can write in an issue. This file says where the cards came from and why these ones made it into the deck. The deck itself lives in [`js/cards.js`](../js/cards.js).

## Step 1: collect

Candidates came from three places.

**Real issues.** 108 issues from three repos of one product team were read: half open, half closed, bot-made and empty ones skipped. Each issue body was tagged with the kinds of information it holds. Nothing from those issues is in this repo. Only the kinds and the counts are. All examples on the cards are made up.

**Published sources.** Definition of Ready checklists, issue templates and articles. See [`dor-patterns.md`](dor-patterns.md). Its last section lists 40 candidate cards with what the sources say about each.

**The first sketch of the game.** It had these on it: "Text", "Buttons? Phrases", "Detailed design" on the business side, and "API endpoint", "Database tables", "Class names" on the technical side.

## What the real issues showed

| Finding | Number |
|---|---|
| Issues that say what result is wanted | 84 % |
| Issues that say why it matters | 83 % |
| Issues that name a file | 62 % |
| Issues that name a class | 41 % |
| Issues with a done-when checklist | 55 % |
| Issues that say who needs it | 39 % |
| Issues with exact screen text | 8 % |

Three patterns matter for the game:

1. **There are two kinds of detailed issue.** About half the issues are rich on the business side and carry a few file pointers. About a quarter are written from the code: files, classes and methods, and thin on who and why. The two axes of the board are real.
2. **Technical detail goes stale.** Of 182 issues with comments, 26 have a comment that corrects a fact in the issue text. 14 were rewritten after a design review. 9 had the plan reversed. (Counted by keyword search, so treat the numbers as rough.)
3. **Detail does not protect against a wrong goal.** One very detailed issue was replaced by another that asked for the opposite, after a talk with the business side.

The published sources point the same way. None of them says an issue should hold class names, method signatures or SQL. Several warn that a strict checklist turns into a gate. None of them describes ready as a band with a MUST line and a CAN line. That part is this game's own idea.

## Step 2: select

A candidate became a card when it passed these rules:

1. **You can point at it.** It is something you can find in the text of an issue. "Good quality" is not a card. "Done-when checklist" is.
2. **The deck covers the whole range.** Each side needs cards at the vague end, in the middle, and at the far detailed end. Without cards that most people call too detailed, there is no red zone to talk about.
3. **Real beats invented.** Kinds that show up in the real issues come first. Cards from the first sketch stay in even when they are rare, because the game was built around them.
4. **Simple name.** Two to five plain words, at most 24 letters, so it fits on the board.
5. **About 15 per side.** With six players and three cards each, two rounds cover the deck.

## The deck

"Seen" is the share of the 108 real issues that had this in the text. "On" means the card is in the deck by default. The facilitator can switch any card on or off in the lobby, and add their own.

### Business side: what and why

| Card | Seen | On | Came from |
|---|---|---|---|
| Who needs it | 39 % | yes | real issues, sources |
| Wanted result | 84 % | yes | real issues, sources |
| Why it matters | 83 % | yes | real issues, sources |
| What happens today | 79 % | yes | real issues, sources |
| Steps to reproduce | 17 % | yes | real issues, sources |
| Real example numbers | 37 % | yes | real issues |
| Open questions listed | 20 % | yes | real issues, sources |
| Done-when checklist | 55 % | yes | real issues, sources |
| What is left out | 47 % | yes | real issues, sources |
| Edge cases | 19 % | yes | real issues, sources |
| Business rule or formula | 16 % | yes | real issues, sources |
| Where buttons go | 12 % | yes | sketch, real issues |
| Exact screen text | 8 % | yes | sketch, real issues |
| Exact layout and colours | 3 % | yes | sketch, sources |
| Related issues linked | 59 % | no | real issues |
| Deadline or priority | 7 % | no | real issues |
| Other options rejected | 15 % | no | real issues |
| Sketch or mockup | 5 % | no | sources |

### Technical side: how

| Card | Seen | On | Came from |
|---|---|---|---|
| Which app or system | 11 % | yes | real issues, sources |
| Area of the code | 13 % | yes | real issues, sources |
| Other systems involved | 44 % | yes | real issues |
| Rough approach | not counted alone | yes | sources |
| Root cause found | 20 % | yes | real issues |
| Named API endpoints | 18 % | yes | sketch, real issues |
| Database tables | 10 % | yes | sketch, real issues |
| Named files | 62 % | yes | real issues |
| Config or flag names | 26 % | yes | real issues |
| Tests to write | 19 % | yes | real issues, sources |
| Class names | 41 % | yes | sketch, real issues |
| Column names and types | 16 % | yes | real issues, sources |
| Service/Model methods | 31 % | yes | sketch, real issues |
| Step-by-step plan | 32 % | yes | real issues, sources |
| Code or SQL snippet | 17 % | yes | real issues, sources |
| Error message or trace | 9 % | no | real issues |
| Speed numbers | 11 % | no | real issues, sources |
| Job schedule time | 19 % | no | real issues |
| Request/response fields | 11 % | no | real issues, sources |
| Rollout steps | 6 % | no | real issues, sources |
| File and line number | 20 % | no | real issues |
| Method arguments | 4 % | no | sources |

"Step-by-step plan" was counted together with any proposed approach (32 %). The deck splits it in two: "Rough approach" for a line or two, "Step-by-step plan" for the full list.

## Left out, and why

| Candidate | Why it is not a card |
|---|---|
| One-line title | Every issue has one. Nothing to discuss. |
| Size or time limit | It usually lives on the board, not in the issue text. Seen in 8 %. |
| Risks and traps | Seen in 13 %. Hard to place on a vague-to-detailed line. |
| Roles and permissions | In the sources, not in the real issues. |
| Success measure | In the sources, not in the real issues. |
| Version and environment | Seen in 6 %. Only fits bugs. |
| Logs, migrations | Seen in 3 % each. Folded into "Error message or trace" and "Rollout steps". |

Any of these can be added by hand in the lobby under "Add your own card".

## Limits

- The real issues come from one team. Another team's numbers will differ.
- One reader tagged the issues, fast. Long issue bodies were tagged from the first part and the later headings.
- The class and method counts are the low end. A looser text match finds more.
- Where a card sits by default (the `guess` value in `js/cards.js`) is one person's rough guess. It is only used by the pretend teammates in practice mode. Real players never see it.
