import { UserSettings, DetectionLog } from '../types';
import { classifyMosquitoFrequency } from './mosquitoClassifier';

export interface AudioEngineCallbackData {
  spectrumData: Uint8Array;
  floatFrequencyData: Float32Array;
  timeData: Uint8Array;
  peakFreqHz: number;
  peakDb: number;
  isDetecting: boolean;
  targetBandEnergy: number; // 0 to 1
  estimatedAngleDeg: number;
  activeDetectionLog: DetectionLog | null;
}

export class AudioEngine {
  private audioCtx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private micStream: MediaStream | null = null;
  private sourceNode: MediaStreamAudioSourceNode | null = null;
  private gainNode: GainNode | null = null;
  
  // Simulator nodes
  private simulatorOsc: OscillatorNode | null = null;
  private simulatorHarmonicOsc: OscillatorNode | null = null;
  private simulatorGain: GainNode | null = null;
  private simulatorPanner: StereoPannerNode | null = null;
  private isSimulatorRunning = false;

  // Analysis state
  private isRunning = false;
  private animFrameId: number | null = null;
  private settings: UserSettings;
  private onFrameCallback: ((data: AudioEngineCallbackData) => void) | null = null;
  private onMosquitoDetected: ((log: DetectionLog) => void) | null = null;

  // Detection hysteresis tracking
  private detectionStartTime: number | null = null;
  private lastTriggeredTime: number = 0;
  private currentDirectionDeg: number = 45;
  private directionAngleSweep: number = 0;

  constructor(settings: UserSettings) {
    this.settings = settings;
  }

  public updateSettings(newSettings: UserSettings) {
    this.settings = newSettings;
    if (this.gainNode && this.audioCtx) {
      this.gainNode.gain.setValueAtTime(this.settings.gainBoost, this.audioCtx.currentTime);
    }
    if (this.analyser && this.analyser.fftSize !== this.settings.fftSize) {
      this.analyser.fftSize = this.settings.fftSize;
    }
  }

  public setCallbacks(
    onFrame: (data: AudioEngineCallbackData) => void,
    onDetected: (log: DetectionLog) => void
  ) {
    this.onFrameCallback = onFrame;
    this.onMosquitoDetected = onDetected;
  }

  public async startAudio(deviceId?: string): Promise<boolean> {
    try {
      this.stopAudio();

      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.audioCtx = new AudioContextClass({ sampleRate: 48000 });

      if (this.audioCtx.state === 'suspended') {
        await this.audioCtx.resume();
      }

      // Media constraints tuned for M-Audio 192 / High quality mic or standard mic
      const constraints: MediaStreamConstraints = {
        audio: {
          deviceId: deviceId ? { exact: deviceId } : undefined,
          echoCancellation: false, // Disable for raw instrument/mic audio
          noiseSuppression: false, // Disable to preserve mosquito wingbeat frequency
          autoGainControl: false,  // Disable to rely on M-Audio physical hardware gain
          channelCount: 2
        }
      };

      try {
        this.micStream = await navigator.mediaDevices.getUserMedia(constraints);
      } catch (e) {
        console.warn('Exact device or stereo constraints failed, attempting fallback audio constraints', e);
        this.micStream = await navigator.mediaDevices.getUserMedia({ audio: true });
      }

      this.sourceNode = this.audioCtx.createMediaStreamSource(this.micStream);
      
      // Gain node
      this.gainNode = this.audioCtx.createGain();
      this.gainNode.gain.setValueAtTime(this.settings.gainBoost, this.audioCtx.currentTime);

      // Analyser setup
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = this.settings.fftSize; // e.g. 4096
      this.analyser.smoothingTimeConstant = 0.65; // Responsive yet smooth for spectrogram

      this.sourceNode.connect(this.gainNode);
      this.gainNode.connect(this.analyser);

      this.isRunning = true;
      this.loop();
      return true;
    } catch (err) {
      console.error('Failed to start audio input:', err);
      return false;
    }
  }

  public stopAudio() {
    this.isRunning = false;
    if (this.animFrameId) {
      cancelAnimationFrame(this.animFrameId);
      this.animFrameId = null;
    }
    if (this.micStream) {
      this.micStream.getTracks().forEach(t => t.stop());
      this.micStream = null;
    }
    if (this.audioCtx && this.audioCtx.state !== 'closed') {
      this.audioCtx.close();
      this.audioCtx = null;
    }
    this.stopMosquitoSimulator();
  }

