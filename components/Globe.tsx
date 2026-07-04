'use client';

import dynamic from 'next/dynamic';
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import type { AnyEntity } from '@/lib/types';

// react-globe.gl touches `window` at import time, so it must be client-only
// and dynamically imported with SSR disabled.
const ReactGlobe = dynamic(() => import('react-globe.gl'), { ssr: false });

export interface GlobeHandle {
  goTo: (lat: number, lng: number, altitude?: number) => void;
}

interface GlobeProps {
  points: AnyEntity[];
  onSelect: (entity: AnyEntity) => void;
}

const Globe = forwardRef<GlobeHandle, GlobeProps>(function Globe({ points, onSelect }, ref) {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const globeApiRef = useRef<any>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 800, height: 600 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const update = () => setSize({ width: el.clientWidth, height: el.clientHeight });
    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useImperativeHandle(ref, () => ({
    goTo: (lat, lng, altitude = 0.6) => {
      globeApiRef.current?.pointOfView({ lat, lng, altitude }, 1400);
    },
  }));

  return (
    <div ref={containerRef} className="h-full w-full">
      <ReactGlobe
        ref={globeApiRef}
        width={size.width}
        height={size.height}
        globeImageUrl="https://unpkg.com/three-globe/example/img/earth-night.jpg"
        bumpImageUrl="https://unpkg.com/three-globe/example/img/earth-topology.png"
        backgroundColor="rgba(0,0,0,0)"
        atmosphereColor="#4fd6e8"
        atmosphereAltitude={0.18}
        pointsData={points}
        pointLat="lat"
        pointLng="lng"
        pointAltitude="altitude"
        pointRadius="radius"
        pointColor="color"
        pointLabel={(d: object) => (d as AnyEntity).label}
        pointsMerge={false}
        pointResolution={6}
        onPointClick={(p: object) => onSelect(p as AnyEntity)}
        enablePointerInteraction
      />
    </div>
  );
});

export default Globe;
