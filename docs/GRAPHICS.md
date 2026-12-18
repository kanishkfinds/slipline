# Graphics compatibility

WebGL 2 is the minimum for racing and the default garage. The HTML includes the entire offline race. A browser without WebGL 2 shows a diagnostic. Restoring a lost race context reloads the page and loses the active round.

Only the inspection garage attempts WebGPU. engine.js checks for a usable adapter over HTTPS or localhost. A missing or software adapter, file URL, failed module load or renderer initialization failure keeps the existing WebGL scene available. On supported hardware studio.mjs uses Three.js WebGPURenderer, a separate turntable, moving studio light, underbody point light and an ACES filmic response. It shares procedural bike definitions. The optional module has its own Three runtime. An additional context and first-use shader compilation have a cost. Hardware validation is pending.

The race depends on GLSL deck, sky, particle, ribbon and glow shaders plus material compilation hooks. A full WebGPU race needs node-material equivalents and matched captures. No measured benefit justified compute dispatch for these small particle pools. Track reflections use a sky atlas. Headlight, occlusion and contact terms are approximations. No live ray tracing, full HDR probes, temporal antialiasing, screen-space reflection or baked AO texture set is included. Geometry is generated locally. The four WebP images remain embedded for offline use.

| Setting | DPR cap | Pixel budget | Nearby rider radius | Particle factor | Shadow mask side |
| --- | ---: | ---: | ---: | ---: | ---: |
| Low | 0.63 | 520,000 | 35 m | 0.30 | 512 |
| Medium | 0.88 | 960,000 | 56 m | 0.65 | 768 |
| High | 1.20 | 1,650,000 | 80 m | 1.00 | 1,024 |
| Ultra | 1.65 | 3,200,000 | 120 m | 1.60 | 2,048 |

Low simplifies the racing bike and skips race bloom. Higher levels increase nearby light count. Ultra adds a second road reflection sample. Weather is capped at 1,300 instances. Auto begins with hardware hints and drops tiers after slow 12-frame windows. Manual selection fixes the tier. Dynamic race resolution can still fall to 62% of its starting scale below 30 FPS, recovering gradually after four windows above 56 FPS. The menu targets at most about 33 renders per second. Reduced motion suppresses impact shake, peripheral speed effects, automatic orbit and most camera roll and FOV changes.
