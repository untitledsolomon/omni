'use client';

import { useRef, useEffect, useState } from 'react';
import { getBranding } from '@/lib/branding';

interface Entity {
  id: string;
  type: string;
  label: string;
  lat: number;
  lng: number;
  color: string;
  size?: number;
}

interface Props {
  entities: Entity[];
  width?: number;
  height?: number;
}

export default function Map2D({ entities, width = 800, height = 500 }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const branding = getBranding();
  const [zoom, setZoom] = useState(5);
  const [center, setCenter] = useState({ lat: 1.0, lng: 32.0 }); // Uganda center
  const [dragging, setDragging] = useState(false);
  const [dragStart, setDragStart] = useState({ x: 0, y: 0 });

  // Simple equirectangular projection
  const project = (lat: number, lng: number) => {
    const x = (lng - center.lng) * (width / 360) * zoom + width / 2;
    const y = (center.lat - lat) * (height / 180) * zoom + height / 2;
    return { x, y };
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, width, height);

    // Background
    ctx.fillStyle = '#0a1628';
    ctx.fillRect(0, 0, width, height);

    // Grid lines
    ctx.strokeStyle = '#1a2a4a';
    ctx.lineWidth = 0.5;
    for (let lat = -90; lat <= 90; lat += 10) {
      const { x, y } = project(lat, 0);
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(width, y);
      ctx.stroke();
    }
    for (let lng = -180; lng <= 180; lng += 10) {
      const { x, y } = project(0, lng);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height);
      ctx.stroke();
    }

    // Equator
    ctx.strokeStyle = '#334455';
    ctx.lineWidth = 1;
    const eqY = height / 2;
    ctx.beginPath();
    ctx.moveTo(0, eqY);
    ctx.lineTo(width, eqY);
    ctx.stroke();

    // Entities
    for (const entity of entities) {
      const { x, y } = project(entity.lat, entity.lng);
      if (x < -50 || x > width + 50 || y < -50 || y > height + 50) continue;

      const size = entity.size || 5;

      // Glow
      const gradient = ctx.createRadialGradient(x, y, 0, x, y, size * 3);
      gradient.addColorStop(0, entity.color + '44');
      gradient.addColorStop(1, entity.color + '00');
      ctx.fillStyle = gradient;
      ctx.beginPath();
      ctx.arc(x, y, size * 3, 0, Math.PI * 2);
      ctx.fill();

      // Dot
      ctx.fillStyle = entity.color;
      ctx.beginPath();
      ctx.arc(x, y, size, 0, Math.PI * 2);
      ctx.fill();

      // Label (only if zoomed in enough)
      if (zoom >= 4) {
        ctx.fillStyle = '#e0e8f0';
        ctx.font = '10px system-ui, sans-serif';
        ctx.fillText(entity.label, x + size + 3, y + 3);
      }
    }

    // Scale bar
    ctx.fillStyle = '#667788';
    ctx.font = '10px system-ui, sans-serif';
    ctx.fillText(`Zoom: ${zoom}x | ${entities.length} entities`, 10, 20);

  }, [entities, zoom, center, width, height]);

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.3 : 0.3;
    setZoom(z => Math.max(1, Math.min(20, z + delta)));
  };

  const handleMouseDown = (e: React.MouseEvent) => {
    setDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!dragging) return;
    const dx = e.clientX - dragStart.x;
    const dy = e.clientY - dragStart.y;
    setCenter(c => ({
      lat: c.lat + (dy / height) * (180 / zoom),
      lng: c.lng - (dx / width) * (360 / zoom),
    }));
    setDragStart({ x: e.clientX, y: e.clientY });
  };

  const handleMouseUp = () => setDragging(false);

  return (
    <div style={{ position: 'relative', borderRadius: '10px', overflow: 'hidden' }}>
      <canvas
        ref={canvasRef}
        width={width}
        height={height}
        onWheel={handleWheel}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
        style={{ cursor: dragging ? 'grabbing' : 'grab', display: 'block' }}
      />
      <div style={{
        position: 'absolute',
        bottom: '10px',
        right: '10px',
        display: 'flex',
        flexDirection: 'column',
        gap: '4px',
      }}>
        <button onClick={() => setZoom(z => Math.min(20, z + 1))}
          style={zoomBtnStyle}>+</button>
        <button onClick={() => setZoom(z => Math.max(1, z - 1))}
          style={zoomBtnStyle}>−</button>
      </div>
    </div>
  );
}

const zoomBtnStyle: React.CSSProperties = {
  width: '30px',
  height: '30px',
  background: '#0d1f3c',
  border: '1px solid #1a2a4a',
  color: '#e0e8f0',
  borderRadius: '6px',
  cursor: 'pointer',
  fontSize: '1.1rem',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
};
