export interface RadarObject {
  id: string;
  type: 'commercial_plane' | 'ship' | 'jet_fighter' | 'unknown';
  name: string;
  lat: number;
  lng: number;
  speed: number; // knots
  altitude: number; // feet
  heading: number; // degrees
  status: 'normal' | 'suspicious' | 'critical_threat' | 'under_attack';
  signalStrength: number; // 0-100
}

export interface RadarConfig {
  frequency: number;
  sensitivity: number;
  mode: 'passive' | 'active' | 'stealth';
  module: 'WiFi' | 'LoRa' | 'UHF' | 'VHF' | 'AM/FM';
}

export interface Missile {
  id: string;
  name: string;
  type: 'surface-to-air' | 'cruise' | 'interceptor';
  status: 'ready' | 'launched' | 'destroyed';
  isArmed?: boolean;
}
