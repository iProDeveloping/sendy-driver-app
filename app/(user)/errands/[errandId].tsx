import React from 'react';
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
import { Badge, getStatusBadgeVariant, getStatusLabel } from '@/components/ui/Badge';
import { OfferCard } from '@/components/errand/OfferCard';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { fetchErrandById, cancelErrand } from '@/lib/api/errands';
import { acceptOffer, rejectOffer } from '@/lib/api/offers';
import { useErrandOffersRealtime } from '@/hooks/useRealtime';
import { ERRAND_CATEGORIES, colors, spacing, fontSize, radius } from '@/constants/theme';
import { format } from 'date-fns';

export default function ErrandDetailScreen() {
  const { errandId } = useLocalSearchParams<{ errandId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();

  const { data: errand, isPending, refetch } = useQuery({
    queryKey: ['errand', errandId],
    queryFn: () => fetchErrandById(errandId!),
    enabled: !!errandId,
  });

  useErrandOffersRealtime(errandId, () => refetch());

  const acceptMutation = useMutation({
    mutationFn: ({ offerId, errandId }: { offerId: string; errandId: string }) =>
      acceptOffer(offerId, errandId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['errand', errandId] });
      queryClient.invalidateQueries({ queryKey: ['user-errands'] });
      showAlert('Offer Accepted!', 'The driver has been notified. Track your delivery in the Tracking tab.');
    },
  });

  const rejectMutation = useMutation({
    mutationFn: rejectOffer,
    onSuccess: () => refetch(),
  });

  const cancelMutation = useMutation({
    mutationFn: () => cancelErrand(errandId!),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user-errands'] });
      if (router.canGoBack()) router.back();
      else router.replace('/(user)/errands');
    },
  });

  if (isPending || !errand) return <LoadingSpinner fullScreen />;

  const category = ERRAND_CATEGORIES.find(c => c.id === errand.category);
  const pendingOffers = errand.offers?.filter(o => o.status === 'pending') ?? [];
  const canCancel = ['open', 'offers_received'].includes(errand.status);

  return (
    <SafeAreaView style={styles.safe}>
      <ScreenHeader
        title="Errand Details"
        showBack
        rightAction={canCancel ? {
          icon: 'trash-outline',
          onPress: () => showAlert('Cancel Errand', 'Cancel this errand?', [
            { text: 'No', style: 'cancel' },
            { text: 'Yes, Cancel', style: 'destructive', onPress: () => cancelMutation.mutate() },
          ]),
        } : undefined}
      />
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Status + Category */}
        <Card style={styles.topCard}>
          <View style={styles.topRow}>
            <View style={[styles.catBadge, { backgroundColor: `${category?.color}20` }]}>
              <Ionicons name={category?.icon as any} size={22} color={category?.color} />
              <Text style={[styles.catText, { color: category?.color }]}>{category?.label}</Text>
            </View>
            <Badge label={getStatusLabel(errand.status)} variant={getStatusBadgeVariant(errand.status)} />
          </View>
          <Text style={styles.errandTitle}>{errand.title}</Text>
          {errand.description && <Text style={styles.description}>{errand.description}</Text>}
          <Text style={styles.timestamp}>Posted {format(new Date(errand.created_at), 'MMM d, h:mm a')}</Text>
        </Card>

        {/* Route */}
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Route</Text>
          <View style={styles.routeRow}>
            <Ionicons name="radio-button-on" size={16} color={colors.primary} />
            <View style={styles.routeText}>
              <Text style={styles.routeLabel}>Pickup</Text>
              <Text style={styles.routeAddress}>{errand.pickup_address}</Text>
              {errand.pickup_unit && <Text style={styles.routeUnit}>Unit: {errand.pickup_unit}</Text>}
            </View>
          </View>
          <View style={styles.routeDivider} />
          <View style={styles.routeRow}>
            <Ionicons name="location" size={16} color={colors.error} />
            <View style={styles.routeText}>
              <Text style={styles.routeLabel}>Delivery</Text>
              <Text style={styles.routeAddress}>{errand.delivery_address}</Text>
              {errand.delivery_unit && <Text style={styles.routeUnit}>Unit: {errand.delivery_unit}</Text>}
            </View>
          </View>
        </Card>

        {/* Pricing */}
        <Card style={styles.card}>
          <Text style={styles.cardTitle}>Pricing</Text>
          <View style={styles.priceRow}>
            <Text style={styles.priceLabel}>Your Budget</Text>
            <Text style={styles.priceValue}>
              {errand.suggested_price ? `$${errand.suggested_price.toFixed(2)}` : 'Open to offers'}
            </Text>
          </View>
          {errand.agreed_price && (
            <View style={styles.priceRow}>
              <Text style={styles.priceLabel}>Agreed Price</Text>
              <Text style={[styles.priceValue, { color: colors.success }]}>${errand.agreed_price.toFixed(2)}</Text>
            </View>
          )}
        </Card>

        {/* Offers */}
        {pendingOffers.length > 0 && (
          <View>
            <Text style={styles.sectionTitle}>{pendingOffers.length} Offer{pendingOffers.length !== 1 ? 's' : ''} Received</Text>
            {errand.offers?.map(offer => (
              <OfferCard
                key={offer.id}
                offer={offer}
                canAccept={errand.status === 'open' || errand.status === 'offers_received'}
                onAccept={(id) => acceptMutation.mutate({ offerId: id, errandId: errand.id })}
                onReject={(id) => rejectMutation.mutate(id)}
                loading={acceptMutation.isPending}
              />
            ))}
          </View>
        )}

        {/* Active delivery link */}
        {errand.active_delivery && (
          <TouchableOpacity style={styles.trackingLink} onPress={() => router.push('/(user)/tracking')}>
            <Ionicons name="navigate" size={20} color={colors.white} />
            <Text style={styles.trackingLinkText}>Track Delivery</Text>
            <Ionicons name="chevron-forward" size={18} color={colors.white} />
          </TouchableOpacity>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  topCard: { marginBottom: spacing.md },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  catBadge: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.full },
  catText: { fontSize: fontSize.sm, fontWeight: '700' },
  errandTitle: { fontSize: fontSize.xl, fontWeight: '800', color: colors.text, marginBottom: spacing.xs },
  description: { fontSize: fontSize.base, color: colors.textSecondary, lineHeight: 22, marginBottom: spacing.sm },
  timestamp: { fontSize: fontSize.xs, color: colors.textMuted },
  card: { marginBottom: spacing.md },
  cardTitle: { fontSize: fontSize.md, fontWeight: '700', color: colors.text, marginBottom: spacing.md },
  routeRow: { flexDirection: 'row', gap: spacing.sm },
  routeText: { flex: 1 },
  routeLabel: { fontSize: fontSize.xs, fontWeight: '600', color: colors.textMuted, textTransform: 'uppercase' },
  routeAddress: { fontSize: fontSize.base, color: colors.text, marginTop: 2 },
  routeUnit: { fontSize: fontSize.xs, color: colors.textSecondary },
  routeDivider: { height: 20, width: 1, backgroundColor: colors.border, marginLeft: 8, marginVertical: 4 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: spacing.xs },
  priceLabel: { fontSize: fontSize.base, color: colors.textSecondary },
  priceValue: { fontSize: fontSize.lg, fontWeight: '700', color: colors.text },
  sectionTitle: { fontSize: fontSize.md, fontWeight: '700', color: colors.text, marginBottom: spacing.md },
  trackingLink: { backgroundColor: colors.primary, borderRadius: radius.lg, padding: spacing.lg, flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm },
  trackingLinkText: { flex: 1, color: colors.white, fontWeight: '700', fontSize: fontSize.base },
});
