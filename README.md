# V-Galaxy

Interactive 3D globe for geometric drawing, planetary exploration and space science. No account or API key is required.

**Live:** https://danialmor.github.io/V-Galaxy/

Formerly V-Earth. The project has permanent VERTEX identity 12; its existing browser storage keys, JSON workspace schema, and import compatibility are unchanged. GitHub Pages uses the same `danialmor.github.io` origin, so existing browser storage stays available in the same browser profile. Update bookmarks or reinstall the web app if it still points at the former URL. Export a JSON backup before clearing browser storage.

## Run

Serve this directory over HTTP (e.g. `python3 -m http.server 8000`) or publish it on GitHub Pages from the main branch and root directory. Internet connectivity and WebGL are needed to load CesiumJS and its bundled Natural Earth II imagery from jsDelivr. No Cesium ion service is configured.

## Draw

- Navigate: drag to rotate, pinch to zoom.
- Line / Great circle: tap two non-antipodal points.
- Draw & edit: enter two latitude/longitude coordinates, choose color and width, and Add geometry.
- Select a layer to edit its coordinates, style, or geometry. Move A and Move B replace individual endpoints with a globe tap.
- Hide or remove individual layers; intersections are computed for visible layers.
- Save is automatic in browser localStorage. Export/import JSON to transfer data across devices. Clearing/removing can be undone.

## Geometry model and limits

Paths use spherical geodesics with a mean Earth radius of 6371.0088 km, sampled at one-degree intervals and rendered over the Cesium WGS84 ellipsoid. This model is for exploratory global geometry, not high-precision surveying. Coincident planes are reported rather than resolving overlaps. The workspace supports up to 150 lines and displays the first 300 intersection markers/results. Natural Earth II is a low-resolution global map, not live imagery or high-resolution terrain.

## Tests

`node tests/geometry.cjs` checks syntax, circle sampling, intersection count, segment clipping, coincident planes, invalid coordinates, antipodal points, distance, polar and antimeridian cases.

## Dependencies

[CesiumJS 1.124.0](https://github.com/CesiumGS/cesium) — Apache-2.0. Natural Earth II is provided with the Cesium distribution. No paid API.

## Global grid (v0.2)

Two independent grid families are configurable in the Global grid panel:

- Latitude / longitude: complete meridians and small-circle parallels (equator is a great circle).
- Crossed great circles: two families passing through two perpendicular pairs of poles, sharing a circle when angular spacing includes it. Duplicate shared path is omitted.
- Angular spacing 5, 10, 15, 20, 30 or 45 degrees; adjustable pole coordinates, orientation, colors, opacity, thickness, individual family visibility and optional orange reference equator.
- Grid settings persist locally and are included in JSON export. The grid is separate from hand-drawn layers and does not generate markers in the custom-line intersection list. The grid's cells are not equal area.

Run `node tests/grid.cjs` for eight additional grid assertions.
