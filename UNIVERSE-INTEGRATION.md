# V-Earth Universe Library — integration contract

This is a standalone English educational module. It adds 22 topic entries, 28 distinct cited visuals and one user-initiated scientific animation. It never writes application state, starts playback automatically or changes the Earth/Mars/Moon globe, camera, selected country, saved layers or settings. No dependencies or external scripts.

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

All 20 newly added URLs returned HTTP 200 (JPEG/PNG) on the expansion validation date. The original 8 image URLs and NASA MP4 had already been verified during initial implementation. Direct images/MP4 are requested remotely, so failure shows a readable status and original source link. The BH Stationary WebSize MP4, 5,058,086 bytes, had a video and an audio track; ffmpeg decoded the latter and measured peak and mean volume both -91.0 dBFS (digital silence at volumedetect floor). The visual is credited as public-domain NASA SVS output and original optical simulation, not observed footage. No licensed music is added. No automatic playback; HTML5 controls and preload none. The source credit and reuse links are always visible in the media caption. A responsive wrapped media grid displays each visual’s title and evidence type; Prev/Next buttons and a live position counter let users cycle the 2–6 visual references. Only the currently featured visual is loaded. Media choices and topic controls wrap into responsive rows (minimum ideal tile widths 150px and 145px, shrinking to the container if needed), preserve at least 44px touch height, and do not require horizontal scrolling. The navigation buttons and counter may wrap; vertical scrolling is retained. The featured visual takes the full available content width, with non-cropping object-fit:contain and maximum 66vh (58vh below 850px); its caption, controls, and then scientific explanation follow below, including in landscape. The standalone DOM smoke test confirms grid declarations and all six black-hole choices are mounted; real device viewport verification remains host integration QA.

Reuse policies: NASA Images & Media (https://www.nasa.gov/nasa-brand-center/images-and-media/); NASA SVS FAQ (https://science.nasa.gov/svs/svs-faq/); ESO CC BY 4.0 (https://www.eso.org/public/copyright/); ESA/Webb CC BY 4.0 (https://esawebb.org/copyright/). All third-party CC BY credits retained in their source form. The NASA/JPL TRAPPIST-1 image is credited per its published Photojournal page. No protected insignias, logos, commercial music or unpublished imagery is bundled. Media captions are original factual summaries.

## Tests

`node universe-view.test.cjs` uses a lightweight DOM mock and checks catalog completeness, independent copy, scientific status, HTTPS media sources and credits, topic switching, explicit video load, no autoplay, stopping video, preservation of existing globe child, error fallback, keyboard dismissal, repeated close, and destroy. Tests passed in Node v24. Browser rendering and iPad Safari are host integration QA, not verified here.

## Expanded visual catalog

22 topic entries, 28 unique image URLs, 2–6 references for every topic. Dedicated Black holes section covers first and polarized EHT reconstructions (2019 M87*, 2022 Sgr A*, 2021/2024 polarization, comparison), 3.5 mm M87 radio jet and artist interpretation, accretion disk/optics, a simulated approach and photon rings, modeled binary lensing, numerical merger gravitational waves, black-hole mass classes and tidal disruption, Hawking radiation and information paradox. The latter two remain theoretical; their visual references illustrate black-hole surroundings, not the unobserved effects. Observed LIGO strain is referenced separately from numerical illustrations. Stellar evolution, neutron stars, galaxy evolution, inflation and exoplanet detection added, while existing cosmology and astrobiology topic assets expanded with Planck/WMAP comparison, measured redshift spectra, redshift infographic, SN Primo, Pillars of Creation, Crab Nebula, Cartwheel Galaxy and actual HIP 65426 b direct imaging.

ESA Planck comparison uses CC BY-SA 3.0 IGO unchanged: https://creativecommons.org/licenses/by-sa/3.0/igo/ and the page's full credit. ESA/Hubble's SN Primo resource uses https://esahubble.org/copyright/. Existing NASA/ESO/ESA/Webb terms remain unchanged. No new video or music was introduced. Original verified NASA silent video remains the sole clip. All new URLs were checked with direct HEAD (HTTP 200, image MIME). Expanded Node smoke tests include exact unique counts, minimum media count per topic, topic-specific distinctions, and Prev/Next navigation and counter. Browser/iPad integration QA remains separate.
