import AsyncStorage from '@react-native-async-storage/async-storage';
import { ScanResult } from './classification';

const PROFILE_KEY = '@ricequal_profile';
const SCANS_KEY = '@ricequal_scans';
const MAX_SCANS = 100;

export interface UserProfile {
  fullName: string;
  role: 'Farmer' | 'Trader' | 'Miller' | 'Quality Inspector' | 'Other';
  organisation: string;
  createdAt: string;
}

export async function saveProfile(profile: UserProfile): Promise<void> {
  await AsyncStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
}

export async function getProfile(): Promise<UserProfile | null> {
  const data = await AsyncStorage.getItem(PROFILE_KEY);
  return data ? JSON.parse(data) : null;
}

export async function clearProfile(): Promise<void> {
  await AsyncStorage.removeItem(PROFILE_KEY);
  await AsyncStorage.removeItem(SCANS_KEY);
}

export async function getScans(): Promise<ScanResult[]> {
  const data = await AsyncStorage.getItem(SCANS_KEY);
  return data ? JSON.parse(data) : [];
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
