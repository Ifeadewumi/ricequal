import { View, Text, Pressable, StyleSheet, Platform, FlatList, Alert } from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useAppInsets } from '@/lib/useAppInsets';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useApp } from '@/contexts/AppContext';
import { ScanResult, getGradeColor } from '@/lib/classification';
import { exportCSV } from '@/lib/export';

export default function HistoryScreen() {
  const { topInset, bottomInset } = useAppInsets();
  const { scans, removeScan, clearScans } = useApp();

  async function handleExport() {
    if (scans.length === 0) {
      Alert.alert('No Data', 'There are no scans to export.');
      return;
    }
    try {
      if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
      await exportCSV(scans);
    } catch (e) {
      console.error(e);
      Alert.alert('Export Failed', 'Could not export scan history.');
    }
  }

  function handleDeleteScan(id: string, grade: string) {
    Alert.alert(
      'Delete Scan',
      `Remove this ${grade} scan from history?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await removeScan(id);
            if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          },
        },
      ]
    );
  }

  function handleClearAll() {
    Alert.alert(
      'Clear All Scans',
      `Delete all ${scans.length} scans? This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            await clearScans();
            if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
          },
        },
      ]
    );
  }

  function renderScanItem({ item }: { item: ScanResult }) {
    const gradeColor = getGradeColor(item.derived.millingGrade);
    const date = new Date(item.timestamp);

    return (
      <Pressable
        style={({ pressed }) => [styles.scanCard, pressed && { opacity: 0.85, transform: [{ scale: 0.98 }] }]}
        onPress={() => { router.push({ pathname: '/results/[id]', params: { id: item.id } }); if (Platform.OS !== 'web') Haptics.selectionAsync(); }}
        onLongPress={() => handleDeleteScan(item.id, item.derived.millingGrade)}
        accessibilityRole="button"
        accessibilityLabel={`${item.derived.millingGrade} scan, ${item.rawMetrics.totalGrains} grains. Long press to delete`}
      >
        <View style={styles.scanCardLeft}>
          <Image source={{ uri: item.imageUri }} style={styles.scanThumb} contentFit="cover" />
        </View>
        <View style={styles.scanCardCenter}>
          <View style={styles.gradeRow}>
            <View style={[styles.gradeBadge, { backgroundColor: gradeColor }]}>
              <Text style={styles.gradeBadgeText}>{item.derived.millingGrade}</Text>
            </View>
          </View>
          <Text style={styles.scanMeta}>
            {item.derived.grainLengthClass} / {item.derived.grainShape}
          </Text>
          <Text style={styles.scanDate}>
            {date.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })} at {date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
          </Text>
        </View>
        <Ionicons name="chevron-forward" size={18} color={Colors.textTertiary} />
      </Pressable>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: topInset }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Scan History</Text>
        <Pressable
          style={({ pressed }) => [styles.exportButton, pressed && { opacity: 0.8 }]}
          onPress={handleExport}
          testID="export-csv-button"
          accessibilityRole="button"
          accessibilityLabel="Export scan history as CSV"
        >
          <Ionicons name="download-outline" size={18} color={Colors.primary} />
          <Text style={styles.exportText}>CSV</Text>
        </Pressable>
        {scans.length > 0 ? (
          <Pressable
            style={({ pressed }) => [styles.clearButton, pressed && { opacity: 0.8 }]}
            onPress={handleClearAll}
            testID="clear-all-button"
            accessibilityRole="button"
            accessibilityLabel="Clear all scan history"
          >
            <Ionicons name="trash-outline" size={18} color={Colors.error} />
          </Pressable>
        ) : null}
      </View>

      <FlatList
        data={scans}
        keyExtractor={(item) => item.id}
        renderItem={renderScanItem}
        contentContainerStyle={[
          styles.listContent,
          { paddingBottom: 100 + bottomInset },
          scans.length === 0 ? { flex: 1 } : undefined,
        ]}
        showsVerticalScrollIndicator={false}
        scrollEnabled={!!scans.length}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Ionicons name="time-outline" size={48} color={Colors.textTertiary} />
            <Text style={styles.emptyTitle}>No scan history</Text>
            <Text style={styles.emptyText}>Your quality assessments will appear here</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 12,
  },
  title: {
    fontSize: 26,
    fontFamily: 'Inter_700Bold',
    color: Colors.text,
  },
  exportButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: Colors.primaryLight,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 20,
  },
  exportText: {
    fontSize: 13,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.primary,
  },
  clearButton: {
    width: 38,
    height: 38,
    borderRadius: 19,
    backgroundColor: Colors.errorLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingHorizontal: 20,
    gap: 10,
  },
  scanCard: {
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: 1,
    borderColor: Colors.borderLight,
  },
  scanCardLeft: {
    borderRadius: 10,
    overflow: 'hidden',
  },
  scanThumb: {
    width: 56,
    height: 56,
    borderRadius: 10,
  },
  scanCardCenter: {
    flex: 1,
    gap: 3,
  },
  gradeRow: {
    flexDirection: 'row',
  },
  gradeBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: 6,
  },
  gradeBadgeText: {
    fontSize: 12,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.surface,
  },
  scanMeta: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: Colors.text,
  },
  scanDate: {
    fontSize: 11,
    fontFamily: 'Inter_400Regular',
    color: Colors.textTertiary,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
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
