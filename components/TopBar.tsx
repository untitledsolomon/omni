'use client';

import { useEffect, useState } from 'react';
import { getBranding } from '@/lib/branding';

interface Stat {
  label: string;
  value: number | string;
  accent?: string;
}

interface Props {
  stats: Stat[];
  onOpenGeofences?: () => void;
  onOpenImport?: () => void;
  onOpenSettings?: () => void;
  onOpenMap2D?: () => void;
}

export default function TopBar({ stats, onOpenGeofences, onOpenImport, onOpenSettings, onOpenMap2D }: Props) {
  const [time, setTime] = useState('--:--:--');
  const branding = getBranding();

  useEffect(() => {
    const tick = () => setTime(new Date().toISOString().substring(11, 19));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, []);

  const btnStyle: React.CSSProperties = {
    background: 'transparent',
    border: '1px solid #1a2a4a',
    color: '#8899aa',
    borderRadius: '6px',
    padding: '4px 10px',
    cursor: 'pointer',
    fontSize: '0.75rem',
    fontWeight: 500,
    transition: 'all 0.15s',
  };

  return (
    <header style={{
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: '16px',
      padding: '10px 20px',
      background: '#0a1628',
      borderBottom: '1px solid rgba(255,255,255,0.05)',
      zIndex: 30,
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
        <div style={{
          height: '28px',
          width: '28px',
          borderRadius: '50%',
          border: `2px solid ${branding.primaryColor}99`,
          position: 'relative',
          flexShrink: 0,
        }}>
          <div style={{
            position: 'absolute',
            inset: '3px',
            borderRadius: '50%',
            border: `1px solid ${branding.primaryColor}66`,
          }} />
        </div>
        <div>
          <h1 style={{
            fontSize: '15px',
            letterSpacing: '0.25em',
            fontWeight: 600,
            color: '#e2e8f0',
            lineHeight: 1,
            margin: 0,
          }}>
            {branding.appName}
          </h1>
          <p style={{
            fontSize: '10px',
            letterSpacing: '0.15em',
            color: '#667788',
            margin: '2px 0 0',
            lineHeight: 1,
          }}>
            GEOSPATIAL INTELLIGENCE
          </p>
        </div>
      </div>

      {/* Action buttons */}
      <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
        {onOpenMap2D && <button onClick={onOpenMap2D} style={btnStyle} title="2D Map View">🗺 Map</button>}
        {onOpenGeofences && <button onClick={onOpenGeofences} style={btnStyle} title="Geofence Zones">📍 Zones</button>}
        {onOpenImport && <button onClick={onOpenImport} style={btnStyle} title="Import Data">📁 Import</button>}
        {onOpenSettings && <button onClick={onOpenSettings} style={btnStyle} title="Settings">⚙ Settings</button>}
        <a href="/dashboard" style={{
          ...btnStyle,
          color: branding.primaryColor,
          borderColor: `${branding.primaryColor}44`,
          textDecoration: 'none',
        }}>📊 Dashboard</a>
      </div>

      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '24px',
        fontSize: '11px',
        fontFamily: 'monospace',
      }}>
        {stats.map((s) => (
          <div key={s.label} style={{ textAlign: 'right', lineHeight: 1.2 }}>
            <div style={{
              fontSize: '15px',
              fontWeight: 600,
              color: s.accent || '#f0a83c',
            }}>
              {s.value}
            </div>
            <div style={{
              fontSize: '9px',
              letterSpacing: '0.1em',
              color: '#667788',
            }}>
              {s.label}
            </div>
          </div>
        ))}
        <div style={{
          textAlign: 'right',
          lineHeight: 1.2,
          borderLeft: '1px solid rgba(255,255,255,0.1)',
          paddingLeft: '24px',
        }}>
          <div style={{ fontSize: '15px', fontWeight: 600, color: '#e2e8f0' }}>{time}</div>
          <div style={{ fontSize: '9px', letterSpacing: '0.1em', color: '#667788' }}>UTC</div>
        </div>
      </div>
    </header>
  );
}
