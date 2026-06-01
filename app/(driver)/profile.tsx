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
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { Badge, getStatusBadgeVariant, getStatusLabel } from '@/components/ui/Badge';
import { RatingStars } from '@/components/ui/RatingStars';
import { ReviewCard } from '@/components/profile/ReviewCard';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchReviewsForUser } from '@/lib/api/reviews';
import { useAuthStore } from '@/stores/authStore';
import { VEHICLE_TYPES, colors, spacing, fontSize, radius, shadow } from '@/constants/theme';

export default function DriverProfileScreen() {
  const router = useRouter();
  const { profile, driverProfile, signOut } = useAuthStore();

  const { data: reviews = [] } = useQuery({
    queryKey: ['reviews', profile?.id],
    queryFn: () => fetchReviewsForUser(profile!.id),
    enabled: !!profile,
  });

  const vehicle = VEHICLE_TYPES.find(v => v.id === driverProfile?.vehicle_type);

  const handleSignOut = () => {
    showAlert('Sign Out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: signOut },
    ]);
  };

  if (!profile) return <LoadingSpinner fullScreen />;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Header */}
        <View style={styles.header}>
          <Avatar uri={driverProfile?.profile_photo_url ?? profile.avatar_url} name={profile.full_name} size={88} />
          <Text style={styles.name}>{profile.full_name}</Text>
          <View style={styles.ratingRow}>
            <RatingStars rating={driverProfile?.rating_avg ?? 0} size={18} />
            <Text style={styles.ratingText}>{driverProfile?.rating_avg?.toFixed(1) ?? '0.0'}</Text>
          </View>
          <Badge
            label={getStatusLabel(driverProfile?.verification_status ?? 'pending')}
            variant={getStatusBadgeVariant(driverProfile?.verification_status ?? 'pending')}
          />
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          {[
            { label: 'Trips', value: driverProfile?.total_trips ?? 0 },
            { label: 'Earnings', value: `$${(driverProfile?.total_earnings ?? 0).toFixed(0)}` },
            { label: 'Reviews', value: reviews.length },
          ].map((stat) => (
            <View key={stat.label} style={styles.statItem}>
              <Text style={styles.statValue}>{stat.value}</Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>

        {/* Vehicle Info */}
        {driverProfile && (
          <Card style={styles.vehicleCard}>
            <View style={styles.vehicleRow}>
              <Ionicons name={vehicle?.icon as any ?? 'car'} size={22} color={colors.accent} />
              <View>
                <Text style={styles.vehicleTitle}>{vehicle?.label ?? 'Vehicle'}</Text>
                {driverProfile.license_plate && (
                  <Text style={styles.vehicleSub}>Plate: {driverProfile.license_plate}</Text>
                )}
              </View>
            </View>
            {driverProfile.bio && (
              <Text style={styles.bio}>{driverProfile.bio}</Text>
            )}
          </Card>
        )}

        {/* Menu */}
        <Card style={styles.menuCard} padded={false}>
          {[
            { icon: 'document-text-outline', label: 'Update Documents', onPress: () => {} },
            { icon: 'notifications-outline', label: 'Notifications', onPress: () => router.push('/notifications' as any) },
            { icon: 'options-outline', label: 'Notification Settings', onPress: () => router.push('/settings/notifications' as any) },
            { icon: 'help-circle-outline', label: 'Help & Support', onPress: () => {} },
          ].map((item, i, arr) => (
            <TouchableOpacity
              key={item.label}
              style={[styles.menuItem, i === arr.length - 1 && styles.menuItemLast]}
              onPress={item.onPress}
            >
              <Ionicons name={item.icon as any} size={20} color={colors.textSecondary} />
              <Text style={styles.menuLabel}>{item.label}</Text>
              <Ionicons name="chevron-forward" size={16} color={colors.gray[300]} />
            </TouchableOpacity>
          ))}
        </Card>

        {/* Reviews */}
        {reviews.length > 0 && (
          <View>
            <Text style={styles.sectionTitle}>Reviews</Text>
            {reviews.slice(0, 5).map(r => <ReviewCard key={r.id} review={r} />)}
          </View>
        )}

        <TouchableOpacity style={styles.signOut} onPress={handleSignOut}>
          <Ionicons name="log-out-outline" size={20} color={colors.error} />
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>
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
  ratingText: { fontSize: fontSize.base, fontWeight: '600', color: colors.text },
  statsRow: { flexDirection: 'row', backgroundColor: colors.white, borderRadius: radius.xl, padding: spacing.lg, marginBottom: spacing.lg, ...shadow.sm },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: fontSize.xl, fontWeight: '800', color: colors.text },
  statLabel: { fontSize: fontSize.xs, color: colors.textSecondary, marginTop: 2 },
  vehicleCard: { marginBottom: spacing.lg },
  vehicleRow: { flexDirection: 'row', gap: spacing.md, alignItems: 'center', marginBottom: spacing.sm },
  vehicleTitle: { fontSize: fontSize.base, fontWeight: '700', color: colors.text },
  vehicleSub: { fontSize: fontSize.sm, color: colors.textSecondary },
  bio: { fontSize: fontSize.base, color: colors.textSecondary, lineHeight: 22, marginTop: spacing.sm },
  menuCard: { marginBottom: spacing.lg, overflow: 'hidden' },
  menuItem: { flexDirection: 'row', alignItems: 'center', padding: spacing.lg, gap: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  menuItemLast: { borderBottomWidth: 0 },
  menuLabel: { flex: 1, fontSize: fontSize.base, color: colors.text },
  sectionTitle: { fontSize: fontSize.md, fontWeight: '700', color: colors.text, marginBottom: spacing.md },
  signOut: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, padding: spacing.lg },
  signOutText: { fontSize: fontSize.base, fontWeight: '700', color: colors.error },
});
