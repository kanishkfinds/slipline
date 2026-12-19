# Slipline 2.0 · BLACKOUT

**[▶ Play Slipline 2.0 in your browser](https://kanishkfinds.github.io/slipline/)**

Cut off other riders with your light trail, jump their walls and drift through tight turns. Select **Play** to start. Adjust the rules just above Quick play.

![Black chassis and luminous cyan trim in Neon Metropolis](docs/night-rider.jpg)

Open [index.html](index.html) in a WebGL 2 browser to play offline. For a local server with the optional WebGPU garage, run these commands with Node 22 and visit [localhost](http://localhost:4173).

```sh
npm ci
npm run build
npm test
npm start
```

**Settings** controls graphics, master volume, music, effects, bike lighting, steering sensitivity, reduced motion. Press **P** or choose Pause in solo play. After a solo round, **Replay** runs the recorded match with a moving camera. Click for a manual angle. Escape releases the cursor. Use Exit to return to the menu. Multiplayer continues in real time.

**Standard gamepad** uses the left stick or D-pad, RT for throttle, LT or B to slow down, A for boost, X for drift, Y for Hop and LB for Zoned. On phones, use the on-screen buttons and drag the open track area to look around.

## Driving, circuits and photography

![Rain on the Neon Metropolis circuit](docs/wet-circuit.jpg)

Open **Quick play** and click the mode button above it. Select **Circuit race** to compete against one to five CPU bikes, or **Time trial** to race a personal-best ghost. Both have 16 gates on a perimeter course in each arena. Aim for the yellow chevron. The arrow and distance point to the next gate. Clear the course within three minutes. Crashes cost time and return the bike to the previous checkpoint. Trails are safe in these two modes. **R** restarts the run.

A completed time trial saves a ghost in browser storage for that arena and weather setting. The ghost is visual only. Clearing site data removes it.

**Road conditions** in match setup offers the arena default, changing weather, dry pavement, a wet surface after rain, and steady rain. In changing weather the pavement dries gradually after a storm. Wet surfaces lengthen braking and widen loaded turns. The room host determines the conditions in multiplayer.

| Control | Action |
| --- | --- |
| Z / X | Downshift / upshift. Automatic shifting resumes after five seconds. Unsafe downshifts are blocked. |
| L | Toggle high beam |
| H | Hide or restore instruments |
| O | Freeze a solo run for a photo. Also available in Pause. |
| Drag / wheel in photo mode | Orbit / change camera distance |
| C / Enter / Esc in photo mode | Cycle five angles / save PNG / resume |
| Right controller stick | Look around |

The dashboard shows the current gear, revs, traction intervention and wet pavement. Settings offers mph or km/h. Each bike has a distinct synthesized engine. Browsers without AudioWorklet support use a simpler oscillator engine. The four profiles have the same competitive speed limits.

The engine DSP is adapted from [Strada](https://github.com/Leonxlnx/Strada) by Leonxlnx and contributors. The motorcycle engine profiles, race course, handling integration and photo tools are Slipline-specific. See the [MIT notice](vendor/strada/LICENSE) and [implementation notes](docs/ARCHITECTURE.md).

## Deployment

Publish index.html and studio.mjs together in the same directory on an HTTPS static host. Serve the module as JavaScript. The GitHub Pages workflow builds and tests both files on pushes to main or master. Select GitHub Actions as the Pages source. The development branch is separate from the [Pages site](https://kanishkfinds.github.io/slipline/). The optional WebSocket service requires a Node host.

See the [audit](docs/AUDIT.md), [architecture](docs/ARCHITECTURE.md), [graphics compatibility](docs/GRAPHICS.md), [asset manifest](docs/ASSETS.md) and [validation report](docs/VALIDATION.md).

## Light Cycle · 2–4 riders

Choose **Light Cycle** in match setup. Quick play adds one to three CPU riders. In Multiplayer, choose two to four human seats including yourself, then add CPU riders up to four total. Share the room code with everyone. The host starts the countdown when all human seats are filled and resolves every collision.

- Start at 68 km/h. Hold W to reach 100 km/h or S to slow down to 22 km/h. Release both to maintain speed.
- Shift boosts to 135 km/h for two seconds. Space hops for 0.55 seconds. Both start ready and recharge independently five seconds after use. Collect a violet beacon and press E for two seconds at 0.7× arena speed.
- Each rider starts with three lives. Walls, the perimeter and all trails cost a life. Direct bike contact is harmless. Trails last five seconds and have a one-metre collision width.
- Crashing clears your trail and stored Zoned charge. Boost and Hop cooldowns keep counting down. The mint ring and countdown mark two seconds of trail protection after respawn. Boundaries and obstacles remain lethal.
- Last rider standing wins. At timeout, most lives wins. Only tied leaders enter single-life Sudden Death. Stay inside the shrinking red square. Simultaneous final losses restart the deciding heat.

Tune Light Cycle speed and mode settings in [cycleRules](cycle.js). The controls and timings below describe the original modes.

## Online rooms & GitHub Pages

GitHub Pages serves static files over HTTPS (it does not run Node.js servers), so online matches use **PeerJS / WebRTC room codes** directly between players—no custom backend server is required:

1. Switch to **Multiplayer**, adjust **Mode / Time / CPU riders / Skill / Style**, and click **Create Room**.
2. Share the 7-character room code or click **Copy invite link** (`#room=XXXXXXX`).
3. Each friend opens the link (or enters the code) and clicks **Join Room**. Rounds rematch automatically until someone exits.

For a 10-player local WebSocket lobby instead, run `npm ci && npm start` and open [localhost:4173](http://localhost:4173) (`Local server · 10 seats`).

## Match Setup & Game Modes

Click the mode button on the title screen to customize:
- **Game Time**: 30 seconds, 1, 2, 3, 5, 10, or 15 minutes.
- **CPU Riders**: 0–9 bots in Solo, or 0–8 bots in Online 1v1.
- **CPU Skill & Style**: Rookie, Regular, Expert, or Ace difficulty, with Balanced, Hunter, or Evasive behavior.
- **Modes**:
  - **Time trial** and **Circuit race** are solo checkpoint modes.
  - **Light Cycle** offers two to four riders, three lives and a shrinking tiebreak zone.
  - **Timed**: Most KOs when the clock runs out.
  - **Survival**: Five lives each; most lives left wins (KOs break ties).
  - **Knockout**: One life; last rider standing wins.
  - **First to Five**: Score 5 KOs first, or lead when time runs out.
  - **Overdrive**: Arena beacons return in four seconds.
  - **Long Walls**: Light trails last 14 seconds instead of 7 seconds.
  - **Bounty**: The current leader carries a gold bounty; taking them down awards +2 KOs.
  - **Elimination**: Every 25 seconds the lowest-ranked rider is knocked out.

## Garage

Use the arrows below the bike or the keyboard left and right arrows to choose a model. Drag the bike to rotate it. Phantom uses a black carbon shell with cyan trim, Inferno pairs orange accents with exposed hardware, Spectre combines black panels with violet trim, and Raven has crimson open hubs. Select Garage for a rotating inspection view. All four have the same handling for fair matches. The paint and pose follow your bike choice online, while light strips and trails use your slot color.

## Riding

Left-click the arena once for continuous 360° mouse look. Press Esc to release the cursor and return to the chase view. On touchscreens or if the browser blocks mouse capture, drag to look around. Hold Q to look back. C cycles through three chase distances and resets zoom.

Every round starts in a close third-person chase view. Press M or tap the map to double its size in the lower-left corner. Press M or tap again to shrink it. Scroll up to move closer and enter helmet view at maximum zoom. Scroll down for a wide overview. The + and − keys and the touch zoom buttons do the same. Press F to switch directly between the helmet and chase views. The instrument panel shows speed and boost charge.

The default chase view follows the bike through a turn with a delayed bank. Tap to change lines, hold to carve a wider arc at speed, and brake before tighter bends. Boost pulls the camera back and opens the field of view.

- Steer with A/D or arrows. W or Up accelerates toward 162 km/h. S or Down slows the bike to about 32 km/h for tight turns. Hold Ctrl + A to drift left or Ctrl + D to drift right with fiery tire sparks and steam. Releasing a drift leaves boost under manual control. Touch screens have matching W and S controls.
- Boost and Hop start ready. Each refreshes five seconds after use, even during slow motion or respawn. Press again to use a refreshed action. Violet beacons give one Zoned charge and normally return after 12 game seconds.
- **Boost** (gold bolt, Shift) gives three seconds of acceleration up to about 263 km/h. Braking cancels it.
- **Hop** (mint arrow, Space) lifts the bike over energy walls. Tires follow the road through ramp crests until you activate Hop.
- **Zoned** (violet hourglass, E) slows the whole arena to half speed for two seconds. Another charge cannot extend it while active.
- Use Exit to leave a match. The speaker toggles synthesized sound. The engine, air rush, tire scrub, landings and passing rivals react to speed and movement.
- Trails last seven seconds. Your own becomes dangerous after 0.45 seconds. A respawn gives two seconds of trail protection. The perimeter and walls remain lethal.
- Timed mode awards one KO per rival caught in your trail. Highest score after three minutes wins. Survival gives five lives. The last rider wins, or the rider with the most remaining lives at timeout. KOs break ties.

## Arenas

| Location | Route |
| --- | --- |
| Pacific Dusk | A twilight dockyard with cargo lanes and banked ramps |
| Blacksite | Banked test facility with overhead trusses and moving hazard bands |
| Cherrywood Japan | Torii gates and cherry groves around rolling hills |
| Cyberpunk Beijing | A rain-slick bowl with four exits |
| Solar Expanse | Staggered desert lanes under amber light |
| Arctic Norway | Two defensive lines in snowfall |
| Sunset Rio | Palm groves framing a steep central summit |
| Golden Dubai | A slalom between illuminated towers |
| Lake Como | Alpine ridges and cypress-lined obstacles |
| Volcanic Iceland | Two rings of basalt and drifting embers |
| Sakura Pass | A narrow forest route with offset bends |
| Neon Metropolis | Wet downtown intersections, illuminated signs and elevated crossings |

## Development

Run `npm run build` after editing client files and restart the server for simulation changes. Run `npm test` to check collision, spawning, abilities and wheel geometry. With the server running on port 4173, `node test.js --online` also checks ten simultaneous connections and networked bike selection.

- orbit.js handles manual camera movement, automatic centering and wall clearance.
- handling.js uses a fixed 60 Hz step for steering, braking, lean and camera motion. The renderer interpolates between simulation samples. sim.js and maps.js define the shared simulation and track layouts. server.js hosts rooms at 60 Hz with 20 snapshots per second.
- game.js handles input, rendering and movement prediction. model.js builds the bikes. worlds.js, scenery.js, polish.js, glow.js and effects.js provide sky, surfaces, landmarks, reflected light, glow and impact effects. audio.js synthesizes sound.
- The sky is panoramic scenery with mirrored edges. Reflections, soft shadows and nearby trail lighting are approximations. The game adjusts render resolution based on frame time and drops the glow pass at the lowest setting. Physical low-end device and public internet latency tests remain outstanding.
- showroom.html retains the earlier spinning prototype.

## Credits

The asphalt grain comes from [Poly Haven Asphalt 01](https://polyhaven.com/a/asphalt_01) by Charlotte Baglioni and Dario Barresi, CC0, converted to a small grayscale WebP. The panoramas were generated for this game. The bike, rider and track geometry are built in code. Three.js and the Barlow fonts are bundled with their license notices.
