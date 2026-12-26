# Planetary Facts (V-Earth)

Four prominent readouts for Earth, Moon, Mercury, Venus, Mars, Jupiter, Saturn and Pluto, in kilometre units. Distances are daily geometric centre-to-centre ephemeris predictions, not live readings, apparent light-time distances, orbital mean distances, distances between surfaces, or personally measured distances. Size is mean diameter, twice the JPL published mean radius; Saturn excludes rings.

## Offline date-aware data

The official JPL SSD API fair-use policy at https://ssd-api.jpl.nasa.gov/doc/index.php prohibits embedding the API on a website, requires serialized requests, caching and valid contact-identifying User-Agent. Therefore V-Earth makes **zero runtime API calls**. The official JSON endpoint returned HTTP 200 without an Access-Control-Allow-Origin header for the GitHub Pages origin. A finite, dated public prediction table is bundled instead. The eight body queries were made sequentially using application identifier (public project issue URL) on 2026-12-26 and delivered 366 samples per body, inclusive 2026-12-26 to 2027-12-26 at 00:00 UTC. Data capture finished 2026-12-26T20:52:59.648168+00:00. Actual responses self-identified as NASA/JPL Horizons API v1.2, despite current documentation v1.3; response structure, target/center, times, frame, units and geometric header were explicitly validated, not assumed from the version. The query manifest, first and last vectors, source labels and sample direct range validation are preserved in data/planetary-facts-ephemeris.js. Body IDs are 399, 301, 199, 299, 499, 599, 699 and 999 as appropriate; Jupiter, Saturn and Pluto are planet/body centres, not system barycentres. Same Sun-origin geometric vectors (CENTER=500@10, VEC_CORR=NONE, VEC_TABLE=1, KM-S, J2000 ecliptic/ICRF) give heliocentric magnitude. Earth distance is Euclidean norm of target vector minus Earth vector at the same epoch. Values rounded once to nearest kilometre. Independent Moon check through direct geocentric VEC_TABLE=3 CENTER=500@399 yielded RG 359311.3337922306 km (Dec 26) and 363221.3478611808 km (Dec 27), exactly matching stored rounded results. JPL Horizons UT means UTC after 1962; future leap seconds use the last known correction (https://ssd.jpl.nasa.gov/horizons/manual.html). Dates use UTC calendar day, no interpolation or extrapolation; no minute-by-minute claim. Outside table coverage last/first reference is clearly labeled not current. Table is ~73 KiB uncompressed. AU is exactly 149597870.7 km; optional small AU labels are derived from km. Source: https://ssd-api.jpl.nasa.gov/doc/horizons.html.

Mean radii (km) from https://ssd.jpl.nasa.gov/planets/phys_par.html, Moon from https://ssd.jpl.nasa.gov/sats/phys_par/: Earth 6371.0084, Moon 1737.4, Mercury 2439.4, Venus 6051.8, Mars 3389.50, Jupiter 69911, Saturn 58232, Pluto 1188.3. Mean diameter displayed rounded to maximum one decimal km without implying equatorial diameter. Earth distance to Earth is zero by definition. Moon distance to Sun varies independently from Earth because lunar orbital displacement is included.

## Integration

Load the bundled data first and module second, both from GitHub Pages:

```html
<script src="data/planetary-facts-ephemeris.js"></script>
<script src="planetary-facts.js"></script>
```

Allocate a dedicated DOM container for each Map/Info readout and call `VEarthPlanetaryFacts.render(container, bodyId)` upon opening the panel or selecting a body. This updates only the dedicated container, never the main globe. The same readouts can be custom-rendered via `getFacts(bodyId, date)`, `readouts(facts)` and `statusText(facts)`. For deterministic tests pass an explicit date; otherwise local clock is converted to the UTC calendar day. Module owns no timers, network, localStorage or user data. If ephemeris JS is unavailable, physical size and Earth reference still render; distances state unavailable. The UI uses semantic readouts in exactly four full-width vertical rows, with source links and explicit timestamps.

## Verification

Node test `node tests/planetary-facts.cjs` validates all 8 × 366 values, source manifests, Earth-reference zero, Moon daily Earth range, geometry triangle inequality, first/last vector derivation, direct Moon range, UTC rollover, coverage bounds and no-current stale label, missing data, mean diameters and four-card semantic render. Independent responsive browser/iPad verification belongs to integration.

## Vertical readout layout

Each value occupies its own full-width row: Distance to Earth, Mean diameter, Distance to Sun, Temperature. Number and km unit remain together on one line (non-breaking space, no wrapping or ellipsis), with tabular digits and a container-width-responsive font using `cqi` and an 18px fallback. No viewport-width-only font growth. Native date/source links and semantic description-list labels are preserved. The Mean diameter row also shows muted Earth (12,742 km at the same display precision) and Moon (3,474.8 km) mean-diameter references, derived from the existing JPL radii and able to wrap between references but never within an individual value. Numeric values and ephemeris data are unchanged. The Node layout contract covers all eight bodies and the longest Pluto Sun-distance value; actual iPad layout and 320px browser overflow checks belong to integration.

## Temperature reference card
The fourth full-width row is a static scientific reference, independent of the daily orbit prediction. It shows low/high values in °C with explicit context and original-source links, not a live forecast. Two minmax(0,1fr) subcolumns contain responsive tabular digits, without horizontal scrolling; text may wrap. No invented extrema. Reference means are presented separately if comparable minimum/maximum data are unavailable.
- Earth: WMO measured near-surface air records −89.2°C (Vostok, Antarctica, 21 July 1983) and +56.7°C (Furnace Creek, California, 10 July 1913). https://wmo.int/asu-map?map=Temp_020 and https://wmo.int/asu-map?map=Temp_001
- Moon: measured −249°C in permanently shadowed Hermite crater (NASA LRO Diviner, 2009), about +127°C full sunlight; darkness typically −173°C, not a certified maximum. https://science.nasa.gov/image-detail/hermite/ and https://science.nasa.gov/moon/facts/
- Mercury −180°C night to +430°C day; representative surface range, not polar absolute extremes. https://science.nasa.gov/mercury/facts/
- Venus +464°C mean surface; no verified comparable global minimum/maximum supplied. https://science.nasa.gov/solar-system/temperatures-across-our-solar-system/ and https://science.nasa.gov/venus/venus-facts/
- Mars −153°C to +20°C approximately, reported temperature span (not certified extrema, varying measurement contexts). https://science.nasa.gov/mars/facts/
- Jupiter −110°C and Saturn −140°C atmospheric means near Earth's sea-level pressure (~1 bar); no solid surface, no invented global low/high. https://science.nasa.gov/solar-system/temperatures-across-our-solar-system/
- Pluto −240°C to −226°C reported cold interval, not established global lowest/highest. https://science.nasa.gov/dwarf-planets/pluto/facts/

Sources reviewed through official NASA and WMO pages on 2026-12-26. The Node contract checks all exact values, units, contexts, source links, full-width and 320px-compatible layout constraints, and no fabricated low/high for Venus/Jupiter/Saturn. Actual browser rendering verification remains host integration QA. No changes to ephemerides, radii, geometry or source checks.
