import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
} from 'react-native';
import { showAlert, showToast } from '@/stores/uiStore';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { AddressAutocomplete } from '@/components/ui/AddressAutocomplete';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { createErrand } from '@/lib/api/errands';
import { useQueryClient } from '@tanstack/react-query';
import { useAuthStore } from '@/stores/authStore';
import { useGuestStore } from '@/stores/guestStore';
import { ERRAND_CATEGORIES, PACKAGE_SIZES, colors, spacing, radius, fontSize } from '@/constants/theme';
import type { ErrandCategory, PackageSize, CreateErrandInput } from '@/types';

const STEPS = ['Category', 'Route', 'Details', 'Pricing'];

export default function PostErrandScreen() {
  const router = useRouter();
  const { category: initCategory } = useLocalSearchParams<{ category?: ErrandCategory }>();
  const queryClient = useQueryClient();
  const { session } = useAuthStore();
  const { setPendingErrand } = useGuestStore();

  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    category: (initCategory ?? 'package_delivery') as ErrandCategory,
    title: '',
    description: '',
    pickupAddress: '',
    pickupUnit: '',
    pickupLat: undefined as number | undefined,
    pickupLng: undefined as number | undefined,
    deliveryAddress: '',
    deliveryUnit: '',
    deliveryLat: undefined as number | undefined,
    deliveryLng: undefined as number | undefined,
    packageSize: 'medium' as PackageSize,
    suggestedPrice: '',
    specialInstructions: '',
    deadline: '',
  });

  const update = (key: string, value: string) => setForm(f => ({ ...f, [key]: value }));

  const canNext = () => {
    if (step === 0) return !!form.category;
    if (step === 1) return form.pickupAddress.trim().length > 5 && form.deliveryAddress.trim().length > 5;
    if (step === 2) return form.title.trim().length > 2;
    return true;
  };

  const buildInput = (): CreateErrandInput => ({
    title: form.title,
    description: form.description || undefined,
    category: form.category,
    pickup_address: form.pickupAddress,
    pickup_unit: form.pickupUnit || undefined,
    pickup_lat: form.pickupLat,
    pickup_lng: form.pickupLng,
    delivery_address: form.deliveryAddress,
    delivery_unit: form.deliveryUnit || undefined,
    delivery_lat: form.deliveryLat,
    delivery_lng: form.deliveryLng,
    package_size: form.packageSize,
    suggested_price: form.suggestedPrice ? parseFloat(form.suggestedPrice) : undefined,
    special_instructions: form.specialInstructions || undefined,
  });

  const handlePost = async () => {
    const input = buildInput();

    // Guests can build the whole errand; confirming requires an account. Stash
    // the draft and send them to sign-in — it auto-posts once they're in.
    if (!session) {
      setPendingErrand(input);
      showAlert(
        'Almost there!',
        'Create an account or sign in to confirm and post your errand. We saved your details.',
        [
          { text: 'Not now', style: 'cancel' },
          { text: 'Sign in to confirm', onPress: () => router.push('/(auth)/role-select') },
        ],
        { icon: 'lock-closed', tone: 'default' }
      );
      return;
    }

    setLoading(true);
    try {
      await createErrand(input);
      queryClient.invalidateQueries({ queryKey: ['user-errands'] });
      showToast('Errand posted! Drivers will send offers soon.', 'success');
      router.replace('/(user)/errands');
    } catch (err: any) {
      showAlert('Error', err.message, undefined, { tone: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScreenHeader title="Post an Errand" showBack />

      {/* Progress */}
      <View style={styles.progressRow}>
        {STEPS.map((s, i) => (
          <View key={s} style={styles.progressStep}>
            <View style={[styles.stepDot, i <= step && styles.stepDotActive]}>
              {i < step ? (
                <Ionicons name="checkmark" size={12} color={colors.white} />
              ) : (
                <Text style={[styles.stepNum, i === step && styles.stepNumActive]}>{i + 1}</Text>
              )}
            </View>
            <Text style={[styles.stepLabel, i === step && styles.stepLabelActive]}>{s}</Text>
          </View>
        ))}
      </View>

      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {/* Step 0: Category */}
        {step === 0 && (
          <View>
            <Text style={styles.stepTitle}>What do you need?</Text>
            <View style={styles.catGrid}>
              {ERRAND_CATEGORIES.map((cat) => (
                <TouchableOpacity
                  key={cat.id}
                  style={[styles.catCard, form.category === cat.id && { borderColor: cat.color, borderWidth: 2 }]}
                  onPress={() => update('category', cat.id)}
                >
                  <View style={[styles.catIcon, { backgroundColor: `${cat.color}20` }]}>
                    <Ionicons name={cat.icon as any} size={28} color={cat.color} />
                  </View>
                  <Text style={styles.catCardLabel}>{cat.label}</Text>
                  {form.category === cat.id && (
                    <View style={[styles.catCheck, { backgroundColor: cat.color }]}>
                      <Ionicons name="checkmark" size={12} color={colors.white} />
                    </View>
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        {/* Step 1: Route */}
        {step === 1 && (
          <View>
            <Text style={styles.stepTitle}>Pickup & Delivery</Text>
            <AddressAutocomplete
              label="Pickup Address *"
              placeholder="123 Main St, New York, NY"
              value={form.pickupAddress}
              leftIcon="radio-button-on"
              onChangeText={(v) => setForm((f) => ({ ...f, pickupAddress: v, pickupLat: undefined, pickupLng: undefined }))}
              onSelect={({ address, lat, lng }) => setForm((f) => ({ ...f, pickupAddress: address, pickupLat: lat, pickupLng: lng }))}
            />
            <Input
              label="Pickup Unit / Floor (optional)"
              placeholder="Apt 4B"
              value={form.pickupUnit}
              onChangeText={(v) => update('pickupUnit', v)}
              leftIcon="home-outline"
            />
            <AddressAutocomplete
              label="Delivery Address *"
              placeholder="456 Park Ave, New York, NY"
              value={form.deliveryAddress}
              leftIcon="location"
              onChangeText={(v) => setForm((f) => ({ ...f, deliveryAddress: v, deliveryLat: undefined, deliveryLng: undefined }))}
              onSelect={({ address, lat, lng }) => setForm((f) => ({ ...f, deliveryAddress: address, deliveryLat: lat, deliveryLng: lng }))}
            />
            <Input
              label="Delivery Unit / Floor (optional)"
              placeholder="Suite 200"
              value={form.deliveryUnit}
              onChangeText={(v) => update('deliveryUnit', v)}
              leftIcon="home-outline"
            />
          </View>
        )}

        {/* Step 2: Details */}
        {step === 2 && (
          <View>
            <Text style={styles.stepTitle}>Errand Details</Text>
            <Input
              label="Title *"
              placeholder="e.g. Deliver a birthday cake"
              value={form.title}
              onChangeText={(v) => update('title', v)}
              leftIcon="create-outline"
            />
            <Input
              label="Description (optional)"
              placeholder="Fragile, please handle with care..."
              value={form.description}
              onChangeText={(v) => update('description', v)}
              leftIcon="document-text-outline"
              multiline
              numberOfLines={3}
            />
            <Text style={styles.fieldLabel}>Package Size</Text>
            <View style={styles.sizeRow}>
              {PACKAGE_SIZES.map((s) => (
                <TouchableOpacity
                  key={s.id}
                  style={[styles.sizeBtn, form.packageSize === s.id && styles.sizeBtnActive]}
                  onPress={() => update('packageSize', s.id)}
                >
                  <Text style={[styles.sizeBtnLabel, form.packageSize === s.id && styles.sizeBtnLabelActive]}>
                    {s.label}
                  </Text>
                  <Text style={[styles.sizeBtnDesc, form.packageSize === s.id && { color: colors.white }]}>
                    {s.description}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <Input
              label="Special Instructions (optional)"
              placeholder="Call when you arrive, leave at door..."
              value={form.specialInstructions}
              onChangeText={(v) => update('specialInstructions', v)}
              multiline
              numberOfLines={2}
            />
          </View>
        )}

        {/* Step 3: Pricing */}
        {step === 3 && (
          <View>
            <Text style={styles.stepTitle}>Pricing</Text>
            <View style={styles.pricingNote}>
              <Ionicons name="information-circle-outline" size={20} color={colors.primary} />
              <Text style={styles.pricingNoteText}>
                Set a suggested price or leave blank and let drivers make you offers.
              </Text>
            </View>
            <Input
              label="Suggested Price (optional)"
              placeholder="0.00"
              value={form.suggestedPrice}
              onChangeText={(v) => update('suggestedPrice', v)}
              leftIcon="pricetag-outline"
              keyboardType="decimal-pad"
            />
            <View style={styles.summary}>
              <Text style={styles.summaryTitle}>Summary</Text>
              <Text style={styles.summaryRow}>Category: {ERRAND_CATEGORIES.find(c => c.id === form.category)?.label}</Text>
              <Text style={styles.summaryRow}>From: {form.pickupAddress}</Text>
              <Text style={styles.summaryRow}>To: {form.deliveryAddress}</Text>
              <Text style={styles.summaryRow}>Size: {PACKAGE_SIZES.find(s => s.id === form.packageSize)?.label}</Text>
              {form.suggestedPrice && <Text style={styles.summaryRow}>Budget: ${form.suggestedPrice}</Text>}
            </View>
          </View>
        )}
      </ScrollView>

      <View style={styles.footer}>
        {step > 0 && (
          <Button title="Back" variant="outline" onPress={() => setStep(s => s - 1)} style={styles.backBtn} />
        )}
        {step < STEPS.length - 1 ? (
          <Button
            title="Next"
            onPress={() => setStep(s => s + 1)}
            disabled={!canNext()}
            style={styles.nextBtn}
          />
        ) : (
          <Button
            title="Post Errand"
            onPress={handlePost}
            loading={loading}
            variant="secondary"
            style={styles.nextBtn}
          />
        )}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  progressRow: { flexDirection: 'row', justifyContent: 'space-between', padding: spacing.lg, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.border },
  progressStep: { alignItems: 'center', gap: spacing.xs },
  stepDot: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.gray[200], alignItems: 'center', justifyContent: 'center' },
  stepDotActive: { backgroundColor: colors.primary },
  stepNum: { fontSize: fontSize.xs, color: colors.gray[500], fontWeight: '700' },
  stepNumActive: { color: colors.white },
  stepLabel: { fontSize: 10, color: colors.gray[400], fontWeight: '600' },
  stepLabelActive: { color: colors.primary },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  stepTitle: { fontSize: fontSize.xl, fontWeight: '800', color: colors.text, marginBottom: spacing.lg },
  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md },
  catCard: {
    width: '47%',
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
    position: 'relative',
  },
  catIcon: { width: 52, height: 52, borderRadius: 13, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.sm },
  catCardLabel: { fontSize: fontSize.sm, fontWeight: '700', color: colors.text, textAlign: 'center' },
  catCheck: { position: 'absolute', top: 8, right: 8, width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  fieldLabel: { fontSize: fontSize.sm, fontWeight: '600', color: colors.text, marginBottom: spacing.sm },
  sizeRow: { gap: spacing.sm, marginBottom: spacing.md },
  sizeBtn: { padding: spacing.md, borderRadius: radius.md, borderWidth: 1.5, borderColor: colors.border, backgroundColor: colors.white },
  sizeBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  sizeBtnLabel: { fontSize: fontSize.sm, fontWeight: '700', color: colors.text },
  sizeBtnLabelActive: { color: colors.white },
  sizeBtnDesc: { fontSize: fontSize.xs, color: colors.textSecondary, marginTop: 2 },
  pricingNote: { flexDirection: 'row', gap: spacing.sm, backgroundColor: colors.primaryLight, padding: spacing.md, borderRadius: radius.md, marginBottom: spacing.lg },
  pricingNoteText: { fontSize: fontSize.sm, color: colors.primaryDark, flex: 1 },
  summary: { backgroundColor: colors.gray[50], borderRadius: radius.md, padding: spacing.md, gap: spacing.xs },
  summaryTitle: { fontSize: fontSize.base, fontWeight: '700', color: colors.text, marginBottom: spacing.xs },
  summaryRow: { fontSize: fontSize.sm, color: colors.textSecondary },
  footer: { flexDirection: 'row', padding: spacing.lg, gap: spacing.sm, backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.border },
  backBtn: { flex: 1 },
  nextBtn: { flex: 2 },
});
