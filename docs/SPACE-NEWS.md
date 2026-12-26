# Space News — integration and source policy

Load `space-news.js` before the host's UI script; mount once using
`const space = VEarthSpaceNews.mount({panel, viewport, onClose})`.
The supplied panel/viewport are existing host elements. Call `space.activate()` when
the new Space News tab opens and `space.deactivate()` whenever another global view opens.
The API also exposes `refresh()`, `showLanding()`, `closeReader()`, `destroy()` and `getState()`.
Use onClose to restore the normal globe interface; the module overlays but does not mutate or remove its canvas.
No HTML markup is injected from feeds, source/credit text uses textContent, and no passwords, APIs keys, proxy or external JS scripts are needed.

## Direct source verification (2026-12-26)
Origin header `https://danialmor.github.io`, GET from cloud. The following returned real XML bytes and Access-Control-Allow-Origin: *:
- ESO press releases https://www.eso.org/public/news/feed/ — HTTP 200, 9,170 bytes.
- ESO announcements https://www.eso.org/public/announcements/feed/ — HTTP 200, 53,409 bytes.
- ESA/Webb (NASA–ESA–CSA telescope partnership science release website) https://esawebb.org/news/feed/ — HTTP 200, 11,353 bytes.
The last source is not equivalent to the general ESA mission news service.

General ESA https://www.esa.int/rss/latest-news-homepage.rss (200, 15,851 bytes),
JAXA https://global.jaxa.jp/rss/press.rdf (200, 11,976 bytes), and
CSA https://www.asc-csa.gc.ca/rss/default_eng.xml (200, 14,419 bytes) returned no ACAO,
so these are not presented as live/browser-fetchable. No compatible official ISRO feed was verified.
Official source links and date-stamped, paraphrased snapshots are available for the latter four.
ESA Hubble feed returned 520 and is not included. No scraping proxy or pretend live fallback.
The date-stamped built-in snapshot contains ten distinct news entries, four with independently verified media.
All image pages and actual images for these four records returned HTTP 200, image URLs delivered JPEG
(90,361, 74,562, 157,394, 321,813 bytes), and their full credit lines are stored with each item.
Source-specific image reuse policy: ESO https://www.eso.org/public/copyright/ and ESA/Webb https://esawebb.org/copyright/ both state the usual CC BY 4.0 policy (with exceptions).
For live media, a same-source official enclosure is accepted only with an exact recognized image path,
matching official image page, complete readable credit, a link to the normal reuse terms, and no explicit nearby restriction;
otherwise the story is treated as text-only. ESA, JAXA, CSA and ISRO are link-outs only (no image reuse claimed).
Credit text and policy link are visible beneath each image. No video or music is fetched/played.
Titles and excerpt only, capped at 20 words for live feed descriptions; fallback descriptions are original paraphrases.
Date-only snapshots have no invented time. Fetch success updates each source separately; failure retains prior downloaded or built-in snapshot and clearly labels it. Snapshot is not called current live news. No persistence outside the module in this version.

## UI
Main viewport landing, reader, responsive card grid, explicit source picker, image-bearing default plus checkbox
"Include news without images", source/date labels, official source links. Cards and navigation wrap, controls
44px minimum height; vertical scrolling allowed, no horizontal overflow. Reader preview is full image/summary then original article link.
Image failure removes default-filter card; when including text-only, article stays accessible. 
Refresh runs on activation, then no more than every 10 minutes while active and document visible; manual refresh is explicit.
At most 8 articles per live feed and 40 visible records overall; responses max 400k bytes, 12s individual timeout.
Credit pages are requested only for eligible enclosures and successful checks cached for the running module, capped at 96.
Current page state stays in memory; deactivation stops timer and closes overlays. In-flight requests complete safely, without opening new UI.

## QA
`node tests/space-news.cjs` validates exact source/snapshot count, host allowlist, path constraints, credit/restriction checks,
excerpt cap, XML safety, byte bounds, live stub parsing/enrichment, offline fallbacks, inclusion switch, preview and globe preservation.
Node v24 tests passed. Real browser/iPad layout remains integration QA. 
