export interface ImportedEntity {
  id: string;
  type: 'imported_asset' | 'imported_incident' | 'imported_route';
  label: string;
  lat: number;
  lng: number;
  altitude?: number;
  speed?: number;
  heading?: number;
  status?: string;
  category?: string;
  description?: string;
  timestamp: number;
  source: string;
  sourceFile: string;
  metadata: Record<string, string>;
}

export interface ImportResult {
  success: boolean;
  count: number;
  errors: string[];
  entities: ImportedEntity[];
}

const STORAGE_KEY = 'omni_imported_entities';

export function getImportedEntities(): ImportedEntity[] {
  if (typeof window === 'undefined') return [];
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

export function clearImportedEntities(): void {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(STORAGE_KEY);
  }
}

export function parseCSV(content: string, fileName: string): ImportResult {
  const result: ImportResult = { success: true, count: 0, errors: [], entities: [] };
  const lines = content.split('\n').filter(l => l.trim());
  if (lines.length < 2) {
    result.errors.push('CSV must have a header row and at least one data row');
    result.success = false;
    return result;
  }

  const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
  const latIdx = headers.findIndex(h => h === 'lat' || h === 'latitude' || h === 'y');
  const lngIdx = headers.findIndex(h => h === 'lng' || h === 'lon' || h === 'longitude' || h === 'x');
  const nameIdx = headers.findIndex(h => h === 'name' || h === 'label' || h === 'title' || h === 'id');

  if (latIdx === -1 || lngIdx === -1) {
    result.errors.push('CSV must have lat/lng or latitude/longitude columns');
    result.success = false;
    return result;
  }

  for (let i = 1; i < lines.length; i++) {
    try {
      const values = lines[i].split(',').map(v => v.trim());
      const lat = parseFloat(values[latIdx]);
      const lng = parseFloat(values[lngIdx]);
      if (isNaN(lat) || isNaN(lng)) {
        result.errors.push(`Row ${i + 1}: invalid lat/lng values`);
        continue;
      }
      const entity: ImportedEntity = {
        id: `import-${Date.now()}-${i}`,
        type: 'imported_asset',
        label: nameIdx >= 0 ? values[nameIdx] : `Entity ${i}`,
        lat,
        lng,
        timestamp: Date.now(),
        source: 'csv',
        sourceFile: fileName,
        metadata: {},
      };
      headers.forEach((h, idx) => {
        if (idx !== latIdx && idx !== lngIdx && idx !== nameIdx && values[idx]) {
          entity.metadata[h] = values[idx];
        }
      });
      result.entities.push(entity);
      result.count++;
    } catch (e) {
      result.errors.push(`Row ${i + 1}: parse error`);
    }
  }

  if (typeof window !== 'undefined') {
    const existing = getImportedEntities();
    const updated = [...result.entities, ...existing];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated.slice(0, 10000)));
  }

  return result;
}

export function parseGPX(content: string, fileName: string): ImportResult {
  const result: ImportResult = { success: true, count: 0, errors: [], entities: [] };
  const latMatch = content.matchAll(/lat="([^"]+)"\s*lon="([^"]+)"/g);
  let i = 0;
  for (const match of latMatch) {
    const lat = parseFloat(match[1]);
    const lng = parseFloat(match[2]);
    if (!isNaN(lat) && !isNaN(lng)) {
      result.entities.push({
        id: `import-gpx-${Date.now()}-${i}`,
        type: 'imported_route',
        label: `Waypoint ${i + 1}`,
        lat,
        lng,
        timestamp: Date.now(),
        source: 'gpx',
        sourceFile: fileName,
        metadata: {},
      });
      result.count++;
      i++;
    }
  }
  if (result.count === 0) {
    result.errors.push('No valid waypoints found in GPX');
  }
  if (typeof window !== 'undefined') {
    const existing = getImportedEntities();
    const updated = [...result.entities, ...existing];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated.slice(0, 10000)));
  }
  return result;
}

export function parseGeoJSON(content: string, fileName: string): ImportResult {
  const result: ImportResult = { success: true, count: 0, errors: [], entities: [] };
  try {
    const geojson = JSON.parse(content);
    const features = geojson.features || [geojson];
    for (let i = 0; i < features.length; i++) {
      const f = features[i];
      if (f.type === 'Feature' && f.geometry) {
        if (f.geometry.type === 'Point') {
          const [lng, lat] = f.geometry.coordinates;
          result.entities.push({
            id: `import-geojson-${Date.now()}-${i}`,
            type: 'imported_asset',
            label: f.properties?.name || f.properties?.label || `Feature ${i + 1}`,
            lat,
            lng,
            timestamp: Date.now(),
            source: 'geojson',
            sourceFile: fileName,
            metadata: f.properties || {},
          });
          result.count++;
        }
      }
    }
  } catch (e) {
    result.errors.push('Invalid GeoJSON');
  }
  if (typeof window !== 'undefined') {
    const existing = getImportedEntities();
    const updated = [...result.entities, ...existing];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated.slice(0, 10000)));
  }
  return result;
}
