import { RawMetrics, ScanResult, deriveClassifications, MODEL_VERSION } from './classification';
import { runOnnxInference, RiceType } from './onnxInference';
import * as Crypto from 'expo-crypto';

export async function analyzeImage(
  imageUri: string,
  latitude?: number,
  longitude?: number,
  riceType: RiceType = 'White'
): Promise<ScanResult> {
  const metrics: RawMetrics = await runOnnxInference(imageUri, riceType);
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
