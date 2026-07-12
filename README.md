# OMNI — Geospatial Intelligence Console

Open-data geospatial awareness dashboard: live civil + military aircraft, real-time
satellite propagation, seismic activity, public traffic CCTV, AIS ship tracking,
and custom data import — all on a 3D globe with a 2D map fallback.

**Version 2.0 — Government-Ready Upgrade**

## What's New in v2.0

- **Operational Dashboard** (`/dashboard`) — KPI cards, entity breakdown, data source status, exportable reports
- **Geofencing Engine** — Create circular/polygon/rectangle zones, get enter/exit/dwell alerts
- **Data Import** — Drag-and-drop CSV, GPX, GeoJSON files onto the globe
- **2D Map View** — Canvas-based fallback when 3D globe is too much
- **White-Label Branding** — Custom app name, colors, logo via Settings panel
- **Settings & Backup** — Export/import all configuration, clear data, branding controls
- **East Africa Focus** — Quick-jump to Kampala, Nairobi, Kigali, Dar es Salaam, Juba, Addis Ababa
- **Persistent Storage** — Geofences, imported data, and settings survive page refresh

## Getting Started

```bash
npm install
npm run dev
```

Open http://localhost:3000. Visit http://localhost:3000/dashboard for the ops dashboard.

## Data Sources (all free, no login required for base experience)

| Feed | Source | Notes |
|---|---|---|
| Civil aircraft | OpenSky Network | Anonymous tier is quota-limited |
| Military aircraft | ADSB.lol | Crowd-sourced, keyless |
| Earthquakes | USGS | Last 24h, M2.5+ |
| Satellites | CelesTrak TLE + SGP4 | Propagated server-side |
| CCTV | Open data portals | Snapshot images, proxied server-side |
| Ships (optional) | aisstream.io | Requires free API key, client-side only |
| Custom data | CSV / GPX / GeoJSON | Drag-and-drop import |

## Structure

- `app/api/*` — server-side proxies/caches for external feeds
- `app/dashboard/` — operational dashboard with KPIs, alerts, reports
- `components/Globe.tsx` — 3D globe (react-globe.gl / Three.js)
- `components/Map2D.tsx` — 2D canvas map fallback
- `components/GeofenceDrawer.tsx` — geofence creation and management
- `components/ImportPanel.tsx` — file import UI
- `components/SettingsPanel.tsx` — branding, backup, about
- `components/LeftPanel.tsx` — layer toggles, quick-jump, AIS key
- `components/DetailDrawer.tsx` — per-entity detail card
- `components/EventLog.tsx` — live scrolling event feed
- `lib/geofence.ts` — geofencing engine (haversine, point-in-polygon)
- `lib/importer.ts` — CSV/GPX/GeoJSON parser
- `lib/exporter.ts` — HTML report and CSV export
- `lib/branding.ts` — white-label configuration
- `lib/storage.ts` — backup/restore for all localStorage data

## Selling Points for Government Contracts

1. **UNRA** — Monitor road construction, track fleet vehicles, geofence border posts
2. **KCCA** — Traffic monitoring, CCTV integration, incident reporting
3. **URA** — Cargo truck tracking at border points (Malaba, Busia, Mutukula)
4. **Police/Security** — Event security (CHOGM, elections) with real-time air + ground overlay
5. **UNMA** — Weather station data overlay + earthquake monitoring

This is an open-data demo. Production deployments require licensed data feeds and appropriate security accreditation.
