# Grunion Run: game specification

Status: built and live, 24 December 2026. Owner: Mark.

This says what to build. [ARCHITECTURE.md](ARCHITECTURE.md) says how, [PLAN.md](PLAN.md) says in what order, and [HANDOFF.md](HANDOFF.md) is the place to start.

## 1. The game in one minute

Grunion are small silver fish that ride waves onto the beach on moonlit nights. In Grunion Run, a giant clam yawns open, they tumble out onto the sand and they set off walking. They never stop and they never think. The player hands out a limited number of jobs, such as digging, building and guarding, to get enough of them to the tide pool before the tide clock runs out.

It is a puzzle game in the crowd-rescue style of the early 1990s. The audience is one family, including grandchildren, so a child should be able to win the first level without reading anything.

## 2. Originality rule

This rule outranks every other request in these documents.

- **Take the style of play.** A crowd that walks by itself, limited jobs, land that can be dug and built on, hazards, a release rate, a rescue target and a timer are general ideas, and they are described here in our own words.
- **Make everything else new.** The name, characters, art, animation, interface, job presentation, level layouts, level names, text, sound effects and music must be made for this game.
- **Do not copy or lightly alter Lemmings**, its sequels or its fan versions. That covers sprites, colours and outfits, level maps, level names, interface art, sounds, tunes and the title.
- **Do not import** ripped assets, level files, or code or data from fan ports. Do not trace screenshots or use them as image prompts.
- **Do not use the word "Lemmings"** in the product, its metadata, the repository name or its marketing.
- If something looks or sounds like the original, change it. A reviewer checks this at every milestone.

## 3. Rules of play

### 3.1 Units

- The world is a grid of units, 320 high and at least 640 wide. x runs right and y runs **down**.
- The game advances in fixed ticks, 30 per second.
- A Grunion's position is the point under its feet. It is 14 units tall.
- Left and right world edges behave as sea glass walls. The bottom is open, and falling out of it loses the Grunion.

### 3.2 Land

| Material | Can be dug | Look |
|---|---|---|
| Soft | Yes | Sand, coral or sandcastle, by world |
| Plank | Yes | Driftwood laid by stair builders |
| Sea glass | No | Bright green facets, the same in every world |

Levels are lists of rectangles, ovals and polygons, painted in order. A `cut` shape removes land.

### 3.3 The crowd

- The first Grunion appears at tick 45. After each one, the next follows in `round(8 + (99 - pace) x 0.85)` ticks.
- Pace runs from the level's starting value to 99. The player can raise it and lower it again, but never below the start.
- New arrivals fall from the entrance, facing the level's starting direction.

| Behaviour | Value |
|---|---|
| Walking | 1 unit per tick |
| Step up or down without stopping | up to 5 units |
| Taller wall | turn around |
| Deeper drop | fall |
| Falling | 3 units per tick |
| Safe fall | up to 90 units; further loses the Grunion on landing |
| Falling with a balloon | 1 unit per tick after the first 12 units, and any height is safe |

Only walls at foot level matter. Overhangs above the feet do not block walking.

### 3.4 Jobs

Each level gives a fixed number of each job. A job is spent when it is assigned.

| Job | What it does | Ends when |
|---|---|---|
| **Tunnel** | Digs sideways, 1 unit every 2 ticks, leaving a passage 16 high. If there is no wall yet, the Grunion shoulders a spade, keeps walking, and starts at the next soft wall. | Nothing soft lies ahead, or sea glass does |
| **Dig** | Digs straight down, 1 unit every 2 ticks, 15 wide | It breaks through, or meets sea glass |
| **Slope** | Digs downhill, 2 across for each 1 down, 1 across every 2 ticks | It breaks through, or meets sea glass |
| **Stairs** | Lays 12 driftwood planks, one every 14 ticks. Each is 8 wide and 2 high, 4 further on and 2 higher than the last: 48 across and 24 up in total. The last two make a warning sound. | The planks run out, then a 40-tick shrug during which it can be told to carry on. The last plank before land is a unit longer if that closes a gap. It stops early at a wall, and turns around under a low ceiling. |
| **Guard** | Stands still with a surfboard. Walkers coming towards it turn around. | The ground goes, it is let go, or it sneezes |
| **Suckers** | Permanent. Climbs walls at 1 unit every 2 ticks. | Never. An overhang knocks it off, facing the other way. |
| **Balloon** | Permanent. Floats down from any height. | Never |
| **Sneeze** | After 75 ticks, blows a round hole of radius 20. The sneezer drifts off in a bubble and counts as lost. It keeps doing its other job until then. | It sneezes |

