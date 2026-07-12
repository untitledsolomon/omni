'use client';

import { useState } from 'react';
import { BrandingConfig, getBranding, setBranding, resetBranding } from '@/lib/branding';
import { exportBackup, importBackup, clearAllStorage, getStorageSize } from '@/lib/storage';

interface Props {
  isOpen: boolean;
  onClose: () => void;
}

export default function SettingsPanel({ isOpen, onClose }: Props) {
  const branding = getBranding();
  const [config, setConfig] = useState<BrandingConfig>(branding);
  const [storageInfo, setStorageInfo] = useState(getStorageSize());
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  if (!isOpen) return null;

  const handleSave = () => {
    const updated = setBranding(config);
    setConfig(updated);
    showMessage('success', 'Branding updated. Refresh to see changes.');
  };

  const handleReset = () => {
    const defaults = resetBranding();
    setConfig(defaults);
    showMessage('success', 'Branding reset to defaults.');
  };

  const handleExport = () => {
    const backup = exportBackup();
    const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `omni-backup-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showMessage('success', 'Backup exported.');
  };

  const handleImport = () => {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json';
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      try {
        const text = await file.text();
        const backup = JSON.parse(text);
        const result = importBackup(backup);
        showMessage(result.success ? 'success' : 'error', result.message);
        setStorageInfo(getStorageSize());
      } catch {
        showMessage('error', 'Invalid backup file');
      }
    };
    input.click();
  };

  const handleClearAll = () => {
    if (confirm('Clear all OMNI data? This cannot be undone.')) {
      const result = clearAllStorage();
      showMessage('success', result.message);
      setStorageInfo(getStorageSize());
    }
  };

  const showMessage = (type: 'success' | 'error', text: string) => {
    setMessage({ type, text });
    setTimeout(() => setMessage(null), 3000);
  };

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
      <div style={{
        padding: '16px 20px',
        borderBottom: '1px solid #1a2a4a',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
      }}>
        <h2 style={{ margin: 0, fontSize: '1.1rem', color: branding.primaryColor }}>
          Settings
        </h2>
        <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#667788', cursor: 'pointer', fontSize: '1.2rem' }}>✕</button>
      </div>

      {message && (
        <div style={{
          padding: '10px 15px',
          background: message.type === 'success' ? '#44ff8822' : '#ff444422',
          color: message.type === 'success' ? '#44ff88' : '#ff4444',
          fontSize: '0.85rem',
          borderBottom: `1px solid ${message.type === 'success' ? '#44ff8844' : '#ff444444'}`,
        }}>
          {message.text}
        </div>
      )}

      <div style={{ flex: 1, overflow: 'auto', padding: '15px' }}>
        {/* Branding */}
        <section style={{ marginBottom: '25px' }}>
          <h3 style={{ margin: '0 0 12px', fontSize: '0.9rem', color: branding.primaryColor }}>Branding</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <div>
              <label style={labelStyle}>App Name</label>
              <input value={config.appName} onChange={e => setConfig({ ...config, appName: e.target.value })}
                style={inputStyle} />
            </div>
            <div>
              <label style={labelStyle}>Primary Color</label>
              <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                <input value={config.primaryColor} onChange={e => setConfig({ ...config, primaryColor: e.target.value })}
                  style={{ ...inputStyle, flex: 1 }} />
                <input type="color" value={config.primaryColor}
                  onChange={e => setConfig({ ...config, primaryColor: e.target.value })}
                  style={{ width: '40px', height: '36px', border: 'none', borderRadius: '6px', cursor: 'pointer' }} />
              </div>
            </div>
            <div>
              <label style={labelStyle}>Footer Text</label>
              <input value={config.footerText} onChange={e => setConfig({ ...config, footerText: e.target.value })}
                style={inputStyle} />
            </div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button onClick={handleSave} style={{
                flex: 1,
                background: branding.primaryColor,
                color: '#0a1628',
                border: 'none',
                borderRadius: '6px',
                padding: '10px',
                fontWeight: 600,
                cursor: 'pointer',
              }}>
                Save Branding
              </button>
              <button onClick={handleReset} style={{
                background: 'transparent',
                border: '1px solid #334455',
                color: '#8899aa',
                borderRadius: '6px',
                padding: '10px 16px',
                cursor: 'pointer',
              }}>
                Reset
              </button>
            </div>
          </div>
        </section>

        {/* Storage */}
        <section style={{ marginBottom: '25px' }}>
          <h3 style={{ margin: '0 0 12px', fontSize: '0.9rem', color: branding.primaryColor }}>Storage</h3>
          <div style={{
            background: '#0a1628',
            borderRadius: '8px',
            padding: '12px',
            marginBottom: '10px',
            fontSize: '0.85rem',
          }}>
            <div style={{ color: '#8899aa' }}>Items: <span style={{ color: '#e0e8f0' }}>{storageInfo.items}</span></div>
            <div style={{ color: '#8899aa' }}>Size: <span style={{ color: '#e0e8f0' }}>{(storageInfo.total / 1024).toFixed(1)} KB</span></div>
          </div>
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button onClick={handleExport} style={btnStyle}>Export Backup</button>
            <button onClick={handleImport} style={btnStyle}>Import Backup</button>
            <button onClick={handleClearAll} style={{ ...btnStyle, borderColor: '#ff444444', color: '#ff4444' }}>Clear All Data</button>
          </div>
        </section>

        {/* About */}
        <section>
          <h3 style={{ margin: '0 0 12px', fontSize: '0.9rem', color: branding.primaryColor }}>About</h3>
          <div style={{
            background: '#0a1628',
            borderRadius: '8px',
            padding: '12px',
            fontSize: '0.85rem',
            lineHeight: 1.6,
          }}>
            <div><span style={{ color: '#667788' }}>Version:</span> <span style={{ color: '#e0e8f0' }}>2.0.0</span></div>
            <div><span style={{ color: '#667788' }}>Engine:</span> <span style={{ color: '#e0e8f0' }}>OMNI Geospatial Intelligence</span></div>
            <div><span style={{ color: '#667788' }}>Data Sources:</span> <span style={{ color: '#e0e8f0' }}>ADS-B, AIS, CelesTrak, USGS, CCTV</span></div>
            <div style={{ marginTop: '8px', color: '#556677', fontSize: '0.8rem' }}>
              Built for Regent. East Africa focused.
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}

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

const btnStyle: React.CSSProperties = {
  background: 'transparent',
  border: '1px solid #334455',
  color: '#8899aa',
  borderRadius: '6px',
  padding: '8px 14px',
  cursor: 'pointer',
  fontSize: '0.8rem',
};
