# Slipline 2.0 · BLACKOUT

**[▶ Play Slipline 2.0 in your browser](https://kanishkfinds.github.io/slipline/)**

Cut off other riders with your light trail, jump their walls and drift through tight turns. Select **Play** to start. Adjust the rules just above Quick play.

Quick play starts a **one-minute Timed match against two CPU riders**. Valid saved settings carry over between visits.

Open [index.html](index.html) in a WebGL 2 browser to play offline. For a local server with the optional WebGPU garage, run these commands with Node 22 and visit [localhost](http://localhost:4173).

```sh
npm ci
npm run build
npm test
npm start
```

**Settings** controls graphics, master volume, music, effects, bike lighting, steering sensitivity, reduced motion. Press **P** or choose Pause in solo play. After a solo round, **Replay** runs the recorded match with a moving camera. Click for a manual angle. Escape releases the cursor. Use Exit to return to the menu. Multiplayer continues in real time.

**Standard gamepad** uses the left stick or D-pad, RT for throttle, LT or B to slow down, A for boost, X for drift, Y for Hop and LB for Zoned. On phones, use the on-screen buttons and drag the open track area to look around.

## Driving and photography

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

The engine DSP is adapted from [Strada](https://github.com/Leonxlnx/Strada) by Leonxlnx and contributors. The motorcycle engine profiles, handling integration and photo tools are Slipline-specific. See the [MIT notice](vendor/strada/LICENSE) and [implementation notes](docs/ARCHITECTURE.md).

## Deployment

Publish index.html and studio.mjs together in the same directory on an HTTPS static host. Serve the module as JavaScript. The GitHub Pages workflow builds and tests both files on pushes to main or master. Select GitHub Actions as the Pages source. The development branch is separate from the [Pages site](https://kanishkfinds.github.io/slipline/). The optional WebSocket service requires a Node host.

See the [audit](docs/AUDIT.md), [architecture](docs/ARCHITECTURE.md), [graphics compatibility](docs/GRAPHICS.md), [asset manifest](docs/ASSETS.md) and [validation report](docs/VALIDATION.md).

## Online rooms & GitHub Pages

GitHub Pages serves static files over HTTPS (it does not run Node.js servers), so online matches use **PeerJS / WebRTC room codes** directly between players—no custom backend server is required:

1. Switch to **Multiplayer**, adjust **Mode / Time / CPU riders / Skill / Style**, and click **Create Room**.
2. Share the 7-character room code or click **Copy invite link** (`#room=XXXXXXX`).
3. Each friend opens the link (or enters the code) and clicks **Join Room**. Rounds rematch automatically until someone exits.

For a 10-player local WebSocket lobby instead, run `npm ci && npm start` and open [localhost:4173](http://localhost:4173) (`Local server · 10 seats`).

## Match Setup & Game Modes

Click the mode button on the title screen to customize:
- **Game Time**: 30 seconds, 1, 2, 3, 5, 10, or 15 minutes.
- **CPU riders** range from zero to nine in Quick play. Solo Survival requires at least one opponent. Online rooms support two to four humans and up to ten total riders.
- **CPU Skill & Style**: Rookie, Regular, Expert, or Ace difficulty, with Balanced, Hunter, or Evasive behavior.
- **Timed** rewards the most KOs. **Survival** gives each rider five lives. The last rider wins, or the rider with the most lives when time expires. KOs break ties.

The only arena is **Cherrywood Japan**, a 450 × 450 m course with blossom groves and rolling hills.

## Garage

Use the arrows below the bike or the keyboard left and right arrows to choose a model. Drag the bike to rotate it. Phantom uses a black carbon shell with cyan trim, Inferno pairs orange accents with exposed hardware, Spectre combines black panels with violet trim, and Raven has crimson open hubs. Select Garage for a rotating inspection view. All four have the same handling for fair matches. The paint and pose follow your bike choice online, while light strips and trails use your slot color.

## Riding

Left-click the arena once for continuous 360° mouse look. Press Esc to release the cursor and return to the chase view. On touchscreens or if the browser blocks mouse capture, drag to look around. Hold Q to look back. C cycles through three chase distances and resets zoom.

Every round starts in a close third-person chase view. Press M or tap the map to double its size in the lower-left corner. Press M or tap again to shrink it. Scroll up to move closer and enter helmet view at maximum zoom. Scroll down for a wide overview. The + and − keys and the touch zoom buttons do the same. Press F to switch directly between the helmet and chase views. The instrument panel shows speed and boost charge.

The default chase view follows the bike through a turn with a delayed bank. Tap to change lines, hold to carve a wider arc at speed, and brake before tighter bends. Boost pulls the camera back and opens the field of view.

- Steer with A/D or arrows. Hold W or Up to accelerate gradually to 160 km/h. Release to coast to a stop, or use S or Down to brake faster. Bikes start at rest. After three continuous seconds at 0 km/h, your bike explodes. This costs a life in Survival and counts as a crash in Timed. Hold Ctrl + A to drift left or Ctrl + D to drift right with fiery tire sparks and steam. Releasing a drift leaves boost under manual control. Touch screens have matching W and S controls.
- Boost and Hop start ready. Hop refreshes after five seconds. Both timers run during slow motion and respawn. Press again to use a refreshed action. Up to two violet beacons appear at random locations. Collected beacons return elsewhere after 4–9 seconds. Uncollected beacons rotate after 14–22 seconds.
- **Boost** uses a three-second tank and reaches about 263 km/h. Hold Shift, the Boost button or gamepad A to spend fuel. Release to save the remainder for another burst. The bottom-right gauge shows fuel and the countdown to a full refill after 15 seconds without boosting.
- **Hop** (mint arrow, Space) lifts the bike over energy walls. Tires follow the road through ramp crests until you activate Hop.
- **Zoned** (violet hourglass, E) slows the whole arena to half speed for two seconds. Another charge cannot extend it while active.
- Use Exit to leave a match. The speaker toggles synthesized sound. The engine, air rush, tire scrub, landings and passing rivals react to speed and movement.
- Trails last seven seconds. Your own becomes dangerous after 0.45 seconds. A respawn gives two seconds of trail protection. The perimeter and walls remain lethal.

## Development

Run `npm run build` after editing client files and restart the server for simulation changes. Run `npm test` to check collision, spawning, abilities and wheel geometry. With the server running on port 4173, `node test.js --online` also checks ten simultaneous connections and networked bike selection.

- orbit.js handles manual camera movement, automatic centering and wall clearance.
- handling.js uses a fixed 60 Hz step for steering, braking, lean and camera motion. The renderer interpolates between simulation samples. sim.js and maps.js define the shared simulation and track layouts. server.js hosts rooms at 60 Hz with 20 snapshots per second.
- game.js handles input, rendering and movement prediction. model.js builds the bikes. pigment.js draws a seeded HDR panorama and a packed paint, normal and roughness texture. meadow.js roots instanced grass on the same hills as the physics mesh.
- illustration.js applies ink edges, ambient occlusion, light shafts, speed blur and a shared color grade. Low quality skips the occlusion, rays and mirrored view. Medium adds reflections in wet weather. High and Ultra reflect the scene across the base plane, so reflections on rolling ground are approximate. Reduced motion disables speed blur.
- showroom.html retains the earlier spinning prototype.

## Credits

The asphalt grain comes from [Poly Haven Asphalt 01](https://polyhaven.com/a/asphalt_01) by Charlotte Baglioni and Dario Barresi, CC0, converted to a small grayscale WebP. The panoramas were generated for this game. The bike, rider and track geometry are built in code. Three.js and the Barlow fonts are bundled with their license notices.
