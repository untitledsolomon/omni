import { NextResponse } from 'next/server';

interface AustinCamRow {
  camera_id?: string;
  id?: string;
  location?: { coordinates?: [number, number] };
  location_name?: string;
  camera_status?: string;
}

export async function GET() {
  try {
    const res = await fetch('https://data.austintexas.gov/resource/b4k4-adkb.json?$limit=300', {
      cache: 'no-store',
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data: AustinCamRow[] = await res.json();

    const cams = data
      .filter((row) => row.location?.coordinates)
      .map((row) => {
        const camId = row.camera_id || row.id || '';
        const [lon, lat] = row.location!.coordinates!;
        return {
          camId,
          name: row.location_name || `Camera ${camId}`,
          status: row.camera_status || 'UNKNOWN',
          lat,
          lon,
        };
      });

    return NextResponse.json({ cams });
  } catch (err) {
    return NextResponse.json({ cams: [], error: (err as Error).message }, { status: 200 });
  }
}
