# Planetary source resilience

## Scope
All seven Moon and three Mars selections now request a small, same-product hosted overview (512 × 256), then attempt their original live higher-resolution source. No source substitutes another. The overview is clearly credited as hosted, with snapshot date. The user can retry a failed upgrade without losing the visible overview. If neither overview nor live source succeeds, the previous texture remains and Retry targets the failed selection. Selection/close cancellation and single-texture atomic replacement are unchanged. HD selection remains bounded to 4096 × 2048 and default color remains 2K; larger file dimensions do not guarantee sharper appearance.

## Verification on 27 December 2026 UTC
The live audit used an Origin header, actual GET, PIL image decode, full-byte hash for packaged overview, and checked canonical URL, status, content type and CORS. Every packaged tile/preview returned HTTP 200, CORS *, no redirect, exact decoded dimensions. NASA Trek level-0 data below are exact two 256 × 256 tiles; NASA SVS data are exact server-rendered 512 × 256 derivatives, no local resizing, recoloring or invented texture. Per-file JSON lists exact origin URLs and SHA-256 per image. Earlier WAC package remains intact (26 Dec 2026). New snapshots total ~790 KB JSON; fetched just one at a time by the browser.

| Product | L0 / preview bytes | Live primary checks |
|---|---:|---|
| LROC WAC grayscale | 49,475 + 51,335 (previous verified snapshot) | prior all 8 valid; repeat first pass intermittent timeout |
| Kaguya TC ortho | 67,786 + 70,415 | all 8 L1 tiles valid; capabilities confirm 2×1 L0, 4×2 L1 |
| LOLA elevation | 49,082 + 51,319 | 7/8 L1 valid in first pass; remaining request timed out; capabilities confirm matrices |
| Viking visible color | 52,978 + 52,404 | four L1 valid in first pass, remaining four timed out; both L0 complete actual official tiles |
| THEMIS infrared day | 60,768 + 60,937 | 1/8 L1 valid first pass, others timed out; both L0 complete; capabilities confirm matrices |
| LROC color 2025 | 22,175 | original 2K first pass timed out; separate research directly verified 2048×1024 HTTP200 CORS* |
| LROC color 2025 HD | 21,999 | 4096×2048 JPEG 766,711 bytes, valid |
| LROC color 2019 | 21,485 | 1024×512 JPEG 139,068 bytes, valid |
| LOLA SVS | 23,662 | 1024×512 JPEG 111,552 bytes, valid |
| MOLA false color | 34,930 | 5760×2880 JPEG 4,405,738 bytes, valid (existing rendering cap applies) |

Some first-pass network requests failed with tunnel/connection timeouts, then identical URLs returned real data. Actual iPad Safari is not independently reproduced. The diagnosed prior code issue was that only WAC had a snapshot; other layers had no resilience beyond a single primary request. The progressive path is bounded: 3.5 s hosted overview, 10 s tiled or 18 s direct primary, then 5 s official low-res fallback if hosted overview failed. Once the overview is visible, the live upgrade cannot block the user. Source errors remain explicit.

## Provenance and usage
- NASA imagery/media usage https://www.nasa.gov/nasa-brand-center/images-and-media/ (non-endorsement; source credit preserved).
- NASA SVS public-domain guidance https://science.nasa.gov/svs/svs-faq/ and official Moon Kit https://science.nasa.gov/svs/cgi-moon-kit/ .
- JAXA Kaguya observation data policy https://darts.isas.jaxa.jp/missions/kaguya/faq.html permits observation data including TC for commercial/noncommercial use, except HDTV (not used here). JAXA SELENE Terrain Camera instrument team and NASA/JPL Moon Trek acknowledged.
- No logo, endorsement claim, private data, or cross-dataset substitute. Original attribution links remain visible in app.
- Exact NASA Mars Trek source IDs are Mars_Viking_MDIM21_ClrMosaic_global_232m and Mars_MO_THEMIS-IR-Day_mosaic_global_100m_v12_clon0_ly. THEMIS is daytime IR imagery, NOT current temperature or optical photography.
