# News controls and daily refresh

Both NASA News and Space News now expose a single accessible manual **Refresh** button in their main viewport. The redundant Browse in main view buttons and extra sidebar Refresh are removed; the news tab itself opens the main viewport. Existing side filters, official source links, article views, and NASA archive controls remain.

## Refresh policy
- Automatic check only on tab activation and only if at least 24 elapsed hours since the last check attempt. No exact midnight guarantee, ten-minute refresh, interval, polling, or visibility-change refresh.
- The check attempt is persisted immediately, so failing/offline attempts or a reload do not repeatedly contact the same source. Manual Refresh always works, including when a source failed; simultaneous requests are deduplicated.
- Existing feed request deadlines remain. Status expressly distinguishes last attempt, previous saved source copies/built-in snapshots and successful live updates. Previously displayed rows remain available after failures.
- Space News stores only validated public source rows, official URLs, verified image references/credit, source timestamps and last attempt in bounded versioned local storage (160 KB); NASA upgrades its existing compatible public cache to version 2 (250 KB), including bounded archive records and cursor state. No private information or image bytes are stored. Invalid or unavailable storage falls back gracefully.
- Tab deactivation hides rather than destroys the main news DOM. Reactivation reuses existing image elements and scroll position, and content fingerprint prevents rerender/reassignment on status-only changes. Actual changed stories or filters still render. Reader overlays are closed on deactivation. DOM destroyed only when module destroyed.
- This is a local-device 24-hour check policy, not a server-side midnight job. If the device is offline, Refresh may use previous content. NASA Load older news/archive behavior remains independent from the headline refresh cadence.

## Validation
Node execution of exact amended modules passed existing `tests/space-news.cjs` and `tests/nasa-news.cjs` plus `tests/news-clean-refresh.cjs`. New fixture checks cold snapshot, initial automatic request, failure retaining rows, no fetch or image reassignment after 23h (same DOM element), browser reload under 24h, automatic fetch at 24h, manual immediate refresh, no background interval, one Refresh, no Browse, public cache validation and archive persistence. Actual iPad Safari verification is distinct.
