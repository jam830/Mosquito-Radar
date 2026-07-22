import { MosquitoSpeciesInfo } from '../types';

export const MOSQUITO_SPECIES: MosquitoSpeciesInfo[] = [
  {
    id: 'aedes_albopictus',
    scientificName: 'Aedes albopictus',
    commonName: 'Zanzara Tigre',
    freqRangeHz: [520, 660],
    peakFreqHz: 585,
    riskLevel: 'molto_alta',
    description: 'Molto aggressiva di giorno. Frequenza del ronzio acuta (520-660 Hz).',
    color: '#ef4444' // Red
  },
  {
    id: 'culex_pipiens',
    scientificName: 'Culex pipiens',
    commonName: 'Zanzara Comune Nostrana',
    freqRangeHz: [440, 540],
    peakFreqHz: 490,
    riskLevel: 'alta',
    description: 'Attiva principalmente nelle ore notturne e al crepuscolo. Ronzio tono medio (440-540 Hz).',
    color: '#f97316' // Orange
  },
  {
    id: 'anopheles_maculipennis',
    scientificName: 'Anopheles maculipennis',
    commonName: 'Zanzara Anofele',
    freqRangeHz: [360, 460],
    peakFreqHz: 410,
    riskLevel: 'media',
    description: 'Attiva di notte, ronzio a frequenza più bassa e profonda (360-460 Hz).',
    color: '#eab308' // Yellow
  },
  {
    id: 'aedes_aegypti',
    scientificName: 'Aedes aegypti',
    commonName: 'Zanzara della Febbre Gialla',
    freqRangeHz: [480, 580],
    peakFreqHz: 535,
    riskLevel: 'alta',
    description: 'Specie invasiva con battito alare intermedio (480-580 Hz).',
    color: '#a855f7' // Purple
  },
  {
    id: 'culiseta_annulata',
    scientificName: 'Culiseta annulata',
    commonName: 'Zanzara Gigante delle Cantine',
    freqRangeHz: [320, 410],
    peakFreqHz: 365,
    riskLevel: 'bassa',
    description: 'Di grandi dimensioni, ronzio grave a bassa frequenza (320-410 Hz).',
    color: '#06b6d4' // Cyan
  }
];

export function classifyMosquitoFrequency(freqHz: number): {
  species: MosquitoSpeciesInfo;
  confidence: number;
} {
  let bestMatch = MOSQUITO_SPECIES[1]; // Default Culex
  let bestScore = 0;

  for (const species of MOSQUITO_SPECIES) {
    const [min, max] = species.freqRangeHz;
    if (freqHz >= min && freqHz <= max) {
      // Calculate closeness to peak frequency
      const distance = Math.abs(freqHz - species.peakFreqHz);
      const maxDistance = (max - min) / 2;
      const score = Math.max(0.4, 1 - (distance / maxDistance) * 0.6);

      if (score > bestScore) {
        bestScore = score;
        bestMatch = species;
      }
    }
  }

  // Fallback if slightly out of bounds but within mosquito spectrum
  if (bestScore === 0) {
    if (freqHz > 600) {
      bestMatch = MOSQUITO_SPECIES[0]; // Tigre
      bestScore = 0.55;
    } else if (freqHz < 400) {
      bestMatch = MOSQUITO_SPECIES[4]; // Culiseta
      bestScore = 0.5;
    } else {
      bestMatch = MOSQUITO_SPECIES[1]; // Culex
      bestScore = 0.6;
    }
  }

  return {
    species: bestMatch,
    confidence: Math.round(bestScore * 100) / 100
  };
}
