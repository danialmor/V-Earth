# Release highlights

Every user-visible release must maintain the `releaseHighlights` manifest in `index.html`. For each newly added or materially changed UI area, append a unique, stable feature ID, the release version, its panel tab key, the element selector, a concise English label, and one of three modes:

- `tab`: a newly added section; remove NEW when that tab is opened.
- `view`: highlight the actual control or status; remove when it becomes visible for 1.8 seconds or is interacted with.
- `option`: highlight a selector; remove when the designated option value is selected. Keep the actual option name and value unchanged.

Do not reuse IDs for later changes. Retain prior entries so skipped releases still show unseen features. NEW tab marks disappear when the corresponding tab is opened; individually unseen controls can remain highlighted. About → What’s new lists unseen features with direct navigation and a Mark all as seen action. Seen IDs are browser-local preference state, not personal account storage. Existing drawings, favorites, grids and map settings are unaffected. Verify UI visibility, dismiss-on-view/choose, refresh persistence, and fresh highlight for a later version whenever changing this manifest.