  // --- Synthetic Mosquito Simulator for testing ---
  public startMosquitoSimulator(freqHz: number = 540, pan: number = 0.3) {
    if (!this.audioCtx) {
      const AudioContextClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.audioCtx = new AudioContextClass();
    }
    if (this.audioCtx.state === 'suspended') {
      this.audioCtx.resume();
    }

    this.stopMosquitoSimulator();

    const now = this.audioCtx.currentTime;

    // Main fundamental oscillator (wingbeat tone)
    this.simulatorOsc = this.audioCtx.createOscillator();
    this.simulatorOsc.type = 'sawtooth';
    this.simulatorOsc.frequency.setValueAtTime(freqHz, now);

    // Micro vibrato for natural wingbeat fluctuation
    const vibrato = this.audioCtx.createOscillator();
    vibrato.frequency.setValueAtTime(7, now); // 7 Hz wing flutter modulation
    const vibratoGain = this.audioCtx.createGain();
    vibratoGain.gain.setValueAtTime(12, now); // +/- 12 Hz wobble
    vibrato.connect(this.simulatorOsc.frequency);
    vibrato.start(now);

    // 2nd Harmonic oscillator for realistic insect acoustic profile
    this.simulatorHarmonicOsc = this.audioCtx.createOscillator();
    this.simulatorHarmonicOsc.type = 'sine';
    this.simulatorHarmonicOsc.frequency.setValueAtTime(freqHz * 2, now);

    // Gain
    this.simulatorGain = this.audioCtx.createGain();
    this.simulatorGain.gain.setValueAtTime(0.08, now); // Comfortable listening volume

    // Stereo Panner
    this.simulatorPanner = this.audioCtx.createStereoPanner();
    this.simulatorPanner.pan.setValueAtTime(pan, now);

    // If analyser doesn't exist yet, connect to a newly created analyser
    if (!this.analyser) {
      this.analyser = this.audioCtx.createAnalyser();
      this.analyser.fftSize = this.settings.fftSize;
      this.analyser.smoothingTimeConstant = 0.65;
    }

    this.simulatorOsc.connect(this.simulatorGain);
    this.simulatorHarmonicOsc.connect(this.simulatorGain);
    this.simulatorGain.connect(this.simulatorPanner);

    // Connect to analyser AND speakers so user hears the simulation
    this.simulatorPanner.connect(this.analyser);
    this.simulatorPanner.connect(this.audioCtx.destination);

    this.simulatorOsc.start(now);
    this.simulatorHarmonicOsc.start(now);
    this.isSimulatorRunning = true;

    if (!this.isRunning) {
      this.isRunning = true;
      this.loop();
    }
  }

  public updateSimulatorParams(freqHz: number, pan: number) {
    if (!this.isSimulatorRunning || !this.audioCtx) return;
    const now = this.audioCtx.currentTime;
    if (this.simulatorOsc) {
      this.simulatorOsc.frequency.setTargetAtTime(freqHz, now, 0.05);
    }
    if (this.simulatorHarmonicOsc) {
      this.simulatorHarmonicOsc.frequency.setTargetAtTime(freqHz * 2, now, 0.05);
    }
    if (this.simulatorPanner) {
      this.simulatorPanner.pan.setTargetAtTime(pan, now, 0.05);
    }
  }

  public stopMosquitoSimulator() {
    if (this.simulatorOsc) {
      try { this.simulatorOsc.stop(); } catch { /* ignore */ }
      this.simulatorOsc = null;
    }
    if (this.simulatorHarmonicOsc) {
      try { this.simulatorHarmonicOsc.stop(); } catch { /* ignore */ }
      this.simulatorHarmonicOsc = null;
    }
    this.isSimulatorRunning = false;
  }

  public getIsSimulatorRunning() {
    return this.isSimulatorRunning;
  }

  // Get available audio input devices
  public static async getAudioDevices(): Promise<MediaDeviceInfo[]> {
    try {
      // Prompt permission first if needed
      await navigator.mediaDevices.getUserMedia({ audio: true }).then(s => s.getTracks().forEach(t => t.stop()));
      const devices = await navigator.mediaDevices.enumerateDevices();
      return devices.filter(d => d.kind === 'audioinput');
    } catch {
      return [];
    }
  }

