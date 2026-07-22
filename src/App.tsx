import React, { useEffect, useState, useRef } from 'react';
import { UserSettings, DetectionLog } from './types';
import { loadSettings, saveSettings, getSavedLogs, saveLog, deleteLog, clearAllLogs } from './services/db';
import { AudioEngine, AudioEngineCallbackData } from './services/audioEngine';
import { playDetectionAlertSound, sendPushNotification } from './services/notificationService';
import { SpectrogramCanvas } from './components/SpectrogramCanvas';
import { RadarDisplay } from './components/RadarDisplay';
import { AcousticMetrics } from './components/AcousticMetrics';
import { MosquitoSimulatorPanel } from './components/MosquitoSimulatorPanel';
import { LogTableAndAnalytics } from './components/LogTableAndAnalytics';
import { SettingsModal } from './components/SettingsModal';
import {
  Mic,
  MicOff,
  Sliders,
  Bell,
  Volume2,
  ShieldAlert,
  Radio,
  Cpu,
  Zap,
  Info,
  Layers,
  Sparkles
} from 'lucide-react';

export default function App() {
  const [settings, setSettings] = useState<UserSettings>(loadSettings);
  const [logs, setLogs] = useState<DetectionLog[]>([]);
  const [isAudioRunning, setIsAudioRunning] = useState<boolean>(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [showSimulator, setShowSimulator] = useState<boolean>(false);
  const [isSimulating, setIsSimulating] = useState<boolean>(false);

  // Real-time telemetry state
  const [telemetry, setTelemetry] = useState<{
    floatFrequencyData: Float32Array | null;
    timeData: Uint8Array | null;
    peakFreqHz: number;
    peakDb: number;
    isDetecting: boolean;
    targetBandEnergy: number;
    estimatedAngleDeg: number;
  }>({
    floatFrequencyData: null,
    timeData: null,
    peakFreqHz: 0,
    peakDb: -90,
    isDetecting: false,
    targetBandEnergy: 0,
    estimatedAngleDeg: 45
  });

  const [activeAlertLog, setActiveAlertLog] = useState<DetectionLog | null>(null);
  const audioEngineRef = useRef<AudioEngine | null>(null);

  // Load saved logs from database on startup
  useEffect(() => {
    getSavedLogs().then(setLogs);
  }, []);

  // Initialize AudioEngine
  useEffect(() => {
    const engine = new AudioEngine(settings);
    audioEngineRef.current = engine;

    engine.setCallbacks(
      (data: AudioEngineCallbackData) => {
        setTelemetry({
          floatFrequencyData: data.floatFrequencyData,
          timeData: data.timeData,
          peakFreqHz: data.peakFreqHz,
          peakDb: data.peakDb,
          isDetecting: data.isDetecting,
          targetBandEnergy: data.targetBandEnergy,
          estimatedAngleDeg: data.estimatedAngleDeg
        });
      },
      async (newLog: DetectionLog) => {
        // Mosquito detected event!
        setActiveAlertLog(newLog);

        // Play audio alert if enabled
        if (settings.alertSoundEnabled) {
          playDetectionAlertSound(settings.alertSoundType, settings.alertSoundVolume);
        }

        // Trigger push notification if enabled
        if (settings.pushNotificationsEnabled) {
          sendPushNotification(newLog);
        }

        // Save log to local database
        await saveLog(newLog);
        setLogs(prev => [newLog, ...prev]);

        // Clear banner after 6 seconds
        setTimeout(() => {
          setActiveAlertLog(null);
        }, 6000);
      }
    );

    return () => {
      engine.stopAudio();
    };
  }, []);

  // Sync settings updates to AudioEngine & LocalStorage
  const handleSaveSettings = (newSettings: UserSettings) => {
    setSettings(newSettings);
    saveSettings(newSettings);
    if (audioEngineRef.current) {
      audioEngineRef.current.updateSettings(newSettings);
    }
  };

  // Start / Stop Microphone Monitoring
  const toggleAudioMonitoring = async () => {
    if (!audioEngineRef.current) return;

    if (isAudioRunning) {
      audioEngineRef.current.stopAudio();
      setIsAudioRunning(false);
    } else {
      const success = await audioEngineRef.current.startAudio(settings.selectedDeviceId);
      if (success) {
        setIsAudioRunning(true);
      } else {
        alert('Impossibile accedere al microfono. Verifica i permessi nel browser o seleziona l\'ingresso M-Audio 192.');
      }
    }
  };

  // Mosquito Simulator Handlers
  const handleStartSimulation = (freqHz: number, pan: number) => {
    if (audioEngineRef.current) {
      audioEngineRef.current.startMosquitoSimulator(freqHz, pan);
      setIsSimulating(true);
      setIsAudioRunning(true);
    }
  };

  const handleUpdateSimulation = (freqHz: number, pan: number) => {
    if (audioEngineRef.current) {
      audioEngineRef.current.updateSimulatorParams(freqHz, pan);
    }
  };

  const handleStopSimulation = () => {
    if (audioEngineRef.current) {
      audioEngineRef.current.stopMosquitoSimulator();
      setIsSimulating(false);
    }
  };

  // Delete Log handler
  const handleDeleteLog = async (id: string) => {
    await deleteLog(id);
    setLogs(prev => prev.filter(l => l.id !== id));
  };

  // Clear all logs
  const handleClearAllLogs = async () => {
    await clearAllLogs();
    setLogs([]);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans flex flex-col antialiased selection:bg-emerald-500 selection:text-slate-950">
      {/* Top Header / Mac Station Toolbar */}
      <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-md sticky top-0 z-40 px-4 py-3 shadow-xl">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
          {/* App Branding */}
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-gradient-to-tr from-emerald-600 to-indigo-600 text-white shadow-lg shadow-emerald-500/20 border border-emerald-400/30">
              <Radio className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-slate-100 tracking-tight">ZanzaRadar Studio</h1>
                <span className="px-2 py-0.5 rounded-full bg-emerald-950 text-emerald-400 text-[10px] font-mono border border-emerald-800">
                  MAC M-AUDIO 192 READY
                </span>
              </div>
              <p className="text-xs text-slate-400">Rilevamento Acustico Zanzare in Tempo Reale & Radar Direzionale</p>
            </div>
          </div>

          {/* Action Controls */}
          <div className="flex items-center gap-3">
            {/* Simulator Toggle Button */}
            <button
              onClick={() => setShowSimulator(!showSimulator)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono transition border ${
                showSimulator
                  ? 'bg-indigo-900/80 border-indigo-500 text-indigo-200'
                  : 'bg-slate-900 border-slate-800 text-slate-300 hover:bg-slate-800'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
              {showSimulator ? 'Nascondi Simulatore' : 'Test Simulatore'}
            </button>

            {/* Hardware Settings Button */}
            <button
              onClick={() => setIsSettingsOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 text-xs font-mono transition border border-slate-800 shadow-sm"
              title="Configura M-Audio 192 e AKG P120"
            >
              <Sliders className="w-3.5 h-3.5 text-emerald-400" />
              Soglie & M-Audio
            </button>

            {/* Main Audio Toggle Button */}
            <button
              onClick={toggleAudioMonitoring}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold transition shadow-lg ${
                isAudioRunning
                  ? 'bg-red-600 hover:bg-red-500 text-white shadow-red-600/30 animate-pulse'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/30'
              }`}
            >
              {isAudioRunning ? (
                <>
                  <MicOff className="w-4 h-4" />
                  ARRESTA ASCOLTO
                </>
              ) : (
                <>
                  <Mic className="w-4 h-4" />
                  AVVIA ASCOLTO REALE
                </>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 space-y-5">
        {/* Active Alert Banner */}
        {activeAlertLog && (
          <div className="bg-gradient-to-r from-red-950 via-slate-900 to-red-950 border-2 border-red-500 p-4 rounded-xl shadow-2xl flex items-center justify-between animate-bounce">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-lg bg-red-600 text-white animate-ping">
                <ShieldAlert className="w-6 h-6" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-extrabold text-red-200 uppercase tracking-wide">
                    🚨 ALLARME ACUSTICO: {activeAlertLog.speciesName}
                  </span>
                  <span className="px-2 py-0.5 rounded bg-red-900 text-red-200 text-xs font-mono">
                    Azimuth {activeAlertLog.estimatedDirectionDeg}°
                  </span>
                </div>
                <p className="text-xs text-slate-300 font-mono mt-0.5">
                  Frequenza: <span className="text-white font-bold">{activeAlertLog.frequencyHz} Hz</span> | Ampiezza: <span className="text-amber-300 font-bold">{activeAlertLog.magnitudeDb} dB</span> | Durata: {activeAlertLog.durationMs}ms
                </p>
              </div>
            </div>

            <span className="text-xs font-mono text-red-400 bg-red-950/80 px-3 py-1 rounded border border-red-800">
              REGISTRATO NEL DB
            </span>
          </div>
        )}

        {/* Optional Simulator Panel */}
        {showSimulator && (
          <MosquitoSimulatorPanel
            isSimulating={isSimulating}
            onStartSimulation={handleStartSimulation}
            onUpdateParams={handleUpdateSimulation}
            onStopSimulation={handleStopSimulation}
          />
        )}

        {/* Primary Dashboard Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Left Column (2 Cols wide on desktop): Realtime Spectrogram & Metrics */}
          <div className="lg:col-span-2 space-y-5 flex flex-col justify-between">
            {/* Waterfall Spectrogram */}
            <div className="h-72">
              <SpectrogramCanvas
                floatFrequencyData={telemetry.floatFrequencyData}
                minFreqHz={settings.freqMinHz}
                maxFreqHz={settings.freqMaxHz}
                sensitivityDb={settings.sensitivityDb}
                peakFreqHz={telemetry.peakFreqHz}
              />
            </div>

            {/* Acoustic Gauges & Oscilloscope */}
            <AcousticMetrics
              peakFreqHz={telemetry.peakFreqHz}
              peakDb={telemetry.peakDb}
              isDetecting={telemetry.isDetecting}
              sensitivityDb={settings.sensitivityDb}
              timeData={telemetry.timeData}
              targetBandEnergy={telemetry.targetBandEnergy}
              speciesName={activeAlertLog?.speciesName}
              gainBoost={settings.gainBoost}
            />
          </div>

          {/* Right Column: 360° Tactical Radar Display & Hardware Specs */}
          <div className="space-y-5 flex flex-col justify-between">
            <RadarDisplay
              angleDeg={telemetry.estimatedAngleDeg}
              isDetecting={telemetry.isDetecting}
              magnitudeDb={telemetry.peakDb}
              peakFreqHz={telemetry.peakFreqHz}
              speciesName={activeAlertLog?.speciesName}
            />

            {/* Profile Info Badge */}
            <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3.5 space-y-2 text-xs font-mono">
              <div className="flex items-center justify-between text-slate-300">
                <span className="flex items-center gap-1.5 font-bold">
                  <Cpu className="w-4 h-4 text-emerald-400" />
                  M-Audio Air 192|4 Profile
                </span>
                <span className="text-emerald-400 font-semibold">24-bit / 96kHz</span>
              </div>
              <p className="text-[11px] text-slate-400 leading-normal font-sans">
                Tuned for AKG P120 cardioid condenser microphone with ultra-thin 0.5" diaphragm. Captures mosquito wingbeat fundamentals between 350Hz and 680Hz.
              </p>
              <div className="flex justify-between items-center text-[10px] text-slate-500 pt-1 border-t border-slate-800">
                <span>Microfono: AKG P120 XLR</span>
                <span>Filtro Noise Gate: {settings.noiseGateDb} dB</span>
              </div>
            </div>
          </div>
        </div>

        {/* Database Logs & Analytics */}
        <LogTableAndAnalytics
          logs={logs}
          onDeleteLog={handleDeleteLog}
          onClearAllLogs={handleClearAllLogs}
        />
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-950 py-4 px-4 mt-8 text-center text-xs font-mono text-slate-500">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>ZanzaRadar Studio • M-Audio 192 & AKG P120 Acoustic Workstation</span>
          <span>Database Locale IndexedDB • Notifiche Push & Allarmi Acustici</span>
        </div>
      </footer>

      {/* Settings Modal */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onSaveSettings={handleSaveSettings}
      />
    </div>
  );
}
