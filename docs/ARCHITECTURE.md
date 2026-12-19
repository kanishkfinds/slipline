# Slipline 2.0 architecture

## Simulation and input

The browser runs a 60 Hz accumulator in game.js. Each tick reads the same nine-bit mask from keyboard, captured touch pointers or a standard gamepad. controls.js turns partial stick deflections into fractional steering time. The network format is unchanged. The simulation caps accumulated time after long stalls to avoid runaway catch-up. This can make a solo or host round take longer on very slow devices.

sim.js owns spawns, collisions, item cooldowns, AI, rankings and trails. handling.js integrates banking, drag, slip, braking, slope and gravity. maps.js owns the collision layout, and rules.js validates settings. Geometry in scenery.js adds visual detail independently. Long Walls needs 280 samples for 14 seconds at 20 Hz plus the tip. The render buffers now hold 288.

The arena owns the pickup cooldowns. Each rider starts with empty slots for Boost, Hop and Zoned. The host grants charges on contact, spends them on a fresh press and clears them on a crash. powers.js shares the beacon shapes, colors and input bits between the renderer and HUD. PowerLatch preserves quick taps between ticks. Zoned lasts 300 fixed ticks with 150 movement updates. Hop integrates a vertical arc relative to the changing road height, while the grounded suspension absorbs changes in slope.

Solo records an AI seed, rules, chassis and a typed array of inputs. The array covers twice the nominal tick count because global slow motion can skip alternating simulation steps. Replay starts a fresh simulation with the same initial state. The camera adds a side sweep that yields to manual orbit. Particle locations, music and camera adjustments can differ. A new round or exit discards the recording. Online sessions never replay simulated opponents.

## Rendering and sound

The WebGL race scene contains the deck, instanced environment, active riders, separate far models, pooled weather, trails, bursts and cockpit. game.js interpolates sampled poses. handling.js follows velocity with a damped heading and offset. orbit.js checks boom clearance. model.js generates and batches cross sections, hardware, armor and pivots. polish.js adds skyline reflections, fine surface variation and nearby trail light. worlds.js shades the road and draws the sky. glow.js isolates the foreground model for blur. See [graphics](GRAPHICS.md).

audio.js creates the audio graph on interaction. Engine harmonics, weather, filtered wind, tire noise, pass-by panning and timed effects feed the effects bus. The optional sequencer feeds a second gain stage. A master gain and compressor feed the output. Preferences stay in local storage.

## Networking

rooms.js uses PeerJS signaling and WebRTC. One browser simulates both riders and any bots. The guest sends bitmasks, receives 20 Hz snapshots and extrapolates until the next update. Play with both tabs visible. An explicit exit sends a goodbye. New clients exchange heartbeat messages every two seconds, with a 15-second timeout after the first pulse. Older peers use the original connection-close events. Loss of the host ends play. There is no relay guarantee, host migration, ranked validation or authority outside the host browser.

server.js is a separate optional ten-seat Node server. It owns the simulation, fills empty seats with bots and broadcasts snapshots. Its public room uses server defaults. Custom room rules are available in the peer duel. The Pages build needs no Node process.

## Portal contract

An embedding page may define window.SliplinePlatform before startup. Optional callbacks are loadingComplete(), gameplayStart(), gameplayStop(), pause(), resume(), mute(boolean) and adOpportunity("round_end"). A round boundary is a notification only. No ad scripts or analytics provider are installed. Portal code can call window.Slipline.pause(), resume() or mute(boolean). Solo pause opens settings. A live network game cannot be frozen unilaterally.

Only an adapter with analytics set to true receives event(name, data). Events include game_loaded, loading_failure, device_category, quality_selected, mode_selected, first_match_started, multiplayer_connected, match_completed, match_abandoned and session_duration. Payloads contain a coarse tier, stage, mode or elapsed seconds as applicable. No invite codes, identity or replay inputs are included. Callbacks are optional and failures are isolated.