- Tunnel, Dig, Slope, Stairs and Guard need solid ground. Suckers, Balloon and Sneeze can also be given in mid-air.
- A Grunion can hold Suckers and Balloon together with one ground job.
- Digging into sea glass makes a clink and returns the digger to walking.
- **Let go** is free. It returns a guard to walking.

### 3.5 Hazards

| Hazard | Effect |
|---|---|
| Long fall | Lost on landing |
| Urchin bed | Loses everyone who drops in |
| Crab | Grabs one Grunion within 5 units across and 8 up or down, then is busy for 90 ticks |
| Bottom of the world | Lost |

Losing is gentle. The Grunion looks surprised and drifts up and away in a bubble. There is no blood, no death and no crying.

### 3.6 Blowholes

- A blowhole is a point on the surface of the land. A walker who comes within 1 unit of it is tossed up 72 units at 3 a tick, moving 1 unit forward each tick, 24 in all. Then they fall in the usual way, counted from the top of the toss.
- They keep the direction they were walking in. A wall stops only the forward part. A ceiling ends the toss, and they fall.
- Only walkers are tossed. Someone who is digging, building or on guard stays put.
- Planks laid over a blowhole keep it covered. Digging away the land it stands on stops it for good.
- In mid-toss, only Suckers, Balloon and Sneeze can be given.

### 3.7 Winning, losing and stars

- A Grunion is safe when it comes within 4 units across and 6 up or down of the pool point. Guards do not count until they are let go.
- The level ends when everyone has arrived and nobody is left on the land, or when time runs out. Anyone still walking when time runs out is not saved.
- One star: the goal. Two stars: at least halfway between the goal and the three-star number. Three stars: everyone, or the level's `best` where saving everyone is impossible.
- Stars count from the moment they are earned, so leaving a level early does not lose them.
- **Give up** makes everyone sneeze, 4 ticks apart, and stops new arrivals. It asks for a second tap, not counting a quick double tap, unless the goal is met, when it reads **Finish**.

## 4. Help for new players

These go beyond the classic style. They are there for young children, and Mark can ask for any of them to be removed.

| Aid | Behaviour |
|---|---|
| Undo | Goes back 5 seconds. After a failed level, a rewind is offered. It goes back 10 seconds, or to 10 seconds before the loss that put the goal out of reach, or to just before the job that caused it. If the level is lost again, it offers 10 seconds more each time. |
| Show me | Plays a worked solution. It earns no stars. |
| Pause | Jobs can be given while paused |
| Fast | Runs at 4 times speed |
| No time limit | A setting on the first screen |
| Let go | Guards can be released |
| Hints | A tip appears when only guards are left, when too many are lost to reach the goal, and when nothing has happened for 40 seconds |
| Tunnel early | A spade can be handed over before the wall is reached |
| Open levels | Every level can be played from the start; the next unfinished one is marked |

## 5. Controls and screens

**Giving a job:** choose the job, then tap a Grunion. On press, the nearest one that can take the job is locked and ringed, so it cannot slip away before release. The search radius is the larger of 16 units and 34 screen pixels. A second tap in the same place within 0.4 seconds is ignored, so a double tap does not spend two jobs.

**Moving the view:** drag. More than 12 pixels of movement is a drag, not a tap. If the tide pool is off screen, a small sign at the edge points to it. When the level is wider than the screen, the view follows the first fish by itself, and stays with the pool while others are arriving. When a fish is given a job, the view goes with it, except a Guard, who stays behind. It stays put for a job that everyone needs, such as the balloons in level 3. A player who drags the view takes charge. It follows again when they give a job, or have done nothing for 6 seconds of play and another fish reaches the pool. It holds still while paused and under a finger, and does not follow by itself for players who ask for reduced motion, except in Show me.

