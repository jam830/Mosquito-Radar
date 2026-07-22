import React, { useEffect, useState } from 'react';
import { UserSettings } from '../types';
import { AudioEngine } from '../services/audioEngine';
import { playDetectionAlertSound, requestNotificationPermission } from '../services/notificationService';
import { Sliders, Mic, Bell, Volume2, Shield, Sparkles, X, Check } from 'lucide-react';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: UserSettings;
  onSaveSettings: (newSettings: UserSettings) => void;
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  settings,
  onSaveSettings
}) => {
  const [localSettings, setLocalSettings] = useState<UserSettings>(settings);
  const [devices, setDevices] = useState<MediaDeviceInfo[]>([]);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission>('default');
  const [savedToast, setSavedToast] = useState(false);

  useEffect(() => {
    setLocalSettings(settings);
    if ('Notification' in window) {
      setNotifPermission(Notification.permission);
    }
  }, [settings, isOpen]);

  useEffect(() => {
    if (isOpen) {
      AudioEngine.getAudioDevices().then(setDevices);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleApplyMAudioPreset = () => {
    const updated: UserSettings = {
      ...localSettings,
      mAudioProfile: 'MAUDIO_192_AKG_P120',
      sensitivityDb: -52,
      noiseGateDb: -65,
      gainBoost: 1.8,
      freqMinHz: 350,
      freqMaxHz: 680,
      minDurationMs: 160,
      fftSize: 4096
    };
    setLocalSettings(updated);
  };

  const handleRequestPushNotif = async () => {
    const perm = await requestNotificationPermission();
    setNotifPermission(perm);
    setLocalSettings(prev => ({
      ...prev,
      pushNotificationsEnabled: perm === 'granted'
    }));
  };

  const handleSave = () => {
    onSaveSettings(localSettings);
    setSavedToast(true);
    setTimeout(() => {
      setSavedToast(false);
      onClose();
    }, 600);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col my-8">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800 bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-100">Configurazione Hardware & Sensibilità</h2>
              <p className="text-xs text-slate-400">Personalizza M-Audio 192, microfono AKG P120, soglie e notifiche</p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto font-sans">
          {/* Preset Quick Button */}
          <div className="bg-gradient-to-r from-emerald-950/60 via-slate-900 to-indigo-950/60 p-4 rounded-xl border border-emerald-500/30 flex items-center justify-between">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-400 mb-1">
                <Sparkles className="w-4 h-4" />
                PRESET OTTIMIZZATO: M-Audio Air 192 + AKG P120
              </div>
              <p className="text-xs text-slate-300">
                Imposta automaticamente campionamento ad alta definizione, guadagno bilanciato +1.8x, gate rumorosità -65dB e banda zanzara 350-680Hz.
              </p>
            </div>

            <button
              onClick={handleApplyMAudioPreset}
              className="ml-4 px-3.5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold whitespace-nowrap transition shadow"
            >
              Applica Preset
            </button>
          </div>

          {/* Section 1: Microphone & Audio Input */}
          <div className="space-y-3">
            <h3 className="text-xs font-mono font-bold text-slate-300 flex items-center gap-1.5 border-b border-slate-800 pb-1.5">
              <Mic className="w-4 h-4 text-emerald-400" />
              Sorgente Audio e Profilo Hardware
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-mono text-slate-400 block mb-1">Dispositivo Ingresso Audio:</label>
                <select
                  value={localSettings.selectedDeviceId}
                  onChange={(e) => setLocalSettings({ ...localSettings, selectedDeviceId: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 focus:outline-none focus:border-emerald-500 font-mono"
                >
                  <option value="">Predeterminato di Sistema (M-Audio 192)</option>
                  {devices.map((d) => (
                    <option key={d.deviceId} value={d.deviceId}>
                      {d.label || `Ingresso Audio ${d.deviceId.slice(0, 8)}`}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-xs font-mono text-slate-400 block mb-1">Guadagno Software Boost:</label>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min="0.5"
                    max="3.0"
                    step="0.1"
                    value={localSettings.gainBoost}
                    onChange={(e) => setLocalSettings({ ...localSettings, gainBoost: Number(e.target.value) })}
                    className="w-full accent-emerald-500 h-2 bg-slate-950 rounded cursor-pointer"
                  />
                  <span className="text-xs font-mono font-bold text-emerald-400 w-12 text-right">
                    {localSettings.gainBoost.toFixed(1)}x
                  </span>
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Sensitivity & Frequency Boundaries */}
          <div className="space-y-3">
            <h3 className="text-xs font-mono font-bold text-slate-300 flex items-center gap-1.5 border-b border-slate-800 pb-1.5">
              <Shield className="w-4 h-4 text-amber-400" />
              Soglia di Sensibilità & Filtri Frequenza
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="flex justify-between text-xs font-mono text-slate-300 mb-1">
                  <span>Soglia Trigger Rilevamento:</span>
                  <span className="text-amber-400 font-bold">{localSettings.sensitivityDb} dB</span>
                </div>
                <input
                  type="range"
                  min="-80"
                  max="-20"
                  step="1"
                  value={localSettings.sensitivityDb}
                  onChange={(e) => setLocalSettings({ ...localSettings, sensitivityDb: Number(e.target.value) })}
                  className="w-full accent-amber-500 h-2 bg-slate-950 rounded cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-1">
                  <span>-80 dB (Molto sensibile)</span>
                  <span>-20 dB (Soglia alta)</span>
                </div>
              </div>

              <div>
                <div className="flex justify-between text-xs font-mono text-slate-300 mb-1">
                  <span>Durata Minima Ronzio (ms):</span>
                  <span className="text-emerald-400 font-bold">{localSettings.minDurationMs} ms</span>
                </div>
                <input
                  type="range"
                  min="50"
                  max="600"
                  step="10"
                  value={localSettings.minDurationMs}
                  onChange={(e) => setLocalSettings({ ...localSettings, minDurationMs: Number(e.target.value) })}
                  className="w-full accent-emerald-500 h-2 bg-slate-950 rounded cursor-pointer"
                />
                <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-1">
                  <span>50 ms (Reattivo)</span>
                  <span>600 ms (Anti-Falsi positivi)</span>
                </div>
              </div>

              <div>
                <label className="text-xs font-mono text-slate-400 block mb-1">Frequenza Minima Banda (Hz):</label>
                <input
                  type="number"
                  min="200"
                  max="500"
                  value={localSettings.freqMinHz}
                  onChange={(e) => setLocalSettings({ ...localSettings, freqMinHz: Number(e.target.value) })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 font-mono"
                />
              </div>

              <div>
                <label className="text-xs font-mono text-slate-400 block mb-1">Frequenza Massima Banda (Hz):</label>
                <input
                  type="number"
                  min="550"
                  max="1200"
                  value={localSettings.freqMaxHz}
                  onChange={(e) => setLocalSettings({ ...localSettings, freqMaxHz: Number(e.target.value) })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 font-mono"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Audio Alert Sound & Push Notifications */}
          <div className="space-y-3">
            <h3 className="text-xs font-mono font-bold text-slate-300 flex items-center gap-1.5 border-b border-slate-800 pb-1.5">
              <Bell className="w-4 h-4 text-indigo-400" />
              Avviso Sonoro & Notifiche Push
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-mono text-slate-300">Segnale Acustico Allarme:</label>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={localSettings.alertSoundEnabled}
                      onChange={(e) => setLocalSettings({ ...localSettings, alertSoundEnabled: e.target.checked })}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-950 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600"></div>
                  </label>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    disabled={!localSettings.alertSoundEnabled}
                    value={localSettings.alertSoundType}
                    onChange={(e) => setLocalSettings({ ...localSettings, alertSoundType: e.target.value as any })}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-2 text-xs text-slate-200 font-mono disabled:opacity-50"
                  >
                    <option value="ping">Sonar Ping High Precision</option>
                    <option value="chime">Chime Armonico Triplo</option>
                    <option value="alarm">Allarme Tattico Pulsante</option>
                    <option value="laser">Sweep Laser Sonoro</option>
                  </select>

                  <button
                    disabled={!localSettings.alertSoundEnabled}
                    onClick={() => playDetectionAlertSound(localSettings.alertSoundType, localSettings.alertSoundVolume)}
                    className="p-2 bg-slate-800 hover:bg-slate-700 rounded-lg text-slate-200 border border-slate-700 transition disabled:opacity-50"
                    title="Prova Suono Allarme"
                  >
                    <Volume2 className="w-4 h-4 text-emerald-400" />
                  </button>
                </div>
              </div>

              <div>
                <label className="text-xs font-mono text-slate-400 block mb-1">Volume Avviso Sonoro:</label>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={localSettings.alertSoundVolume}
                  onChange={(e) => setLocalSettings({ ...localSettings, alertSoundVolume: Number(e.target.value) })}
                  className="w-full accent-indigo-500 h-2 bg-slate-950 rounded cursor-pointer mb-3"
                />

                <div className="flex items-center justify-between p-2.5 bg-slate-950 rounded-lg border border-slate-800">
                  <span className="text-xs font-mono text-slate-300">Notifiche Push Browser:</span>
                  {notifPermission === 'granted' ? (
                    <span className="text-xs font-mono text-emerald-400 font-bold flex items-center gap-1">
                      <Check className="w-3.5 h-3.5" /> Attive
                    </span>
                  ) : (
                    <button
                      onClick={handleRequestPushNotif}
                      className="px-2.5 py-1 rounded bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-mono transition"
                    >
                      Abilita Notifiche
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-4 border-t border-slate-800 bg-slate-950/60">
          <span className="text-xs font-mono text-slate-500">
            {savedToast ? '✅ Preferenze salvate in automatico!' : 'Salvataggio automatico nel database locale'}
          </span>

          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition"
            >
              Annulla
            </button>
            <button
              onClick={handleSave}
              className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold transition shadow"
            >
              Salva Preferenze
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
