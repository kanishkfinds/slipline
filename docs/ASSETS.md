# Production asset manifest

Sizes in bytes before bundling. No third-party vehicle, rider, movie, game recording or soundtrack was imported for BLACKOUT.

| Asset | Source and creator | License and notice | Changes | Bytes |
| --- | --- | --- | --- | ---: |
| road.webp | [Asphalt 01](https://polyhaven.com/a/asphalt_01), Charlotte Baglioni and Dario Barresi | CC0, courtesy credit | Existing grayscale WebP conversion | 11,636 |
| horizon1.webp | Existing Slipline generated panorama atlas | Project asset, see provenance below | Unchanged, mirrored sampling | 215,774 |
| horizon2.webp | Existing Slipline generated panorama atlas | Project asset, see provenance below | Unchanged, mirrored sampling | 238,582 |
| twilight.webp | Existing Slipline generated panorama | Project asset, see provenance below | Unchanged, mirrored sampling | 31,204 |
| Barlow Latin 700 | [Barlow Project Authors](https://github.com/jpt/barlow), Fontsource | SIL OFL 1.1, notice embedded | Original WOFF2 | 22,788 |
| Barlow Condensed Latin 900 italic | Same authors, Fontsource | SIL OFL 1.1, notice embedded | Original WOFF2 | 23,212 |
| Models, LED bands, weave, HUD, particles, original synthesized score and effects | Slipline project source | Project package declares ISC | Generated in browser | No separate file |

The original README identifies the panoramas as generated for this project. No generator records or separate license certificates were in the checkout. Retain the source records or replace those files before commercial clearance. The unused prototype PNGs and SVGs are outside the production build.

build.js includes dependency notices in index.html. Ship it alongside studio.mjs. Three.js, PeerJS, peerjs-js-binarypack, sdp and eventemitter3 use MIT, webrtc-adapter uses BSD-3-Clause and @msgpack/msgpack uses ISC. The optional Node server uses ws under MIT. See the locked package versions and installed license files.

## Procedural sound and weather

The motorcycle synthesis code in vendor/strada/power.js adapts Leonxlnx and Strada contributors' [sonic-power.js](https://github.com/Leonxlnx/Strada/blob/49c6e860c5370dbeac152e8b1a59f57cb88c219a/src/sonic-power.js) under the [MIT license](../vendor/strada/LICENSE). The four motorcycle profiles are new. Rain rendering uses the apparent velocity approach from the same project's weather.js. The compiled game includes the license notice. Audio is generated at runtime without third-party recordings.
