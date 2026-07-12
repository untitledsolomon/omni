import { NextRequest, NextResponse } from 'next/server';

interface Geofence {
  id: string;
  name: string;
  type: 'circle' | 'polygon' | 'rectangle';
  center?: { lat: number; lng: number };
  radius?: number;
  points?: { lat: number; lng: number }[];
  color: string;
  enabled: boolean;
  createdAt: number;
  alertOnEnter: boolean;
  alertOnExit: boolean;
  alertOnDwell: boolean;
  dwellMinutes?: number;
}

interface GeofenceAlert {
  id: string;
  geofenceId: string;
  geofenceName: string;
  type: 'enter' | 'exit' | 'dwell';
  entityType: string;
  entityId: string;
  entityLabel: string;
  timestamp: number;
  acknowledged: boolean;
}

// In-memory store (server-side)
let geofences: Geofence[] = [];
let alerts: GeofenceAlert[] = [];

export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const action = url.searchParams.get('action');

  if (action === 'alerts') {
    return NextResponse.json({ alerts });
  }

  return NextResponse.json({ geofences });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action } = body;

    if (action === 'create' || action === 'update') {
      const geofence: Geofence = body.geofence;
      geofences = geofences.filter(g => g.id !== geofence.id);
      geofences.push(geofence);
      return NextResponse.json({ success: true, geofence });
    }

    if (action === 'delete') {
      geofences = geofences.filter(g => g.id !== body.id);
      return NextResponse.json({ success: true });
    }

    if (action === 'evaluate') {
      const { lat, lng, entityType, entityId, entityLabel } = body;
      const newAlerts: GeofenceAlert[] = [];

      for (const gf of geofences.filter(g => g.enabled)) {
        let inside = false;

        if (gf.type === 'circle' && gf.center && gf.radius) {
          const R = 6371;
          const dLat = ((lat - gf.center.lat) * Math.PI) / 180;
          const dLng = ((lng - gf.center.lng) * Math.PI) / 180;
          const a =
            Math.sin(dLat / 2) ** 2 +
            Math.cos((gf.center.lat * Math.PI) / 180) *
              Math.cos((lat * Math.PI) / 180) *
              Math.sin(dLng / 2) ** 2;
          const dist = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
          inside = dist <= gf.radius;
        }

        if (inside && gf.alertOnEnter) {
          const alert: GeofenceAlert = {
            id: `${gf.id}-${entityId}-${Date.now()}`,
            geofenceId: gf.id,
            geofenceName: gf.name,
            type: 'enter',
            entityType,
            entityId,
            entityLabel,
            timestamp: Date.now(),
            acknowledged: false,
          };
          newAlerts.push(alert);
          alerts.unshift(alert);
          if (alerts.length > 500) alerts.length = 500;
        }
      }

      return NextResponse.json({ alerts: newAlerts });
    }

    if (action === 'acknowledge') {
      alerts = alerts.map(a =>
        a.id === body.id ? { ...a, acknowledged: true } : a
      );
      return NextResponse.json({ success: true });
    }

    if (action === 'clear_alerts') {
      alerts = [];
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Unknown action' }, { status: 400 });
  } catch (e) {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
  }
}
