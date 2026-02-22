import { useState } from 'react';
import {
  View, Text, Pressable, StyleSheet, Platform, ScrollView, Alert,
} from 'react-native';
import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useApp } from '@/contexts/AppContext';
import { getGradeColor } from '@/lib/classification';
import { shareResult } from '@/lib/export';

export default function ResultsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { getScanById } = useApp();
  const [showDetails, setShowDetails] = useState(false);
  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  const scan = getScanById(id);

  if (!scan) {
    return (
      <View style={[styles.container, { paddingTop: insets.top + webTopInset }]}>
        <View style={styles.notFound}>
          <Ionicons name="alert-circle-outline" size={48} color={Colors.textTertiary} />
          <Text style={styles.notFoundText}>Scan not found</Text>
          <Pressable style={styles.backBtn} onPress={() => router.back()}>
            <Text style={styles.backBtnText}>Go Back</Text>
          </Pressable>
        </View>
      </View>
    );
  }

  const d = scan.derived;
  const m = scan.rawMetrics;
  const gradeColor = getGradeColor(d.millingGrade);
  const date = new Date(scan.timestamp);

  async function handleShare() {
    try {
      if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await shareResult(scan!);
    } catch (e) {
      console.error(e);
    }
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top + webTopInset }]}>
      <View style={styles.header}>
        <Pressable
          style={({ pressed }) => [styles.headerBtn, pressed && { opacity: 0.7 }]}
          onPress={() => router.back()}
        >
          <Ionicons name="close" size={24} color={Colors.text} />
        </Pressable>
        <Text style={styles.headerTitle}>Quality Report</Text>
        <Pressable
          style={({ pressed }) => [styles.headerBtn, pressed && { opacity: 0.7 }]}
          onPress={handleShare}
          testID="share-button"
        >
          <Ionicons name="share-outline" size={22} color={Colors.primary} />
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: insets.bottom + 24 }]}
      >
        <View style={styles.imageRow}>
          <Image source={{ uri: scan.imageUri }} style={styles.resultImage} contentFit="cover" />
          <View style={styles.gradeDisplay}>
            <View style={[styles.gradeBadgeLarge, { backgroundColor: gradeColor }]}>
              <Text style={styles.gradeBadgeLargeText}>{d.millingGrade}</Text>
            </View>
            <Text style={styles.dateText}>
              {date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
            </Text>
            <Text style={styles.timeText}>
              {date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
            </Text>
            {scan.latitude && scan.longitude ? (
              <View style={styles.locationRow}>
                <Ionicons name="location-outline" size={12} color={Colors.textTertiary} />
                <Text style={styles.locationText}>
                  {scan.latitude.toFixed(2)}, {scan.longitude.toFixed(2)}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        <View style={styles.summarySection}>
          <Text style={styles.sectionTitle}>Quality Summary</Text>
          <View style={styles.summaryGrid}>
            <SummaryCard
              label="Grain Length"
              value={d.grainLengthClass}
              icon="resize-outline"
              color="#2563EB"
            />
            <SummaryCard
              label="Grain Shape"
              value={d.grainShape}
              icon="ellipse-outline"
              color="#7C3AED"
            />
            <SummaryCard
              label="Chalkiness"
              value={d.chalkinessStatus}
              icon="contrast-outline"
              color={d.chalkinessStatus === 'Not Chalky' ? Colors.success : Colors.warning}
            />
            <SummaryCard
              label="Consistency"
              value={d.consistencyStatus}
              icon="checkmark-done-outline"
              color={d.consistencyStatus === 'Consistent' ? Colors.success : Colors.warning}
            />
          </View>
        </View>

        {d.defectFlags.length > 0 ? (
          <View style={styles.defectsSection}>
            <Text style={styles.sectionTitle}>Defect Flags</Text>
            {d.defectFlags.map((flag, i) => (
              <View key={i} style={styles.defectRow}>
                <Ionicons name="warning-outline" size={16} color={Colors.warning} />
                <Text style={styles.defectText}>{flag}</Text>
              </View>
            ))}
          </View>
        ) : (
          <View style={styles.noDefects}>
            <Ionicons name="checkmark-circle" size={18} color={Colors.success} />
            <Text style={styles.noDefectsText}>No defects detected</Text>
          </View>
        )}

        <Pressable
          style={styles.detailsToggle}
          onPress={() => { setShowDetails(!showDetails); if (Platform.OS !== 'web') Haptics.selectionAsync(); }}
        >
          <MaterialCommunityIcons name="flask-outline" size={18} color={Colors.primary} />
          <Text style={styles.detailsToggleText}>
            {showDetails ? 'Hide Full Lab Metrics' : 'View Full Lab Metrics'}
          </Text>
          <Ionicons name={showDetails ? 'chevron-up' : 'chevron-down'} size={18} color={Colors.primary} />
        </Pressable>

        {showDetails ? (
          <View style={styles.detailsSection}>
            <View style={styles.detailsCard}>
              <Text style={styles.detailsCardTitle}>Grain Counts</Text>
              <DetailRow label="Total Grains" value={`${m.totalGrains}`} />
              <DetailRow label="Broken Grains" value={`${m.brokenGrains}`} />
              <DetailRow label="Long Grains" value={`${m.longGrains}`} />
              <DetailRow label="Medium Grains" value={`${m.mediumGrains}`} />
            </View>

            <View style={styles.detailsCard}>
              <Text style={styles.detailsCardTitle}>Colour Composition</Text>
              <DetailRow label="Black" value={`${m.blackPct}%`} />
              <DetailRow label="Chalky" value={`${m.chalkyPct}%`} />
              <DetailRow label="Red" value={`${m.redPct}%`} />
              <DetailRow label="Yellow" value={`${m.yellowPct}%`} />
              <DetailRow label="Green" value={`${m.greenPct}%`} />
            </View>

            <View style={styles.detailsCard}>
              <Text style={styles.detailsCardTitle}>Kernel Dimensions</Text>
              <DetailRow label="Avg Length" value={`${m.avgLength} mm`} />
              <DetailRow label="Avg Width" value={`${m.avgWidth} mm`} />
              <DetailRow label="LWR" value={`${m.lwr}`} />
            </View>

            <View style={styles.detailsCard}>
              <Text style={styles.detailsCardTitle}>CIELAB Values</Text>
              <DetailRow label="L* (Lightness)" value={`${m.cielabL}`} />
              <DetailRow label="a* (Green-Red)" value={`${m.cielabA}`} />
              <DetailRow label="b* (Blue-Yellow)" value={`${m.cielabB}`} />
            </View>

            <View style={styles.modelInfo}>
              <Ionicons name="hardware-chip-outline" size={14} color={Colors.textTertiary} />
              <Text style={styles.modelInfoText}>{scan.modelVersion}</Text>
            </View>
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

function SummaryCard({ label, value, icon, color }: { label: string; value: string; icon: string; color: string }) {
  return (
    <View style={summaryStyles.card}>
      <View style={[summaryStyles.iconContainer, { backgroundColor: color + '18' }]}>
        <Ionicons name={icon as any} size={20} color={color} />
      </View>
      <Text style={summaryStyles.value}>{value}</Text>
      <Text style={summaryStyles.label}>{label}</Text>
    </View>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={detailStyles.row}>
      <Text style={detailStyles.label}>{label}</Text>
      <Text style={detailStyles.value}>{value}</Text>
    </View>
  );
}

const summaryStyles = StyleSheet.create({
  card: {
    width: '48%',
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    gap: 6,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  value: {
    fontSize: 15,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
    textAlign: 'center',
  },
  label: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    color: Colors.textTertiary,
    textAlign: 'center',
  },
});

const detailStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 6,
  },
  label: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
  },
  value: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
  },
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  notFound: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 12,
  },
  notFoundText: {
    fontSize: 16,
    fontFamily: 'Inter_500Medium',
    color: Colors.textSecondary,
  },
  backBtn: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: Colors.primary,
  },
  backBtnText: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.surface,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
  },
  headerBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontSize: 17,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
  },
  scrollContent: {
    padding: 20,
  },
  imageRow: {
    flexDirection: 'row',
    gap: 14,
    marginBottom: 24,
  },
  resultImage: {
    width: 100,
    height: 100,
    borderRadius: 14,
  },
  gradeDisplay: {
    flex: 1,
    justifyContent: 'center',
    gap: 6,
  },
  gradeBadgeLarge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 8,
  },
  gradeBadgeLargeText: {
    fontSize: 16,
    fontFamily: 'Inter_700Bold',
    color: Colors.surface,
  },
  dateText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: Colors.text,
  },
  timeText: {
    fontSize: 12,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  locationText: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    color: Colors.textTertiary,
  },
  summarySection: {
    marginBottom: 20,
  },
  sectionTitle: {
    fontSize: 16,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
    marginBottom: 12,
  },
  summaryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  defectsSection: {
    marginBottom: 20,
    backgroundColor: Colors.warningLight,
    borderRadius: 12,
    padding: 14,
    gap: 8,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  defectRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  defectText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: Colors.text,
  },
  noDefects: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Colors.successLight,
    borderRadius: 12,
    padding: 14,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#BBF7D0',
  },
  noDefectsText: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    color: Colors.success,
  },
  detailsToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: Colors.primaryLight,
    marginBottom: 16,
  },
  detailsToggleText: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.primary,
  },
  detailsSection: {
    gap: 12,
  },
  detailsCard: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    padding: 14,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  detailsCardTitle: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: Colors.borderLight,
    paddingBottom: 8,
  },
  modelInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingTop: 8,
  },
  modelInfoText: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    color: Colors.textTertiary,
  },
});
