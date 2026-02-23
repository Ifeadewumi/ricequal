import { useState } from 'react';
import {
  View, Text, TextInput, Pressable, StyleSheet, Platform, Switch,
} from 'react-native';
import { router } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Haptics from 'expo-haptics';
import Colors from '@/constants/colors';
import { useApp } from '@/contexts/AppContext';
import { UserProfile } from '@/lib/storage';
import { KeyboardAwareScrollViewCompat } from '@/components/KeyboardAwareScrollViewCompat';

const ROLES: UserProfile['role'][] = ['Farmer', 'Trader', 'Miller', 'Quality Inspector', 'Other'];

const DISCLAIMER = 'This tool is intended for indicative, field-level quality assessment and does not replace laboratory analysis or provide food safety certification.';

export default function SignUpScreen() {
  const insets = useSafeAreaInsets();
  const { setUserProfile } = useApp();
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<UserProfile['role'] | null>(null);
  const [organisation, setOrganisation] = useState('');
  const [disclaimerAccepted, setDisclaimerAccepted] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; role?: string; disclaimer?: string }>({});
  const [submitting, setSubmitting] = useState(false);

  const webTopInset = Platform.OS === 'web' ? 67 : 0;

  function validate(): boolean {
    const newErrors: typeof errors = {};
    if (!fullName.trim()) newErrors.name = 'Please enter your full name';
    if (!role) newErrors.role = 'Please select your role';
    if (!disclaimerAccepted) newErrors.disclaimer = 'You must accept the disclaimer to proceed';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }

  async function handleSubmit() {
    if (!validate()) {
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
      return;
    }
    setSubmitting(true);
    try {
      await setUserProfile({
        fullName: fullName.trim(),
        role: role!,
        organisation: organisation.trim(),
        createdAt: new Date().toISOString(),
      });
      if (Platform.OS !== 'web') Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      router.replace('/(tabs)');
    } catch (e) {
      console.error(e);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top + webTopInset }]}>
      <KeyboardAwareScrollViewCompat
        contentContainerStyle={styles.scrollContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View style={styles.iconContainer}>
            <Ionicons name="leaf" size={32} color={Colors.surface} />
          </View>
          <Text style={styles.title}>RiceQual</Text>
          <Text style={styles.subtitle}>Field-Ready Rice Quality Assessment</Text>
        </View>

        <View style={styles.form}>
          <View style={styles.field}>
            <Text style={styles.label}>Full Name *</Text>
            <TextInput
              style={[styles.input, errors.name ? styles.inputError : null]}
              placeholder="Enter your full name"
              placeholderTextColor={Colors.textTertiary}
              value={fullName}
              onChangeText={(t) => { setFullName(t); if (errors.name) setErrors(prev => ({ ...prev, name: undefined })); }}
              autoCapitalize="words"
              accessibilityLabel="Enter your full name"
              testID="fullname-input"
            />
            {errors.name ? <Text style={styles.errorText}>{errors.name}</Text> : null}
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Role *</Text>
            <View style={styles.roleGrid}>
              {ROLES.map((r) => (
                <Pressable
                  key={r}
                  style={[styles.roleChip, role === r && styles.roleChipActive]}
                  onPress={() => { setRole(r); if (errors.role) setErrors(prev => ({ ...prev, role: undefined })); if (Platform.OS !== 'web') Haptics.selectionAsync(); }}
                  testID={`role-${r}`}
                  accessibilityRole="radio"
                  accessibilityLabel={r}
                  accessibilityState={{ selected: role === r }}
                >
                  <Text style={[styles.roleText, role === r && styles.roleTextActive]}>{r}</Text>
                </Pressable>
              ))}
            </View>
            {errors.role ? <Text style={styles.errorText}>{errors.role}</Text> : null}
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>Organisation (optional)</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter your organisation"
              placeholderTextColor={Colors.textTertiary}
              value={organisation}
              onChangeText={setOrganisation}
              accessibilityLabel="Enter your organisation name, optional"
              testID="org-input"
            />
          </View>

          <View style={styles.disclaimerCard}>
            <View style={styles.disclaimerHeader}>
              <Ionicons name="information-circle" size={20} color={Colors.info} />
              <Text style={styles.disclaimerTitle}>Disclaimer</Text>
            </View>
            <Text style={styles.disclaimerText}>{DISCLAIMER}</Text>
            <View style={styles.disclaimerToggle}>
              <Text style={styles.disclaimerAcceptText}>I acknowledge and accept</Text>
              <Switch
                value={disclaimerAccepted}
                onValueChange={(v) => { setDisclaimerAccepted(v); if (errors.disclaimer) setErrors(prev => ({ ...prev, disclaimer: undefined })); }}
                trackColor={{ false: Colors.border, true: Colors.primaryLight }}
                thumbColor={disclaimerAccepted ? Colors.primary : Colors.textTertiary}
                testID="disclaimer-switch"
                accessibilityLabel="Disclaimer acceptance switch"
              />
            </View>
            {errors.disclaimer ? <Text style={styles.errorText}>{errors.disclaimer}</Text> : null}
          </View>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.submitButton,
            pressed && styles.submitPressed,
            submitting && styles.submitDisabled,
          ]}
          onPress={handleSubmit}
          disabled={submitting}
          testID="signup-button"
          accessibilityRole="button"
          accessibilityLabel="Create profile and get started"
        >
          <Text style={styles.submitText}>{submitting ? 'Setting up...' : 'Get Started'}</Text>
          {!submitting && <Ionicons name="arrow-forward" size={20} color={Colors.surface} />}
        </Pressable>

        <View style={{ height: insets.bottom + 20 }} />
      </KeyboardAwareScrollViewCompat>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Colors.background,
  },
  scrollContent: {
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 32,
    marginTop: 12,
  },
  iconContainer: {
    width: 64,
    height: 64,
    borderRadius: 18,
    backgroundColor: Colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 28,
    fontFamily: 'Inter_700Bold',
    color: Colors.text,
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 15,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
    textAlign: 'center',
  },
  form: {
    gap: 20,
    marginBottom: 28,
  },
  field: {
    gap: 8,
  },
  label: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.text,
  },
  input: {
    backgroundColor: Colors.surface,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    fontSize: 16,
    fontFamily: 'Inter_400Regular',
    color: Colors.text,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  inputError: {
    borderColor: Colors.error,
    backgroundColor: Colors.errorLight,
  },
  errorText: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: Colors.error,
  },
  roleGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  roleChip: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 20,
    backgroundColor: Colors.surface,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  roleChipActive: {
    backgroundColor: Colors.primaryLight,
    borderColor: Colors.primary,
  },
  roleText: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    color: Colors.textSecondary,
  },
  roleTextActive: {
    color: Colors.primary,
  },
  disclaimerCard: {
    backgroundColor: Colors.infoLight,
    borderRadius: 12,
    padding: 16,
    gap: 10,
    borderWidth: 1,
    borderColor: '#DBEAFE',
  },
  disclaimerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  disclaimerTitle: {
    fontSize: 14,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.info,
  },
  disclaimerText: {
    fontSize: 13,
    fontFamily: 'Inter_400Regular',
    color: Colors.textSecondary,
    lineHeight: 20,
  },
  disclaimerToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  disclaimerAcceptText: {
    fontSize: 14,
    fontFamily: 'Inter_500Medium',
    color: Colors.text,
    flex: 1,
  },
  submitButton: {
    backgroundColor: Colors.primary,
    borderRadius: 14,
    paddingVertical: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  submitPressed: {
    opacity: 0.9,
    transform: [{ scale: 0.98 }],
  },
  submitDisabled: {
    opacity: 0.6,
  },
  submitText: {
    fontSize: 17,
    fontFamily: 'Inter_600SemiBold',
    color: Colors.surface,
  },
});
