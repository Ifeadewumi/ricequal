import { RawMetrics, ScanResult, deriveClassifications, MODEL_VERSION } from './classification';
import * as Crypto from 'expo-crypto';

export async function analyzeImage(imageUri: string, latitude?: number, longitude?: number): Promise<ScanResult> {
  await new Promise(resolve => setTimeout(resolve, 1500 + Math.random() * 1500));

  const totalGrains = Math.floor(180 + Math.random() * 120);
  const brokenPct = 2 + Math.random() * 18;
  const brokenGrains = Math.floor(totalGrains * (brokenPct / 100));
  const remaining = totalGrains - brokenGrains;
  const longGrains = Math.floor(remaining * (0.5 + Math.random() * 0.45));
  const mediumGrains = remaining - longGrains;

  const avgLength = parseFloat((5.5 + Math.random() * 2.5).toFixed(2));
  const avgWidth = parseFloat((1.8 + Math.random() * 1.2).toFixed(2));

  const metrics: RawMetrics = {
    totalGrains,
    brokenGrains,
    longGrains,
    mediumGrains,
    blackPct: parseFloat((Math.random() * 15).toFixed(1)),
    chalkyPct: parseFloat((Math.random() * 30).toFixed(1)),
    redPct: parseFloat((Math.random() * 12).toFixed(1)),
    yellowPct: parseFloat((Math.random() * 8).toFixed(1)),
    greenPct: parseFloat((Math.random() * 10).toFixed(1)),
    avgLength,
    avgWidth,
    lwr: parseFloat((avgLength / avgWidth).toFixed(2)),
    cielabL: parseFloat((60 + Math.random() * 30).toFixed(1)),
    cielabA: parseFloat((-2 + Math.random() * 6).toFixed(1)),
    cielabB: parseFloat((8 + Math.random() * 15).toFixed(1)),
  };

  const derived = deriveClassifications(metrics);

  return {
    id: Crypto.randomUUID(),
    imageUri,
    timestamp: new Date().toISOString(),
    latitude,
    longitude,
    rawMetrics: metrics,
    derived,
    modelVersion: MODEL_VERSION,
  };
}
