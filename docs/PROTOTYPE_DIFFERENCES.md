# Where the prototype and the spec disagree

Found while doing milestone 1, 22 December 2026. The spec wins, so new code follows the "Spec" column. The task that builds each rule should give it a test: 2.3 for dragging, 2.1 for the other rules of play.

| Rule | Prototype | Spec |
|---|---|---|
| Last-planks warning (3.4) | Sounds on the last three planks | The last two |
| First arrival (3.3) | Raising the pace before tick 45 brings it forward, to tick 8 at pace 99 | Always tick 45 |
| Falling out of the world (3.5) | Announced as an urchin | A hazard of its own. The new contract calls it `bottom`. |
| Balloon (3.3) | Slows after 15 units, because it checks only once per 3-unit tick | Slows after 12 |
| Stairs up to a wall (3.4) | One start in four left an empty column one unit wide, and everyone fell down it | The last plank is a unit longer when that closes the gap |
| Dragging (5) | Only sideways movement counts, so a long upward swipe is a tap | Any movement over 12 pixels |
| Fonts (8) | Loads one from Google | No network calls while playing |

Task 2.3 followed the spec for dragging. Fonts come from the player's own device.

Task 2.1 followed the spec for the last-planks warning, the first arrival, falling out of the world and the balloon. All twelve worked solutions still earn three stars with those rules.

## Not covered by the spec

The prototype does these, and the spec does not say either way. Keep the prototype's behaviour unless Mark decides otherwise.

- Suckers and Balloon cannot be given to a Grunion that is already a guard, though a holder of either can become one.
- Crabs do not grab guards.
- Giving up starts the first sneeze after 30 ticks. The spec only gives the 4-tick spacing.

## Names changed in the contract

- The event `tunnel` is now `dig`, because all three digging jobs send it.
- Land value 2 is `LAND.crystal`, matching the word SPEC section 9 uses for sea glass in level data.
