'use client';

import type { CamEntity, FeedStatus } from '@/lib/types';

interface Place {
  name: string;
  lat: number;
  lng: number;
}

const PLACES: Place[] = [
  { name: 'Austin', lat: 30.2672, lng: -97.7431 },
  { name: 'Washington DC', lat: 38.9072, lng: -77.0369 },
  { name: 'London', lat: 51.5074, lng: -0.1278 },
  { name: 'Tokyo', lat: 35.6762, lng: 139.6503 },
  { name: 'Dubai', lat: 25.2, lng: 55.27 },
];

export interface LayerToggles {
  flights: boolean;
  military: boolean;
  quakes: boolean;
  satellites: boolean;
  cctv: boolean;
  ships: boolean;
}

interface LeftPanelProps {
  layers: LayerToggles;
  onToggle: (key: keyof LayerToggles) => void;
  onGoto: (lat: number, lng: number) => void;
  onReset: () => void;
  cams: CamEntity[];
  onSelectCam: (cam: CamEntity) => void;
  status: Record<string, FeedStatus>;
  aisKey: string;
  onAisKeyChange: (v: string) => void;
  onConnectAis: () => void;
  aisConnecting: boolean;
}

const LAYER_LABELS: Record<keyof LayerToggles, string> = {
  flights: 'Civil air traffic (OpenSky)',
  military: 'Military aircraft (ADSB.lol)',
  quakes: 'Seismic events (USGS)',
  satellites: 'Satellites — real SGP4 (CelesTrak)',
  cctv: 'Austin traffic CCTV',
  ships: 'Ship traffic — AIS (aisstream.io)',
};

const STATUS_LABELS: Record<string, string> = {
  flights: 'OpenSky Network',
  military: 'ADSB.lol military feed',
  quakes: 'USGS Earthquake Hazards',
  satellites: 'CelesTrak + SGP4',
  cctv: 'Austin Open Data (CCTV)',
  ships: 'AIS (aisstream.io)',
};

export default function LeftPanel({
  layers,
  onToggle,
  onGoto,
  onReset,
  cams,
  onSelectCam,
  status,
  aisKey,
  onAisKeyChange,
  onConnectAis,
  aisConnecting,
}: LeftPanelProps) {
  return (
    <div className="h-full overflow-y-auto scrollbar-thin panel-surface border-r border-white/5 px-4 py-5 text-[12px]">
      <Section title="Sensor layers">
        <div className="space-y-2">
          {(Object.keys(LAYER_LABELS) as (keyof LayerToggles)[]).map((key) => (
            <label
              key={key}
              className="flex items-center justify-between gap-3 cursor-pointer text-slate-300 hover:text-slate-100 transition-colors"
            >
              <span>{LAYER_LABELS[key]}</span>
              <input
                type="checkbox"
                checked={layers[key]}
                onChange={() => onToggle(key)}
                className="accent-accent-cyan h-3.5 w-3.5"
              />
            </label>
          ))}
        </div>
      </Section>

      <Section title="Quick jump">
        <div className="flex flex-wrap gap-2">
          {PLACES.map((p) => (
            <button
              key={p.name}
              onClick={() => onGoto(p.lat, p.lng)}
              className="px-2.5 py-1.5 text-[10.5px] tracking-wide rounded border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] hover:border-accent-cyan/40 transition-colors"
            >
              {p.name.toUpperCase()}
            </button>
          ))}
          <button
            onClick={onReset}
            className="px-2.5 py-1.5 text-[10.5px] tracking-wide rounded border border-white/10 bg-white/[0.03] hover:bg-white/[0.08] transition-colors"
          >
            RESET
          </button>
        </div>
      </Section>

      <Section title="CCTV feeds (click to view)">
        <div className="max-h-[190px] overflow-y-auto scrollbar-thin space-y-1">
          {cams.length === 0 && <p className="text-muted text-[11px] italic">Loading camera roster…</p>}
          {cams.slice(0, 60).map((cam) => (
            <button
              key={cam.camId}
              onClick={() => onSelectCam(cam)}
              className="block w-full text-left truncate px-2 py-1.5 rounded border-l-2 border-accent-cyan/30 bg-white/[0.02] hover:bg-white/[0.07] hover:border-accent-cyan transition-colors text-[11px]"
            >
              {cam.label}
            </button>
          ))}
        </div>
      </Section>

      <Section title="AIS live ships">
        <p className="text-muted text-[11px] mb-2">
          Free key from{' '}
          <a href="https://aisstream.io" target="_blank" rel="noreferrer" className="text-accent-cyan underline">
            aisstream.io
          </a>
          . Kept in memory only — never sent anywhere but the socket.
        </p>
        <input
          value={aisKey}
          onChange={(e) => onAisKeyChange(e.target.value)}
          placeholder="AIS stream API key"
          className="w-full mb-2 bg-black/30 border border-white/10 rounded px-2 py-1.5 text-[11px] focus:outline-none focus:border-accent-cyan/60"
        />
        <button
          onClick={onConnectAis}
          disabled={aisConnecting || !aisKey.trim()}
          className="w-full py-1.5 rounded bg-accent-cyan/10 border border-accent-cyan/40 text-accent-cyan text-[11px] tracking-wide hover:bg-accent-cyan/20 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
        >
          {aisConnecting ? 'CONNECTING…' : 'CONNECT AIS STREAM'}
        </button>
      </Section>

      <Section title="Feed status">
        <div className="space-y-1.5">
          {Object.entries(STATUS_LABELS).map(([key, label]) => {
            const s = status[key];
            return (
              <div key={key} className="flex items-center justify-between text-[10.5px] border-b border-white/5 pb-1.5">
                <span className="flex items-center gap-2 text-slate-300">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${s?.ok ? 'bg-accent-green shadow-[0_0_6px_theme(colors.accent.green)]' : 'bg-slate-600'}`}
                  />
                  {label}
                </span>
                <span className="text-muted">{s?.label ?? 'CONNECTING'}</span>
              </div>
            );
          })}
        </div>
      </Section>

      <Section title="Legend">
        <p className="text-muted text-[10.5px] leading-relaxed">
          Cyan = civil aircraft · Amber = military · Red/orange = seismic (sized by magnitude) · Mint = satellites (real
          SGP4) · Sky blue = CCTV · Teal = AIS ships. All feeds are public open data — unclassified demo, not a real
          intelligence system.
        </p>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-6">
      <h2 className="text-[10.5px] tracking-[0.18em] font-semibold text-slate-400 uppercase border-b border-white/10 pb-2 mb-3">
        {title}
      </h2>
      {children}
    </div>
  );
}