**Going back:** the address says which level is open, so the browser's Back button leaves a level for the start screen, and a reload stays on the level.

**Keyboard:** 1 to 9 choose jobs, Space or P pauses, F is fast, Z is undo, and left and right move the view. Up and down choose among those that can take the job, starting with the one in front, and Enter gives it. So a level can be won without a mouse or touch.

**Screens**

1. **Start.** Title, animated beach, one large Play button, twenty levels in five groups with stars, and settings for music, effects and time limit.
2. **Play.** Top bar: levels, title, safe and goal, still to go, time, one switch for all sound, Show me. Middle: the beach and a tip that can be tapped away. Bottom: only the jobs this level uses, then pace, Undo, Pause, Fast and Give up.
3. **Result.** Stars, one plain sentence, and Next level, Rewind, Play again, Show me and All levels as they apply.

**Layout:** works from 360 pixels wide to a desktop, in portrait and landscape, with no sideways page scroll. Aim for 44-pixel targets or larger. Job buttons are at least 52 wide (48 on phones held sideways that are under 660 wide). On a phone held sideways the row of jobs slides if it does not fit, and Grunions rely on the generous tap radius above. If the whole level would be too small on a phone, zoom in and let the player drag.

**Accessibility:** jobs are told apart by picture and word, never by colour alone. Buttons have spoken names. Focus is visible. Motion settings are respected. No information is given by sound alone. Text at twice its size stays readable on a phone held upright, where the page then scrolls.

## 6. Look

