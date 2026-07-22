export interface DetectionLog {
  id: string;
  timestamp: string; // ISO string
  frequencyHz: number;
  magnitudeDb: number;
  durationMs: number;
  estimatedDirectionDeg: number;
  speciesName: string;
  speciesScientific: string;
  confidence: number; // 0 to 1
  notes?: string;
}

export type MAudioProfile = 'MAUDIO_192_AKG_P120' | 'GENERIC_INTERFACE' | 'CUSTOM';

export interface UserSettings {
  sensitivityDb: number; // e.g. -45 dB (higher = less sensitive, lower = more sensitive)
  freqMinHz: number; // Default: 350
  freqMaxHz: number; // Default: 680
  minDurationMs: number; // Default: 180
  noiseGateDb: number; // Default: -60
  mAudioProfile: MAudioProfile;
  gainBoost: number; // multiplier e.g. 1.0 - 3.0
  
  // Alert & Notification Settings
  alertSoundEnabled: boolean;
  alertSoundType: 'ping' | 'alarm' | 'chime' | 'laser';
  alertSoundVolume: number; // 0..1
  pushNotificationsEnabled: boolean;
  
  // Audio device
  selectedDeviceId: string; // '' for default
  fftSize: 2048 | 4096 | 8192;
}

export interface MosquitoSpeciesInfo {
  id: string;
  scientificName: string;
  commonName: string;
  freqRangeHz: [number, number];
  peakFreqHz: number;
  riskLevel: 'bassa' | 'media' | 'alta' | 'molto_alta';
  description: string;
  color: string;
}
