'use client';

import { useCallback, useMemo, useRef, useState } from 'react';
import Globe, { GlobeHandle } from '@/components/Globe';
import TopBar from '@/components/TopBar';
import LeftPanel, { LayerToggles } from '@/components/LeftPanel';
import EventLog from '@/components/EventLog';
import DetailDrawer from '@/components/DetailDrawer';
import Ticker from '@/components/Ticker';
import { useInterval } from '@/lib/useInterval';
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

  const [layers, setLayers] = useState<LayerToggles>({
    flights: true,
    military: true,
    quakes: true,
    satellites: true,
    cctv: true,
    ships: true,
  });

  const [flights, setFlights] = useState<AircraftEntity[]>([]);
  const [military, setMilitary] = useState<AircraftEntity[]>([]);
  const [quakes, setQuakes] = useState<QuakeEntity[]>([]);
  const [satellites, setSatellites] = useState<SatEntity[]>([]);
  const [cams, setCams] = useState<CamEntity[]>([]);
  const [ships, setShips] = useState<Map<number, ShipEntity>>(new Map());

  const [status, setStatus] = useState<Record<string, FeedStatus>>({});
  const [log, setLog] = useState<LogEntry[]>([]);
  const [selected, setSelected] = useState<AnyEntity | null>(null);

  const [aisKey, setAisKey] = useState('');
  const [aisConnecting, setAisConnecting] = useState(false);
  const aisSocketRef = useRef<WebSocket | null>(null);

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
      const arr: AircraftEntity[] = data.states.map(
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
      const arr: AircraftEntity[] = data.aircraft.map(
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
      const arr: QuakeEntity[] = data.quakes.map((q: { lat: number; lon: number; mag: number; place: string; time: string }, i: number) => ({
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
      const arr: SatEntity[] = data.satellites.map((s: { name: string; noradId: string; lat: number; lon: number; altKm: number }) => ({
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
      const arr: CamEntity[] = data.cams.map((c: { camId: string; name: string; status: string; lat: number; lon: number }) => ({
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

  useInterval(loadFlights, 5 * 60_000);
  useInterval(loadMilitary, 20_000);
  useInterval(loadQuakes, 60_000);
  useInterval(loadSatellites, 5_000);
  useInterval(loadCams, 90_000);

  // Kick everything off once on mount.
  const initedRef = useRef(false);
  if (!initedRef.current && typeof window !== 'undefined') {
    initedRef.current = true;
    loadFlights();
    loadMilitary();
    loadQuakes();
    loadSatellites();
    loadCams();
  }

  // ---------- AIS websocket (client-side; aisstream.io is a public browser socket) ----------
  const connectAis = useCallback(() => {
    if (!aisKey.trim()) return;
    setAisConnecting(true);
    try {
      aisSocketRef.current?.close();
    } catch {
      /* noop */
    }
    const ws = new WebSocket('wss://stream.aisstream.io/v0/stream');
    aisSocketRef.current = ws;

    ws.onopen = () => {
      ws.send(
        JSON.stringify({
          APIKey: aisKey.trim(),
          BoundingBoxes: [[[-90, -180], [90, 180]]],
          FilterMessageTypes: ['PositionReport'],
        }),
      );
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
      } catch {
        /* ignore malformed frame */
      }
    };

    ws.onerror = () => {
      setFeedStatus('ships', false, 'ERROR');
      setAisConnecting(false);
      pushLog('AIS', 'Socket error', true);
    };
    ws.onclose = () => {
      setFeedStatus('ships', false, 'DISCONNECTED');
      setAisConnecting(false);
    };
  }, [aisKey, pushLog, setFeedStatus]);

  // ---------- Compose points for the globe ----------
  const points: AnyEntity[] = useMemo(() => {
    const arr: AnyEntity[] = [];
    if (layers.flights) arr.push(...flights);
    if (layers.military) arr.push(...military);
    if (layers.quakes) arr.push(...quakes);
    if (layers.satellites) arr.push(...satellites);
    if (layers.cctv) arr.push(...cams);
    if (layers.ships) arr.push(...Array.from(ships.values()));
    return arr;
  }, [layers, flights, military, quakes, satellites, cams, ships]);

  const stats = [
    { label: 'CIVIL', value: flights.length },
    { label: 'MIL', value: military.length },
    { label: 'SEISMIC', value: quakes.length },
    { label: 'ORBITAL', value: satellites.length },
    { label: 'CCTV', value: cams.length },
    { label: 'AIS', value: ships.size },
  ];

  const tickerItems = [
    `CIVIL: ${flights.length}`,
    `MIL: ${military.length}`,
    `SEISMIC: ${quakes.length}`,
    `ORBITAL: ${satellites.length}`,
    `CCTV: ${cams.length}`,
    `AIS: ${ships.size}`,
    'SOURCES: OPENSKY · ADSB.LOL · USGS · CELESTRAK · DATA.AUSTINTEXAS.GOV · AISSTREAM.IO',
    'STATUS: OPEN-DATA DEMO — NOT A REAL SURVEILLANCE SYSTEM',
  ];

  return (
    <div className="flex flex-col h-screen w-screen">
      <TopBar stats={stats} />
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
            OMNI v1.0
          </div>
        </div>

        <EventLog entries={log} />
      </div>
      <Ticker items={tickerItems} />
    </div>
  );
}
