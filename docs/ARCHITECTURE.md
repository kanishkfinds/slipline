# Slipline 2.0 architecture

## Simulation and input

The browser runs a 60 Hz accumulator in game.js. Each tick reads the same eleven-bit mask from keyboard, captured touch pointers or a standard gamepad. controls.js turns partial stick deflections into fractional steering time. Each guest sends its own input mask to the host. The simulation caps accumulated time after long stalls to avoid runaway catch-up. This can make a solo or host round take longer on very slow devices.

sim.js owns spawns, collisions, item cooldowns, AI, rankings and trails. handling.js integrates banking, drag, slip, braking, slope and gravity. maps.js owns the collision layout, and rules.js validates settings. Geometry in scenery.js adds visual detail independently. Long Walls needs 280 samples for 14 seconds at 20 Hz plus the tip. The render buffers now hold 288.

Light Cycle uses cycle.js for match state and handling.js for motion. Pass overrides in the cycle field of the match options to tune cycleRules. Speed caps are in km/h. Positions, velocities and timers use metres and seconds internally. The 60 Hz host advances all riders, samples rear axles, then checks each swept path against the same trail segments before applying losses. The collision radius is half the configured full width. Shields and Hop bypass only trails. A separate trail clock keeps ages continuous through Sudden Death. The shared UI treats zero match time as round over, so overtime keeps a positive sentinel until a winner exists.

In this mode Zoned advances all 120 fixed steps at 0.7×, including the match and pickup clocks. A tie removes riders behind the leaders, then the boundary moves inward by six metres per side per game second until it encloses an 80-metre square. Remaining riders have one life in this phase. Simultaneous final crashes reset that heat with safe spawns. Solo replay grows its input buffer if overtime runs long.

The arena owns the pickup cooldowns. Only Zoned is collected on contact and lost on a crash. Boost and Hop begin ready. Each use starts an independent 300-tick timer on the host. Both advance during slow motion and through respawns. powers.js shares the beacon shapes, colors and input bits between the renderer and HUD. PowerLatch preserves quick taps between ticks. In the original modes Zoned lasts 120 fixed ticks with 60 movement updates. Hop integrates a vertical arc relative to the changing road height, while the grounded suspension absorbs changes in slope.

Solo records an AI seed, rules, chassis and a typed array of inputs. The array covers twice the nominal tick count because global slow motion can skip alternating simulation steps. Replay starts a fresh simulation with the same initial state. The camera adds a side sweep that yields to manual orbit. Particle locations, music and camera adjustments can differ. A new round or exit discards the recording. Online sessions never replay simulated opponents.

## Rendering and sound

The WebGL race scene contains the deck, instanced environment, active riders, separate far models, pooled weather, trails, bursts and cockpit. game.js interpolates sampled poses. handling.js follows velocity with a damped heading and offset. orbit.js checks boom clearance. model.js generates and batches cross sections, hardware, armor and pivots. polish.js adds skyline reflections, fine surface variation and nearby trail light. worlds.js shades the road and draws the sky. glow.js isolates the foreground model for blur. See [graphics](GRAPHICS.md).

audio.js creates the audio graph on interaction. Engine harmonics, weather, filtered wind, tire noise, pass-by panning and timed effects feed the effects bus. The optional sequencer feeds a second gain stage. A master gain and compressor feed the output. Preferences stay in local storage.

## Networking

rooms.js uses PeerJS signaling and WebRTC. One browser simulates all riders and bots. Each guest sends bitmasks, receives 20 Hz snapshots and extrapolates until the next update. Light Cycle supports up to three guests. The host assigns each connection a seat and broadcasts its trail samples, deaths, shield times, zone size and winner. Guests predict motion only. Play with both tabs visible. An explicit exit sends a goodbye. New clients exchange heartbeat messages every two seconds, with a 15-second timeout after the first pulse. Older peers use the original connection-close events. Loss of the host ends play. There is no relay guarantee, host migration, ranked validation or authority outside the host browser.

server.js is a separate optional ten-seat Node server. It owns the simulation, fills empty seats with bots and broadcasts snapshots. Its public room uses server defaults. Custom room rules are available in the peer rooms. The Pages build needs no Node process.

## Portal contract

An embedding page may define window.SliplinePlatform before startup. Optional callbacks are loadingComplete(), gameplayStart(), gameplayStop(), pause(), resume(), mute(boolean) and adOpportunity("round_end"). A round boundary is a notification only. No ad scripts or analytics provider are installed. Portal code can call window.Slipline.pause(), resume() or mute(boolean). Solo pause opens settings. A live network game cannot be frozen unilaterally.

Only an adapter with analytics set to true receives event(name, data). Events include game_loaded, loading_failure, device_category, quality_selected, mode_selected, first_match_started, multiplayer_connected, match_completed, match_abandoned and session_duration. Payloads contain a coarse tier, stage, mode or elapsed seconds as applicable. No invite codes, identity or replay inputs are included. Callbacks are optional and failures are isolated.

## Driving systems

The host updates rain and wetness from the simulation clock. The road model in road.js calculates the available cornering grip from wetness, steering and longitudinal load. A six-speed transmission uses separate upshift and downshift thresholds. Z and X occupy input bits 512 and 1024. The bike model uses arcade loads and does not simulate a four-wheel chassis. Light Cycle retains its own limits, and unrestricted dry acceleration keeps the specified rate.

In circuit.js a single 16-gate route follows the unobstructed perimeter across all maps. The gate index drives recovery, AI navigation and finish checks. circuit-view.js stores a 10 Hz ghost recording, plays it back with interpolation, and draws the gate markers. The asphalt, paint, curbs and start stripe use the deck shader. Photo mode stops the solo simulation, redraws when framing changes and saves the WebGL canvas without UI overlays.

The source reference is [Strada at 49c6e86](https://github.com/Leonxlnx/Strada/tree/49c6e860c5370dbeac152e8b1a59f57cb88c219a). The MIT-licensed DSP in vendor/strada/power.js comes from src/sonic-power.js, with new bike models, firing intervals and pipe parameters. motor.js runs it on the audio thread at the device sample rate. rain.js adapts the apparent velocity technique in src/weather.js. The shared traction budget and weather progression were informed by src/chassis.js and src/climate.js. The original copyright notice is included in the built HTML via build.js. No car models, music, photographs, road data or private-drive services are bundled.

The Node suite includes tests/drive.js. With Playwright and Chrome available and the server running, tests/road.cjs verifies a non-silent AudioWorklet, the wet-road HUD, PNG export, gear overrides and both circuit modes.
