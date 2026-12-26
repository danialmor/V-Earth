# NASA News (V-Earth)

Standalone public information reader, independent of planet selection. No NASA endorsement is implied. Not a complete article archive, proxy, or production scheduled process.

## Integration

Load `nasa-news.js` after the main DOM is ready. Instantiate once:

```js
const nasaNews = VEarthNasaNews.mount({
  panel: document.getElementById('nasaNewsPanel'),
  viewport: document.getElementById('mainViewport'), // positioned relative, or overlay host
  onClose: () => {} // reader overlay closed; the News panel stays open
});
// Upon entering/leaving the global news tab:
nasaNews.activate();
nasaNews.deactivate();
```

Mount accepts an empty dedicated panel and the main viewport. It owns its children only. Activation opens a main viewport news landing immediately, using the dated last-known source records, fetches feeds immediately on initial opening and every ten minutes while the panel and document are visible; refresh button fetches immediately. Deactivation cancels scheduling and closes the article overlay, preserving the existing globe. Destroy removes the panel content, listener, and overlay. `getState()` exposes timestamp, current items, per-source failures. Existing results survive refresh failures. Only date- and source-labeled public news metadata are cached locally, capped at 100 KB; the bundled eight-record official snapshot is available before a connection, even if storage is unavailable or malformed. No background scheduler, paid API, credentials, or proxy.

## Sources and observed live validation (2026-12-26)

- Official RSS directory: https://www.nasa.gov/rss-feeds/
- NASA News Releases: https://www.nasa.gov/news-release/feed/ (HTTP 200, CORS wildcard, application/rss+xml).
- NASA and NASA Science WordPress posts: https://www.nasa.gov/wp-json/wp/v2/posts and https://science.nasa.gov/wp-json/wp/v2/posts, using bounded field selection + embedded featured-media metadata. Both HTTP 200, ACAO https://danialmor.github.io, JSON, current records Dec 21–24 (actual official response). The server returned 3 and 5 items respectively on one sample despite the requested maximum 8; interface does not fabricate additional stories.
- NASA Science official RSS https://science.nasa.gov/feed/ also returned 200, wildcard CORS.
- NASA JPL RSS https://www.jpl.nasa.gov/feeds/news/ returned 200 with no CORS, therefore excluded from direct browser feeds. NASA posts already include JPL news.
- NASA Photojournal feed directory: https://science.nasa.gov/photojournal/rss-feeds/. Its content is a photo catalogue rather than general news; not mixed into this version.

Live checks used Origin https://danialmor.github.io. NASA API explicitly supplies the post title, GMT date, excerpt, original article link, featured-media URL/caption/credit. Images shown only with an explicit narrow NASA/NASA-JPL credit and NASA HTTPS media host. Unknown/third-party credits are omitted, including ESA/STScI and MSSS joint credits. Image credits are shown verbatim. See https://www.nasa.gov/nasa-brand-center/images-and-media/ and https://www.jpl.nasa.gov/jpl-image-use-policy/. No NASA logo used. Images are linked rather than downloaded into the project. Excerpts limited to 280 characters; full article only via official source link.

## Verification

`node tests/nasa-news.cjs` exercises URL validation, text-only rendering input, credit decisions, source field normalization, ordering/deduplication, protected excerpt, payload bounds and failure. Browser/real iPad viewport interaction requires integration QA; no production deployment claimed here.

## Live incident and repair (2026-12-26)

Published .45 browser reproduction: global NASA tab mounted and displayed eight NASA/NASA Science records; NASA News Releases failed in the same live run. Clicking the MoonFall article opened the main viewport preview with credited NASA/JPL image. This proves that the global mount and two JSON feeds worked in one cloud browser, but does not determine the exact reason for an empty iPad session. The old implementation waited for all three remote feeds and had no offline cold-start data. The new implementation presents an independently scrollable main viewport landing right away and seeds it with eight source-backed records fetched directly at 2026-12-26T20:04:48.252Z from the NASA and NASA Science JSON feeds (both HTTP 200, CORS origin echoed), with original dated story links and short feed excerpts only. It displays the snapshot/saved status and source checked date rather than labeling old data as live. Each live source replaces its own records immediately, independently of slow/failed peers, and its public metadata cache is restored on later browser visits. A Back to globe control removes the landing or reader without changing map state; Browse in main view reopens the landing. Node tests passed with no-network cold start, progressive first-source success while others wait, persistent cache restoration, unavailable storage, and the main viewport landing. Actual iPad Safari remains to be verified after integration.