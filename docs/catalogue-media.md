# Catalogue media

## Published surfaces

- `/products/level/hws10-float-level-switch#working-principle`: **Follow the float**. Move the liquid below, to or above one sealed reed. The float follows the surface and the example contact changes open → closed → open. The marker locates the reed; it is not a wetted electrical contact. Geometry and positions are schematic, not dimensions, set-point tolerances, an installation drawing or manufacturer CAD. This example represents one possible contact; real builds may have 1–4 points. Source: the HWS10 entry in `src/lib/products/level.ts` and its catalogue drawing.
- `/about#film-title`: **Four instruments from the HSM catalogue**. An original 24-second silent, text-led introduction (H.264 MP4, 960×540, 12 fps, approximately 0.8 MB). Native controls, a poster, English WebVTT and a readable transcript. It is an edited catalogue film, **not factory or field footage**. No external hosting, embeds, music or stock footage.
- No manufacturer-issued GLB or product-specific footage has been supplied. No product route advertises those assets. The About film is not passed off as a product demonstration.

### Film source ledger

All images are the primary catalogue files referenced by the named product record, not assets from `public/images/generated` or `about-illustrations`. They were visually inspected and matched to those records; this is not independent rights or engineering certification.

| Time | Catalogue entry and visual | Source under `public/images/products/` |
| --- | --- | --- |
| 00–06 s | HSM10 thermal flow switch; shown with threaded probe | `hsm10-thermal-flow-switch.jpg` |
| 06–12 s | HWS10 float switch; catalogue line drawing, not a photo | `hws10-float-level-switch.jpg` |
| 12–18 s | HPS10 hydrostatic level transmitter; cabled probe | `hps10-submersible-level-transmitter.jpg` |
| 18–24 s | PCC100 pressure transmitter controller; display and connection | `pcc100-pressure-controller.jpg` |

The English text paraphrases `src/lib/products/{flow,level,pressure}.ts`. To regenerate on macOS with the Swift toolchain and AVFoundation installed, run `swift scripts/render-catalogue-film.swift` from the repository root. It writes the MP4, JPEG poster and VTT to `public/media/catalogue/`; the build serves the committed assets and does not run Swift. If editing the script's scene text, update `catalogueFilm.transcript` in `src/lib/product-media.ts` to match. Review all four scenes after export. `avmediainfo public/media/catalogue/measurement-introduction.mp4 --brief` checks the container, tracks and duration.

## Add approved assets for an exact product

1. Obtain publication clearance, the exact catalogue **slug, model, variant and revision**, an accurate description, and the source owner's sign-off. Never infer compatibility from a similar model number. Keep any confidential CAD, names, internal drawings or customer data out of public files.
2. Export a self-contained GLB 2.0 with embedded resources and conventional glTF materials, without Draco, KTX2, external textures, linked buffers or proprietary extensions. Recheck its orientation and visible geometry; the viewer centres and fits its bounding box. Optimise triangle count and textures for a phone. This viewer is for static visual inspection; it does not play GLB animations or provide measurements. For video, use a browser-compatible H.264 MP4, a small still poster, properly timed WebVTT, a transcript (including relevant visual action), and correct language metadata.
3. Add only cleared files under `public/media/products/<exact-slug>/`. In `src/lib/product-media.ts`, add an entry to `mediaBySlug` keyed by that same slug. Include `view`, `film`, or both. The example below is **a template, not a live record**. Substitute the actual names, revision and text; do not add placeholder URLs.

   ```ts
   "<exact-slug>": {
     view: {
       kind: "model", src: "/media/products/<exact-slug>/<revision>.glb",
       description: "<Explain what the viewer shows, in text.>", revision: "<approved revision>",
     },
     film: {
       title: "<Model and film subject>", src: "/media/products/<exact-slug>/intro.mp4",
       poster: "/media/products/<exact-slug>/poster.jpg", captions: "/media/products/<exact-slug>/intro.en.vtt",
       language: "en", languageName: "English", transcript: ["<Full transcript, paragraph by paragraph.>"],
     },
   },
   ```

4. Verify the matched route **and a neighbouring variant**. An unregistered model has no media UI; the registered product gets only the assigned assets, next to its working principle. A proxy GLB used during testing is not an approved product model and must not be deployed.

### Playback, fallback and acceptance checks

- At rest, the catalogue image and descriptive text are server rendered. Check in a fresh browser session that the viewer scene, Three.js and GLB are not requested until **Open**. The canvas renders on demand (resize, orbit or state change); no idle render loop, automatic motion or animation. Closing releases the WebGL context, geometry, materials and textures, and cancels pending file fetches.
- Operate the level and camera buttons with a keyboard; the caption states the contact condition independently of colour and the visual. Check drag rotation and reset. With WebGL disabled or context lost, or with a missing/bad GLB, the failed-view message must appear and the catalogue text/image must remain usable. Without JavaScript the ordinary catalogue page remains readable.
- The native player uses `preload="none"` and no autoplay. A poster may load before playback; the MP4 should not. Test play, pause, captions, seek and the transcript, including on a narrow screen. If playback is unsupported, the transcript and direct MP4 link remain available without JavaScript. Media-specific copy currently uses English and is marked as such; locale dictionaries were not modified.
