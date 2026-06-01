import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { showAlert } from '@/stores/uiStore';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Badge, getStatusBadgeVariant, getStatusLabel } from '@/components/ui/Badge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchErrandById } from '@/lib/api/errands';
import { createOffer } from '@/lib/api/offers';
import { useAuthStore } from '@/stores/authStore';
import { ERRAND_CATEGORIES, PACKAGE_SIZES, colors, spacing, fontSize, radius } from '@/constants/theme';

export default function MakeOfferScreen() {
  const { errandId } = useLocalSearchParams<{ errandId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { profile, driverProfile } = useAuthStore();

  const [price, setPrice] = useState('');
  const [message, setMessage] = useState('');
  const [eta, setEta] = useState('');

  const { data: errand, isPending } = useQuery({
    queryKey: ['errand', errandId],
    queryFn: () => fetchErrandById(errandId!),
    enabled: !!errandId,
  });

  const offerMutation = useMutation({
    mutationFn: createOffer,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['open-errands'] });
      showAlert('Offer Sent!', 'The customer will be notified of your offer.', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    },
    onError: (err: any) => showAlert('Error', err.message),
  });

  const handleSubmit = () => {
    if (!price || parseFloat(price) <= 0) {
      showAlert('Invalid Price', 'Please enter a valid price');
      return;
    }
    offerMutation.mutate({
      errand_id: errandId!,
      proposed_price: parseFloat(price),
      message: message || undefined,
      eta_minutes: eta ? parseInt(eta) : undefined,
    });
  };

  if (isPending || !errand) return <LoadingSpinner fullScreen />;

  const category = ERRAND_CATEGORIES.find(c => c.id === errand.category);
  const packageSize = PACKAGE_SIZES.find(s => s.id === errand.package_size);

  const existingOffer = errand.offers?.find(o => o.driver_id === profile?.id);

  if (existingOffer) {
    return (
      <SafeAreaView style={styles.safe}>
        <ScreenHeader title="Your Offer" showBack />
        <ScrollView contentContainerStyle={styles.scroll}>
          <View style={styles.existingOffer}>
            <Ionicons name="checkmark-circle" size={56} color={colors.success} />
            <Text style={styles.existingTitle}>Offer Sent</Text>
            <Text style={styles.existingText}>
              You've already submitted an offer of ${existingOffer.proposed_price.toFixed(2)} for this errand.
            </Text>
            <Badge label={getStatusLabel(existingOffer.status)} variant={getStatusBadgeVariant(existingOffer.status)} />
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScreenHeader title="Make an Offer" showBack />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">

        {/* Errand Summary */}
        <Card style={styles.errandCard}>
          <View style={styles.errandHeader}>
            <View style={[styles.catBadge, { backgroundColor: `${category?.color}20` }]}>
              <Ionicons name={category?.icon as any} size={18} color={category?.color} />
            </View>
            <View style={styles.errandHeaderText}>
              <Text style={styles.errandTitle}>{errand.title}</Text>
              <Text style={styles.errandCat}>{category?.label}</Text>
            </View>
          </View>
          <View style={styles.routeSection}>
            <View style={styles.routeRow}>
              <Ionicons name="radio-button-on" size={14} color={colors.primary} />
              <Text style={styles.routeAddr} numberOfLines={2}>{errand.pickup_address}</Text>
            </View>
            <View style={styles.routeLine} />
            <View style={styles.routeRow}>
              <Ionicons name="location" size={14} color={colors.error} />
              <Text style={styles.routeAddr} numberOfLines={2}>{errand.delivery_address}</Text>
            </View>
          </View>
          <View style={styles.errandMeta}>
            {packageSize && (
              <View style={styles.metaItem}>
                <Ionicons name="cube-outline" size={14} color={colors.textSecondary} />
                <Text style={styles.metaText}>{packageSize.label}</Text>
              </View>
            )}
            {errand.suggested_price && (
              <View style={styles.metaItem}>
                <Ionicons name="pricetag-outline" size={14} color={colors.textSecondary} />
                <Text style={styles.metaText}>Budget: ${errand.suggested_price.toFixed(2)}</Text>
              </View>
            )}
          </View>
          {errand.description && (
            <Text style={styles.errandDesc} numberOfLines={3}>{errand.description}</Text>
          )}
          {errand.special_instructions && (
            <View style={styles.instructions}>
              <Ionicons name="information-circle-outline" size={14} color={colors.primary} />
              <Text style={styles.instructionText}>{errand.special_instructions}</Text>
            </View>
          )}
        </Card>

        {/* Offer Form */}
        <Text style={styles.formTitle}>Your Offer</Text>
        <Input
          label="Your Price *"
          placeholder="0.00"
          value={price}
          onChangeText={setPrice}
          keyboardType="decimal-pad"
          leftIcon="pricetag"
        />
        <Input
          label="ETA (minutes)"
          placeholder="e.g. 30"
          value={eta}
          onChangeText={setEta}
          keyboardType="number-pad"
          leftIcon="time-outline"
        />
        <Input
          label="Message to Customer (optional)"
          placeholder="Hi! I'm nearby and can pick this up in 20 minutes..."
          value={message}
          onChangeText={setMessage}
          multiline
          numberOfLines={3}
        />

        {/* Preview */}
        {price && (
          <Card style={styles.preview}>
            <Text style={styles.previewTitle}>Offer Preview</Text>
            <View style={styles.previewRow}>
              <Text style={styles.previewLabel}>Your price</Text>
              <Text style={styles.previewValue}>${parseFloat(price || '0').toFixed(2)}</Text>
            </View>
            <View style={styles.previewRow}>
              <Text style={styles.previewLabel}>Platform fee (10%)</Text>
              <Text style={styles.previewFee}>-${(parseFloat(price || '0') * 0.1).toFixed(2)}</Text>
            </View>
            <View style={[styles.previewRow, styles.previewTotal]}>
              <Text style={styles.previewLabel}>Your earnings</Text>
              <Text style={styles.previewEarnings}>${(parseFloat(price || '0') * 0.9).toFixed(2)}</Text>
            </View>
          </Card>
        )}

        <Button
          title="Send Offer"
          onPress={handleSubmit}
          loading={offerMutation.isPending}
          variant="secondary"
          fullWidth
          size="lg"
          style={styles.submitBtn}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  errandCard: { marginBottom: spacing.lg },
  errandHeader: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.md },
  catBadge: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  errandHeaderText: { flex: 1 },
  errandTitle: { fontSize: fontSize.md, fontWeight: '700', color: colors.text },
  errandCat: { fontSize: fontSize.xs, color: colors.textSecondary },
  routeSection: { backgroundColor: colors.gray[50], borderRadius: 8, padding: spacing.sm, marginBottom: spacing.sm },
  routeRow: { flexDirection: 'row', gap: spacing.xs, alignItems: 'flex-start' },
  routeLine: { height: 10, width: 1, backgroundColor: colors.border, marginLeft: 7, marginVertical: 2 },
  routeAddr: { flex: 1, fontSize: fontSize.sm, color: colors.textSecondary },
  errandMeta: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.sm },
  metaItem: { flexDirection: 'row', gap: 4, alignItems: 'center' },
  metaText: { fontSize: fontSize.xs, color: colors.textSecondary },
  errandDesc: { fontSize: fontSize.sm, color: colors.textSecondary, lineHeight: 20 },
  instructions: { flexDirection: 'row', gap: spacing.xs, marginTop: spacing.xs },
  instructionText: { flex: 1, fontSize: fontSize.xs, color: colors.primary },
  formTitle: { fontSize: fontSize.md, fontWeight: '700', color: colors.text, marginBottom: spacing.md },
  preview: { marginBottom: spacing.lg },
  previewTitle: { fontSize: fontSize.sm, fontWeight: '700', color: colors.text, marginBottom: spacing.sm },
  previewRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: spacing.xs },
  previewTotal: { borderTopWidth: 1, borderTopColor: colors.border, marginTop: spacing.xs, paddingTop: spacing.sm },
  previewLabel: { fontSize: fontSize.sm, color: colors.textSecondary },
  previewValue: { fontSize: fontSize.sm, fontWeight: '600', color: colors.text },
  previewFee: { fontSize: fontSize.sm, color: colors.error },
  previewEarnings: { fontSize: fontSize.base, fontWeight: '800', color: colors.success },
  submitBtn: { marginTop: spacing.xs },
  existingOffer: { alignItems: 'center', paddingVertical: spacing.xxxl, gap: spacing.md },
  existingTitle: { fontSize: fontSize.xxl, fontWeight: '800', color: colors.text },
  existingText: { fontSize: fontSize.base, color: colors.textSecondary, textAlign: 'center', lineHeight: 22 },
});
