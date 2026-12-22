# Grunion Run

A puzzle game for the web. Little silver fish walk across a moonlit beach, and you hand out jobs to get them safely to a tide pool.

It is an original game, with its own characters, art, levels, sounds and music. [docs/SPEC.md](docs/SPEC.md) section 2 has the rule that keeps it that way.

Open the current preview: https://mmackelprang.github.io/grunion-run/

## Run it

Needs Node 22.13 or later in the 22 line, or Node 24.

| Command                | What it does                                                                    |
| ---------------------- | ------------------------------------------------------------------------------- |
| `npm ci`               | Install                                                                         |
| `npm test`             | Rules tests, and level tests once they arrive                                   |
| `npm run build`        | Build the static site into `dist/`                                              |
| `npm run dev`          | Play while editing                                                              |
| `npm run test:browser` | Build, then test in a browser. Run `npx playwright install chromium` once first |

`gate full` runs every check. A pull request needs it green on its final commit.

## Find your way

Start with [docs/HANDOFF.md](docs/HANDOFF.md). The rules of play are in [docs/SPEC.md](docs/SPEC.md), the design is in [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md), and the order of work is in [docs/PLAN.md](docs/PLAN.md). `prototype/` is for reference only and is not shipped.

## License

[MIT](LICENSE)
