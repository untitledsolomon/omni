import { NextResponse } from 'next/server';

// OpenSky's anonymous tier has a small daily credit budget and the global
// states/all query is expensive. We cache server-side for 45s so multiple
// browser tabs / polling clients don't each burn their own quota.
let cache: { at: number; body: unknown } | null = null;
const TTL_MS = 45_000;

export async function GET() {
  if (cache && Date.now() - cache.at < TTL_MS) {
    return NextResponse.json(cache.body);
  }

  try {
    const res = await fetch('https://opensky-network.org/api/states/all', {
      // Next's fetch cache is separate from our manual cache; disable it here.
      cache: 'no-store',
    });

    if (res.status === 403 || res.status === 429) {
      const body = { quotaExhausted: true, states: [] as unknown[] };
      cache = { at: Date.now(), body };
      return NextResponse.json(body);
    }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);

    const data = await res.json();
    const states = (data.states || [])
      .filter((s: unknown[]) => s[5] != null && s[6] != null && !s[8])
      .slice(0, 300)
      .map((s: unknown[]) => ({
        icao: s[0],
        callsign: (s[1] as string || '').trim(),
        reg: s[2],
        lon: s[5],
        lat: s[6],
        altM: s[7] || 0,
        velocityMs: s[9] || 0,
      }));

    const body = { quotaExhausted: false, states };
    cache = { at: Date.now(), body };
    return NextResponse.json(body);
  } catch (err) {
    return NextResponse.json(
      { quotaExhausted: false, states: [], error: (err as Error).message },
      { status: 200 },
    );
  }
}
