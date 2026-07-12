'use client';

import type { CamEntity, FeedStatus } from '@/lib/types';

interface Place {
  name: string;
  lat: number;
  lng: number;
}

const PLACES: Place[] = [
  { name: 'Kampala', lat: 0.3136, lng: 32.5811 },
  { name: 'Nairobi', lat: -1.2921, lng: 36.8219 },
  { name: 'Kigali', lat: -1.9441, lng: 30.0619 },
  { name: 'Dar es Salaam', lat: -6.7924, lng: 39.2083 },
  { name: 'Juba', lat: 4.8594, lng: 31.5713 },
  { name: 'Addis Ababa', lat: 9.0320, lng: 38.7469 },
  { name: 'Washington DC', lat: 38.9072, lng: -77.0369 },
  { name: 'London', lat: 51.5074, lng: -0.1278 },
  { name: 'Dubai', lat: 25.2, lng: 55.27 },
];

export interface LayerToggles {
  flights: boolean;
  military: boolean;
  quakes: boolean;
  satellites: boolean;
  cctv: boolean;
  ships: boolean;
  imported: boolean;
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
  cctv: 'Traffic CCTV',
  ships: 'Ship traffic — AIS (aisstream.io)',
  imported: 'Imported data (CSV/GPX)',
};

const STATUS_LABELS: Record<string, string> = {
  flights: 'OpenSky Network',
  military: 'ADSB.lol military feed',
  quakes: 'USGS Earthquake Hazards',
  satellites: 'CelesTrak + SGP4',
  cctv: 'Open Data (CCTV)',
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
    <div style={{
      height: '100%',
      overflow: 'auto',
      background: '#0a1628',
      borderRight: '1px solid rgba(255,255,255,0.05)',
      padding: '16px 16px',
      fontSize: '12px',
    }}>
      <Section title="Sensor layers">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {(Object.keys(LAYER_LABELS) as (keyof LayerToggles)[]).map((key) => (
            <label
              key={key}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: '12px',
                cursor: 'pointer',
                color: '#cbd5e1',
                fontSize: '11px',
              }}
            >
              <span>{LAYER_LABELS[key]}</span>
              <input
                type="checkbox"
                checked={layers[key]}
                onChange={() => onToggle(key)}
                style={{ accentColor: '#00d4ff', height: '14px', width: '14px' }}
              />
            </label>
          ))}
        </div>
      </Section>

      <Section title="Quick jump">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {PLACES.map((p) => (
            <button
              key={p.name}
              onClick={() => onGoto(p.lat, p.lng)}
              style={{
                padding: '4px 10px',
                fontSize: '10.5px',
                letterSpacing: '0.05em',
                borderRadius: '4px',
                border: '1px solid rgba(255,255,255,0.1)',
                background: 'rgba(255,255,255,0.03)',
                color: '#cbd5e1',
                cursor: 'pointer',
              }}
            >
              {p.name.toUpperCase()}
            </button>
          ))}
          <button
            onClick={onReset}
            style={{
              padding: '4px 10px',
              fontSize: '10.5px',
              letterSpacing: '0.05em',
              borderRadius: '4px',
              border: '1px solid rgba(255,255,255,0.1)',
              background: 'rgba(255,255,255,0.03)',
              color: '#cbd5e1',
              cursor: 'pointer',
            }}
          >
            RESET
          </button>
        </div>
      </Section>

      <Section title="CCTV feeds (click to view)">
        <div style={{ maxHeight: '150px', overflow: 'auto', display: 'flex', flexDirection: 'column', gap: '4px' }}>
          {cams.length === 0 && <p style={{ color: '#667788', fontSize: '11px', fontStyle: 'italic' }}>Loading camera roster…</p>}
          {cams.slice(0, 60).map((cam) => (
            <button
              key={cam.camId}
              onClick={() => onSelectCam(cam)}
              style={{
                display: 'block',
                width: '100%',
                textAlign: 'left',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
                whiteSpace: 'nowrap',
                padding: '4px 8px',
                borderRadius: '4px',
                borderLeft: '2px solid rgba(0,212,255,0.3)',
                background: 'rgba(255,255,255,0.02)',
                color: '#cbd5e1',
                cursor: 'pointer',
                fontSize: '11px',
                border: 'none',
              }}
            >
              {cam.label}
            </button>
          ))}
        </div>
      </Section>

      <Section title="AIS live ships">
        <p style={{ color: '#667788', fontSize: '11px', marginBottom: '8px' }}>
          Free key from{' '}
          <a href="https://aisstream.io" target="_blank" rel="noreferrer" style={{ color: '#00d4ff', textDecoration: 'underline' }}>
            aisstream.io
          </a>
        </p>
        <input
          value={aisKey}
          onChange={(e) => onAisKeyChange(e.target.value)}
          placeholder="AIS stream API key"
          style={{
            width: '100%',
            marginBottom: '8px',
            background: 'rgba(0,0,0,0.3)',
            border: '1px solid rgba(255,255,255,0.1)',
            borderRadius: '4px',
            padding: '4px 8px',
            fontSize: '11px',
            color: '#e2e8f0',
            outline: 'none',
            boxSizing: 'border-box',
          }}
        />
        <button
          onClick={onConnectAis}
          disabled={aisConnecting || !aisKey.trim()}
          style={{
            width: '100%',
            padding: '6px',
            borderRadius: '4px',
            background: 'rgba(0,212,255,0.1)',
            border: '1px solid rgba(0,212,255,0.4)',
            color: '#00d4ff',
            fontSize: '11px',
            cursor: aisConnecting || !aisKey.trim() ? 'not-allowed' : 'pointer',
            opacity: aisConnecting || !aisKey.trim() ? 0.4 : 1,
          }}
        >
          {aisConnecting ? 'CONNECTING…' : 'CONNECT AIS STREAM'}
        </button>
      </Section>

      <Section title="Feed status">
        <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {Object.entries(STATUS_LABELS).map(([key, label]) => {
            const s = status[key];
            return (
              <div key={key} style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontSize: '10.5px',
                borderBottom: '1px solid rgba(255,255,255,0.05)',
                paddingBottom: '6px',
              }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#cbd5e1' }}>
                  <span style={{
                    height: '6px',
                    width: '6px',
                    borderRadius: '50%',
                    background: s?.ok ? '#44ff88' : '#475569',
                    boxShadow: s?.ok ? '0 0 6px #44ff88' : 'none',
                    display: 'inline-block',
                  }} />
                  {label}
                </span>
                <span style={{ color: '#667788' }}>{s?.label ?? 'CONNECTING'}</span>
              </div>
            );
          })}
        </div>
      </Section>

      <Section title="Legend">
        <p style={{ color: '#667788', fontSize: '10.5px', lineHeight: 1.6 }}>
          Cyan = civil aircraft · Amber = military · Red/orange = seismic (sized by magnitude) · Mint = satellites (real SGP4) · Sky blue = CCTV · Teal = AIS ships · Purple = imported data
        </p>
      </Section>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div style={{ marginBottom: '20px' }}>
      <h2 style={{
        fontSize: '10.5px',
        letterSpacing: '0.18em',
        fontWeight: 600,
        color: '#94a3b8',
        textTransform: 'uppercase',
        borderBottom: '1px solid rgba(255,255,255,0.1)',
        paddingBottom: '8px',
        marginBottom: '12px',
      }}>
        {title}
      </h2>
      {children}
    </div>
  );
}
