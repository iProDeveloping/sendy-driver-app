import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { showAlert } from '@/stores/uiStore';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { format } from 'date-fns';
import { Card } from '@/components/ui/Card';
import { Badge, getStatusBadgeVariant, getStatusLabel } from '@/components/ui/Badge';
import { RatingStars } from '@/components/ui/RatingStars';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import type { ErrandOffer } from '@/types';
import { colors, spacing, fontSize, VEHICLE_TYPES } from '@/constants/theme';

interface OfferCardProps {
  offer: ErrandOffer;
  canAccept?: boolean;
  onAccept?: (offerId: string) => void;
  onReject?: (offerId: string) => void;
  loading?: boolean;
}

export function OfferCard({ offer, canAccept, onAccept, onReject, loading }: OfferCardProps) {
  const router = useRouter();
  const driver = offer.driver;
  const driverProfile = driver?.driver_profile;
  const vehicleType = VEHICLE_TYPES.find(v => v.id === driverProfile?.vehicle_type);

  const handleAccept = () => {
    showAlert(
      'Accept Offer',
      `Accept ${driver?.full_name}'s offer of $${offer.proposed_price.toFixed(2)}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Accept', onPress: () => onAccept?.(offer.id) },
      ]
    );
  };

  const handleReject = () => {
    showAlert(
      'Decline Offer',
      `Decline ${driver?.full_name}'s offer?`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Decline', style: 'destructive', onPress: () => onReject?.(offer.id) },
      ]
    );
  };

  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.driverInfo}
          onPress={() => driver && router.push(`/driver/${driver.id}` as any)}
        >
          <Avatar uri={driverProfile?.profile_photo_url ?? driver?.avatar_url} name={driver?.full_name} size={48} />
          <View style={styles.driverMeta}>
            <Text style={styles.driverName}>{driver?.full_name ?? 'Driver'}</Text>
            <View style={styles.ratingRow}>
              <RatingStars rating={driverProfile?.rating_avg ?? 0} size={14} />
              <Text style={styles.ratingText}>
                {driverProfile?.rating_avg?.toFixed(1) ?? '0.0'} · {driverProfile?.total_trips ?? 0} trips
              </Text>
            </View>
            {vehicleType && (
              <View style={styles.vehicleRow}>
                <Ionicons name={vehicleType.icon as any} size={12} color={colors.textSecondary} />
                <Text style={styles.vehicleText}>{vehicleType.label}</Text>
              </View>
            )}
          </View>
        </TouchableOpacity>
        <View style={styles.priceSection}>
          <Text style={styles.price}>${offer.proposed_price.toFixed(2)}</Text>
          {offer.eta_minutes && (
            <View style={styles.eta}>
              <Ionicons name="time-outline" size={12} color={colors.textSecondary} />
              <Text style={styles.etaText}>{offer.eta_minutes} min</Text>
            </View>
          )}
          <Badge label={getStatusLabel(offer.status)} variant={getStatusBadgeVariant(offer.status)} />
        </View>
      </View>

      {offer.message && (
        <View style={styles.message}>
          <Text style={styles.messageText}>"{offer.message}"</Text>
        </View>
      )}

      <Text style={styles.time}>{format(new Date(offer.created_at), 'MMM d, h:mm a')}</Text>

      {canAccept && offer.status === 'pending' && (
        <View style={styles.actions}>
          <Button
            title="Accept"
            onPress={handleAccept}
            variant="primary"
            size="sm"
            loading={loading}
            style={styles.acceptBtn}
          />
          <Button
            title="Decline"
            onPress={handleReject}
            variant="outline"
            size="sm"
            style={styles.rejectBtn}
          />
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: spacing.md },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: spacing.sm },
  driverInfo: { flexDirection: 'row', alignItems: 'flex-start', flex: 1 },
  driverMeta: { marginLeft: spacing.sm, flex: 1 },
  driverName: { fontSize: fontSize.base, fontWeight: '700', color: colors.text, marginBottom: 2 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  ratingText: { fontSize: fontSize.xs, color: colors.textSecondary },
  vehicleRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  vehicleText: { fontSize: fontSize.xs, color: colors.textSecondary },
  priceSection: { alignItems: 'flex-end', gap: spacing.xs },
  price: { fontSize: fontSize.xl, fontWeight: '800', color: colors.success },
  eta: { flexDirection: 'row', alignItems: 'center', gap: 3 },
  etaText: { fontSize: fontSize.xs, color: colors.textSecondary },
  message: { backgroundColor: colors.gray[50], borderRadius: 8, padding: spacing.sm, marginBottom: spacing.sm },
  messageText: { fontSize: fontSize.sm, color: colors.textSecondary, fontStyle: 'italic' },
  time: { fontSize: fontSize.xs, color: colors.textMuted, marginBottom: spacing.sm },
  actions: { flexDirection: 'row', gap: spacing.sm },
  acceptBtn: { flex: 1 },
  rejectBtn: { flex: 1 },
});
