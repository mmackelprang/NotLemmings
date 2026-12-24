# Grunion Run: build plan

Status: draft for the build team, 22 December 2026. Read [HANDOFF.md](HANDOFF.md), [SPEC.md](SPEC.md) and [ARCHITECTURE.md](ARCHITECTURE.md) first.

**Progress, 24 December 2026:** milestones 1 to 4 are built and live, and Mark has confirmed the feel and the look. Since the first plan, he has also asked for and got fish with legs, faster and quieter music, dodos and meerkats with their own titles and tunes, softer land, richer backgrounds and new entrances. Milestone 6 is built.

Still open, because they need a person:

- Listening to all fifteen tunes (4.3, 6.5)
- Real phones and tablets (5.1). Firefox and Safari's engine have been tested on a computer
- The family play-test (5.2), above all of levels 9 to 20
- Signing off [ORIGINS.md](ORIGINS.md) (5.3)

Work runs in five milestones. Each ends with something Mark can open. Tasks in the same milestone can run in parallel unless a dependency is listed.

## Milestone 1: foundations

One agent does this alone, because everything else depends on it.

| Task | Deliver | Accept when |
|---|---|---|
| 1.1 Repository | Vite, strict TypeScript, linting, tests and checks on every pull request | A clean checkout installs, tests and builds with one command each |
| 1.2 Contracts | `Level`, `Command`, `Grunion`, `Edit`, `SimEvent` and the `Sim` surface from ARCHITECTURE section 3 | Types compile, stubs exist, and other agents can build against them |
| 1.3 Preview | A deployed page showing a blank beach | Mark can open the link. Settle the hosting questions in D8 first. |

## Milestone 2: one level, end to end

| Task | Needs | Deliver | Accept when |
|---|---|---|---|
| 2.1 Rules | 1.2 | Walking, falling, land, all eight jobs, hazards, pace, ending | Every value in SPEC section 3 has a test |
| 2.2 View | 1.2 | Land layers, carving, camera, one world, a Grunion with each pose | Holes drawn match holes in the grid |
| 2.3 Controls | 1.2 | Job choice, locked tap targets, drag, keyboard, HUD | Level 1 can be won by mouse and by touch |
| 2.4 Session | 2.1 | Fixed-step clock, pause, fast, command log, undo | Undo then replay matches the original run exactly |

**Checkpoint:** Mark plays level 1 on his own device and confirms the feel. Do not build more levels before this.

## Milestone 3: all twelve levels

| Task | Needs | Deliver | Accept when |
|---|---|---|---|
| 3.1 Level test | 2.1 | Planner plus the solution, idle and replay checks | A deliberately broken level fails |
| 3.2 World 1 levels | 3.1 | Levels 1 to 4 | Level tests pass and an agent has played each by hand |
| 3.3 World 2 levels | 3.1 | Levels 5 to 8 | Same |
| 3.4 World 3 levels | 3.1 | Levels 9 to 12 | Same |
| 3.5 Show me and results | 2.4, 3.1 | Solution playback, stars, result screen | Playback earns no stars and works on all twelve |
| 3.6 Saving | 1.2 | Stars and settings with a version number | Survives a reload, and play works with storage blocked |

## Milestone 4: character and polish

| Task | Needs | Deliver | Accept when |
|---|---|---|---|
| 4.1 Worlds | 2.2 | Coral Caves and Sandcastle Bay, sky, sea, dawn | Each world is recognisable at a glance |
| 4.2 Animation | 2.2 | Finished poses, bubbles, crumbs, splashes | Every job can be told apart at phone size without its label |
| 4.3 Sound | 1.2 | Three original tunes and all effects | A person has listened to all of it, and the switches work |
| 4.4 Start screen | 3.6 | Animated beach, level list, settings | A new player reaches level 1 in one tap |
| 4.5 Accessibility | 2.3 | Names, focus, reduced motion, contrast | Menus work by keyboard, and an automated check is clean |

## Milestone 5: family release

| Task | Deliver | Accept when |
|---|---|---|
| 5.1 Devices | Fixes from real iPhone, iPad and Android play | SPEC section 10, items 3 and 4 |
| 5.2 Family play-test | Notes from Mark and the grandchildren, with levels tuned | Level 1 is won without help |
| 5.3 Originality review | A signed checklist against SPEC section 2, including the origin of every asset | No open items |
| 5.4 Release | Final link and a short README | Mark has shared it |

## Milestone 6: more to play

Approved by Mark on 24 December 2026: eight more levels with harder puzzles, and backgrounds with more to look at.

| Task | Deliver | Accept when |
|---|---|---|
| 6.1 Blowhole | One new thing in the land, which tosses walkers up to a higher ledge. No new button | Its rule is in SPEC section 3 and has tests |
| 6.2 World 4 | Levels 13 to 16: today's jobs in trickier combinations, for a child who has finished the first twelve | Level tests pass, and an agent has played each by hand |
| 6.3 World 5 | Levels 17 to 20: hard puzzles with the blowhole, for adults and older children | Same |
| 6.4 Scenes | A landmark and something that moves in the background of every level, old and new, softer than the land | No two levels of an animal look alike, and the crowd is still easy to see |
| 6.5 Looks and tunes | Both new worlds for all three animals, with a tune each | As 4.1 and 4.3 |

Existing levels, solutions and stars do not change. Difficulty is a guess until 5.2.

## Suggested agents

| Agent | Tasks |
|---|---|
| Lead | 1.1 to 1.3, reviews, 5.3, 5.4 |
| Simulation | 2.1, 2.4, 3.1 |
| Graphics | 2.2, 4.1, 4.2 |
| Interface | 2.3, 3.5, 3.6, 4.4, 4.5 |
| Levels | 3.2 to 3.4, tuning in 5.2 |
| Sound | 4.3 |

The reviewer of a task should not be the agent that wrote it.

## Risks

| Risk | Response |
|---|---|
| A rule change quietly breaks levels | Level tests run on every pull request |
| Tapping small moving characters frustrates children | Test touch at the milestone 2 checkpoint, then adjust the tap radius and zoom |
| Later levels are too hard | Family play-test. Loosen job counts and time before changing layouts. |
| Something drifts towards the original's look or levels | The originality rule is in the pull request checklist |
| Slow drawing on older phones | Measure in milestone 2, before the scenery grows |
