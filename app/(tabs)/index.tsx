import { View, Text, Pressable, StyleSheet, Platform, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { useAppInsets } from '@/lib/useAppInsets';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useApp } from '@/contexts/AppContext';
import { getGradeColor } from '@/lib/classification';

export default function HomeScreen() {
  const { topInset, bottomInset } = useAppInsets();
  const { profile, scans } = useApp();

  const firstName = profile?.fullName?.split(' ')[0] || 'User';
  const recentScans = scans.slice(0, 3);
  const totalScans = scans.length;

  return (
    <View style={[styles.container, { paddingTop: topInset }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: 100 + bottomInset }]}
      >
        <View style={styles.greetingSection}>
          <View>
            <Text style={styles.greeting}>Hello, {firstName}</Text>
            <Text style={styles.greetingSub}>{profile?.role} {profile?.organisation ? `at ${profile.organisation}` : ''}</Text>
          </View>
          <View style={styles.scanCountBadge}>
            <Text style={styles.scanCountNumber}>{totalScans}</Text>
            <Text style={styles.scanCountLabel}>scans</Text>
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [styles.scanButton, pressed && styles.scanButtonPressed]}
          onPress={() => { router.push('/(tabs)/capture'); if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium); }}
          testID="new-scan-button"
          accessibilityRole="button"
          accessibilityLabel="New Quality Scan. Photograph a rice sample for instant analysis"
        >
          <View style={styles.scanButtonIcon}>
            <Ionicons name="camera" size={28} color={Colors.surface} />
          </View>
          <View style={styles.scanButtonContent}>
            <Text style={styles.scanButtonTitle}>New Quality Scan</Text>
            <Text style={styles.scanButtonSub}>Photograph a rice sample for instant analysis</Text>
          </View>
          <Ionicons name="chevron-forward" size={20} color={Colors.surface} />
        </Pressable>

        <View style={styles.tipsSection}>
          <Text style={styles.sectionTitle}>Capture Tips</Text>
          <View style={styles.tipsGrid}>
            <View style={styles.tipCard}>
              <View style={[styles.tipIconContainer, { backgroundColor: '#DBEAFE' }]}>
                <MaterialCommunityIcons name="rectangle-outline" size={22} color="#2563EB" />
              </View>
              <Text style={styles.tipText}>Use a blue background</Text>
            </View>
            <View style={styles.tipCard}>
              <View style={[styles.tipIconContainer, { backgroundColor: '#FEF3C7' }]}>
                <MaterialCommunityIcons name="grain" size={22} color="#D97706" />
              </View>
              <Text style={styles.tipText}>Spread grains in a single layer</Text>
            </View>
            <View style={styles.tipCard}>
              <View style={[styles.tipIconContainer, { backgroundColor: '#FCE7F3' }]}>
                <Ionicons name="sunny-outline" size={22} color="#DB2777" />
              </View>
              <Text style={styles.tipText}>Good lighting, no shadows</Text>
            </View>
            <View style={styles.tipCard}>
              <View style={[styles.tipIconContainer, { backgroundColor: '#E8F5EE' }]}>
                <Ionicons name="scan-outline" size={22} color={Colors.primary} />
              </View>
              <Text style={styles.tipText}>Keep camera steady and focused</Text>
            </View>
          </View>
        </View>

        {recentScans.length > 0 ? (
          <View style={styles.recentSection}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Recent Scans</Text>
              <Pressable onPress={() => router.push('/(tabs)/history')} accessibilityRole="link" accessibilityLabel="See all scans">
                <Text style={styles.seeAllText}>See all</Text>
              </Pressable>
            </View>
            {recentScans.map((scan) => {
              const gradeColor = getGradeColor(scan.derived.millingGrade);
              const date = new Date(scan.timestamp);
              return (
                <Pressable
                  key={scan.id}
                  style={({ pressed }) => [styles.recentCard, pressed && { opacity: 0.8 }]}
                  onPress={() => router.push({ pathname: '/results/[id]', params: { id: scan.id } })}
                  accessibilityRole="button"
                  accessibilityLabel={`${scan.derived.millingGrade} scan, ${scan.derived.grainLengthClass}, ${scan.rawMetrics.totalGrains} grains`}
                >
                  <View style={[styles.gradeDot, { backgroundColor: gradeColor }]} />
                  <View style={styles.recentCardContent}>
                    <Text style={styles.recentGrade}>{scan.derived.millingGrade}</Text>
                    <Text style={styles.recentMeta}>
                      {scan.derived.grainLengthClass} / {scan.derived.grainShape} / {scan.rawMetrics.totalGrains} grains
                    </Text>
                  </View>
                  <Text style={styles.recentDate}>
                    {date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' })}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ) : (
          <View style={styles.emptySection}>
            <Ionicons name="leaf-outline" size={40} color={Colors.textTertiary} />
            <Text style={styles.emptyTitle}>No scans yet</Text>
            <Text style={styles.emptyText}>Take your first rice quality scan to get started</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    padding: 20,
  },
  greetingSection: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 24,
    marginTop: 8,
  },
  greeting: {
    fontSize: 26,
    fontFamily: 'Inter_700Bold',
    color: Colors.text,
  },
  greetingSub: {
    fontSize: 14,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
    marginTop: 2,
  },
  scanCountBadge: {
    backgroundColor: Colors.primaryLight,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 8,
    alignItems: 'center',
  },
  scanCountNumber: {
    fontSize: 20,
    fontFamily: 'Inter_700Bold',
    color: Colors.primary,
  },
  scanCountLabel: {
    fontSize: 11,
    fontFamily: 'Inter_500Medium',
    color: Colors.primary,
  },
  scanButton: {
    backgroundColor: Colors.primary,
    borderRadius: 16,
    padding: 20,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    marginBottom: 28,
  },
  scanButtonPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  scanButtonIcon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  scanButtonContent: {
    flex: 1,
  },
  scanButtonTitle: {
    fontSize: 17,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.surface,
  },
  scanButtonSub: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: 'rgba(255,255,255,0.8)',
    marginTop: 2,
  },
  tipsSection: {
    marginBottom: 28,
  },
  sectionTitle: {
    fontSize: 18,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
    marginBottom: 12,
  },
  tipsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  tipCard: {
    width: '48%',
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  tipIconContainer: {
    width: 38,
    height: 38,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tipText: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    color: Colors.textSecondary,
    flex: 1,
  },
  recentSection: {
    gap: 10,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 2,
  },
  seeAllText: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    color: Colors.primary,
  },
  recentCard: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  gradeDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  recentCardContent: {
    flex: 1,
  },
  recentGrade: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
  },
  recentMeta: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
    marginTop: 2,
  },
  recentDate: {
    fontSize: 12,
    fontFamily: 'Inter_500Medium',
    color: Colors.textTertiary,
  },
  emptySection: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 32,
  },
  emptyTitle: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.textSecondary,
  },
  emptyText: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: Colors.textTertiary,
    textAlign: 'center',
  },
});
