'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import Globe, { GlobeHandle } from '@/components/Globe';
import TopBar from '@/components/TopBar';
import LeftPanel, { LayerToggles } from '@/components/LeftPanel';
import EventLog from '@/components/EventLog';
import DetailDrawer from '@/components/DetailDrawer';
import Ticker from '@/components/Ticker';
import GeofenceDrawer from '@/components/GeofenceDrawer';
import ImportPanel from '@/components/ImportPanel';
import SettingsPanel from '@/components/SettingsPanel';
import Map2D from '@/components/Map2D';
import { useInterval } from '@/lib/useInterval';
import { evaluateGeofences } from '@/lib/geofence';
import { getImportedEntities, ImportedEntity } from '@/lib/importer';
import { getBranding } from '@/lib/branding';
import type {
  AircraftEntity,
  AnyEntity,
  CamEntity,
  FeedStatus,
  LogEntry,
  QuakeEntity,
  SatEntity,
  ShipEntity,
} from '@/lib/types';

const COLORS = {
  civil: '#4fd6e8',
  mil: '#f0a83c',
  quakeLow: '#f0a83c',
  quakeHigh: '#f2545b',
  sat: '#5fe3a0',
  cam: '#38bdf8',
  ship: '#2dd4bf',
};

let logIdCounter = 0;

