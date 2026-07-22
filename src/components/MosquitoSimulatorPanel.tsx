import React, { useState } from 'react';
import { Volume2, Play, Square, Sliders, ShieldCheck } from 'lucide-react';
import { MOSQUITO_SPECIES } from '../services/mosquitoClassifier';

interface MosquitoSimulatorPanelProps {
  isSimulating: boolean;
  onStartSimulation: (freqHz: number, pan: number) => void;
  onUpdateParams: (freqHz: number, pan: number) => void;
  onStopSimulation: () => void;
}

export const MosquitoSimulatorPanel: React.FC<MosquitoSimulatorPanelProps> = ({
  isSimulating,
  onStartSimulation,
  onUpdateParams,
  onStopSimulation
}) => {
  const [testFreqHz, setTestFreqHz] = useState<number>(580); // Default Aedes Tigre
  const [panVal, setPanVal] = useState<number>(0.3); // -1 (West/Left) to +1 (East/Right)

  const handleFreqChange = (newFreq: number) => {
    setTestFreqHz(newFreq);
    if (isSimulating) {
      onUpdateParams(newFreq, panVal);
    }
  };

  const handlePanChange = (newPan: number) => {
    setPanVal(newPan);
    if (isSimulating) {
      onUpdateParams(testFreqHz, newPan);
    }
  };

  const selectPreset = (speciesId: string) => {
    const species = MOSQUITO_SPECIES.find(s => s.id === speciesId);
    if (species) {
      handleFreqChange(species.peakFreqHz);
    }
  };

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 shadow-xl">
      <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
        <div className="flex items-center gap-2">
          <div className="p-2 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
            <Volume2 className="w-5 h-5" />
          </div>
          <div>
            <h3 className="text-sm font-semibold text-slate-100">Simulatore Acustico Ronzio Zanzara</h3>
            <p className="text-xs text-slate-400">Genera tono sintetico a frequenza controllata per testare allarmi e radar in tempo reale</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {!isSimulating ? (
            <button
              onClick={() => onStartSimulation(testFreqHz, panVal)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-medium transition shadow"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Avvia Simulatore
            </button>
          ) : (
            <button
              onClick={onStopSimulation}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-medium transition shadow animate-pulse"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              Arresta Test
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Preset Selector */}
        <div>
          <label className="text-xs font-mono text-slate-400 block mb-1.5">Presintonia Specie (Frequenza):</label>
          <div className="space-y-1.5">
            {MOSQUITO_SPECIES.map((s) => (
              <button
                key={s.id}
                onClick={() => selectPreset(s.id)}
                className={`w-full text-left px-2.5 py-1.5 rounded border text-xs font-mono flex items-center justify-between transition ${
                  testFreqHz === s.peakFreqHz
                    ? 'bg-indigo-950/80 border-indigo-500 text-indigo-200'
                    : 'bg-slate-950/60 border-slate-800 text-slate-400 hover:bg-slate-800'
                }`}
              >
                <span>{s.commonName}</span>
                <span className="font-bold text-slate-300">{s.peakFreqHz} Hz</span>
              </button>
            ))}
          </div>
        </div>

        {/* Custom Frequency Slider */}
        <div className="flex flex-col justify-between">
          <div>
            <div className="flex justify-between text-xs font-mono text-slate-300 mb-1">
              <span>Frequenza Coda Ronzio:</span>
              <span className="text-indigo-400 font-bold">{testFreqHz} Hz</span>
            </div>
            <input
              type="range"
              min="300"
              max="700"
              step="1"
              value={testFreqHz}
              onChange={(e) => handleFreqChange(Number(e.target.value))}
              className="w-full accent-indigo-500 h-2 bg-slate-950 rounded-lg cursor-pointer"
            />
            <div className="flex justify-between text-[10px] font-mono text-slate-500 mt-1">
              <span>300 Hz</span>
              <span>500 Hz</span>
              <span>700 Hz</span>
            </div>
          </div>

          <div className="mt-3">
            <div className="flex justify-between text-xs font-mono text-slate-300 mb-1">
              <span>Posizione Spaziale / Pan:</span>
              <span className="text-emerald-400 font-bold">
                {panVal < -0.1 ? `Sinistra (Ovest ${Math.round(270 + panVal * 90)}°)` : panVal > 0.1 ? `Destra (Est ${Math.round(90 - panVal * 90)}°)` : 'Centro (Nord 0°)'}
              </span>
            </div>
            <input
              type="range"
              min="-1"
              max="1"
              step="0.05"
              value={panVal}
              onChange={(e) => handlePanChange(Number(e.target.value))}
              className="w-full accent-emerald-500 h-2 bg-slate-950 rounded-lg cursor-pointer"
            />
          </div>
        </div>

        {/* Status / Instructions */}
        <div className="bg-slate-950/80 rounded-lg p-3 border border-slate-800/80 flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-xs font-mono text-emerald-400 mb-1">
            <ShieldCheck className="w-4 h-4" />
            <span>Collaudo Sensibilità & Allarmi</span>
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Il simulatore riproduce il battito alare di un'insettide con micro-vibrato e armoniche superiori per verificare immediatamente la risposta del microfono AKG P120, la traccia sullo spettrogramma e l'orientamento nel radar.
          </p>
          <div className="mt-2 text-[10px] font-mono text-slate-500">
            Stato: <span className={isSimulating ? 'text-indigo-400 font-bold' : 'text-slate-400'}>{isSimulating ? 'SIMULAZIONE ATTIVA' : 'Inattivo'}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
