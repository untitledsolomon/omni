export interface Geofence {
  id: string;
  name: string;
  type: 'circle' | 'polygon' | 'rectangle';
  center?: { lat: number; lng: number };
  radius?: number; // km for circle
  points?: { lat: number; lng: number }[];
  color: string;
  enabled: boolean;
  createdAt: number;
  alertOnEnter: boolean;
  alertOnExit: boolean;
  alertOnDwell: boolean;
  dwellMinutes?: number;
}

export interface GeofenceAlert {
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

const STORAGE_KEY = 'omni_geofences';
const ALERTS_KEY = 'omni_geofence_alerts';

export function getGeofences(): Geofence[] {
  if (typeof window === 'undefined') return [];
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

export function saveGeofence(geofence: Geofence): void {
  const geofences = getGeofences().filter(g => g.id !== geofence.id);
  geofences.push(geofence);
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(geofences));
  }
}

export function deleteGeofence(id: string): void {
  const geofences = getGeofences().filter(g => g.id !== id);
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(geofences));
  }
}

export function getAlerts(): GeofenceAlert[] {
  if (typeof window === 'undefined') return [];
  try {
    const stored = localStorage.getItem(ALERTS_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch {
    return [];
  }
}

export function addAlert(alert: GeofenceAlert): void {
  const alerts = getAlerts();
  alerts.unshift(alert);
  if (alerts.length > 500) alerts.length = 500;
  if (typeof window !== 'undefined') {
    localStorage.setItem(ALERTS_KEY, JSON.stringify(alerts));
  }
}

export function acknowledgeAlert(id: string): void {
  const alerts = getAlerts().map(a =>
    a.id === id ? { ...a, acknowledged: true } : a
  );
  if (typeof window !== 'undefined') {
    localStorage.setItem(ALERTS_KEY, JSON.stringify(alerts));
  }
}

export function clearAlerts(): void {
  if (typeof window !== 'undefined') {
    localStorage.removeItem(ALERTS_KEY);
  }
}

function toRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function haversineDistance(
  lat1: number, lng1: number,
  lat2: number, lng2: number
): number {
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function pointInPolygon(
  lat: number, lng: number,
  points: { lat: number; lng: number }[]
): boolean {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const xi = points[i].lng, yi = points[i].lat;
    const xj = points[j].lng, yj = points[j].lat;
    if (
      yi > lat !== yj > lat &&
      lng < ((xj - xi) * (lat - yi)) / (yj - yi) + xi
    ) {
      inside = !inside;
    }
  }
  return inside;
}

export function evaluateGeofences(
  lat: number,
  lng: number,
  entityType: string,
  entityId: string,
  entityLabel: string
): GeofenceAlert[] {
  const geofences = getGeofences().filter(g => g.enabled);
  const alerts: GeofenceAlert[] = [];
  const existingAlerts = getAlerts();
  const recentIds = new Set(existingAlerts.slice(0, 50).map(a => `${a.geofenceId}:${a.entityId}`));

  for (const gf of geofences) {
    let inside = false;

    if (gf.type === 'circle' && gf.center && gf.radius) {
      const dist = haversineDistance(lat, lng, gf.center.lat, gf.center.lng);
      inside = dist <= gf.radius;
    } else if (gf.type === 'polygon' && gf.points) {
      inside = pointInPolygon(lat, lng, gf.points);
    } else if (gf.type === 'rectangle' && gf.points && gf.points.length === 2) {
      const [sw, ne] = gf.points;
      inside = lat >= sw.lat && lat <= ne.lat && lng >= sw.lng && lng <= ne.lng;
    }

    const alertKey = `${gf.id}:${entityId}`;

    if (inside && gf.alertOnEnter && !recentIds.has(alertKey)) {
      alerts.push({
        id: `${gf.id}-${entityId}-${Date.now()}`,
        geofenceId: gf.id,
        geofenceName: gf.name,
        type: 'enter',
        entityType,
        entityId,
        entityLabel,
        timestamp: Date.now(),
        acknowledged: false,
      });
    }
  }

  return alerts;
}
