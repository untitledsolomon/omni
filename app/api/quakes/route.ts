import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const res = await fetch(
      'https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/2.5_day.geojson',
      { cache: 'no-store' },
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const quakes = (data.features || []).map((f: { geometry: { coordinates: number[] }; properties: { mag?: number; place?: string; time: number } }) => ({
      lon: f.geometry.coordinates[0],
      lat: f.geometry.coordinates[1],
      mag: f.properties.mag || 1,
      place: f.properties.place,
      time: new Date(f.properties.time).toISOString(),
    }));
    return NextResponse.json({ quakes });
  } catch (err) {
    return NextResponse.json({ quakes: [], error: (err as Error).message }, { status: 200 });
  }
}
