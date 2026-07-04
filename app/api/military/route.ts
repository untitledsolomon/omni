import { NextResponse } from 'next/server';

export async function GET() {
  try {
    const res = await fetch('https://api.adsb.lol/v2/mil', { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const ac = (data.ac || [])
      .filter((a: { lat?: number; lon?: number }) => a.lat != null && a.lon != null)
      .map((a: { hex: string; flight?: string; r?: string; t?: string; lat: number; lon: number; alt_baro?: number | string; gs?: number }) => ({
        icao: a.hex,
        callsign: a.flight,
        reg: a.r,
        actype: a.t,
        lat: a.lat,
        lon: a.lon,
        altFt: typeof a.alt_baro === 'number' ? a.alt_baro : null,
        spdKt: a.gs,
      }));
    return NextResponse.json({ aircraft: ac });
  } catch (err) {
    return NextResponse.json({ aircraft: [], error: (err as Error).message }, { status: 200 });
  }
}