export default function Page() {
  const globeRef = useRef<GlobeHandle>(null);
  const branding = getBranding();

  const [layers, setLayers] = useState<LayerToggles>({
    flights: true,
    military: true,
    quakes: true,
    satellites: true,
    cctv: true,
    ships: true,
    imported: true,
  });

  const [flights, setFlights] = useState<AircraftEntity[]>([]);
  const [military, setMilitary] = useState<AircraftEntity[]>([]);
  const [quakes, setQuakes] = useState<QuakeEntity[]>([]);
  const [satellites, setSatellites] = useState<SatEntity[]>([]);
  const [cams, setCams] = useState<CamEntity[]>([]);
  const [ships, setShips] = useState<Map<number, ShipEntity>>(new Map());
  const [imported, setImported] = useState<ImportedEntity[]>([]);

  const [status, setStatus] = useState<Record<string, FeedStatus>>({});
  const [log, setLog] = useState<LogEntry[]>([]);
  const [selected, setSelected] = useState<AnyEntity | null>(null);

  const [aisKey, setAisKey] = useState('');
  const [aisConnecting, setAisConnecting] = useState(false);
  const aisSocketRef = useRef<WebSocket | null>(null);

  // Panel toggles
  const [showGeofences, setShowGeofences] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showMap2D, setShowMap2D] = useState(false);

  const pushLog = useCallback((tag: string, text: string, alert = false) => {
    logIdCounter += 1;
    setLog((prev) => [{ id: logIdCounter, tag, text, alert, time: new Date().toISOString() }, ...prev].slice(0, 60));
  }, []);

  const setFeedStatus = useCallback((key: string, ok: boolean, label: string) => {
    setStatus((prev) => ({ ...prev, [key]: { ok, label } }));
  }, []);

  // ---------- Polling loops ----------
  const loadFlights = useCallback(async () => {
    try {
      const res = await fetch('/api/flights');
      const data = await res.json();
      if (data.quotaExhausted) {
        setFeedStatus('flights', false, 'DAILY QUOTA HIT');
        pushLog('AIR', 'OpenSky anonymous quota exhausted for today', true);
        return;
      }
      const arr: AircraftEntity[] = (data.states || []).map(
        (s: { icao: string; callsign: string; reg: string; lat: number; lon: number; altM: number; velocityMs: number }) => ({
          id: `civil-${s.icao}`,
          type: 'civil' as const,
          lat: s.lat,
          lng: s.lon,
          altitude: 0.01,
          color: COLORS.civil,
          radius: 0.28,
          label: s.callsign || s.icao,
          icao: s.icao,
          callsign: s.callsign,
          reg: s.reg,
          altFt: s.altM * 3.281,
          spdKt: s.velocityMs * 1.944,
        }),
      );
      setFlights(arr);
      setFeedStatus('flights', true, `LIVE (${arr.length})`);
    } catch {
      setFeedStatus('flights', false, 'ERROR');
    }
  }, [pushLog, setFeedStatus]);

  const loadMilitary = useCallback(async () => {
    try {
      const res = await fetch('/api/military');
      const data = await res.json();
      const arr: AircraftEntity[] = (data.aircraft || []).map(
        (a: { icao: string; callsign?: string; reg?: string; actype?: string; lat: number; lon: number; altFt?: number; spdKt?: number }) => ({
          id: `mil-${a.icao}`,
          type: 'mil' as const,
          lat: a.lat,
          lng: a.lon,
          altitude: 0.01,
          color: COLORS.mil,
          radius: 0.32,
          label: a.callsign || a.icao,
          icao: a.icao,
          callsign: a.callsign,
          reg: a.reg,
          actype: a.actype,
          altFt: a.altFt ?? undefined,
          spdKt: a.spdKt,
        }),
      );
      setMilitary(arr);
      setFeedStatus('military', true, `LIVE (${arr.length})`);
    } catch {
      setFeedStatus('military', false, 'ERROR');
    }
  }, [setFeedStatus]);

  const loadQuakes = useCallback(async () => {
    try {
      const res = await fetch('/api/quakes');
      const data = await res.json();
      const arr: QuakeEntity[] = (data.quakes || []).map((q: { lat: number; lon: number; mag: number; place: string; time: string }, i: number) => ({
        id: `quake-${i}-${q.time}`,
        type: 'quake' as const,
        lat: q.lat,
        lng: q.lon,
        altitude: 0.001,
        color: q.mag >= 5 ? COLORS.quakeHigh : COLORS.quakeLow,
        radius: Math.max(0.25, q.mag * 0.12),
        label: `M${q.mag.toFixed(1)} — ${q.place}`,
        mag: q.mag,
        place: q.place,
        time: q.time,
      }));
      setQuakes(arr);
      setFeedStatus('quakes', true, `LIVE (${arr.length})`);
      arr.filter((q) => q.mag >= 5).forEach((q) => pushLog('SEISMIC', `M${q.mag.toFixed(1)} — ${q.place}`, true));
    } catch {
      setFeedStatus('quakes', false, 'ERROR');
    }
  }, [pushLog, setFeedStatus]);

  const loadSatellites = useCallback(async () => {
    try {
      const res = await fetch('/api/satellites');
      const data = await res.json();
      const arr: SatEntity[] = (data.satellites || []).map((s: { name: string; noradId: string; lat: number; lon: number; altKm: number }) => ({
        id: `sat-${s.noradId}`,
        type: 'sat' as const,
        lat: s.lat,
        lng: s.lon,
        altitude: Math.min(0.9, 0.08 + s.altKm / 12000),
        color: COLORS.sat,
        radius: 0.24,
        label: s.name,
        altKm: s.altKm,
        noradId: s.noradId,
      }));
      setSatellites(arr);
      setFeedStatus('satellites', true, `LIVE (${arr.length})`);
    } catch {
      setFeedStatus('satellites', false, 'ERROR');
    }
  }, [setFeedStatus]);

  const loadCams = useCallback(async () => {
    try {
      const res = await fetch('/api/cctv');
      const data = await res.json();
      const arr: CamEntity[] = (data.cams || []).map((c: { camId: string; name: string; status: string; lat: number; lon: number }) => ({
        id: `cam-${c.camId}`,
        type: 'cam' as const,
        lat: c.lat,
        lng: c.lon,
        altitude: 0.001,
        color: COLORS.cam,
        radius: 0.3,
        label: c.name,
        camId: c.camId,
        status: c.status,
      }));
      setCams(arr);
      setFeedStatus('cctv', true, `LIVE (${arr.length})`);
    } catch {
      setFeedStatus('cctv', false, 'ERROR');
    }
  }, [setFeedStatus]);

  const loadImported = useCallback(() => {
    setImported(getImportedEntities());
  }, []);

  useInterval(loadFlights, 5 * 60_000);
  useInterval(loadMilitary, 20_000);
  useInterval(loadQuakes, 60_000);
  useInterval(loadSatellites, 5_000);
  useInterval(loadCams, 90_000);
  useInterval(loadImported, 3_000);

  // Kick everything off once on mount.
  const initedRef = useRef(false);
  if (!initedRef.current && typeof window !== 'undefined') {
    initedRef.current = true;
    loadFlights();
    loadMilitary();
    loadQuakes();
    loadSatellites();
    loadCams();
    loadImported();
  }

  // ---------- AIS websocket ----------
  const connectAis = useCallback(() => {
    if (!aisKey.trim()) return;
    setAisConnecting(true);
    try { aisSocketRef.current?.close(); } catch { /* noop */ }
    const ws = new WebSocket('wss://stream.aisstream.io/v0/stream');
    aisSocketRef.current = ws;

    ws.onopen = () => {
      ws.send(JSON.stringify({
        APIKey: aisKey.trim(),
        BoundingBoxes: [[[-90, -180], [90, 180]]],
        FilterMessageTypes: ['PositionReport'],
      }));
      setAisConnecting(false);
      setFeedStatus('ships', true, 'LIVE');
      pushLog('AIS', 'Connected to aisstream.io');
    };

    ws.onmessage = (evt) => {
      try {
        const msg = JSON.parse(evt.data);
        if (msg.MessageType !== 'PositionReport') return;
        const r = msg.Message.PositionReport;
        const meta = msg.MetaData || {};
        const mmsi = r.UserID || meta.MMSI;
        if (r.Latitude == null || r.Longitude == null) return;
        setShips((prev) => {
          const next = new Map(prev);
          next.set(mmsi, {
            id: `ship-${mmsi}`,
            type: 'ship',
            lat: r.Latitude,
            lng: r.Longitude,
            altitude: 0.001,
            color: COLORS.ship,
            radius: 0.22,
            label: meta.ShipName ? meta.ShipName.trim() : `MMSI ${mmsi}`,
            mmsi,
            speedKt: r.Sog,
            headingDeg: r.TrueHeading,
          });
          return next;
        });
      } catch { /* ignore */ }
    };

    ws.onerror = () => { setFeedStatus('ships', false, 'ERROR'); setAisConnecting(false); pushLog('AIS', 'Socket error', true); };
    ws.onclose = () => { setFeedStatus('ships', false, 'DISCONNECTED'); setAisConnecting(false); };
  }, [aisKey, pushLog, setFeedStatus]);

  // ---------- Geofence evaluation on each tick ----------
  const evaluateAllGeofences = useCallback(() => {
    const allEntities = [
      ...flights.map(f => ({ id: f.id, label: f.label, lat: f.lat, lng: f.lng, type: 'flight' })),
      ...military.map(m => ({ id: m.id, label: m.label, lat: m.lat, lng: m.lng, type: 'military' })),
      ...Array.from(ships.values()).map(s => ({ id: s.id, label: s.label, lat: s.lat, lng: s.lng, type: 'ship' })),
    ];
    for (const e of allEntities) {
      const alerts = evaluateGeofences(e.lat, e.lng, e.type, e.id, e.label);
      for (const a of alerts) {
        pushLog('GEOFENCE', `${a.entityLabel} ${a.type} ${a.geofenceName}`, true);
      }
    }
  }, [flights, military, ships, pushLog]);

  useInterval(evaluateAllGeofences, 10_000);

  // ---------- Compose points for the globe ----------
  const points: AnyEntity[] = useMemo(() => {
    const arr: AnyEntity[] = [];
    if (layers.flights) arr.push(...flights);
    if (layers.military) arr.push(...military);
    if (layers.quakes) arr.push(...quakes);
    if (layers.satellites) arr.push(...satellites);
    if (layers.cctv) arr.push(...cams);
    if (layers.ships) arr.push(...Array.from(ships.values()));
    if (layers.imported) arr.push(...imported.map(e => ({
      id: e.id,
      type: 'imported_asset' as const,
      lat: e.lat,
      lng: e.lng,
      altitude: 0.001,
      color: '#aa88ff',
      radius: 0.3,
      label: e.label,
    })));
    return arr;
  }, [layers, flights, military, quakes, satellites, cams, ships, imported]);

  // Broadcast entity counts to dashboard
  const counts = useMemo(() => ({
    flights: flights.length,
    military: military.length,
    satellites: satellites.length,
    ships: ships.size,
    quakes: quakes.length,
    imported: imported.length,
  }), [flights, military, satellites, ships, quakes, imported]);

  // Emit to dashboard via custom event
  if (typeof window !== 'undefined') {
    const prev = (window as any).__omni_counts;
    if (JSON.stringify(prev) !== JSON.stringify(counts)) {
      (window as any).__omni_counts = counts;
      window.dispatchEvent(new CustomEvent('omni-entity-update', { detail: counts }));
    }
  }

  const stats = [
    { label: 'CIVIL', value: flights.length },
    { label: 'MIL', value: military.length },
    { label: 'SEISMIC', value: quakes.length },
    { label: 'ORBITAL', value: satellites.length },
    { label: 'CCTV', value: cams.length },
    { label: 'AIS', value: ships.size },
    { label: 'IMPORTED', value: imported.length },
  ];

  const tickerItems = [
    `CIVIL: ${flights.length}`,
    `MIL: ${military.length}`,
    `SEISMIC: ${quakes.length}`,
    `ORBITAL: ${satellites.length}`,
    `CCTV: ${cams.length}`,
    `AIS: ${ships.size}`,
    `IMPORTED: ${imported.length}`,
    'SOURCES: OPENSKY · ADSB.LOL · USGS · CELESTRAK · AISSTREAM.IO',
    `STATUS: ${branding.appName} v2.0 — GOVERNMENT-READY`,
  ];

  // Build 2D map entities
  const mapEntities = useMemo(() => {
    const arr: { id: string; type: string; label: string; lat: number; lng: number; color: string; size?: number }[] = [];
    if (layers.flights) arr.push(...flights.slice(0, 100).map(f => ({ id: f.id, type: 'flight', label: f.label, lat: f.lat, lng: f.lng, color: COLORS.civil, size: 4 })));
    if (layers.military) arr.push(...military.slice(0, 50).map(m => ({ id: m.id, type: 'military', label: m.label, lat: m.lat, lng: m.lng, color: COLORS.mil, size: 5 })));
    if (layers.ships) arr.push(...Array.from(ships.values()).slice(0, 50).map(s => ({ id: s.id, type: 'ship', label: s.label, lat: s.lat, lng: s.lng, color: COLORS.ship, size: 3 })));
    if (layers.quakes) arr.push(...quakes.map(q => ({ id: q.id, type: 'quake', label: q.label, lat: q.lat, lng: q.lng, color: q.mag >= 5 ? COLORS.quakeHigh : COLORS.quakeLow, size: Math.max(3, q.mag * 2) })));
    return arr;
  }, [layers, flights, military, ships, quakes]);

  return (
    <div className="flex flex-col h-screen w-screen">
      <TopBar
        stats={stats}
        onOpenGeofences={() => setShowGeofences(true)}
        onOpenImport={() => setShowImport(true)}
        onOpenSettings={() => setShowSettings(true)}
        onOpenMap2D={() => setShowMap2D(true)}
      />
      <div className="flex-1 grid grid-cols-[280px_1fr_300px] min-h-0">
        <LeftPanel
          layers={layers}
          onToggle={(key) => setLayers((prev) => ({ ...prev, [key]: !prev[key] }))}
          onGoto={(lat, lng) => globeRef.current?.goTo(lat, lng, 0.4)}
          onReset={() => globeRef.current?.goTo(20, 0, 2.2)}
          cams={cams}
          onSelectCam={(cam) => {
            globeRef.current?.goTo(cam.lat, cam.lng, 0.15);
            setSelected(cam);
          }}
          status={status}
          aisKey={aisKey}
          onAisKeyChange={setAisKey}
          onConnectAis={connectAis}
          aisConnecting={aisConnecting}
        />

        <div className="relative min-w-0 min-h-0">
          <Globe ref={globeRef} points={points} onSelect={setSelected} />
          <DetailDrawer entity={selected} onClose={() => setSelected(null)} />
          <div className="absolute top-3 left-3 text-[10px] tracking-[0.2em] text-muted/70 pointer-events-none">
            SECTOR: GLOBAL
          </div>
          <div className="absolute bottom-3 right-3 text-[10px] tracking-[0.2em] text-muted/70 pointer-events-none">
            {branding.appName} v2.0
          </div>
        </div>

        <EventLog entries={log} />
      </div>
      <Ticker items={tickerItems} />

      {/* Slide-out panels */}
      <GeofenceDrawer
        isOpen={showGeofences}
        onClose={() => setShowGeofences(false)}
        onGeofenceChange={() => {}}
      />
      <ImportPanel
        isOpen={showImport}
        onClose={() => setShowImport(false)}
        onImport={() => loadImported()}
      />
      <SettingsPanel
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
      />

      {/* 2D Map Modal */}
      {showMap2D && (
        <div style={{
          position: 'fixed',
          inset: 0,
          background: 'rgba(0,0,0,0.7)',
          zIndex: 2000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }} onClick={() => setShowMap2D(false)}>
          <div onClick={e => e.stopPropagation()} style={{
            background: '#0a1628',
            border: '1px solid #1a2a4a',
            borderRadius: '12px',
            padding: '20px',
            maxWidth: '90vw',
            maxHeight: '90vh',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <h3 style={{ margin: 0, color: branding.primaryColor, fontSize: '1rem' }}>2D Map View</h3>
              <button onClick={() => setShowMap2D(false)}
                style={{ background: 'none', border: 'none', color: '#667788', cursor: 'pointer', fontSize: '1.2rem' }}>✕</button>
            </div>
            <Map2D entities={mapEntities} width={Math.min(900, typeof window !== 'undefined' ? window.innerWidth * 0.85 : 800)} height={Math.min(550, typeof window !== 'undefined' ? window.innerHeight * 0.75 : 500)} />
          </div>
        </div>
      )}
    </div>
  );
}
