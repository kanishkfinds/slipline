# BLACKOUT release candidate

## Visual checks

| Original | Revised |
| --- | --- |
| ![Original menu](before.jpg) | ![Revised menu](dusk.jpg) |
| ![Original ride](before-ride.jpg) | ![Revised ride](dusk-ride.jpg) |

[Neon Metropolis](arena-9.jpg) · [Blacksite](arena-11.jpg) · [Solar Expanse](arena-2.jpg) · [Phone](touch.jpg) · [Landscape](landscape.jpg) · [Settings](after-pause.jpg) · [WebGL inspection](studio-test.jpg)

## Performance

Chrome 159.0.8154.58, headless, software SwiftShader, 1000 × 600. Each short sample measured elapsed time over 12 requestAnimationFrame intervals after one warm-up callback in the file build. Default settings and adaptive resolution were enabled. These are opening samples during development, before the final CPU routing fix. Rendering resolution and detail can differ by version. Frame callback rate is a proxy, not a GPU timing or sustained match result.

| Scene | Menu FPS | Opening ride FPS | Approximate reported JS heap |
| --- | ---: | ---: | ---: |
| Original Pacific Dusk | 6.1 | 3.9 | 17.1 MB |
| BLACKOUT Pacific Dusk | 6.4 | 7.6 | 19.3 MB |
| BLACKOUT Neon Metropolis | 5.4 | 5.8 | 18.2 MB |

Software rendering falls well below real-time targets. No claim of sustained 60 FPS desktop or 30 FPS mobile is warranted. During one browser run, pre-collection heap grew to 81.4 MB. A separate 800 × 480 Medium run with three bots and changing bikes and arenas measured 25.05, 24.58, 24.21, 26.47, 25.55, 25.13, 24.78 and 25.25 MB after explicit collection between starts. This excludes GPU memory and does not rule out longer-term leaks.

The standalone HTML is 1,553,961 bytes. The optional module is 868,411 bytes. Clean and repeated builds produced identical checksums. The original HTML was 1,526,964 bytes.

## Validation performed

- npm test covered the physics, switchbacks, camera and wall avoidance, controls, collisions, ramp jumps, abilities, drift, tires, rider articulation, modes, CPU options and input sampling. Two full seeded simulations per arena ended identically. The new Solar Expanse regression covers the opening five seconds with two and nine CPU riders. The earlier two-bot case ended the round in about two seconds.
- node test.js --online tested ten WebSocket seats, bike selections, synchronized boost and rejection of an extra connection. Two separate browser contexts also created and joined a PeerJS room, entered live play and handled a guest exit. Internet latency and restrictive NATs were not characterized.
- Chrome ran a 30-second solo round and replay with accelerated frame timestamps. Results matched at rank 2 of 2 with zero KOs and two crashes. Checked pause, resume, fullscreen, switching the four tiers and persisted volume. A simulated visibility change opened solo pause. A touch-enabled browser tapped steer and boost and rotated from 390 × 844 to 844 × 390. Screenshots led to fixes for overlapping thumb controls and zoom.
- Browser smoke checks entered all 12 maps using all four bikes and eight modes. These checks exercise round starts, not every combination or a full round for each mode. To repeat with an optional Playwright installation, start the local server, set CHROME to a Chrome executable if needed and run node tests/smoke.cjs. The test writes captures under output.
- Default headless Chrome exposed no hardware WebGPU adapter. Forcing SwiftShader WebGPU caused context loss. The final guard recognized the fallback adapter and kept the WebGL garage active. Hardware WebGPU remains unverified.

## Remaining work before a public launch

1. Profile long rounds on real integrated graphics, Android, iOS Safari and in-app browsers. Record p95 frame times, thermal throttling and memory. Verify real gamepads, audio balance, safe areas and background resumption.
2. Test the hardware WebGPU garage and a failed module fetch on hardware. Validate device loss and resource lifetime before attempting any node-based race renderer.
3. Exercise two physical networks, packet loss and host backgrounding. Evaluate relay infrastructure only if room failure rates justify it.
4. Confirm the provenance of the inherited panoramic images. No advertising, analytics provider or distribution SDK was added.
