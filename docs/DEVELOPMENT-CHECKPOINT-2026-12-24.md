# V-Earth development checkpoint — 2026-12-24

## Current release

- Version **0.5.7**, app commit [ebe8b402](https://github.com/danialmor/V-Earth/commit/ebe8b40203ed75d18941709fdded505496da5621), GitHub Pages run [51611618172](https://github.com/danialmor/V-Earth/actions/runs/51611618172) successful.
- [Open the app](https://danialmor.github.io/V-Earth/?v=0.5.7). All settings and shapes remain local; no uploaded workspace or private recordings are part of this checkpoint.
- Primary requirement: English UI, iPad Safari touch-first, preserve existing tools, layers and local workspace. Free map resources only.

## Delivered feature sequence

| Version | Change | Evidence |
|---|---|---|
| 0.4.5–0.4.7 | Separate Globe-linked zoom from Grid type, collapsible Grid/Tools, light/dark theme, unlock/relock center. | Published |
| 0.4.8–0.4.9 | Ruler, map A/B selection, offline city lookup, direct spherical distance dimension. | Published; browser interaction verified |
| 0.5.0–0.5.2 | Independent X/Y screen axes and four touch handles (X+ top, X− bottom, Y+ right, Y− left), edit toggle, reset to 90°, rotate each family independently without losing circular coverage. | Published; iPad user confirmed axis editing and coverage in 0.5.2 |
| 0.5.3–0.5.5 | Linked pan, center marker color/visibility, numbered grid intersections, camera projection-aligned frame and retained view on leaving Linked. | Published; marker behavior browser-tested. User reported alignment drift and Auto Fit regression, not yet accepted. |
| 0.5.6 | Optional center-based geographic X/Y grid in Latitude / longitude, genuine globe-attached Cesium entities, city or map-picked center, independent bearings/colors, reference spacing and center dot. | Published; eight mathematical checks, no real device acceptance yet. |
| 0.5.7 | Auto Fit available in all grid modes; screen/linked fit uses bounded rendered-pixel calibration with projection fallback and status; geographic fit retains chosen geographic center. | Published; seven calculation checks and script syntax verified. Actual iPad fit not yet confirmed. |

## Next acceptance checks (on iPad)

1. Open 0.5.7; verify version via About. Select Screen-fixed grid – 2D and press Auto Fit. Globe and grid boundaries should agree; no excess margins due to scale lock. Test orientation/resizing and manual scale lock/unlock.
2. Zoom and pan left/right/up/down in linked mode; map, center and grid must remain aligned. Unlock center at high zoom, reposition, and lock again without zooming out. Disabling Globe-linked zoom must retain the current zoom, not reset to the full Earth.
3. In Latitude / longitude, enable Center-based geographic X/Y grid. Select a city such as Tehran and Set. Both central families must meet at the chosen geography, with independent bearing/color/visibility. Pan, zoom and rotate; the geographic center must not drift relative to the map. This geographic model and the screen-fixed overlay are distinct modes.
4. In screen-fixed mode, recheck all four axis handles, coverage at oblique angles, center-dot toggle, numbered points and colors. Preserve all prior workspace features.
5. If any fit fails, capture the version and whether screen/geographic/linked mode was active, exact locks, fit diagnostic text, and a narrow reproduction. Do not treat successful deployment or synthetic math alone as real device acceptance.

Cloud browser could not initialize WebGL; its earlier UI and SVG checks do not prove globe rendering. Keep the 0.5.7 release as the baseline until the next test. No new UI or production integration needed until feedback.
