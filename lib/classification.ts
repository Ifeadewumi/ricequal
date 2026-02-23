export interface RawMetrics {
  totalGrains: number;
  brokenGrains: number;
  longGrains: number;
  mediumGrains: number;
  blackPct: number;
  chalkyPct: number;
  redPct: number;
  yellowPct: number;
  greenPct: number;
  avgLength: number;
  avgWidth: number;
  lwr: number;
  cielabL: number;
  cielabA: number;
  cielabB: number;
}

export interface DerivedClassifications {
  millingGrade: 'Premium' | 'Grade 1' | 'Grade 2' | 'Grade 3' | 'Below Grade';
  grainShape: 'Bold' | 'Medium' | 'Slender';
  grainLengthClass: 'Long Grain' | 'Medium Grain' | 'Short' | 'Mixed';
  chalkinessStatus: 'Not Chalky' | 'Chalky';
  consistencyStatus: 'Consistent' | 'Mixed';
  defectFlags: string[];
}

export interface ScanResult {
  id: string;
  imageUri: string;
  timestamp: string;
  latitude?: number;
  longitude?: number;
  rawMetrics: RawMetrics;
  derived: DerivedClassifications;
  modelVersion: string;
}

export const MODEL_VERSION = 'UNIDO-AR-v1.0-Stub (ONNX models pending)';

export function classifyMillingGrade(brokenPct: number): DerivedClassifications['millingGrade'] {
  if (brokenPct < 5) return 'Premium';
  if (brokenPct <= 10) return 'Grade 1';
  if (brokenPct <= 15) return 'Grade 2';
  if (brokenPct <= 20) return 'Grade 3';
  return 'Below Grade';
}

export function classifyGrainShape(lwr: number): DerivedClassifications['grainShape'] {
  if (lwr < 2.1) return 'Bold';
  if (lwr <= 2.9) return 'Medium';
  return 'Slender';
}

export function classifyGrainLengthClass(
  longPct: number,
  mediumPct: number,
  shortPct: number
): DerivedClassifications['grainLengthClass'] {
  if (longPct > 90) return 'Long Grain';
  if (mediumPct > 90) return 'Medium Grain';
  if (shortPct > 90) return 'Short';
  return 'Mixed';
}

export function classifyChalkinessStatus(chalkyPct: number): DerivedClassifications['chalkinessStatus'] {
  return chalkyPct < 20 ? 'Not Chalky' : 'Chalky';
}

export function getDefectFlags(metrics: RawMetrics): string[] {
  const flags: string[] = [];
  if (metrics.blackPct > 10) flags.push('Damaged or defective grains');
  if (metrics.greenPct > 10) flags.push('Immature grains');
  if (metrics.redPct > 10) flags.push('Grains with red strips');
  if (metrics.yellowPct > 10) flags.push('Fermented grains');
  return flags;
}

export function deriveClassifications(metrics: RawMetrics): DerivedClassifications {
  const totalGrains = metrics.totalGrains || 1;
  const brokenPct = (metrics.brokenGrains / totalGrains) * 100;
  const longPct = (metrics.longGrains / totalGrains) * 100;
  const mediumPct = (metrics.mediumGrains / totalGrains) * 100;
  const shortPct = ((totalGrains - metrics.longGrains - metrics.mediumGrains - metrics.brokenGrains) / totalGrains) * 100;

  const millingGrade = classifyMillingGrade(brokenPct);
  const grainShape = classifyGrainShape(metrics.lwr);
  const grainLengthClass = classifyGrainLengthClass(longPct, mediumPct, shortPct);
  const chalkinessStatus = classifyChalkinessStatus(metrics.chalkyPct);
  const defectFlags = getDefectFlags(metrics);

  const isConsistent = grainLengthClass !== 'Mixed' && defectFlags.length === 0;

  return {
    millingGrade,
    grainShape,
    grainLengthClass,
    chalkinessStatus,
    consistencyStatus: isConsistent ? 'Consistent' : 'Mixed',
    defectFlags,
  };
}

export function getGradeColor(grade: DerivedClassifications['millingGrade']): string {
  switch (grade) {
    case 'Premium': return '#16A34A';
    case 'Grade 1': return '#2563EB';
    case 'Grade 2': return '#F59E0B';
    case 'Grade 3': return '#DC2626';
    case 'Below Grade': return '#6B7280';
    default: {
      const _exhaustiveCheck: never = grade;
      return '#6B7280';
    }
  }
}
