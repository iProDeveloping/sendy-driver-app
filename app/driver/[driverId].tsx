import React from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { Badge, getStatusBadgeVariant, getStatusLabel } from '@/components/ui/Badge';
import { RatingStars } from '@/components/ui/RatingStars';
import { ReviewCard } from '@/components/profile/ReviewCard';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchDriverProfile } from '@/lib/api/drivers';
import { fetchReviewsForUser } from '@/lib/api/reviews';
import { VEHICLE_TYPES, colors, spacing, fontSize, radius, shadow } from '@/constants/theme';

export default function DriverPublicProfileScreen() {
  const { driverId } = useLocalSearchParams<{ driverId: string }>();

  const { data: driverProfile, isPending } = useQuery({
    queryKey: ['driver-profile', driverId],
    queryFn: () => fetchDriverProfile(driverId!),
    enabled: !!driverId,
  });

  const { data: reviews = [] } = useQuery({
    queryKey: ['reviews', driverId],
    queryFn: () => fetchReviewsForUser(driverId!),
    enabled: !!driverId,
  });

  if (isPending || !driverProfile) return <LoadingSpinner fullScreen />;

  const vehicle = VEHICLE_TYPES.find(v => v.id === driverProfile.vehicle_type);
  const profile = driverProfile.profile;

  return (
    <SafeAreaView style={styles.safe}>
      <ScreenHeader title="Driver Profile" showBack />
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Profile Header */}
        <View style={styles.header}>
          <Avatar uri={driverProfile.profile_photo_url ?? profile?.avatar_url} name={profile?.full_name} size={88} />
          <Text style={styles.name}>{profile?.full_name}</Text>
          <View style={styles.ratingRow}>
            <RatingStars rating={driverProfile.rating_avg ?? 0} size={20} />
            <Text style={styles.ratingText}>{driverProfile.rating_avg?.toFixed(1) ?? '0.0'}</Text>
          </View>
          <Badge label={getStatusLabel(driverProfile.verification_status)} variant={getStatusBadgeVariant(driverProfile.verification_status)} />
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          {[
            { label: 'Trips', value: driverProfile.total_trips ?? 0, icon: 'car' },
            { label: 'Rating', value: driverProfile.rating_avg?.toFixed(1) ?? '0.0', icon: 'star' },
            { label: 'Reviews', value: reviews.length, icon: 'chatbubble' },
          ].map(stat => (
            <View key={stat.label} style={styles.statItem}>
              <Ionicons name={stat.icon as any} size={20} color={colors.primary} />
              <Text style={styles.statValue}>{stat.value}</Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>

        {/* Vehicle */}
        <Card style={styles.card}>
          <View style={styles.vehicleRow}>
            <View style={styles.vehicleIcon}>
              <Ionicons name={vehicle?.icon as any ?? 'car'} size={24} color={colors.accent} />
            </View>
            <View>
              <Text style={styles.vehicleLabel}>{vehicle?.label ?? 'Vehicle'}</Text>
              {driverProfile.license_plate && (
                <Text style={styles.vehicleSub}>Plate: {driverProfile.license_plate}</Text>
              )}
            </View>
          </View>
          {driverProfile.bio && (
            <>
              <View style={styles.divider} />
              <Text style={styles.bio}>{driverProfile.bio}</Text>
            </>
          )}
        </Card>

        {/* Reviews */}
        {reviews.length > 0 && (
          <View>
            <Text style={styles.sectionTitle}>Reviews ({reviews.length})</Text>
            {reviews.map(r => <ReviewCard key={r.id} review={r} />)}
          </View>
        )}

        {reviews.length === 0 && (
          <Card style={styles.noReviews}>
            <Ionicons name="star-outline" size={32} color={colors.gray[300]} />
            <Text style={styles.noReviewsText}>No reviews yet</Text>
          </Card>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  header: { alignItems: 'center', paddingVertical: spacing.xl, gap: spacing.sm },
  name: { fontSize: fontSize.xxl, fontWeight: '800', color: colors.text },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  ratingText: { fontSize: fontSize.md, fontWeight: '700', color: colors.text },
  statsRow: { flexDirection: 'row', backgroundColor: colors.white, borderRadius: radius.xl, padding: spacing.lg, marginBottom: spacing.lg, ...shadow.sm },
  statItem: { flex: 1, alignItems: 'center', gap: spacing.xs },
  statValue: { fontSize: fontSize.xl, fontWeight: '800', color: colors.text },
  statLabel: { fontSize: fontSize.xs, color: colors.textSecondary },
  card: { marginBottom: spacing.lg },
  vehicleRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'center' },
  vehicleIcon: { width: 48, height: 48, borderRadius: 12, backgroundColor: colors.accentLight, alignItems: 'center', justifyContent: 'center' },
  vehicleLabel: { fontSize: fontSize.base, fontWeight: '700', color: colors.text },
  vehicleSub: { fontSize: fontSize.sm, color: colors.textSecondary },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.md },
  bio: { fontSize: fontSize.base, color: colors.textSecondary, lineHeight: 22 },
  sectionTitle: { fontSize: fontSize.md, fontWeight: '700', color: colors.text, marginBottom: spacing.md },
  noReviews: { alignItems: 'center', padding: spacing.xl, gap: spacing.sm },
  noReviewsText: { fontSize: fontSize.base, color: colors.textMuted },
});
