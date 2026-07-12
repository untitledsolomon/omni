import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('file') as File | null;

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const content = await file.text();
    const fileName = file.name.toLowerCase();
    const result: {
      success: boolean;
      count: number;
      errors: string[];
      entities: any[];
    } = { success: true, count: 0, errors: [], entities: [] };

    if (fileName.endsWith('.csv')) {
      const lines = content.split('\n').filter(l => l.trim());
      if (lines.length < 2) {
        return NextResponse.json({ error: 'CSV must have header + data rows' }, { status: 400 });
      }
      const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
      const latIdx = headers.findIndex(h => h === 'lat' || h === 'latitude');
      const lngIdx = headers.findIndex(h => h === 'lng' || h === 'lon' || h === 'longitude');
      const nameIdx = headers.findIndex(h => h === 'name' || h === 'label' || h === 'title');

      if (latIdx === -1 || lngIdx === -1) {
        return NextResponse.json({ error: 'CSV needs lat and lng columns' }, { status: 400 });
      }

      for (let i = 1; i < lines.length; i++) {
        const values = lines[i].split(',').map(v => v.trim());
        const lat = parseFloat(values[latIdx]);
        const lng = parseFloat(values[lngIdx]);
        if (!isNaN(lat) && !isNaN(lng)) {
          result.entities.push({
            id: `api-import-${Date.now()}-${i}`,
            type: 'imported_asset',
            label: nameIdx >= 0 ? values[nameIdx] : `Entity ${i}`,
            lat,
            lng,
            timestamp: Date.now(),
            source: 'api',
            sourceFile: file.name,
            metadata: {},
          });
          result.count++;
        }
      }
    } else if (fileName.endsWith('.gpx')) {
      const latMatch = content.matchAll(/lat="([^"]+)"\s*lon="([^"]+)"/g);
      let i = 0;
      for (const match of latMatch) {
        const lat = parseFloat(match[1]);
        const lng = parseFloat(match[2]);
        if (!isNaN(lat) && !isNaN(lng)) {
          result.entities.push({
            id: `api-import-gpx-${Date.now()}-${i}`,
            type: 'imported_route',
            label: `Waypoint ${i + 1}`,
            lat,
            lng,
            timestamp: Date.now(),
            source: 'api',
            sourceFile: file.name,
            metadata: {},
          });
          result.count++;
          i++;
        }
      }
    } else if (fileName.endsWith('.geojson') || fileName.endsWith('.json')) {
      try {
        const geojson = JSON.parse(content);
        const features = geojson.features || [geojson];
        for (let i = 0; i < features.length; i++) {
          const f = features[i];
          if (f.type === 'Feature' && f.geometry?.type === 'Point') {
            const [lng, lat] = f.geometry.coordinates;
            result.entities.push({
              id: `api-import-geojson-${Date.now()}-${i}`,
              type: 'imported_asset',
              label: f.properties?.name || `Feature ${i + 1}`,
              lat,
              lng,
              timestamp: Date.now(),
              source: 'api',
              sourceFile: file.name,
              metadata: f.properties || {},
            });
            result.count++;
          }
        }
      } catch {
        result.errors.push('Invalid GeoJSON');
      }
    } else {
      return NextResponse.json({ error: 'Unsupported file type. Use CSV, GPX, or GeoJSON.' }, { status: 400 });
    }

    return NextResponse.json(result);
  } catch (e) {
    return NextResponse.json({ error: 'Import failed' }, { status: 500 });
  }
}
