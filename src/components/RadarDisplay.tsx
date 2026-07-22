import React, { useEffect, useRef } from 'react';

interface RadarDisplayProps {
  angleDeg: number;
  isDetecting: boolean;
  magnitudeDb: number;
  peakFreqHz: number;
  speciesName?: string;
}

export const RadarDisplay: React.FC<RadarDisplayProps> = ({
  angleDeg,
  isDetecting,
  magnitudeDb,
  peakFreqHz,
  speciesName
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sweepAngleRef = useRef<number>(0);
  const blipsRef = useRef<{ angle: number; dist: number; alpha: number; label: string }[]>([]);

  useEffect(() => {
    let animId: number;

    const render = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const width = canvas.width;
      const height = canvas.height;
      const centerX = width / 2;
      const centerY = height / 2;
      const radius = Math.min(centerX, centerY) - 25;

      // Clear dark tactical background
      ctx.fillStyle = '#060a12';
      ctx.fillRect(0, 0, width, height);

      // Draw concentric radar rings
      const rings = [0.25, 0.5, 0.75, 1.0];
      rings.forEach((rRatio, idx) => {
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius * rRatio, 0, Math.PI * 2);
        ctx.strokeStyle = idx === 3 ? 'rgba(34, 197, 94, 0.4)' : 'rgba(34, 197, 94, 0.15)';
        ctx.lineWidth = 1;
        ctx.setLineDash(idx % 2 === 0 ? [] : [3, 3]);
        ctx.stroke();
        ctx.setLineDash([]);

        // Ring distance labels
        ctx.fillStyle = 'rgba(34, 197, 94, 0.5)';
        ctx.font = '9px monospace';
        ctx.fillText(`${(rRatio * 3).toFixed(1)}m`, centerX + 4, centerY - radius * rRatio + 10);
      });

      // Crosshairs & Degrees
      ctx.strokeStyle = 'rgba(34, 197, 94, 0.2)';
      ctx.lineWidth = 1;

      // Vertical line (N - S)
      ctx.beginPath();
      ctx.moveTo(centerX, centerY - radius - 8);
      ctx.lineTo(centerX, centerY + radius + 8);
      ctx.stroke();

      // Horizontal line (W - E)
      ctx.beginPath();
      ctx.moveTo(centerX - radius - 8, centerY);
      ctx.lineTo(centerX + radius + 8, centerY);
      ctx.stroke();

      // Compass labels
      ctx.fillStyle = '#22c55e';
      ctx.font = 'bold 11px monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('N (0°)', centerX, centerY - radius - 14);
      ctx.fillText('S (180°)', centerX, centerY + radius + 14);
      ctx.fillText('E (90°)', centerX + radius + 18, centerY);
      ctx.fillText('W (270°)', centerX - radius - 18, centerY);

      // Sweeping radar beam
      sweepAngleRef.current = (sweepAngleRef.current + 2.5) % 360;
      const sweepRad = (sweepAngleRef.current - 90) * (Math.PI / 180);

      // Beam gradient trail
      const sweepGradient = ctx.createConicGradient(sweepRad, centerX, centerY);
      sweepGradient.addColorStop(0, 'rgba(34, 197, 94, 0.35)');
      sweepGradient.addColorStop(0.12, 'rgba(34, 197, 94, 0.08)');
      sweepGradient.addColorStop(0.3, 'rgba(34, 197, 94, 0.0)');

      ctx.fillStyle = sweepGradient;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius, 0, Math.PI * 2);
      ctx.fill();

      // Leading edge ray line
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(centerX, centerY);
      ctx.lineTo(centerX + Math.cos(sweepRad) * radius, centerY + Math.sin(sweepRad) * radius);
      ctx.stroke();

      // Add new target blip if active detection occurs
      if (isDetecting && Math.random() < 0.3) {
        // Distance approximation from magnitude (closer = lower distance ratio)
        const distRatio = Math.max(0.2, Math.min(0.85, 1 - (magnitudeDb + 70) / 50));
        blipsRef.current.push({
          angle: angleDeg,
          dist: distRatio,
          alpha: 1.0,
          label: speciesName || `${peakFreqHz}Hz`
        });
      }

      // Render & update target blips
      blipsRef.current.forEach((blip, i) => {
        const rad = (blip.angle - 90) * (Math.PI / 180);
        const bx = centerX + Math.cos(rad) * (radius * blip.dist);
        const by = centerY + Math.sin(rad) * (radius * blip.dist);

        // Glowing red target circle
        ctx.beginPath();
        ctx.arc(bx, by, 7, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(239, 68, 68, ${blip.alpha})`;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(bx, by, 12, 0, Math.PI * 2);
        ctx.strokeStyle = `rgba(239, 68, 68, ${blip.alpha * 0.6})`;
        ctx.lineWidth = 1.5;
        ctx.stroke();

        // Target label
        ctx.fillStyle = `rgba(255, 255, 255, ${blip.alpha})`;
        ctx.font = '10px monospace';
        ctx.textAlign = 'left';
        ctx.fillText(`${blip.angle}° (${Math.round(blip.dist * 3)}m)`, bx + 10, by - 4);

        // Decay blip alpha over time
        blip.alpha -= 0.008;
      });

      // Filter expired blips
      blipsRef.current = blipsRef.current.filter(b => b.alpha > 0);

      // Current active vector line if detecting
      if (isDetecting) {
        const activeRad = (angleDeg - 90) * (Math.PI / 180);
        ctx.strokeStyle = '#ef4444';
        ctx.setLineDash([4, 2]);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(centerX, centerY);
        ctx.lineTo(centerX + Math.cos(activeRad) * radius, centerY + Math.sin(activeRad) * radius);
        ctx.stroke();
        ctx.setLineDash([]);
      }

      animId = requestAnimationFrame(render);
    };

    render();
    return () => cancelAnimationFrame(animId);
  }, [angleDeg, isDetecting, magnitudeDb, peakFreqHz, speciesName]);

  return (
    <div className="relative flex flex-col items-center justify-center p-3 bg-slate-950 rounded-xl border border-slate-800 shadow-xl overflow-hidden">
      <div className="absolute top-3 left-3 flex items-center gap-2 px-2 py-1 bg-slate-900/90 rounded border border-slate-800 text-[11px] font-mono text-emerald-400">
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping"></span>
        <span>RADAR ACUSTICO DIREZIONALE 360°</span>
      </div>

      <div className="absolute top-3 right-3 text-[11px] font-mono px-2 py-1 rounded bg-slate-900/90 border border-slate-800 text-slate-300">
        AZIMUTH: <span className="text-emerald-400 font-bold">{angleDeg}°</span>
      </div>

      <canvas
        ref={canvasRef}
        width={310}
        height={310}
        className="my-2 block max-w-full"
      />

      <div className="w-full flex justify-between items-center px-3 py-1 bg-slate-900/80 rounded border border-slate-800/80 text-[10px] font-mono text-slate-400">
        <span>Sorgente AKG P120 / M-Audio 192</span>
        <span className={isDetecting ? "text-red-400 font-bold animate-pulse" : "text-emerald-400"}>
          {isDetecting ? "⚠️ SORGENTE IDENTIFICATA" : "SCANSIONE ATTIVA"}
        </span>
      </div>
    </div>
  );
};
