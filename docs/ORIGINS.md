# Where everything came from

The originality rule is in [SPEC.md](SPEC.md) section 2. This lists every asset in the game and the review of each, for task 5.3 in [PLAN.md](PLAN.md). Add a line here for anything new.

**Reviewed** on 22 December 2026 by an independent agent, on the build before the play-test fixes. It compared from memory, with no reference copy and no web search. **Sign-off by Mark is still open.**

| Asset | Where | Origin | Review |
|---|---|---|---|
| Names of the game, worlds and levels | `src/levels`, `index.html` | Written for this game | No match found |
| Tips, results and other text | `src/levels`, `src/ui` | Written for this game | No match found |
| Fish, crab, urchins, pool, tools | `src/themes/grunions.ts`, `src/view/characters.ts` | Drawn in code for this game | Distinct |
| Entrances: clam, hollow log, floating tussock | `src/view/entrances.ts` | Drawn in code for this game, 23 December 2026. Mark suggested a trapdoor. These were made instead, because a hatch in the air is how the classic game begins | Distinct. Reviewed from memory and screenshots by an independent agent, which was not reminded of Lemmings |
| Plants, roots, stones and crystal | `src/view/growth.ts`, `src/view/land.ts` | Drawn in code for this game, 23 December 2026 | Distinct. Same review |
| Land, sky, sea, skylines, start picture | `src/view/paint.ts`, `scenery.ts`, `poster.ts` | Drawn in code for this game | Distinct |
| Dodos, nest, monkey, brambles, and their three worlds | `src/themes/dodos.ts` | Drawn in code and written for this game, 23 December 2026 | Distinct. Reviewed from memory and screenshots by an independent agent |
| Meerkats, burrow, scorpion, aloes, and their three worlds | `src/themes/meerkats.ts` | Drawn in code and written for this game, 23 December 2026 | Distinct. Reviewed from memory and screenshots by an independent agent |
| Buttons and icons | `index.html`, `src/ui/star-row.ts` | Drawn in code. Undo, Pause, Fast and Sound are everyday symbols | Distinct |
| Twelve level layouts | `src/levels` | Drawn for this game, listed in SPEC section 9 | No copy found. See below |
| Eight more level layouts, 13 to 20 | `src/levels/driftwood-harbor.ts`, `blowhole-point.ts` | Drawn for this game, 24 December 2026, and listed in SPEC section 9 | No copy found by an independent agent, from memory, with no search. One title that faintly recalled a Lemmings one was changed. It could not rule out the thousands of fan levels |
| Blowhole, geyser and wind hole | `src/sim/sim.ts`, `src/view/vents.ts` | Made for this game, 24 December 2026 | Distinct. Reviewed from memory and screenshots by an independent agent |
| Landmarks and moving things behind the levels | `src/view/landmarks.ts`, `movers.ts`, `src/themes/scenes.ts` | Drawn in code for this game, 24 December 2026 | Distinct. Reviewed from memory and screenshots by an independent agent |
| Two more worlds for each animal | `src/view/materials.ts`, `skylines.ts`, `src/themes` | Drawn in code and written for this game, 24 December 2026 | Distinct. Reviewed from memory and screenshots by an independent agent |
| Six more tunes, two for each animal | `src/audio` | Written for this game, 24 December 2026 | Compared by an independent agent, from memory, with 668 phrases of known tunes. No recognisable match. Fourteen bars with faint likenesses, repeats of our own older tunes or awkward leaps were changed, and the comparison was run again. It could not vouch for the Lemmings soundtrack, because it was unsure of its notes |
| Three tunes for the grunions | `src/audio/grunions.ts` | Written for this game | First versions: no match with about 45 well-known tunes. Made faster and longer after Mark's first listen, and compared again, from memory, with about 100 themes. Seven notes of tune 1 matched Bach's Badinerie and were changed. See below |
| Six tunes for the dodos and meerkats | `src/audio/dodos.ts`, `meerkats.ts` | Written for this game, 23 December 2026 | Compared by an independent agent, from memory, with 425 phrases of known tunes. Bars that came near "Alle Vögel sind schon da", the Marseillaise, a Final Fantasy theme, Tetris, "The Wheels on the Bus" and "Popcorn" were changed. See below |
| Sound effects | `src/audio/effects.ts` | Made from plain tones and noise | Distinct |
| Fonts | none | The player's own device | Not applicable |

There are no image, sound or font files, and the shipped page contains no third-party code.

## For Mark to judge

- **The eight jobs, 12 planks to a staircase and a top pace of 99** follow the classic style, as the spec asks. They are rules of play, not art, but the reviewer could not settle whether every number should stay the same.
- **Level 5**, with walled platforms to dig down through, uses an idea familiar in this kind of game. The map is its own.
- **All fifteen tunes** need a person to listen. The first tune's opening was changed because the prototype's began like a playground chant.
- **The titles** Dodo Run and Meerkat Run follow Grunion Run. A quick search on 23 December 2026 found small games already called Dodo Run on the App Store and itch.io. It found none called Meerkat Run, but Meerkatz Challenge (iOS) is a meerkat puzzle game that reviewers compared with the classic style. This was not a trademark check.
- **Meerkats** are the best-known animal here, from a film and from adverts. Ours have a plain scarf and nothing else. Do not give them clothes, an accent or a catchphrase.
