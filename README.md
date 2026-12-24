# Grunion Run

A puzzle game for the web. Little silver fish walk across a moonlit beach, and you hand out jobs to get them safely to a tide pool. Or play as dodos or meerkats.

It is an original game, with its own characters, art, levels, sounds and music. [docs/SPEC.md](docs/SPEC.md) section 2 has the rule that keeps it that way.

**Play it here: https://mmackelprang.github.io/grunion-run/**

## How to play

1. A giant shell opens and fish tumble out. They walk by themselves and turn round at walls.
2. Choose a job at the bottom, then tap a fish. Each level gives you only a few jobs.
3. Get enough fish to the glowing pool before the time runs out. Save more for more stars.

You can also choose who walks: grunions, dodos or meerkats. Each has its own title, backgrounds and music, and the levels and stars are the same for all three.

Stuck? **Undo** goes back 5 seconds, **Pause** gives you time to think (you can still hand out jobs), and **Show me** plays one way to do it. All twelve levels are open from the start. With a keyboard, 1 to 9 choose a job, the up and down arrows choose a fish and Enter gives the job. For little ones, switch on **No time limit** on the first screen.

It runs in the browser on a phone, tablet or computer, with nothing to install. Stars are kept on that device only. There are no accounts, ads or tracking.

## Run it

Needs Node 22.13 or later in the 22 line, or Node 24.

| Command                                | What it does                                                                                                    |
| -------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `npm ci`                               | Install                                                                                                         |
| `npm test`                             | Tests of the rules, and of every level                                                                          |
| `npm run build`                        | Build the static site into `dist/`                                                                              |
| `npm run dev`                          | Play while editing                                                                                              |
| `npm run test:browser`                 | Build, then test in Chrome. Run `npx playwright install chromium` once first                                    |
| `EVERY_BROWSER=1 npm run test:browser` | The same in Firefox and Safari's engine too. Run `npx playwright install --with-deps firefox webkit` once first |

`gate full` runs every check. A pull request needs it green on its final commit.

## Find your way

Start with [docs/HANDOFF.md](docs/HANDOFF.md). The rules of play are in [docs/SPEC.md](docs/SPEC.md), the design is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), and the order of work is in [docs/PLAN.md](docs/PLAN.md). [docs/ORIGINS.md](docs/ORIGINS.md) says where every picture, sound and level came from. `prototype/` is for reference only and is not shipped.

## License

[MIT](LICENSE)
