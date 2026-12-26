# V-Earth Universe Library — integration contract

This is a standalone English educational module. It adds ten topic entries, eight cited visuals and one user-initiated scientific animation. It never writes application state, starts playback automatically or changes the Earth/Mars/Moon globe, camera, selected country, saved layers or settings. No dependencies or external scripts.

## Use

Load `<script src="universe-view.js"></script>` before integrating the Universe panel. Provide the actual main viewport element as a *visible* positioned container (e.g. `position:relative`), not the globe canvas or a hidden ancestor. Provide a separate panel element that contains the Universe tab's controls. The view creates only its own descendants in both containers.

```js
const universe = VEarthUniverse.mount({
  viewport: mainViewport,
  panel: universePanel,
  onOpen: topicId => { /* optionally suspend conflicts with another full-viewport mode */ },
  onClose: () => { /* restore the previous globe layer/view without recreating the globe */ }
});
universe.open('big-bang'); // optional launch into a topic
universe.close();         // hides media, stops video, restores focus and calls onClose once
universe.isOpen();
universe.getTopic();      // active ID or null
universe.getMedia();      // media title or null
universe.destroy();       // close and remove only module-owned nodes
```

Open the tab to present topic buttons. Selecting a topic overlays the same viewport; Return to globe and Escape close it. Ensure that leaving the Universe tab for another view also calls `close()`. Host should coordinate mutual exclusion with other full-viewport overlays and set correct stacking. CSS is scoped with ve-universe-* classes and injected by mount. No separate CSS file. `VEarthUniverse.catalog()` returns an independent copy of the complete catalog. No network request is made merely by mounting the panel; images are requested when a topic is selected, video only when the user explicitly loads it.

## Scientific status

Each topic has a confidence label, an explanation, evidence, uncertainty, source links, and media type + credit + original source + reuse terms. Includes Big Bang/expansion, CMB, cosmic structure, general relativity/lensing, dark matter, dark energy, black holes, Hawking radiation, astrobiology/exoplanets, Drake equation and Fermi paradox. No claimed direct photo of the Big Bang, invisible dark matter, Hawking radiation or unconfirmed alien life. No computed extraterrestrial-life probabilities. The M87* image is an observation reconstructed from 2017 radio data, not a view inside a black hole. TRAPPIST-1 images are scientific illustrations, not surface photos.

## Media verification

All 8 source image URLs and the single NASA MP4 returned HTTP 200 on the implementation date; correct content types (JPEG/PNG/video/mp4). Direct images/MP4 are requested remotely, so failure shows a readable status and original source link. The BH Stationary WebSize MP4, 5,058,086 bytes, had a video and an audio track; ffmpeg decoded the latter and measured peak and mean volume both -91.0 dBFS (digital silence at volumedetect floor). The visual is credited as public-domain NASA SVS output and original optical simulation, not observed footage. No licensed music is added. No automatic playback; HTML5 controls and preload none. The source credit and reuse links are always visible in the media caption.

Reuse policies: NASA Images & Media (https://www.nasa.gov/nasa-brand-center/images-and-media/); NASA SVS FAQ (https://science.nasa.gov/svs/svs-faq/); ESO CC BY 4.0 (https://www.eso.org/public/copyright/); ESA/Webb CC BY 4.0 (https://esawebb.org/copyright/). All third-party CC BY credits retained in their source form. The NASA/JPL TRAPPIST-1 image is credited per its published Photojournal page. No protected insignias, logos, commercial music or unpublished imagery is bundled. Media captions are original factual summaries.

## Tests

`node universe-view.test.cjs` uses a lightweight DOM mock and checks catalog completeness, independent copy, scientific status, HTTPS media sources and credits, topic switching, explicit video load, no autoplay, stopping video, preservation of existing globe child, error fallback, keyboard dismissal, repeated close, and destroy. Tests passed in Node v24. Browser rendering and iPad Safari are host integration QA, not verified here.
