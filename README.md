# The DoR game

A team game about one question: **how much detail does an issue need before someone can start on it?**

"Definition of Ready" is usually a checklist. This game treats it as a **range** on two axes:

- **Business detail** (up): what is wanted, and why.
- **Technical detail** (right): how it gets built.

The team ends up with three zones per axis: what an issue MUST have (green), what it CAN have (orange), and what is too detailed and should be left out (red).

Play it: https://kilars.github.io/dor-game/

## The three steps

1. **Your ideal issue.** Everyone puts one dot on the board. Dots are hidden until the facilitator reveals them. Then you see all dots with initials, and the average: the team's ideal issue.
2. **Place the cards.** Everyone gets two or three cards, one business and one technical at least. A card is one thing you can write in an issue: "Named API endpoints", "Done-when checklist", "Exact screen text". You place each card from vague to detailed. Hidden until reveal. You can deal more rounds.
3. **Set the range.** Together you move a MUST line and a CAN line on each axis. The cards change colour as the lines move.

The result is a list per side, ready to copy into a wiki as Markdown, and a picture of the board.

## Facilitator guide

Plan 30 to 45 minutes. Put your own screen on the projector. Everyone else joins on a laptop or phone.

| When | Do | Good questions |
|---|---|---|
| Before | Press "Practice alone" once to see the whole flow with pretend teammates. Open "Cards in the deck" and switch cards on or off. | |
| Lobby | "Start a new game", share the link or the QR code. | |
| Step 1, place | Wait until all say done. You can reveal earlier. | |
| Step 1, reveal | Start with the two dots furthest apart. | "What issue were you thinking of?" "What went wrong last time an issue was too thin? Too thick?" |
| Step 2, place | One round with 3 cards each. Deal a second round if you have time. | |
| Step 2, reveal | Read each side from vague to detailed. | "Which card is in the wrong place?" "Is naming a file more detailed than naming an endpoint?" |
| Step 3 | One side at a time. Start with MUST, then CAN. Drag a card if the team says it sits wrong. | "Have we ever been blocked because this was missing?" "Has this ever been in an issue and turned out wrong?" "Who should decide this: the writer or the person doing the work?" |
| Result | "Copy as Markdown" and paste it where your team keeps its agreements. | "Does our ideal dot from step 1 sit where we expected?" |

Things to know:

- You are the facilitator if you started the game. Keep your tab open. If you reload, you are still the facilitator.
- A closed tab leaves a name on the list. Use "Remove".
- Someone who joins late in step 2 gets cards on the spot.

## How it works

Plain HTML, CSS and JavaScript modules. No build step, no backend, no accounts.

| File | What it does |
|---|---|
| `js/state.js` | The rules. Pure functions: who sees what, averages, zones, dealing rounds, checking incoming data. |
| `js/deal.js` | Dealing cards fairly, with a seed so it can be tested. |
| `js/layout.js` | Board geometry and keeping labels from overlapping. |
| `js/board.js` | Draws the board as SVG and reports taps and drags. |
| `js/net.js` | Sends state between browsers. |
| `js/main.js` | Screens and buttons. |
| `js/cards.js` | The deck. |
| `js/export.js` | Markdown and PNG export. |

**Sync.** GitHub Pages cannot run a server, so browsers talk through a free public MQTT message server (`broker.emqx.io`, with `broker.hivemq.com` as fallback). There are two kinds of message, and each has one writer: the facilitator's game state, and each player's own answers. A browser that comes online says hello, and the others answer with what they have, so a reload or a late joiner gets the whole game back. Your own answers are also kept in the browser's storage.

**Hidden until reveal** is trust-based. Dots and card positions are sent right away and each browser simply does not draw them before the reveal. Someone who opens the developer tools can peek.

**Privacy.** Initials and positions pass through a public server, on a topic named after the room code. Anyone who has the code can read and write. Do not type anything secret. Custom card names are sent too.

## Run it yourself

```sh
npm start          # serves the folder on http://localhost:8080
npm test           # 26 logic tests, no browser needed
npm install        # once, for the two browser tests below
npm run e2e        # three players in one browser, through all steps
npm run live       # two browsers through the real public server (needs internet)
```

The browser tests look for a Chromium from Playwright or the system. Set `CHROME=/path/to/chrome` to pick one.

## Where the content comes from

- [`research/dor-patterns.md`](research/dor-patterns.md): what published sources say about Definition of Ready, with links.
- [`research/cards.md`](research/cards.md): how the cards were collected and picked, including counts from 108 real issues.

## Credits

Vendored, both MIT licensed: [MQTT.js](https://github.com/mqttjs/MQTT.js) and [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator).
