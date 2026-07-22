import React, { useEffect, useRef } from 'react';

interface AcousticMetricsProps {
  peakFreqHz: number;
  peakDb: number;
  isDetecting: boolean;
  sensitivityDb: number;
  timeData: Uint8Array | null;
  targetBandEnergy: number;
  speciesName?: string;
  gainBoost: number;
}

export const AcousticMetrics: React.FC<AcousticMetricsProps> = ({
  peakFreqHz,
  peakDb,
  isDetecting,
  sensitivityDb,
  timeData,
  targetBandEnergy,
  speciesName,
  gainBoost
}) => {
  const waveformRef = useRef<HTMLCanvasElement | null>(null);

  // Draw time-domain oscilloscope waveform
  useEffect(() => {
    if (!waveformRef.current || !timeData) return;
    const canvas = waveformRef.current;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;

    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, width, height);

    ctx.lineWidth = 1.5;
    ctx.strokeStyle = isDetecting ? '#ef4444' : '#22c55e';
    ctx.beginPath();

    const sliceWidth = width / timeData.length;
    let x = 0;

    for (let i = 0; i < timeData.length; i++) {
      const v = timeData[i] / 128.0;
      const y = (v * height) / 2;

      if (i === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
      x += sliceWidth;
    }

    ctx.lineTo(width, height / 2);
    ctx.stroke();

    // Zero cross line
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, height / 2);
    ctx.lineTo(width, height / 2);
    ctx.stroke();
  }, [timeData, isDetecting]);

  // Map peakDb (-100 to 0) to percentage 0..100
  const dbPercent = Math.max(0, Math.min(100, ((peakDb + 90) / 90) * 100));
  const sensitivityPercent = Math.max(0, Math.min(100, ((sensitivityDb + 90) / 90) * 100));

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {/* Card 1: Peak Frequency Gauge */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 flex flex-col justify-between shadow-lg relative overflow-hidden">
        <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
          <span>FREQUENZA DI PICCO</span>
          <span className="px-2 py-0.5 rounded bg-slate-800 text-emerald-400">FFT 4096</span>
        </div>

        <div className="my-2 flex items-baseline gap-2">
          <span className={`text-4xl font-extrabold font-mono tracking-tight ${isDetecting ? 'text-red-400 animate-pulse' : 'text-slate-100'}`}>
            {peakFreqHz > 0 ? peakFreqHz : '---'}
          </span>
          <span className="text-slate-400 font-mono text-sm">Hz</span>
        </div>

        {/* Frequency Band Spectrum Bar */}
        <div className="w-full">
          <div className="flex justify-between text-[10px] font-mono text-slate-500 mb-1">
            <span>300Hz</span>
            <span className="text-emerald-400 font-medium">BANDA ZANZARA (350-680Hz)</span>
            <span>1000Hz</span>
          </div>
          <div className="w-full h-2.5 bg-slate-950 rounded-full overflow-hidden p-0.5 border border-slate-800 relative">
            {/* Mosquito target band zone */}
            <div
              className="absolute top-0 bottom-0 bg-emerald-500/20 border-x border-emerald-500/50"
              style={{ left: '15%', width: '50%' }}
            />
            {/* Current Peak Indicator */}
            {peakFreqHz > 0 && (
              <div
                className="h-full bg-emerald-400 rounded-full transition-all duration-75 shadow-sm"
                style={{
                  width: `${Math.min(100, Math.max(0, ((peakFreqHz - 200) / 800) * 100))}%`,
                  backgroundColor: isDetecting ? '#ef4444' : '#10b981'
                }}
              />
            )}
          </div>
        </div>
      </div>

      {/* Card 2: Magnitude & Sensitivity dB Meter */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-4 flex flex-col justify-between shadow-lg">
        <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
          <span>AMPIEZZA SEGNALE (dBFS)</span>
          <span className="text-slate-400">Guadagno {gainBoost.toFixed(1)}x</span>
        </div>

        <div className="my-2 flex items-baseline justify-between">
          <div className="flex items-baseline gap-1">
            <span className={`text-4xl font-extrabold font-mono ${peakDb >= sensitivityDb ? 'text-amber-400' : 'text-slate-200'}`}>
              {peakDb > -120 ? peakDb : '-90'}
            </span>
            <span className="text-slate-400 font-mono text-sm">dB</span>
          </div>

          <div className="text-right text-[11px] font-mono">
            <div className="text-slate-400">Soglia: <span className="text-amber-400 font-semibold">{sensitivityDb} dB</span></div>
            <div className="text-slate-500">{peakDb >= sensitivityDb ? 'SOGLIA SUPERATA' : 'In Sotto-Soglia'}</div>
          </div>
        </div>

        {/* Level Bar with Threshold Pin */}
        <div className="relative w-full h-3 bg-slate-950 rounded-full overflow-hidden border border-slate-800">
          <div
            className={`h-full transition-all duration-75 rounded-full ${
              peakDb >= sensitivityDb ? 'bg-gradient-to-r from-emerald-500 via-amber-500 to-red-500' : 'bg-emerald-500/70'
            }`}
            style={{ width: `${dbPercent}%` }}
          />
          {/* Threshold Marker Pin */}
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-amber-400 z-10 shadow-glow"
            style={{ left: `${sensitivityPercent}%` }}
            title={`Soglia Sensibilità: ${sensitivityDb} dB`}
          />
        </div>
      </div>

      {/* Card 3: Realtime Oscilloscope & Detection Status */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-xl p-3 flex flex-col justify-between shadow-lg">
        <div className="flex items-center justify-between text-xs text-slate-400 font-mono">
          <span>OSCILLOSCOPIO FORMA D'ONDA</span>
          <span className={`flex items-center gap-1.5 font-bold text-[11px] ${isDetecting ? 'text-red-400' : 'text-emerald-400'}`}>
            <span className={`w-2 h-2 rounded-full ${isDetecting ? 'bg-red-500 animate-ping' : 'bg-emerald-500'}`}></span>
            {isDetecting ? (speciesName || 'Zanzara Rilevata') : 'Monitoraggio Attivo'}
          </span>
        </div>

        <div className="my-1.5 h-16 w-full rounded overflow-hidden border border-slate-800 bg-slate-950">
          <canvas ref={waveformRef} width={280} height={64} className="w-full h-full block" />
        </div>

        <div className="text-[10px] font-mono text-slate-400 flex justify-between">
          <span>Energia Banda Zanzara: {Math.round(targetBandEnergy * 100)}%</span>
          <span>Interfaccia: M-Audio 192</span>
        </div>
      </div>
    </div>
  );
};