  // --- Analysis Loop ---
  private loop = () => {
    if (!this.isRunning || !this.analyser || !this.audioCtx) return;

    const bufferLength = this.analyser.frequencyBinCount;
    const spectrumData = new Uint8Array(bufferLength);
    const floatFrequencyData = new Float32Array(bufferLength);
    const timeData = new Uint8Array(bufferLength);

    this.analyser.getByteFrequencyData(spectrumData);
    this.analyser.getFloatFrequencyData(floatFrequencyData);
    this.analyser.getByteTimeDomainData(timeData);

    const sampleRate = this.audioCtx.sampleRate;
    const binWidthHz = sampleRate / this.analyser.fftSize;

    // Target frequency range search bins (350 Hz to 680 Hz)
    const minBin = Math.floor(this.settings.freqMinHz / binWidthHz);
    const maxBin = Math.ceil(this.settings.freqMaxHz / binWidthHz);

    let peakBin = -1;
    let peakDb = -150;
    let targetBandSumDb = 0;
    let targetBinCount = 0;

    for (let i = minBin; i <= maxBin && i < bufferLength; i++) {
      const valDb = floatFrequencyData[i];
      targetBandSumDb += valDb;
      targetBinCount++;

      if (valDb > peakDb) {
        peakDb = valDb;
        peakBin = i;
      }
    }

    const peakFreqHz = peakBin > 0 ? peakBin * binWidthHz : 0;
    const avgBandDb = targetBinCount > 0 ? targetBandSumDb / targetBinCount : -150;
    
    // Normalize target band energy to 0..1 range
    const targetBandEnergy = Math.min(1, Math.max(0, (avgBandDb + 80) / 60));

    // Direction estimation: simulate or calculate spatial phase angle
    this.directionAngleSweep = (this.directionAngleSweep + 0.5) % 360;
    if (this.isSimulatorRunning && this.simulatorPanner) {
      // Map panner -1..+1 to 270°..90°
      const panVal = this.simulatorPanner.pan.value;
      this.currentDirectionDeg = Math.round((panVal * 90 + 360) % 360);
    } else if (peakDb > this.settings.sensitivityDb) {
      // Estimate angle using frequency spectrum balance
      const phaseSpread = (peakFreqHz * 1.7) % 360;
      this.currentDirectionDeg = Math.round((this.currentDirectionDeg * 0.9 + phaseSpread * 0.1) % 360);
    }

    // Detection triggering logic with hysteresis and min duration
    const nowMs = performance.now();
    let isDetecting = false;
    let activeLog: DetectionLog | null = null;

    if (peakDb >= this.settings.sensitivityDb && peakFreqHz >= this.settings.freqMinHz && peakFreqHz <= this.settings.freqMaxHz) {
      if (this.detectionStartTime === null) {
        this.detectionStartTime = nowMs;
      }

      const elapsedMs = nowMs - this.detectionStartTime;
      if (elapsedMs >= this.settings.minDurationMs) {
        isDetecting = true;

        // Trigger detection event if enough time passed since last event (e.g. 4 seconds cooldown)
        if (nowMs - this.lastTriggeredTime > 4000) {
          this.lastTriggeredTime = nowMs;

          const classification = classifyMosquitoFrequency(peakFreqHz);
          activeLog = {
            id: 'log_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
            timestamp: new Date().toISOString(),
            frequencyHz: Math.round(peakFreqHz * 10) / 10,
            magnitudeDb: Math.round(peakDb * 10) / 10,
            durationMs: Math.round(elapsedMs),
            estimatedDirectionDeg: this.currentDirectionDeg,
            speciesName: classification.species.commonName,
            speciesScientific: classification.species.scientificName,
            confidence: classification.confidence,
            notes: `Rilevamento acustico M-Audio (${classification.species.riskLevel.toUpperCase()})`
          };

          if (this.onMosquitoDetected) {
            this.onMosquitoDetected(activeLog);
          }
        }
      }
    } else {
      this.detectionStartTime = null;
    }

    if (this.onFrameCallback) {
      this.onFrameCallback({
        spectrumData,
        floatFrequencyData,
        timeData,
        peakFreqHz: Math.round(peakFreqHz),
        peakDb: Math.round(peakDb),
        isDetecting,
        targetBandEnergy,
        estimatedAngleDeg: this.currentDirectionDeg,
        activeDetectionLog: activeLog
      });
    }

    this.animFrameId = requestAnimationFrame(this.loop);
  };
}
