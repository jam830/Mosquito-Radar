import React, { useEffect, useRef } from 'react';

interface SpectrogramCanvasProps {
  floatFrequencyData: Float32Array | null;
  minFreqHz: number;
  maxFreqHz: number;
  sampleRate?: number;
  sensitivityDb: number;
  peakFreqHz: number;
}

// Convert dB value to RGB color (dark blue -> cyan -> green -> yellow -> red -> white)
function dbToColor(db: number, sensitivityDb: number): [number, number, number] {
  // Normalize dB roughly from -90 dB to 0 dB
  const normalized = Math.max(0, Math.min(1, (db + 90) / 90));
  
  if (normalized < 0.2) {
    // Dark background #0B0F19
    return [11, 15, 25];
  } else if (normalized < 0.4) {
    // Deep indigo / blue
    const t = (normalized - 0.2) / 0.2;
    return [Math.round(20 * t), Math.round(50 * t), Math.round(180 * t)];
  } else if (normalized < 0.6) {
    // Cyan / Neon Green
    const t = (normalized - 0.4) / 0.2;
    return [0, Math.round(200 + 55 * t), Math.round(200 - 150 * t)];
  } else if (normalized < 0.8) {
    // Bright Yellow
    const t = (normalized - 0.6) / 0.2;
    return [Math.round(255 * t), 230, 0];
  } else {
    // Hot Red / Pink / White
    const t = (normalized - 0.8) / 0.2;
    return [255, Math.round(100 + 155 * t), Math.round(100 + 155 * t)];
  }
}

export const SpectrogramCanvas: React.FC<SpectrogramCanvasProps> = ({
  floatFrequencyData,
  minFreqHz,
  maxFreqHz,
  sampleRate = 48000,
  sensitivityDb,
  peakFreqHz
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const offscreenCanvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;

    // Set up offscreen canvas for waterfall scrolling if not ready
    if (!offscreenCanvasRef.current) {
      const offscreen = document.createElement('canvas');
      offscreen.width = canvas.width;
      offscreen.height = canvas.height;
      const offCtx = offscreen.getContext('2d');
      if (offCtx) {
        offCtx.fillStyle = '#0B0F19';
        offCtx.fillRect(0, 0, offscreen.width, offscreen.height);
      }
      offscreenCanvasRef.current = offscreen;
    }
  }, []);

  useEffect(() => {
    if (!canvasRef.current || !offscreenCanvasRef.current || !floatFrequencyData) return;

    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d');
    const offscreen = offscreenCanvasRef.current;
    const offCtx = offscreen.getContext('2d');

    if (!ctx || !offCtx) return;

    const width = canvas.width;
    const height = canvas.height;

    // Shift offscreen canvas up by 2 pixels (scrolling waterfall down -> up)
    offCtx.drawImage(offscreen, 0, 2, width, height - 2, 0, 0, width, height - 2);

    // Draw new frequency line at bottom (row height = 2px)
    const imgData = offCtx.createImageData(width, 2);
    const data = imgData.data;

    const bufferLength = floatFrequencyData.length;
    const maxDisplayHz = 1500; // Display up to 1500Hz on X-axis for high detail
    const binWidthHz = sampleRate / (bufferLength * 2);

    for (let x = 0; x < width; x++) {
      // Map x coordinate to frequency (0 Hz to 1500 Hz)
      const freq = (x / width) * maxDisplayHz;
      const bin = Math.floor(freq / binWidthHz);

      const db = (bin >= 0 && bin < bufferLength) ? floatFrequencyData[bin] : -100;
      const [r, g, b] = dbToColor(db, sensitivityDb);

      for (let py = 0; py < 2; py++) {
        const index = (py * width + x) * 4;
        data[index] = r;
        data[index + 1] = g;
        data[index + 2] = b;
        data[index + 3] = 255;
      }
    }

    offCtx.putImageData(imgData, 0, height - 2);

    // Copy offscreen canvas to main canvas
    ctx.drawImage(offscreen, 0, 0);

    // Overlay frequency guidelines & active target band
    const minX = (minFreqHz / maxDisplayHz) * width;
    const maxX = (maxFreqHz / maxDisplayHz) * width;

    // Highlight target mosquito band (glowing green/amber translucent overlay)
    ctx.fillStyle = 'rgba(34, 197, 94, 0.08)';
    ctx.fillRect(minX, 0, maxX - minX, height);

    ctx.strokeStyle = 'rgba(34, 197, 94, 0.4)';
    ctx.setLineDash([4, 4]);
    ctx.lineWidth = 1;

    // Min boundary line
    ctx.beginPath();
    ctx.moveTo(minX, 0);
    ctx.lineTo(minX, height);
    ctx.stroke();

    // Max boundary line
    ctx.beginPath();
    ctx.moveTo(maxX, 0);
    ctx.lineTo(maxX, height);
    ctx.stroke();
    ctx.setLineDash([]);

    // Peak frequency marker dot
    if (peakFreqHz > 0) {
      const peakX = (peakFreqHz / maxDisplayHz) * width;
      if (peakX > 0 && peakX < width) {
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.9)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(peakX, 0);
        ctx.lineTo(peakX, height);
        ctx.stroke();

        ctx.fillStyle = '#ef4444';
        ctx.font = 'bold 10px monospace';
        ctx.fillText(`${peakFreqHz}Hz`, Math.min(width - 50, peakX + 4), 14);
      }
    }
  }, [floatFrequencyData, minFreqHz, maxFreqHz, sampleRate, sensitivityDb, peakFreqHz]);

  return (
    <div className="relative w-full h-full bg-slate-950 rounded-xl overflow-hidden border border-slate-800 shadow-inner">
      <canvas
        ref={canvasRef}
        width={700}
        height={220}
        className="w-full h-full object-cover block"
      />

      {/* Axis Labels */}
      <div className="absolute top-2 left-3 flex items-center gap-2 px-2 py-1 rounded bg-slate-900/80 backdrop-blur border border-slate-800 text-[11px] font-mono text-slate-300">
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
        <span>Spettrogramma Waterfall (0 - 1500 Hz)</span>
      </div>

      <div className="absolute bottom-2 right-3 px-2 py-1 rounded bg-slate-900/80 backdrop-blur border border-slate-800 text-[10px] font-mono text-emerald-400">
        Banda Zanzara: {minFreqHz}-{maxFreqHz} Hz
      </div>

      {/* Frequency Ticks */}
      <div className="absolute bottom-0 left-0 right-0 flex justify-between px-3 text-[9px] font-mono text-slate-500 bg-slate-950/70 border-t border-slate-800/50 py-0.5">
        <span>0 Hz</span>
        <span>300 Hz</span>
        <span className="text-emerald-400 font-semibold">500 Hz</span>
        <span>750 Hz</span>
        <span>1000 Hz</span>
        <span>1500 Hz</span>
      </div>
    </div>
  );
};
