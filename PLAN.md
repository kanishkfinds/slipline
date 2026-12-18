# Slipline — browser prototype

- Start with one bike on a 600 × 600 m deck. Frame the rider and bike at roughly one-third of screen height. Smooth the chase camera independently of steering.
- Simulate at 60 Hz. Tune acceleration, speed-sensitive steering and lean. Sweep the bike hitbox between positions against nearby trail segments so boosts cannot skip collisions.
- Test an 8-second trail, boost and jump. At 35 m/s a trail reaches 280 m. Use central pickups to encourage encounters.
- Run 8–10 riders per authoritative Colyseus room. Predict local movement, reconcile corrections and interpolate rivals. Start with 20 updates/s. Test with 100 ms round-trip latency.
- Build a second arena with banked turns after testing the first. Use instanced geometry, adjustable resolution and simple glow textures. Measure 10-rider matches on integrated graphics and budget phones. Target 60 fps with a stable 30 fps fallback.

## Assets

Repeat deck.svg every 4 m with mipmaps. Tint trail.png per rider with U along travel and V up the wall. Stretch headlight.png on the floor ahead of the bike. Use boost.svg and jump.svg for the HUD.

[Three.js instancing](https://threejs.org/docs/pages/InstancedMesh.html) · [Colyseus prediction](https://docs.colyseus.io/learn/tutorial/phaser/client-predicted-input)
