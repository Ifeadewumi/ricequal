import { useState, useRef } from 'react';
import {
  View, Text, Pressable, StyleSheet, Platform, ScrollView, Alert, ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useAppInsets } from '@/lib/useAppInsets';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useApp } from '@/contexts/AppContext';
import { analyzeImage } from '@/lib/analysis';
import { RiceType } from '@/lib/onnxInference';

interface CapturedImage {
  uri: string;
  id: string;
}

export default function CaptureScreen() {
  const { topInset, bottomInset } = useAppInsets();
  const { addScan } = useApp();
  const [images, setImages] = useState<CapturedImage[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [riceType, setRiceType] = useState<RiceType>('White');
  const idCounter = useRef(0);

  const selectedImage = images.find(i => i.id === selectedId);

  async function takePhoto() {
    const { status } = await ImagePicker.requestCameraPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Camera Permission', 'Camera access is needed to photograph rice samples.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      quality: 0.8,
      allowsEditing: false,
    });
    if (!result.canceled && result.assets[0]) {
      const id = `img_${++idCounter.current}`;
      setImages(prev => [...prev, { uri: result.assets[0].uri, id }]);
      setSelectedId(id);
      if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }

  async function pickFromGallery() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Gallery Permission', 'Gallery access is needed to select rice sample photos.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      quality: 0.8,
      allowsEditing: false,
    });
    if (!result.canceled && result.assets[0]) {
      const id = `img_${++idCounter.current}`;
      setImages(prev => [...prev, { uri: result.assets[0].uri, id }]);
      setSelectedId(id);
      if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    }
  }

  function removeImage(id: string) {
    setImages(prev => {
      const filtered = prev.filter(i => i.id !== id);
      if (selectedId === id) {
        setSelectedId(filtered.length > 0 ? filtered[0].id : null);
      }
      return filtered;
    });
  }

  async function handleAnalyze() {
    if (!selectedImage) return;
    setAnalyzing(true);
    if (Platform.OS !== 'web') Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);

    try {
      let latitude: number | undefined;
      let longitude: number | undefined;

      try {
        const { status } = await Location.requestForegroundPermissionsAsync();
        if (status === 'granted') {
          const loc = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          latitude = loc.coords.latitude;
          longitude = loc.coords.longitude;
        }
      } catch (locErr) {
        console.warn('Geo-tagging unavailable:', locErr);
      }

      const scan = await analyzeImage(selectedImage.uri, latitude, longitude, riceType);
      await addScan(scan);

      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.push({ pathname: '/results/[id]', params: { id: scan.id } });
    } catch (e) {
      console.error(e);
      Alert.alert('Analysis Failed', 'Something went wrong. Please try again.');
    } finally {
      setAnalyzing(false);
    }
  }

  return (
    <View style={[styles.container, { paddingTop: topInset }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.scrollContent, { paddingBottom: 100 + bottomInset }]}
      >
        <Text style={styles.title}>Capture Sample</Text>

        <View style={styles.guidanceCard}>
          <View style={styles.guidanceHeader}>
            <Ionicons name="bulb-outline" size={18} color={Colors.accent} />
            <Text style={styles.guidanceTitle}>Image Guidance</Text>
          </View>
          <View style={styles.guidanceItems}>
            <View style={styles.guidanceItem}>
              <View style={[styles.guidanceDot, { backgroundColor: '#2563EB' }]} />
              <Text style={styles.guidanceText}>Use a blue background</Text>
            </View>
            <View style={styles.guidanceItem}>
              <View style={[styles.guidanceDot, { backgroundColor: Colors.accent }]} />
              <Text style={styles.guidanceText}>Spread grains in a single layer</Text>
            </View>
            <View style={styles.guidanceItem}>
              <View style={[styles.guidanceDot, { backgroundColor: Colors.primary }]} />
              <Text style={styles.guidanceText}>Avoid shadows and blur</Text>
            </View>
          </View>
        </View>

        <View style={styles.captureButtons}>
          <Pressable
            style={({ pressed }) => [styles.captureBtn, pressed && { opacity: 0.8, transform: [{ scale: 0.97 }] }]}
            onPress={takePhoto}
            testID="camera-button"
            accessibilityRole="button"
            accessibilityLabel="Take photo of rice sample"
          >
            <View style={styles.captureBtnIcon}>
              <Ionicons name="camera" size={26} color={Colors.primary} />
            </View>
            <Text style={styles.captureBtnText}>Take Photo</Text>
          </Pressable>
          <Pressable
            style={({ pressed }) => [styles.captureBtn, pressed && { opacity: 0.8, transform: [{ scale: 0.97 }] }]}
            onPress={pickFromGallery}
            testID="gallery-button"
            accessibilityRole="button"
            accessibilityLabel="Select image from gallery"
          >
            <View style={styles.captureBtnIcon}>
              <Ionicons name="images" size={26} color={Colors.primary} />
            </View>
            <Text style={styles.captureBtnText}>From Gallery</Text>
          </Pressable>
        </View>

        {images.length > 0 ? (
          <View style={styles.queueSection}>
            <Text style={styles.sectionLabel}>
              Image Queue ({images.length}) - Tap to select
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.queueScroll}>
              {images.map((img) => (
                <Pressable
                  key={img.id}
                  style={[styles.thumbnail, selectedId === img.id && styles.thumbnailSelected]}
                  onPress={() => { setSelectedId(img.id); if (Platform.OS !== 'web') Haptics.selectionAsync(); }}
                  accessibilityRole="button"
                  accessibilityLabel={`Select image ${images.indexOf(img) + 1}${selectedId === img.id ? ', currently selected' : ''}`}
                >
                  <Image source={{ uri: img.uri }} style={styles.thumbnailImage} contentFit="cover" />
                  {selectedId === img.id ? (
                    <View style={styles.selectedBadge}>
                      <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
                    </View>
                  ) : null}
                  <Pressable
                    style={styles.removeBadge}
                    onPress={(e) => { e.stopPropagation(); removeImage(img.id); }}
                    hitSlop={8}
                    accessibilityRole="button"
                    accessibilityLabel={`Remove image ${images.indexOf(img) + 1}`}
                  >
                    <Ionicons name="close-circle" size={20} color={Colors.error} />
                  </Pressable>
                </Pressable>
              ))}
            </ScrollView>
          </View>
        ) : null}

        {selectedImage ? (
          <View style={styles.previewSection}>
            <Text style={styles.sectionLabel}>Selected Image</Text>
            <View style={styles.previewContainer}>
              <Image source={{ uri: selectedImage.uri }} style={styles.previewImage} contentFit="cover" />
            </View>
          </View>
        ) : null}

        {images.length === 0 ? (
          <View style={styles.emptyState}>
            <MaterialCommunityIcons name="grain" size={48} color={Colors.textTertiary} />
            <Text style={styles.emptyTitle}>No images captured</Text>
            <Text style={styles.emptyText}>Take a photo or pick from gallery to begin analysis</Text>
          </View>
        ) : null}

        {selectedImage ? (
          <View style={styles.riceTypeSection}>
            <Text style={styles.sectionLabel}>Rice Type</Text>
            <View style={styles.riceTypePills}>
              {(['Paddy', 'White', 'Brown'] as RiceType[]).map((type) => (
                <Pressable
                  key={type}
                  style={[styles.riceTypePill, riceType === type && styles.riceTypePillActive]}
                  onPress={() => { setRiceType(type); if (Platform.OS !== 'web') Haptics.selectionAsync(); }}
                  accessibilityRole="radio"
                  accessibilityLabel={`${type} rice`}
                  accessibilityState={{ selected: riceType === type }}
                >
                  <MaterialCommunityIcons
                    name={type === 'Paddy' ? 'grass' : type === 'White' ? 'grain' : 'barley'}
                    size={18}
                    color={riceType === type ? Colors.surface : Colors.textSecondary}
                  />
                  <Text style={[styles.riceTypePillText, riceType === type && styles.riceTypePillTextActive]}>
                    {type}
                  </Text>
                </Pressable>
              ))}
            </View>
          </View>
        ) : null}

        {selectedImage ? (
          <Pressable
            style={({ pressed }) => [
              styles.analyzeButton,
              pressed && { opacity: 0.9, transform: [{ scale: 0.98 }] },
              analyzing && { opacity: 0.6 },
            ]}
            onPress={handleAnalyze}
            disabled={analyzing}
            testID="analyze-button"
            accessibilityRole="button"
            accessibilityLabel={analyzing ? 'Analyzing rice sample' : 'Analyze selected rice sample'}
          >
            {analyzing ? (
              <ActivityIndicator color={Colors.surface} size="small" />
            ) : (
              <MaterialCommunityIcons name="magnify-scan" size={22} color={Colors.surface} />
            )}
            <Text style={styles.analyzeText}>
              {analyzing ? 'Analyzing Sample...' : 'Analyze Sample'}
            </Text>
          </Pressable>
        ) : null}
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
  title: {
    fontSize: 26,
    fontFamily: 'Inter_700Bold',
    color: Colors.text,
    marginBottom: 16,
    marginTop: 8,
  },
  guidanceCard: {
    backgroundColor: Colors.accentLight,
    borderRadius: 14,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  guidanceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 10,
  },
  guidanceTitle: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
  },
  guidanceItems: {
    gap: 6,
  },
  guidanceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  guidanceDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  guidanceText: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
  },
  captureButtons: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 24,
  },
  captureBtn: {
    flex: 1,
    backgroundColor: Colors.surface,
    borderRadius: 14,
    padding: 18,
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  captureBtnIcon: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: Colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
  },
  captureBtnText: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
  },
  queueSection: {
    marginBottom: 20,
  },
  sectionLabel: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.textSecondary,
    marginBottom: 10,
  },
  queueScroll: {
    gap: 10,
  },
  thumbnail: {
    width: 80,
    height: 80,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: Colors.border,
    position: 'relative',
  },
  thumbnailSelected: {
    borderColor: Colors.primary,
    borderWidth: 3,
  },
  thumbnailImage: {
    width: '100%',
    height: '100%',
  },
  selectedBadge: {
    position: 'absolute',
    bottom: 4,
    right: 4,
    backgroundColor: Colors.surface,
    borderRadius: 10,
  },
  removeBadge: {
    position: 'absolute',
    top: 2,
    right: 2,
    backgroundColor: Colors.surface,
    borderRadius: 10,
  },
  previewSection: {
    marginBottom: 20,
  },
  previewContainer: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: Colors.surfaceSecondary,
  },
  previewImage: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: 16,
  },
  emptyState: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: 40,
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
  analyzeButton: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 4,
  },
  analyzeText: {
    fontSize: 17,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.surface,
  },
  riceTypeSection: {
    marginTop: 16,
    marginBottom: 4,
  },
  riceTypePills: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 8,
  },
  riceTypePill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 12,
    backgroundColor: Colors.surface,
    borderWidth: 1.5,
    borderColor: Colors.border,
  },
  riceTypePillActive: {
    backgroundColor: Colors.primary,
    borderColor: Colors.primary,
  },
  riceTypePillText: {
    fontSize: 13,
    fontFamily: 'Inter_500Medium',
    color: Colors.textSecondary,
  },
  riceTypePillTextActive: {
    color: Colors.surface,
  },
});
