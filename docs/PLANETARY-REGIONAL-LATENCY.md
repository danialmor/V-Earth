# Regional tile latency correction

User screenshot V-Earth 0.5.54: Moon WAC grayscale, center 9.20° N, 162.07° W, zoom 2.21×; 0/6 tiles and hosted overview visible. Planner selects WAC level 2, rows 1 and 2, columns 7, 0, 1.

27 Dec 2026 UTC: direct GET of each exact official NASA Trek path with iPad Safari user-agent, Origin https://danialmor.github.io and Referer https://danialmor.github.io/V-Earth/. Every response HTTP 200, CORS *, canonical URL unchanged (no redirect), actual JPEG decoded 256×256. Full image GET elapsed from cloud (not actual iPad network):

| Tile path | Bytes | Seconds |
|---|---:|---:|
| 2/1/7.jpg | 53110 | 5.82 |
| 2/1/0.jpg | 54562 | 5.85 |
| 2/1/1.jpg | 51913 | 6.27 |
| 2/2/7.jpg | 51735 | 12.32 |
| 2/2/0.jpg | 52002 | 13.22 |
| 2/2/1.jpg | 51381 | 12.29 |

Official dataset root: https://trek.nasa.gov/tiles/Moon/EQ/LRO_WAC_Mosaic_Global_303ppd_v02/1.0.0/default/default028mm/. Three of six complete more slowly than the previous 7-second per-tile deadline. Root cause in user's exact network cannot be independently established; source data and path are valid, and cloud observation confirms latency is enough to account for some prior failures.

Change only regional WAC/NAC scheduling: 20-second per-tile and 60-second batch, still at most 12 tiles per footprint, four active requests, 24 decoded tile cache. Every successful tile draws immediately; count shows loading state and explicit missing-only Retry when bounded attempt expires. Pan/zoom/source changes cancel stale work, no automatic repeated request on same failed footprint. Existing WAC hosted overview retained; NAC no-data field unchanged. No further imagery fetched in bulk, no proxy deployed, no assertion that user's network is fixed without iPad verification.
