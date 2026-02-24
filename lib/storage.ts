import AsyncStorage from '@react-native-async-storage/async-storage';
import { z } from 'zod';
import { ScanResult } from './classification';

const PROFILE_KEY = '@ricequal_profile';
const SCANS_KEY = '@ricequal_scans';
const MAX_SCANS = 100;

// --- Zod Schemas ---

export const userProfileSchema = z.object({
  fullName: z.string(),
  role: z.enum(['Farmer', 'Trader', 'Miller', 'Quality Inspector', 'Other']),
  organisation: z.string(),
  createdAt: z.string(),
});

export type UserProfile = z.infer<typeof userProfileSchema>;

export const rawMetricsSchema = z.object({
  totalGrains: z.number(),
  brokenGrains: z.number(),
  longGrains: z.number(),
  mediumGrains: z.number(),
  blackPct: z.number(),
  chalkyPct: z.number(),
  redPct: z.number(),
  yellowPct: z.number(),
  greenPct: z.number(),
  avgLength: z.number(),
  avgWidth: z.number(),
  lwr: z.number(),
  cielabL: z.number(),
  cielabA: z.number(),
  cielabB: z.number(),
});

export const derivedClassificationsSchema = z.object({
  millingGrade: z.enum(['Premium', 'Grade 1', 'Grade 2', 'Grade 3', 'Below Grade']),
  grainShape: z.enum(['Bold', 'Medium', 'Slender']),
  grainLengthClass: z.enum(['Long Grain', 'Medium Grain', 'Short', 'Mixed']),
  chalkinessStatus: z.enum(['Not Chalky', 'Chalky']),
  consistencyStatus: z.enum(['Consistent', 'Mixed']),
  defectFlags: z.array(z.string()),
});

export const scanResultSchema = z.object({
  id: z.string(),
  imageUri: z.string(),
  timestamp: z.string(),
  latitude: z.number().optional(),
  longitude: z.number().optional(),
  rawMetrics: rawMetricsSchema,
  derived: derivedClassificationsSchema,
  modelVersion: z.string(),
});

// --- Storage Functions ---

export async function saveProfile(profile: UserProfile): Promise<void> {
  await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

export async function getProfile(): Promise<UserProfile | null> {
  const data = await AsyncStorage.getItem(PROFILE_KEY);
  if (!data) return null;

  const result = userProfileSchema.safeParse(JSON.parse(data));
  if (!result.success) {
    console.warn('Corrupt profile data, clearing:', result.error.message);
    await AsyncStorage.removeItem(PROFILE_KEY);
    return null;
  }
  return result.data;
}

export async function clearProfile(): Promise<void> {
  await AsyncStorage.removeItem(PROFILE_KEY);
  await AsyncStorage.removeItem(SCANS_KEY);
}

export async function getScans(): Promise<ScanResult[]> {
  const data = await AsyncStorage.getItem(SCANS_KEY);
  if (!data) return [];

  const parsed = JSON.parse(data);
  if (!Array.isArray(parsed)) {
    console.warn('Corrupt scans data (not an array), clearing.');
    await AsyncStorage.removeItem(SCANS_KEY);
    return [];
  }

  const validScans: ScanResult[] = [];
  for (const item of parsed) {
    const result = scanResultSchema.safeParse(item);
    if (result.success) {
      validScans.push(result.data as ScanResult);
    } else {
      console.warn('Skipping invalid scan entry:', result.error.message);
    }
  }
  return validScans;
}

export async function saveScan(scan: ScanResult): Promise<void> {
  const scans = await getScans();
  scans.unshift(scan);
  if (scans.length > MAX_SCANS) {
    scans.pop();
  }
  await AsyncStorage.setItem(SCANS_KEY, JSON.stringify(scans));
}

export async function getScanById(id: string): Promise<ScanResult | null> {
  const scans = await getScans();
  return scans.find(s => s.id === id) || null;
}

export async function deleteScan(id: string): Promise<void> {
  const scans = await getScans();
  const filtered = scans.filter(s => s.id !== id);
  await AsyncStorage.setItem(SCANS_KEY, JSON.stringify(filtered));
}

export async function clearAllScans(): Promise<void> {
  await AsyncStorage.removeItem(SCANS_KEY);
}