- **Setting:** a moonlit beach, drawn in flat, rounded shapes with clear silhouettes. The moon crosses the sky as time passes and dawn arrives as it runs out.
- **Grunions:** upright silver fish with a dark back, bright belly, one large moonstruck eye, a back fin, a small forked tail, and two short legs with webbed feet. A planted foot stays where it is while the body moves over it. Six fin colours tell them apart: coral, amber, teal, blue, pink and lime.
- **Props:** a giant clam hung on weed (arrival), a glowing tide pool in front of a scallop shell (goal), crabs, and purple urchins.
- **Tools:** red beach spade, driftwood planks, surfboard, purple suckers, yellow balloon.
- **Worlds:** Moonlight Beach (layered sand with shells and starfish), Coral Caves (rose coral), Sandcastle Bay (sand bricks with small windows), Driftwood Harbor (old ship's timbers), Blowhole Point (wet blue rock).
- **Entrance:** it opens as the level starts and shuts after the last one is out. It must not look like a hatch or trapdoor with two flaps, which belongs to the game this one must not copy.
- **Land:** worn and rounded, never a plain box. Edges wear only inwards and by a few units, and tops stay level, so nothing looks solid that is not. Each world has its own plants or stones on top and roots, weed or stone teeth beneath, and they go when the land they grow on is dug. Sea glass is a mass of uneven crystal.
- **Background:** a sky of several colours with drifting clouds, a textured distance, and hills with light, patches of colour and plants. It stays softer than the land, so the crowd is easy to see.
- **Scenes:** every level has a landmark far off, such as a lighthouse or a waterfall, and something that moves past, such as a whale or a herd. No two levels of one animal share a landmark. Landmarks take their colours from the hills and are paler still. With less motion asked for, they stand still.
- **Blowholes:** a spout that rises as high as it can toss, or as far as whatever is above it, so covering one is seen at once.
- **Digging feedback:** a pale edge runs along every surface, so fresh tunnels have a clear floor.

### Choosing who walks

The player picks an animal on the start screen, and the game remembers it. A theme changes only the look, the words and the music. The levels, rules, solutions, sound effects and stars are the same in all three, and stars are shared.

| | Grunions | Dodos | Meerkats |
|---|---|---|---|
| The game is called | Grunion Run | Dodo Run | Meerkat Run |
| Told apart by | Fin colour | Wing, tail and head feathers | Scarf |
| Arrive from | A giant clam that yawns | A hollow log on vines that tips | A floating tussock with a stone door |
| Home | Tide pool | Nest | Burrow |
| Urchin beds become | Urchins | Brambles | Aloes |
| The crab becomes | Crab | Monkey | Scorpion |
| The guard holds | A surfboard | A big leaf | A tall stone |
| Stairs are | Driftwood | Bamboo | Wood |
| Sea glass is called | Sea glass | Green crystal | Green crystal |
| World 1 | Moonlight Beach | Palm Cove | Golden Grassland |
| World 2 | Coral Caves | Fern Forest | Red Dunes |
| World 3 | Sandcastle Bay | Volcano Ridge | Boulder Hills |
| World 4 | Driftwood Harbor | Lagoon Falls | Baobab Flats |
| World 5 | Blowhole Point | Steam Valley | Whistling Canyon |
| A blowhole is | A sea spout | A geyser | A wind hole |
| Music played on | A music box and light drums | Wooden bars and shakers | A thumb piano and hand drums |
| As time runs out | The moon sets and dawn comes | The sun crosses to sunset | The sun sets and stars come out |

Sea glass looks the same in every theme, because it has to be recognised. Do not add penguins or sheep: other games in this style already use them.

## 7. Sound

- One original tune for each world of each animal, fifteen in all. Each is 64 beats long, brisk and driving, so there is a sense of hurry: a melody over a bass that never rests, quick broken chords and light drums, at 140 beats a minute or more. Each animal has its own instruments. The start screen plays the first tune of the animal chosen. It stays in the background, well under the effects. Do not use existing melodies, including nursery rhymes and public-domain tunes, so there is never a question about where one came from.
- Short effects for arriving, taking a job, planks, last planks, digging, clinking, sneezing, bumping, blowholes, urchins, crabs and reaching the pool.
- Sound starts only after the first tap. Music and effects switch off separately on the start screen, and together during a level.

## 8. Saving and privacy

Stars and settings are kept in the browser on that device. There are no accounts, analytics, ads or network calls while playing. If storage is unavailable, the game still plays.

## 9. Levels

All twenty layouts were drawn for this game. Levels 1 to 12 teach the jobs one at a time and then combine them. Levels 13 to 16 use the same jobs in trickier ways. Levels 17 to 20 are for adults and older children. Coordinates are in units, and shapes are listed as `rect [x, y, w, h]` `oval [centre x, centre y, radius x, radius y]` or `polygon [x, y, x, y, ...]`. Each worked solution earns three stars in the level tests.

### World 1: Moonlight Beach

#### 1. The dune in the way

Teaches Tunnel. A tall dune blocks a flat beach. The crowd is safe while the player experiments.

- Width 640; entrance at (90, 180) facing right; pool at (550, 240)
- Crowd 10, goal 5, three stars at 10, time 180 s, starting pace 40
- Jobs: tunnel 5
- Terrain, in paint order: soft rect [0, 240, 640, 80]; soft oval [330, 212, 62, 74]; soft oval [20, 235, 60, 14]; soft oval [630, 240, 50, 16]
- Tip: "Tap Tunnel, then tap a Grunion. They will dig right through the dune."
- Worked solution: tunnel at x 160 heading right

#### 2. One step up

Teaches Stairs. A ledge too high to step onto. Starting too close wastes a job but harms nobody.

- Width 640; entrance at (80, 180) facing right; pool at (560, 218)
- Crowd 10, goal 6, three stars at 10, time 180 s, starting pace 40
- Jobs: stairs 5
- Terrain, in paint order: soft rect [0, 240, 390, 80]; soft rect [380, 218, 260, 102]; soft oval [470, 222, 50, 10]
- Tip: "Tap Stairs, then a Grunion a little before the ledge. If the planks run out too soon, tap them again."
- Worked solution: stairs at x 334 heading right

#### 3. Off the high dune

Teaches Balloon. One drop beyond the safe height; every Grunion needs a balloon.

- Width 640; entrance at (50, 50) facing right; pool at (540, 256)
- Crowd 10, goal 6, three stars at 10, time 180 s, starting pace 20
- Jobs: balloon 10
- Terrain, in paint order: soft rect [0, 92, 250, 228]; soft rect [250, 256, 390, 64]; soft oval [420, 258, 50, 10]
- Tip: "It is a long way down! Give everyone a balloon before the edge."
- Worked solution: balloon at x 120 heading right, 10 times

#### 4. Boardwalk builders

Teaches Guard and Let go. A gap over urchins needs two flights of stairs while the crowd is held back.

- Width 640; entrance at (60, 140) facing right; pool at (570, 200)
- Crowd 12, goal 8, three stars at 12, time 240 s, starting pace 35
- Jobs: stairs 4, guard 2
- Terrain, in paint order: soft rect [0, 200, 280, 120]; soft rect [350, 200, 290, 120]; soft oval [60, 202, 60, 8]
- Urchin beds [x, y, w, h]: [280, 285, 70, 35]
- Tip: "Stairs from the edge, then a Guard to hold the rest. Tap the builder again for more planks, then Let go."
- Worked solution: stairs at x 272 heading right; then guard at x 225 heading right; then stairs to the builder who has just run out of planks; then free after waiting 230 ticks

### World 2: Coral Caves

#### 5. Down through the reef

Teaches Dig and sea glass. Each of two floors has only one half that can be dug.

- Width 640; entrance at (120, 60) facing right; pool at (60, 272)
- Crowd 14, goal 9, three stars at 14, time 240 s, starting pace 40
- Jobs: dig 4
- Terrain, in paint order: soft rect [60, 102, 420, 30]; soft rect [60, 60, 18, 44]; soft rect [462, 60, 18, 44]; crystal rect [236, 124, 244, 8]; soft rect [120, 184, 420, 30]; soft rect [120, 146, 18, 40]; soft rect [522, 146, 18, 40]; crystal rect [120, 206, 236, 8]; soft rect [0, 272, 640, 48]
- Tip: "Dig goes straight down, but nobody can dig through shiny sea glass."
- Worked solution: dig at x 180 heading right; then dig at x 420 with feet between y 180 and 188

#### 6. Suckers for climbing

Teaches Suckers. A sheer wall with the pool on top.

- Width 640; entrance at (80, 200) facing right; pool at (560, 176)
- Crowd 8, goal 6, three stars at 8, time 210 s, starting pace 25
- Jobs: suckers 8
- Terrain, in paint order: soft rect [0, 262, 640, 58]; soft rect [330, 176, 310, 144]; soft oval [440, 180, 46, 12]
- Tip: "Suckers let a Grunion walk straight up a wall."
- Worked solution: suckers at x 150 heading right, 8 times

#### 7. The hidden grotto

Teaches Slope. Start past the buried sea glass and ramp down into the grotto.

- Width 640; entrance at (60, 60) facing right; pool at (570, 282)
- Crowd 15, goal 10, three stars at 15, time 240 s, starting pace 45
- Jobs: slope 3
- Terrain, in paint order: soft rect [0, 112, 640, 208]; cut rect [400, 232, 210, 50]; cut oval [505, 234, 104, 26]; crystal rect [170, 172, 86, 14]
- Tip: "Slope digs downhill. Find a way past the sea glass to the grotto below."
- Worked solution: slope at x 200 heading right

#### 8. Pepper in the air

Teaches Sneeze and timing. Two thin walls, no digging tools. Two sneezers are always lost.

- Width 640; entrance at (70, 180) facing right; pool at (580, 240)
- Crowd 14, goal 9, three stars at 12, time 240 s, starting pace 45
- Jobs: sneeze 5
- Terrain, in paint order: soft rect [0, 240, 640, 80]; soft rect [300, 110, 14, 130]; soft rect [450, 110, 14, 130]; soft rect [300, 96, 164, 16]
- Tip: "Ah... ah... choo! A sneeze blows a hole, but the sneezer drifts off in a bubble."
- Worked solution: sneeze at x 226 heading right; then sneeze at x 376 heading right

### World 3: Sandcastle Bay

#### 9. Mind the crab

Combines Stairs, Guard and Tunnel. Cross above a crab, then go through a wall.

- Width 720; entrance at (60, 190) facing right; pool at (660, 250)
- Crowd 15, goal 10, three stars at 15, time 270 s, starting pace 35
- Jobs: stairs 3, guard 2, tunnel 2
- Terrain, in paint order: soft rect [0, 250, 720, 70]; soft rect [470, 176, 50, 74]
- Crabs: (318, 250)
- Tip: "A crab grabs whoever walks past. Build over the top."
- Worked solution: stairs at x 262 heading right; then guard at x 215 heading right; then stairs to the builder who has just run out of planks; then tunnel at x 420 heading right; then free

#### 10. Three walls to the sea

Starts on the right and runs left. Slope down, tunnel through, stairs up.

- Width 800; entrance at (760, 90) facing left; pool at (50, 248)
- Crowd 20, goal 14, three stars at 20, time 300 s, starting pace 45
- Jobs: slope 2, tunnel 2, stairs 3
- Terrain, in paint order: soft rect [0, 272, 800, 48]; soft rect [480, 142, 320, 140]; soft rect [340, 170, 38, 102]; soft rect [0, 248, 190, 72]
- Tip: "Three jobs for three problems. The first one is getting down."
- Worked solution: slope at x 712 heading left; then tunnel at x 430 heading left; then stairs at x 240 heading left

#### 11. The glass ledge

Only one digging spot lands on the glass ledge; anywhere else falls too far. Then turn the crowd from the crab.

- Width 640; entrance at (340, 40) facing right; pool at (580, 236)
- Crowd 20, goal 14, three stars at 19, time 300 s, starting pace 45
- Jobs: dig 2, guard 1, tunnel 2, balloon 2
- Terrain, in paint order: soft rect [200, 78, 240, 22]; soft rect [200, 34, 16, 46]; soft rect [424, 34, 16, 46]; crystal rect [232, 156, 50, 14]; soft rect [0, 236, 640, 84]; soft rect [420, 172, 40, 64]
- Crabs: (120, 236)
- Tip: "Find the safe place to drop down, then keep the crowd away from the crab."
- Worked solution: dig at x 258; then guard at x 180 heading left with feet between y 230 and 240; then tunnel at x 380 heading right with feet between y 230 and 240

#### 12. The whole shoal

Finale. A lone climber gets out of the pit, bounces off an overhang, and slopes back to open the wall. The pit crowd then needs stairs.

- Width 960; entrance at (60, 190) facing right; pool at (890, 216)
- Crowd 20, goal 14, three stars at 20, time 420 s, starting pace 40
- Jobs: suckers 2, slope 2, stairs 5, tunnel 2, guard 1
- Terrain, in paint order: soft rect [0, 252, 960, 68]; soft rect [300, 150, 400, 170]; crystal rect [300, 230, 14, 90]; soft rect [520, 108, 40, 44]; soft rect [502, 88, 76, 22]; soft rect [700, 216, 260, 104]
- Tip: "One brave climber can open the way for all the rest."
- Worked solution: suckers at x 120 heading right; then slope at x 430 heading left with feet between y 148 and 152; then stairs at x 226 heading right with feet between y 250 and 254; then stairs to the builder who has just run out of planks; then tunnel at x 450 heading right with feet between y 148 and 152

### World 4: Driftwood Harbor

#### 13. Round the back

A ledge with the pool on top, and a crab for anyone who gets past. Build leftwards from below while a Guard holds the crowd.

- Width 640; entrance at (520, 170) facing right; pool at (176, 202)
- Crowd 14, goal 9, three stars at 14, time 270 s, starting pace 40
- Jobs: tunnel 1, stairs 2, guard 1
- Terrain, in paint order: soft rect [0, 250, 640, 70]; soft rect [150, 202, 180, 14]; soft rect [262, 150, 22, 52]
- Crabs: (60, 250)
- Tip: "The pool is up above, and a crab waits below. Hold the others back while someone builds."
- Worked solution: stairs at x 424 heading left; then guard at x 470 heading left; then stairs to the builder who has just run out of planks; then tunnel at x 320 heading left with feet between y 200 and 204; then free after waiting 60 ticks

#### 14. Nobody on guard

No Guards. A shallow pit onto sea glass makes a pen for the crowd, and planks let it out again. There are two spare staircases, because it takes someone facing the pool.

- Width 640; entrance at (60, 140) facing right; pool at (570, 200)
- Crowd 14, goal 12, three stars at 14, time 270 s, starting pace 40
- Jobs: dig 1, stairs 5
- Terrain, in paint order: soft rect [0, 200, 290, 120]; soft rect [360, 200, 280, 120]; crystal rect [120, 206, 130, 10]
- Urchin beds [x, y, w, h]: [290, 285, 70, 35]
- Tip: "No Guards today! But nobody can leave a hole, until someone facing the pool builds a way out."
- Worked solution: stairs at x 280 heading right; then dig at x 226 heading right; then stairs to the builder who has just run out of planks; then stairs at x 222 heading right with feet between y 205 and 207 after waiting 200 ticks

#### 15. A softer landing

The drop is 134, and there is one balloon. The scout builds stairs back towards the cliff, so the others have less far to fall.

- Width 640; entrance at (50, 60) facing right; pool at (590, 244)
- Crowd 16, goal 11, three stars at 16, time 300 s, starting pace 35
- Jobs: tunnel 1, stairs 2, guard 1, balloon 1
- Terrain, in paint order: soft rect [0, 110, 250, 210]; soft rect [250, 244, 390, 76]; soft rect [480, 150, 26, 94]
- Tip: "Too far to fall, and only one balloon. Could someone build the others a place to land?"
- Worked solution: balloon at x 120 heading right; then guard at x 190 heading right after waiting 90 ticks; then stairs at x 345 heading left with feet between y 243 and 245; then stairs to the builder who has just run out of planks; then tunnel at x 400 heading right with feet between y 243 and 245; then free

#### 16. Planks and patience

Finale of the fourth world, without Guards. Pit, sneaking out, stairs, tunnel and a gap, with six flights to share out and two to spare.

- Width 960; entrance at (50, 70) facing right; pool at (900, 262)
- Crowd 20, goal 14, three stars at 20, time 420 s, starting pace 35
- Jobs: tunnel 2, dig 1, slope 1, stairs 8
- Terrain, in paint order: soft rect [0, 120, 330, 200]; soft rect [330, 262, 390, 58]; soft rect [790, 262, 170, 58]; crystal rect [80, 126, 80, 10]; soft rect [520, 180, 60, 82]; crystal rect [520, 222, 60, 40]
- Crabs: (660, 262)
- Urchin beds [x, y, w, h]: [720, 290, 70, 30]
- Tip: "A long way to go, and no Guards. Keep the others safe until the whole path is ready."
- Worked solution: slope at x 210 heading right; then dig at x 129 heading right; then stairs at x 428 heading right with feet between y 261 and 263; then stairs to the builder who has just run out of planks; then tunnel at x 500 heading right; then stairs at x 626 heading right with feet between y 261 and 263; then stairs at x 708 heading right with feet between y 261 and 263; then stairs to the builder who has just run out of planks; then stairs at x 126 heading right with feet between y 125 and 127 after waiting 120 ticks

### World 5: Blowhole Point

#### 17. Through the roof

Teaches the blowhole. A climber goes ahead to open the roof above it, then someone lets the crowd down.

- Width 640; entrance at (70, 80) facing right; pool at (570, 130)
- Crowd 14, goal 9, three stars at 14, time 270 s, starting pace 40
- Jobs: dig 2, suckers 1
- Terrain, in paint order: soft rect [0, 130, 640, 14]; soft rect [0, 190, 640, 130]; crystal rect [300, 50, 12, 94]
- Blowholes: (400, 190)
- Tip: "Blowholes toss everyone up, but the roof is in the way. Could someone up there make a hole?"
- Worked solution: suckers at x 120 heading right; then dig at x 409 heading right with feet between y 129 and 131; then dig at x 200 heading right

#### 18. Put a lid on it

Three blowholes. Planks cover the first, digging removes the second, and the third is the way up.

- Width 800; entrance at (60, 190) facing right; pool at (760, 186)
- Crowd 16, goal 10, three stars at 16, time 300 s, starting pace 35
- Jobs: tunnel 1, dig 1, stairs 1
- Terrain, in paint order: soft rect [0, 250, 800, 70]; soft rect [212, 186, 80, 12]; soft rect [442, 186, 80, 12]; crystal rect [380, 254, 100, 8]; soft rect [560, 150, 24, 100]; soft rect [680, 186, 120, 64]
- Blowholes: (200, 250), (430, 250), (662, 250)
- Urchin beds [x, y, w, h]: [212, 180, 80, 8], [442, 180, 80, 8]
- Tip: "Two blowholes toss everyone into trouble. Cover one, and dig one away where sea glass lies below."
- Worked solution: stairs at x 190 heading right; then dig at x 425 heading right; then tunnel at x 500 heading right

#### 19. The other way round

The blowhole faces the wrong way. Go down, up the slope at the far end, and close its gap from the right.

- Width 640; entrance at (140, 196) facing right; pool at (60, 166)
- Crowd 16, goal 11, three stars at 16, time 330 s, starting pace 40
- Jobs: dig 1, stairs 2, guard 1
- Terrain, in paint order: soft rect [0, 230, 640, 26]; soft rect [0, 290, 640, 30]; soft rect [0, 166, 282, 12]; soft rect [318, 166, 96, 12]; cut rect [446, 230, 84, 26]; soft polygon [446, 290, 530, 230, 560, 230, 560, 290]
- Blowholes: (300, 230)
- Urchin beds [x, y, w, h]: [318, 160, 96, 8]
- Tip: "A blowhole tosses you the way you are walking. Can you reach this one from the other side?"
- Worked solution: dig at x 200 heading right; then stairs at x 535 heading left with feet between y 229 and 231; then stairs to the builder who has just run out of planks

#### 20. One last leap

Finale. Two climbs by blowhole, a gap, and a roof that a lone climber must open. Everyone can be saved.

- Width 1080; entrance at (50, 100) facing right; pool at (1030, 226)
- Crowd 20, goal 13, three stars at 20, time 480 s, starting pace 35
- Jobs: tunnel 1, dig 1, slope 1, stairs 1, guard 2, suckers 1
- Terrain, in paint order: soft rect [0, 150, 230, 170]; soft rect [230, 236, 120, 84]; soft rect [350, 170, 210, 150]; soft rect [560, 290, 40, 30]; soft rect [630, 290, 450, 30]; soft rect [800, 226, 280, 10]; soft rect [800, 226, 14, 64]
- Blowholes: (336, 236), (900, 290)
- Urchin beds [x, y, w, h]: [600, 300, 30, 20]
- Tip: "Look at the far end first. Someone must open the roof before the last blowhole is any use."
- Worked solution: suckers at x 120 heading right; then slope at x 420 heading right with feet between y 169 and 171; then guard at x 376 heading right with feet between y 169 and 171; then stairs at x 593 heading right with feet between y 289 and 291; then dig at x 912 heading right with feet between y 225 and 227; then free after waiting 150 ticks; then tunnel at x 650 heading right with feet between y 289 and 291

## 10. Done means

1. Every level's worked solution earns three stars in an automated test, and doing nothing wins none of them.
2. Replaying a level's commands gives an identical result.
3. The game holds 60 frames a second on a mid-range phone with 20 Grunions, and never below 30.
4. It works in current Chrome, Safari, Firefox and Edge, on iPhone, iPad and Android.
5. A child new to the game wins level 1 without help. Mark's family is the test group.
6. The originality review in section 2 is signed off.

## 11. Not in this version

Two-player play, a level editor, online scores, accounts, app-store releases, and more than twenty levels. The architecture should not block a level editor later.
