export type EntityType = 'civil' | 'mil' | 'quake' | 'sat' | 'cam' | 'ship';

export interface BaseEntity {
  id: string;
  type: EntityType;
  lat: number;
  lng: number;
  altitude: number; // normalized 0-1 for globe rendering, not real meters
  color: string;
  radius: number;
  label: string;
}

export interface AircraftEntity extends BaseEntity {
  type: 'civil' | 'mil';
  icao?: string;
  callsign?: string;
  reg?: string;
  actype?: string;
  altFt?: number;
  spdKt?: number;
}

export interface QuakeEntity extends BaseEntity {
  type: 'quake';
  mag: number;
  place: string;
  time: string;
}

export interface SatEntity extends BaseEntity {
  type: 'sat';
  altKm: number;
  noradId?: string;
}

export interface CamEntity extends BaseEntity {
  type: 'cam';
  camId: string;
  status: string;
}

export interface ShipEntity extends BaseEntity {
  type: 'ship';
  mmsi: number;
  speedKt?: number;
  headingDeg?: number;
}

export type AnyEntity = AircraftEntity | QuakeEntity | SatEntity | CamEntity | ShipEntity;

export interface FeedStatus {
  ok: boolean;
  label: string;
}

export type FeedKey = 'flights' | 'military' | 'quakes' | 'satellites' | 'cctv' | 'ships' | 'globe';

export interface LogEntry {
  id: number;
  tag: string;
  text: string;
  alert: boolean;
  time: string;
}
