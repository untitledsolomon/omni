'use client';

import { useState, useRef } from 'react';
import { parseCSV, parseGPX, parseGeoJSON, ImportResult, getImportedEntities, clearImportedEntities } from '@/lib/importer';
import { getBranding } from '@/lib/branding';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onImport: () => void;
}

export default function ImportPanel({ isOpen, onClose, onImport }: Props) {
  const branding = getBranding();
  const [result, setResult] = useState<ImportResult | null>(null);
  const [imported, setImported] = useState(getImportedEntities());
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  if (!isOpen) return null;

  const handleFile = async (file: File) => {
    const content = await file.text();
    const name = file.name.toLowerCase();
    let res: ImportResult;

    if (name.endsWith('.csv')) {
      res = parseCSV(content, file.name);
    } else if (name.endsWith('.gpx')) {
      res = parseGPX(content, file.name);
    } else if (name.endsWith('.geojson') || name.endsWith('.json')) {
      res = parseGeoJSON(content, file.name);
    } else {
      res = { success: false, count: 0, errors: ['Unsupported file type'], entities: [] };
    }

    setResult(res);
    setImported(getImportedEntities());
    if (res.count > 0) onImport();
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  const handleClear = () => {
    clearImportedEntities();
    setImported([]);
    setResult(null);
    onImport();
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
          Import Data
        </h2>
        <button onClick={onClose} style={{ background: 'none', border: 'none', color: '#667788', cursor: 'pointer', fontSize: '1.2rem' }}>✕</button>
      </div>

      <div style={{ flex: 1, overflow: 'auto', padding: '15px' }}>
        {/* Drop zone */}
        <div
          onDragOver={e => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => fileRef.current?.click()}
          style={{
            border: `2px dashed ${dragOver ? branding.primaryColor : '#1a2a4a'}`,
            borderRadius: '10px',
            padding: '30px 20px',
            textAlign: 'center',
            cursor: 'pointer',
            transition: 'all 0.2s',
            background: dragOver ? `${branding.primaryColor}11` : 'transparent',
          }}>
          <div style={{ fontSize: '2.5rem', marginBottom: '10px' }}>📁</div>
          <div style={{ color: '#e0e8f0', fontSize: '0.9rem' }}>Drop a file here</div>
          <div style={{ color: '#667788', fontSize: '0.75rem', marginTop: '5px' }}>
            CSV, GPX, or GeoJSON
          </div>
          <input ref={fileRef} type="file" accept=".csv,.gpx,.geojson,.json"
            onChange={e => e.target.files?.[0] && handleFile(e.target.files[0])}
            style={{ display: 'none' }} />
        </div>

        {/* Result */}
        {result && (
          <div style={{
            marginTop: '15px',
            padding: '12px',
            borderRadius: '8px',
            background: result.success ? '#44ff8811' : '#ff444411',
            border: `1px solid ${result.success ? '#44ff8844' : '#ff444444'}`,
          }}>
            <div style={{ fontWeight: 600, color: result.success ? '#44ff88' : '#ff4444' }}>
              {result.success ? `✓ Imported ${result.count} entities` : '✗ Import failed'}
            </div>
            {result.errors.length > 0 && (
              <div style={{ marginTop: '8px', fontSize: '0.8rem', color: '#ff8844' }}>
                {result.errors.slice(0, 5).map((e, i) => (
                  <div key={i}>{e}</div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Imported entities list */}
        <div style={{ marginTop: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
            <h3 style={{ margin: 0, fontSize: '0.85rem', color: '#8899aa' }}>
              Imported Entities ({imported.length})
            </h3>
            {imported.length > 0 && (
              <button onClick={handleClear}
                style={{ background: 'none', border: 'none', color: '#ff4444', cursor: 'pointer', fontSize: '0.75rem' }}>
                Clear all
              </button>
            )}
          </div>
          {imported.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '20px', color: '#556677', fontSize: '0.85rem' }}>
              No imported data yet
            </div>
          ) : (
            imported.slice(0, 50).map(entity => (
              <div key={entity.id} style={{
                background: '#0a1628',
                border: '1px solid #1a2a4a',
                borderRadius: '6px',
                padding: '8px 12px',
                marginBottom: '5px',
                fontSize: '0.8rem',
              }}>
                <div style={{ fontWeight: 600, color: '#e0e8f0' }}>{entity.label}</div>
                <div style={{ color: '#667788', fontSize: '0.75rem' }}>
                  {entity.lat.toFixed(4)}, {entity.lng.toFixed(4)}
                  <span style={{ marginLeft: '8px' }}>{entity.sourceFile}</span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
