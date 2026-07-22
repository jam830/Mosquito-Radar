import { DetectionLog, UserSettings } from '../types';

const DB_NAME = 'ZanzaRadarDB';
const DB_VERSION = 1;
const LOGS_STORE = 'detection_logs';
const SETTINGS_KEY = 'zanzaradar_user_settings_v1';

export const DEFAULT_SETTINGS: UserSettings = {
  sensitivityDb: -48,
  freqMinHz: 350,
  freqMaxHz: 680,
  minDurationMs: 180,
  noiseGateDb: -62,
  mAudioProfile: 'MAUDIO_192_AKG_P120',
  gainBoost: 1.5,
  alertSoundEnabled: true,
  alertSoundType: 'ping',
  alertSoundVolume: 0.8,
  pushNotificationsEnabled: true,
  selectedDeviceId: '',
  fftSize: 4096
};

// IndexedDB Helper
function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onupgradeneeded = (event) => {
      const db = (event.target as IDBOpenDBRequest).result;
      if (!db.objectStoreNames.contains(LOGS_STORE)) {
        const store = db.createObjectStore(LOGS_STORE, { keyPath: 'id' });
        store.createIndex('timestamp', 'timestamp', { unique: false });
        store.createIndex('frequencyHz', 'frequencyHz', { unique: false });
        store.createIndex('speciesName', 'speciesName', { unique: false });
      }
    };

    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function getSavedLogs(): Promise<DetectionLog[]> {
  try {
    const db = await openDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(LOGS_STORE, 'readonly');
      const store = tx.objectStore(LOGS_STORE);
      const index = store.index('timestamp');
      const request = index.getAll();

      request.onsuccess = () => {
        // Sort descending by timestamp
        const logs: DetectionLog[] = request.result || [];
        logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
        resolve(logs);
      };
      request.onerror = () => reject(request.error);
    });
  } catch (err) {
    console.warn('IndexedDB failed, falling back to localStorage:', err);
    const raw = localStorage.getItem('zanzaradar_logs');
    if (!raw) return [];
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  }
}

export async function saveLog(log: DetectionLog): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(LOGS_STORE, 'readwrite');
    const store = tx.objectStore(LOGS_STORE);
    store.put(log);
    await new Promise((resolve, reject) => {
      tx.oncomplete = () => resolve(true);
      tx.onerror = () => reject(tx.error);
    });
  } catch (err) {
    console.warn('Saving log to IndexedDB error:', err);
    // LocalStorage fallback
    const existing = await getSavedLogs();
    existing.unshift(log);
    localStorage.setItem('zanzaradar_logs', JSON.stringify(existing.slice(0, 500)));
  }
}

export async function deleteLog(id: string): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(LOGS_STORE, 'readwrite');
    const store = tx.objectStore(LOGS_STORE);
    store.delete(id);
  } catch (err) {
    console.warn('Delete log error:', err);
  }
}

export async function clearAllLogs(): Promise<void> {
  try {
    const db = await openDB();
    const tx = db.transaction(LOGS_STORE, 'readwrite');
    const store = tx.objectStore(LOGS_STORE);
    store.clear();
    localStorage.removeItem('zanzaradar_logs');
  } catch (err) {
    console.warn('Clear logs error:', err);
  }
}

export function loadSettings(): UserSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: UserSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch (err) {
    console.error('Failed to save settings:', err);
  }
}

export function exportLogsCSV(logs: DetectionLog[]) {
  const headers = ['ID', 'Data e Ora', 'Frequenza (Hz)', 'Ampiezza (dB)', 'Durata (ms)', 'Direzione (°)', 'Specie', 'Nome Scientifico', 'Affidabilità (%)'];
  const rows = logs.map(l => [
    l.id,
    new Date(l.timestamp).toLocaleString('it-IT'),
    l.frequencyHz.toFixed(1),
    l.magnitudeDb.toFixed(1),
    l.durationMs,
    l.estimatedDirectionDeg,
    l.speciesName,
    l.speciesScientific,
    Math.round(l.confidence * 100)
  ]);

  const csvContent = 'data:text/csv;charset=utf-8,' 
    + [headers.join(','), ...rows.map(e => e.join(','))].join('\n');

  const encodedUri = encodeURI(csvContent);
  const link = document.createElement('a');
  link.setAttribute('href', encodedUri);
  link.setAttribute('download', `zanzaradar_logs_${new Date().toISOString().slice(0,10)}.csv`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function exportLogsJSON(logs: DetectionLog[]) {
  const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(logs, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', dataStr);
  downloadAnchor.setAttribute('download', `zanzaradar_export_${new Date().toISOString().slice(0,10)}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}
