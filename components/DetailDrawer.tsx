'use client';

import { useEffect, useState } from 'react';
import type { AnyEntity, CamEntity } from '@/lib/types';

export default function DetailDrawer({ entity, onClose }: { entity: AnyEntity | null; onClose: () => void }) {
  if (!entity) return null;

  return (
    <div className="absolute top-4 right-4 z-40 w-[280px] panel-surface rounded-lg border border-white/10 shadow-2xl overflow-hidden">
      <div className="flex items-center justify-between px-3 py-2 border-b border-white/10">
        <span className="text-[11px] tracking-wide font-semibold text-accent-amber uppercase">{titleFor(entity)}</span>
        <button onClick={onClose} className="text-muted hover:text-slate-100 text-sm leading-none">
          ✕
        </button>
      </div>
      <div className="p-3 text-[11.5px] space-y-1.5 text-slate-300">{body(entity)}</div>
    </div>
  );
}

function titleFor(e: AnyEntity): string {
  switch (e.type) {
    case 'civil':
      return `Civil — ${e.callsign || 'unknown'}`;
    case 'mil':
      return `Military — ${e.callsign || 'unknown'}`;
    case 'quake':
      return `Seismic — M${e.mag.toFixed(1)}`;
    case 'sat':
      return `Orbital — ${e.label}`;
    case 'cam':
      return `CCTV — ${e.label}`;
    case 'ship':
      return `AIS — ${e.label || 'unknown vessel'}`;
  }
}

function body(e: AnyEntity) {
  switch (e.type) {
    case 'civil':
    case 'mil':
      return (
        <>
          <Row k="ICAO24" v={e.icao || 'n/a'} />
          <Row k="Reg / Type" v={`${e.reg || 'n/a'} ${e.actype || ''}`} />
          <Row k="Altitude" v={e.altFt != null ? `${Math.round(e.altFt)} ft` : 'n/a'} />
          <Row k="Speed" v={e.spdKt != null ? `${Math.round(e.spdKt)} kt` : 'n/a'} />
        </>
      );
    case 'quake':
      return (
        <>
          <Row k="Magnitude" v={e.mag.toFixed(1)} />
          <Row k="Location" v={e.place} />
          <Row k="Time" v={new Date(e.time).toLocaleString()} />
        </>
      );
    case 'sat':
      return (
        <>
          <Row k="Altitude" v={`${Math.round(e.altKm)} km`} />
          <Row k="NORAD" v={e.noradId || 'n/a'} />
          <p className="text-muted text-[10.5px] pt-1">Live SGP4 propagation from CelesTrak TLE data.</p>
        </>
      );
    case 'ship':
      return (
        <>
          <Row k="MMSI" v={e.mmsi} />
          <Row k="Speed" v={e.speedKt != null ? `${e.speedKt} kt` : 'n/a'} />
          <Row k="Heading" v={e.headingDeg != null ? `${e.headingDeg}°` : 'n/a'} />
        </>
      );
    case 'cam':
      return <CamFeed cam={e} />;
  }
}

function Row({ k, v }: { k: string; v: string | number }) {
  return (
    <div className="flex justify-between gap-3">
      <span className="text-muted">{k}</span>
      <span className="text-right">{v}</span>
    </div>
  );
}

function CamFeed({ cam }: { cam: CamEntity }) {
  const [tick, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick((t) => t + 1), 15000);
    return () => clearInterval(id);
  }, []);

  const [errored, setErrored] = useState(false);

  return (
    <div>
      <Row k="Status" v={cam.status} />
      <p className="text-muted text-[10px] pt-1 pb-2">
        Public snapshot feed — refreshes ~1×/min at the source, polled every 15s here. Not continuous video.
      </p>
      {!errored ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={tick}
          src={`/api/cctv/image?camId=${encodeURIComponent(cam.camId)}&_=${tick}`}
          alt={cam.label}
          className="w-full rounded border border-white/10"
          onError={() => setErrored(true)}
        />
      ) : (
        <p className="text-accent-red text-[10.5px]">Snapshot unavailable right now — source may be offline.</p>
      )}
    </div>
  );
}
