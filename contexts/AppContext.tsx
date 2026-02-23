import { createContext, useContext, useState, useEffect, useMemo, ReactNode, useCallback } from 'react';
import { UserProfile, getProfile, saveProfile, clearProfile, getScans, saveScan, deleteScan, clearAllScans } from '@/lib/storage';
import { ScanResult } from '@/lib/classification';

interface AppContextValue {
  profile: UserProfile | null;
  profileLoading: boolean;
  scans: ScanResult[];
  scansLoading: boolean;
  setUserProfile: (profile: UserProfile) => Promise<void>;
  logout: () => Promise<void>;
  addScan: (scan: ScanResult) => Promise<void>;
  removeScan: (id: string) => Promise<void>;
  clearScans: () => Promise<void>;
  getScanById: (id: string) => ScanResult | undefined;
  refreshScans: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(true);
  const [scans, setScans] = useState<ScanResult[]>([]);
  const [scansLoading, setScansLoading] = useState(true);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    try {
      const [p, s] = await Promise.all([getProfile(), getScans()]);
      setProfile(p);
      setScans(s);
    } catch (e) {
      console.error('Failed to load data:', e);
    } finally {
      setProfileLoading(false);
      setScansLoading(false);
    }
  }

  const setUserProfile = useCallback(async (p: UserProfile) => {
    await saveProfile(p);
    setProfile(p);
  }, []);

  const logout = useCallback(async () => {
    await clearProfile();
    setProfile(null);
    setScans([]);
  }, []);

  const addScan = useCallback(async (scan: ScanResult) => {
    await saveScan(scan);
    setScans(prev => {
      const updated = [scan, ...prev];
      return updated.slice(0, 100);
    });
  }, []);

  const removeScan = useCallback(async (id: string) => {
    await deleteScan(id);
    setScans(prev => prev.filter(s => s.id !== id));
  }, []);

  const clearScans = useCallback(async () => {
    await clearAllScans();
    setScans([]);
  }, []);

  const getScanByIdFn = useCallback((id: string) => {
    return scans.find(s => s.id === id);
  }, [scans]);

  const refreshScans = useCallback(async () => {
    const s = await getScans();
    setScans(s);
  }, []);

  const value = useMemo(() => ({
    profile,
    profileLoading,
    scans,
    scansLoading,
    setUserProfile,
    logout,
    addScan,
    removeScan,
    clearScans,
    getScanById: getScanByIdFn,
    refreshScans,
  }), [profile, profileLoading, scans, scansLoading, setUserProfile, logout, addScan, removeScan, clearScans, getScanByIdFn, refreshScans]);

  return (
    <AppContext.Provider value={value}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
}
