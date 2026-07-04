# OMNI Console (Next.js rebuild)

Open-data geospatial awareness dashboard: live civil + military aircraft, real-time
satellite propagation, seismic activity, public traffic CCTV, and (optional) AIS
ship tracking — all on a proper 3D globe.

## Why this rebuild exists

The original single-file HTML version had three real, root-cause bugs:

1. **Globe rendering** — it used Cesium.js with OpenStreetMap raster tiles, which
   don't reliably send CORS headers, silently breaking the WebGL texture upload.
   This rebuild uses `react-globe.gl` (Three.js) with CDN-hosted globe textures
   that are designed for exactly this cross-origin use case — no tile-server
   fragility.
2. **CCTV images** — `cctv.austinmobility.io` blocks hotlinked image requests
   from browsers (referer-based protection). This rebuild fetches the snapshot
   **server-side** in `app/api/cctv/image/route.ts` and streams the bytes back
   from our own origin, which sidesteps the hotlink block entirely. (Note: the
   source itself is a ~1-frame-per-minute snapshot feed, not continuous video —
   that's a data-availability limit, not something fixable client-side.)
3. **Flights/satellites dropping out** — OpenSky's anonymous tier has a small
   daily credit budget; polling every 20s exhausted it in minutes. Now proxied
   and cached server-side, polled far less aggressively, and the UI explicitly
   reports "DAILY QUOTA HIT" instead of silently failing. The satellite loader
   also now uses `Promise.allSettled` so one failed CelesTrak request doesn't
   wipe out data from the other.

## Getting started

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Data sources (all free, no login required for the base experience)

| Feed | Source | Notes |
|---|---|---|
| Civil aircraft | OpenSky Network | Anonymous tier is quota-limited; sign up for a free client for higher limits |
| Military aircraft | ADSB.lol | Crowd-sourced, keyless |
| Earthquakes | USGS | Last 24h, M2.5+ |
| Satellites | CelesTrak TLE + `satellite.js` SGP4 | Propagated server-side every request |
| CCTV | data.austintexas.gov + cctv.austinmobility.io | Snapshot images, proxied server-side |
| Ships (optional) | aisstream.io | Requires a free API key, entered client-side, kept in memory only |

## Structure

- `app/api/*` — server-side proxies/caches for every external feed (also hides
  CORS problems and keeps quota-sensitive calls centralized)
- `components/Globe.tsx` — the 3D globe, thin wrapper around `react-globe.gl`
- `components/LeftPanel.tsx` — layer toggles, quick-jump, camera list, AIS key
- `components/DetailDrawer.tsx` — per-entity detail card, including the CCTV
  snapshot viewer
- `components/EventLog.tsx` — live scrolling event feed
- `app/page.tsx` — orchestrates polling, state, and layout

This is an open-data demo, not a real intelligence platform — every feed here
is public and rate-limited by its provider.
