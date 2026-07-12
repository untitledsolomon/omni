'use client';

import { useState, useEffect } from 'react';
import {
  Geofence, GeofenceAlert,
  getGeofences, saveGeofence, deleteGeofence,
  getAlerts, acknowledgeAlert, clearAlerts,
} from '@/lib/geofence';
import { getBranding } from '@/lib/branding';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onGeofenceChange: () => void;
}

export default function GeofenceDrawer({ isOpen, onClose, onGeofenceChange }: Props) {
  const branding = getBranding();
  const [geofences, setGeofences] = useState<Geofence[]>([]);
  const [alerts, setAlerts] = useState<GeofenceAlert[]>([]);
  const [editing, setEditing] = useState<Geofence | null>(null);
  const [showForm, setShowForm] = useState(false);

  const refresh = () => {
    setGeofences(getGeofences());
    setAlerts(getAlerts());
  };

  useEffect(() => {
    if (isOpen) refresh();
  }, [isOpen]);

  const handleSave = (gf: Geofence) => {
    saveGeofence(gf);
    setEditing(null);
    setShowForm(false);
    refresh();
    onGeofenceChange();
  };

  const handleDelete = (id: string) => {
    deleteGeofence(id);
    refresh();
    onGeofenceChange();
  };

  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed',
      right: 0,
      top: 0,
      width: '400px',
      height: '100vh',
      background: '#0d1f3c',
      borderLeft: `1px solid ${branding.primaryColor}33`,
      zIndex: 1000,
      display: 'flex',
      flexDirection: 'column',
      boxShadow: '-5px 0 30px rgba(0,0,0,0.5)',
    }}>
      {/* Header */}
      <div style={{
        padding: '16px 20px',
        borderBottom: '1px solid #1a2a4a',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <h2 style={{ margin: 0, fontSize: '1.1rem', color: branding.primaryColor }}>
          Geofences
        </h2>
        <button onClick={onClose} style={closeBtnStyle}>✕</button>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', borderBottom: '1px solid #1a2a4a' }}>
        <button onClick={() => setShowForm(false)}
          style={{
            ...tabStyle,
            borderBottom: !showForm ? `2px solid ${branding.primaryColor}` : '2px solid transparent',
            color: !showForm ? branding.primaryColor : '#667788',
          }}>
          Zones ({geofences.length})
        </button>
        <button onClick={() => setShowForm(true)}
          style={{
            ...tabStyle,
            borderBottom: showForm ? `2px solid ${branding.primaryColor}` : '2px solid transparent',
            color: showForm ? branding.primaryColor : '#667788',
          }}>
          + New Zone
        </button>
        <button onClick={() => setShowForm(false)}
          style={{
            ...tabStyle,
            color: '#667788',
          }}>
          Alerts ({alerts.filter(a => !a.acknowledged).length})
        </button>
      </div>

      <div style={{ flex: 1, overflow: 'auto', padding: '15px' }}>
        {showForm ? (
          <GeofenceForm
            initial={editing}
            onSave={handleSave}
            onCancel={() => { setEditing(null); setShowForm(false); }}
          />
        ) : (
          <>
            {/* Alerts section */}
            {alerts.filter(a => !a.acknowledged).length > 0 && (
              <div style={{ marginBottom: '20px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
                  <h3 style={{ margin: 0, fontSize: '0.85rem', color: '#ff4444' }}>
                    Active Alerts ({alerts.filter(a => !a.acknowledged).length})
                  </h3>
                  <button onClick={() => { clearAlerts(); refresh(); }}
                    style={{ background: 'none', border: 'none', color: '#667788', cursor: 'pointer', fontSize: '0.75rem' }}>
                    Clear all
                  </button>
                </div>
                {alerts.filter(a => !a.acknowledged).slice(0, 10).map(alert => (
                  <div key={alert.id} style={{
                    background: '#1a2a4a',
                    borderRadius: '6px',
                    padding: '8px 12px',
                    marginBottom: '6px',
                    fontSize: '0.8rem',
                  }}>
                    <div style={{ fontWeight: 600 }}>{alert.entityLabel} <span style={{ color: branding.primaryColor }}>{alert.type}</span></div>
                    <div style={{ color: '#8899aa', fontSize: '0.75rem' }}>{alert.geofenceName}</div>
                    <button onClick={() => { acknowledgeAlert(alert.id); refresh(); }}
                      style={{ background: 'none', border: 'none', color: branding.primaryColor, cursor: 'pointer', fontSize: '0.75rem', padding: '2px 0' }}>
                      Acknowledge
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Geofence list */}
            {geofences.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '40px 20px', color: '#556677' }}>
                <div style={{ fontSize: '2rem', marginBottom: '10px' }}>📍</div>
                <div style={{ fontSize: '0.9rem' }}>No geofences yet</div>
                <div style={{ fontSize: '0.8rem', marginTop: '5px' }}>Create one to start monitoring</div>
              </div>
            ) : (
              geofences.map(gf => (
                <div key={gf.id} style={{
                  background: '#0a1628',
                  border: `1px solid ${gf.color}33`,
                  borderRadius: '8px',
                  padding: '12px',
                  marginBottom: '8px',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div>
                      <span style={{ color: gf.color, fontWeight: 600, fontSize: '0.9rem' }}>{gf.name}</span>
                      <span style={{ fontSize: '0.75rem', color: '#667788', marginLeft: '8px' }}>{gf.type}</span>
                    </div>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <button onClick={() => handleDelete(gf.id)}
                        style={{ background: 'none', border: 'none', color: '#ff4444', cursor: 'pointer', fontSize: '0.8rem' }}>
                        ✕
                      </button>
                    </div>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#8899aa', marginTop: '4px' }}>
                    {gf.center ? `${gf.center.lat.toFixed(2)}, ${gf.center.lng.toFixed(2)}` : ''}
                    {gf.radius ? ` | ${gf.radius}km radius` : ''}
                  </div>
                  <div style={{ display: 'flex', gap: '10px', marginTop: '6px', fontSize: '0.7rem', color: '#667788' }}>
                    <span>Enter: {gf.alertOnEnter ? '✓' : '✗'}</span>
                    <span>Exit: {gf.alertOnExit ? '✓' : '✗'}</span>
                    <span>Dwell: {gf.alertOnDwell ? '✓' : '✗'}</span>
                  </div>
                </div>
              ))
            )}
          </>
        )}
      </div>
    </div>
  );
}

function GeofenceForm({ initial, onSave, onCancel }: {
  initial: Geofence | null;
  onSave: (gf: Geofence) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(initial?.name || '');
  const [type, setType] = useState<'circle' | 'polygon' | 'rectangle'>(initial?.type || 'circle');
  const [lat, setLat] = useState(initial?.center?.lat?.toString() || '0.31');
  const [lng, setLng] = useState(initial?.center?.lng?.toString() || '32.58');
  const [radius, setRadius] = useState(initial?.radius?.toString() || '50');
  const [color, setColor] = useState(initial?.color || '#00d4ff');
  const [alertOnEnter, setAlertOnEnter] = useState(initial?.alertOnEnter ?? true);
  const [alertOnExit, setAlertOnExit] = useState(initial?.alertOnExit ?? false);
  const [alertOnDwell, setAlertOnDwell] = useState(initial?.alertOnDwell ?? false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      id: initial?.id || `gf-${Date.now()}`,
      name: name.trim(),
      type,
      center: { lat: parseFloat(lat), lng: parseFloat(lng) },
      radius: type === 'circle' ? parseFloat(radius) : undefined,
      color,
      enabled: true,
      createdAt: initial?.createdAt || Date.now(),
      alertOnEnter,
      alertOnExit,
      alertOnDwell,
      dwellMinutes: alertOnDwell ? 10 : undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div>
          <label style={labelStyle}>Name</label>
          <input value={name} onChange={e => setName(e.target.value)}
            style={inputStyle} placeholder="e.g. Kampala Center" required />
        </div>
        <div>
          <label style={labelStyle}>Type</label>
          <select value={type} onChange={e => setType(e.target.value as any)}
            style={inputStyle}>
            <option value="circle">Circle</option>
            <option value="polygon">Polygon</option>
            <option value="rectangle">Rectangle</option>
          </select>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div>
            <label style={labelStyle}>Latitude</label>
            <input value={lat} onChange={e => setLat(e.target.value)}
              style={inputStyle} type="number" step="0.01" />
          </div>
          <div>
            <label style={labelStyle}>Longitude</label>
            <input value={lng} onChange={e => setLng(e.target.value)}
              style={inputStyle} type="number" step="0.01" />
          </div>
        </div>
        {type === 'circle' && (
          <div>
            <label style={labelStyle}>Radius (km)</label>
            <input value={radius} onChange={e => setRadius(e.target.value)}
              style={inputStyle} type="number" min="1" />
          </div>
        )}
        <div>
          <label style={labelStyle}>Color</label>
          <input value={color} onChange={e => setColor(e.target.value)}
            style={{ ...inputStyle, padding: '4px' }} type="color" />
        </div>
        <div>
          <label style={labelStyle}>Alerts</label>
          <div style={{ display: 'flex', gap: '15px', marginTop: '5px' }}>
            <label style={{ fontSize: '0.8rem', color: '#8899aa', display: 'flex', alignItems: 'center', gap: '5px' }}>
              <input type="checkbox" checked={alertOnEnter} onChange={e => setAlertOnEnter(e.target.checked)} />
              On Enter
            </label>
            <label style={{ fontSize: '0.8rem', color: '#8899aa', display: 'flex', alignItems: 'center', gap: '5px' }}>
              <input type="checkbox" checked={alertOnExit} onChange={e => setAlertOnExit(e.target.checked)} />
              On Exit
            </label>
            <label style={{ fontSize: '0.8rem', color: '#8899aa', display: 'flex', alignItems: 'center', gap: '5px' }}>
              <input type="checkbox" checked={alertOnDwell} onChange={e => setAlertOnDwell(e.target.checked)} />
              On Dwell
            </label>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '10px', marginTop: '10px' }}>
          <button type="submit" style={{
            flex: 1,
            background: '#00d4ff',
            color: '#0a1628',
            border: 'none',
            borderRadius: '6px',
            padding: '10px',
            fontWeight: 600,
            cursor: 'pointer',
          }}>
            {initial ? 'Update' : 'Create'} Geofence
          </button>
          <button type="button" onClick={onCancel} style={{
            background: 'transparent',
            border: '1px solid #334455',
            color: '#8899aa',
            borderRadius: '6px',
            padding: '10px 16px',
            cursor: 'pointer',
          }}>
            Cancel
          </button>
        </div>
      </div>
    </form>
  );
}

const tabStyle: React.CSSProperties = {
  flex: 1,
  padding: '10px',
  background: 'transparent',
  border: 'none',
  cursor: 'pointer',
  fontSize: '0.8rem',
  fontWeight: 500,
};

const closeBtnStyle: React.CSSProperties = {
  background: 'none',
  border: 'none',
  color: '#667788',
  cursor: 'pointer',
  fontSize: '1.2rem',
};

const labelStyle: React.CSSProperties = {
  display: 'block',
  fontSize: '0.75rem',
  color: '#8899aa',
  marginBottom: '4px',
  textTransform: 'uppercase',
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  background: '#0a1628',
  border: '1px solid #1a2a4a',
  borderRadius: '6px',
  padding: '8px 10px',
  color: '#e0e8f0',
  fontSize: '0.85rem',
  outline: 'none',
  boxSizing: 'border-box',
};
