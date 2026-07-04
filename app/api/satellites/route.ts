import { NextResponse } from 'next/server';
import * as satellite from 'satellite.js';

interface SatRecord {
  name: string;
  rec: satellite.SatRec;
}

let tleCache: { at: number; records: SatRecord[] } | null = null;
const TLE_TTL_MS = 5 * 60_000;

async function loadCatalog(): Promise<{ records: SatRecord[]; partial: boolean }> {
  const groups = ['stations', 'visual'];
  const results = await Promise.allSettled(
    groups.map((g) =>
      fetch(`https://celestrak.org/NORAD/elements/gp.php?GROUP=${g}&FORMAT=tle`, {
        cache: 'no-store',
      }).then((r) => {
        if (!r.ok) throw new Error(`HTTP ${r.status}`);
        return r.text();
      }),
    ),
  );

  const texts = results.filter((r): r is PromiseFulfilledResult<string> => r.status === 'fulfilled').map((r) => r.value);
  const partial = texts.length < groups.length;
  if (texts.length === 0) {
    throw new Error(
      results
        .map((r) => (r.status === 'rejected' ? r.reason?.message : null))
        .filter(Boolean)
        .join('; ') || 'all TLE sources failed',
    );
  }

  const records: SatRecord[] = [];
  const seen = new Set<string>();
  for (const text of texts) {
    const lines = text.trim().split('\n').map((l) => l.trim());
    for (let i = 0; i + 2 < lines.length; i += 3) {
      const name = lines[i];
      const l1 = lines[i + 1];
      const l2 = lines[i + 2];
      if (!l1 || !l2 || l1[0] !== '1') continue;
      const noradId = l1.substring(2, 7);
      if (seen.has(noradId)) continue;
      seen.add(noradId);
      try {
        records.push({ name, rec: satellite.twoline2satrec(l1, l2) });
      } catch {
        // skip malformed TLE
      }
    }
  }
  return { records, partial };
}

export async function GET() {
  try {
    if (!tleCache || Date.now() - tleCache.at > TLE_TTL_MS) {
      const { records } = await loadCatalog();
      tleCache = { at: Date.now(), records };
    }

    const now = new Date();
    const gmst = satellite.gstime(now);
    const positions = [];
    for (const { name, rec } of tleCache.records) {
      const pv = satellite.propagate(rec, now);
      if (!pv.position || typeof pv.position === 'boolean') continue;
      const geo = satellite.eciToGeodetic(pv.position, gmst);
      positions.push({
        name,
        noradId: rec.satnum,
        lat: satellite.degreesLat(geo.latitude),
        lon: satellite.degreesLong(geo.longitude),
        altKm: geo.height,
      });
    }

    return NextResponse.json({ satellites: positions, total: tleCache.records.length });
  } catch (err) {
    return NextResponse.json(
      { satellites: [], total: 0, error: (err as Error).message },
      { status: 200 },
    );
  }
}
