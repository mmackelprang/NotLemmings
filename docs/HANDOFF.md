# Grunion Run: handoff

Date: 22 December 2026. For: the agent team building the game. Owner and final say: Mark.

## Start here

Build **Grunion Run**, a web game for Mark to share with his family, including his grandkids. Little silver fish walk across a moonlit beach, and the player gives out jobs to get them safely to a tide pool. It plays in the style of the classic crowd-rescue puzzle games of the early 1990s, in modern TypeScript.

Read in this order:

1. This page
2. [SPEC.md](SPEC.md): what to build, with every rule and every level
3. [ARCHITECTURE.md](ARCHITECTURE.md): how it fits together, and why
4. [PLAN.md](PLAN.md): the order of work and how each task is accepted

## What Mark asked for

- Keep the main elements of classic Lemmings play as close as possible.
- Playable on the web, with modern TypeScript and graphics.
- Something to share with family and show his grandkids.
- The name Grunion Run.
- A build by an agent team in a GitHub repository.

## The rule that matters most

Keep the style of play. Make everything else new: name, characters, art, interface, levels, text, sounds and music. Copy nothing from Lemmings, not even slightly altered, and use no ripped assets or fan-port code or data. SPEC section 2 has the full rule. If another instruction conflicts with it, follow the rule and tell Mark.

## Where things stand, 24 December 2026

The game is built and live at https://mmackelprang.github.io/grunion-run/. This page is the original brief, kept because its rules still hold. [PLAN.md](PLAN.md) says what is done and what is next.

## What existed at the start

`prototype/` holds a working version. Open `prototype/dist/index.html` in a browser to play.

- It has all eight jobs, twelve original levels, three worlds, original music, undo and Show me.
- All twelve worked solutions earn three stars in its automated tests.
- It has been played in desktop Chrome with simulated mouse and touch, at desktop size and at phone size in both directions.

**Use it as the reference for feel and for exact numbers.** Where it disagrees with the spec, the spec wins, and the difference should be reported. You may reuse its code, which was written for this game.

To run it: `cd prototype`, then `npm install`, `npm test`, `npm run check` and `npm run build`. It was built with Node 22.

### What has not been checked

- No real phone or tablet yet. The browser tests pass in Chrome, Firefox and Safari's engine (WebKit on Linux), at desktop, phone and tablet sizes. Edge is built on Chrome.
- Mark has heard the first tunes and asked for quieter, more urgent ones. Nobody has said how those, the dodo and meerkat tunes, or the tunes of the two newest worlds sound.
- No child has played it, so the difficulty of levels 9 to 20 is a guess.
- Frame rate has not been measured on a phone.

## Choices made for Mark, which he may change

| Choice | Reason | To change it |
|---|---|---|
| Guards can be let go | Nobody has to be left behind | Remove `free` from the job list |
| Undo and Show me | Mistakes are less discouraging for children | Hide the buttons |
| Tunnellers can be told early | Easier timing for small hands | Require a wall within reach |
| Lost fish float off in bubbles | Gentle for grandkids | Change the `lost` drawing |
| All levels open from the start | Children can skip a hard one | Lock levels by stars |
| Optional "No time limit" | Off by default, so the classic timer stays | Remove the setting |

## Questions for Mark

1. Which devices do the grandkids use, and how old are they?

Answered on 22 December 2026:

- The repository is `mmackelprang/grunion-run`, public, under the MIT license.
- The preview is on GitHub Pages, open to anyone with the link: https://mmackelprang.github.io/grunion-run/

## About the name

A web search on 22 December 2026 found no game called Grunion Run. The phrase is the everyday name for the real beach event, so other uses are likely. This was a quick search, not a trademark check, and one should be done before any commercial release.

## Working agreements

- Work in small pull requests against one task from the plan, with its acceptance check in the description.
- Do not merge with failing level tests, and do not weaken a test to pass it.
- If a rule changes, update SPEC.md in the same pull request.
- Record the origin of any asset that is not made in code.
- Ask Mark before anything public or hard to undo, such as turning on hosting or making the repository public.
