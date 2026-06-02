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
import { EditableAvatar } from '@/components/ui/EditableAvatar';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { RatingStars } from '@/components/ui/RatingStars';
import { ReviewCard } from '@/components/profile/ReviewCard';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchDeliveryHistory } from '@/lib/api/trips';
import { fetchReviewsForUser } from '@/lib/api/reviews';
import { useAuthStore } from '@/stores/authStore';
import { colors, spacing, fontSize, radius, shadow } from '@/constants/theme';

export default function UserProfileScreen() {
  const router = useRouter();
  const { profile, session, signOut } = useAuthStore();

  const { data: history = [] } = useQuery({
    queryKey: ['delivery-history', profile?.id],
    queryFn: () => fetchDeliveryHistory(profile!.id, 'user'),
    enabled: !!profile,
  });

  const { data: reviews = [] } = useQuery({
    queryKey: ['reviews', profile?.id],
    queryFn: () => fetchReviewsForUser(profile!.id),
    enabled: !!profile,
  });

  const avgRating = reviews.length
    ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length
    : 0;

  const handleSignOut = () => {
    showAlert('Sign Out', 'Are you sure?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign Out', style: 'destructive', onPress: signOut },
    ]);
  };

  // Guest (no account yet): invite them to sign in rather than spin forever.
  if (!session) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.guestWrap}>
          <View style={styles.guestIcon}>
            <Ionicons name="person-circle-outline" size={56} color={colors.primary} />
          </View>
          <Text style={styles.guestTitle}>You're browsing as a guest</Text>
          <Text style={styles.guestText}>
            Create an account to track your errands, chat with drivers, and manage notifications.
          </Text>
          <Button title="Sign In or Create Account" onPress={() => router.push('/(auth)/role-select')} fullWidth style={{ marginTop: spacing.lg }} />
        </View>
      </SafeAreaView>
    );
  }

  if (!profile) return <LoadingSpinner fullScreen />;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Profile Header */}
        <View style={styles.profileHeader}>
          <EditableAvatar size={80} />
          <Text style={styles.name}>{profile.full_name ?? 'User'}</Text>
          <Text style={styles.email}>{profile.phone ?? 'No phone'}</Text>
          <View style={styles.ratingRow}>
            <RatingStars rating={avgRating} size={18} />
            <Text style={styles.ratingText}>{avgRating.toFixed(1)} ({reviews.length} reviews)</Text>
          </View>
        </View>

        {/* Stats */}
        <View style={styles.statsRow}>
          {[
            { label: 'Total Trips', value: history.filter(d => d.status === 'delivered').length },
            { label: 'Reviews', value: reviews.length },
            { label: 'Avg Rating', value: avgRating.toFixed(1) },
          ].map((stat) => (
            <View key={stat.label} style={styles.statItem}>
              <Text style={styles.statValue}>{stat.value}</Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
            </View>
          ))}
        </View>

        {/* Menu Items */}
        <Card style={styles.menuCard} padded={false}>
          {[
            { icon: 'cube-outline', label: 'Errand History', onPress: () => router.push('/(user)/errands') },
            { icon: 'notifications-outline', label: 'Notifications', onPress: () => router.push('/notifications' as any) },
            { icon: 'options-outline', label: 'Notification Settings', onPress: () => router.push('/settings/notifications' as any) },
            { icon: 'help-circle-outline', label: 'Help & Support', onPress: () => {} },
            { icon: 'shield-checkmark-outline', label: 'Privacy & Terms', onPress: () => {} },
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
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Reviews</Text>
            {reviews.slice(0, 5).map(r => <ReviewCard key={r.id} review={r} />)}
          </View>
        )}

        <TouchableOpacity style={styles.signOutBtn} onPress={handleSignOut}>
          <Ionicons name="log-out-outline" size={20} color={colors.error} />
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  guestWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  guestIcon: { width: 88, height: 88, borderRadius: 44, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg },
  guestTitle: { fontSize: fontSize.xl, fontWeight: '800', color: colors.text, textAlign: 'center', marginBottom: spacing.sm },
  guestText: { fontSize: fontSize.base, color: colors.textSecondary, textAlign: 'center', lineHeight: 21 },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  profileHeader: { alignItems: 'center', marginBottom: spacing.xl, paddingVertical: spacing.xl },
  name: { fontSize: fontSize.xxl, fontWeight: '800', color: colors.text, marginTop: spacing.md },
  email: { fontSize: fontSize.base, color: colors.textSecondary, marginTop: spacing.xs },
  ratingRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.sm },
  ratingText: { fontSize: fontSize.sm, color: colors.textSecondary },
  statsRow: { flexDirection: 'row', backgroundColor: colors.white, borderRadius: radius.xl, padding: spacing.lg, marginBottom: spacing.lg, ...shadow.sm },
  statItem: { flex: 1, alignItems: 'center' },
  statValue: { fontSize: fontSize.xl, fontWeight: '800', color: colors.text },
  statLabel: { fontSize: fontSize.xs, color: colors.textSecondary, marginTop: 2 },
  menuCard: { marginBottom: spacing.lg, overflow: 'hidden' },
  menuItem: { flexDirection: 'row', alignItems: 'center', padding: spacing.lg, gap: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.border },
  menuItemLast: { borderBottomWidth: 0 },
  menuLabel: { flex: 1, fontSize: fontSize.base, color: colors.text },
  section: { marginBottom: spacing.lg },
  sectionTitle: { fontSize: fontSize.md, fontWeight: '700', color: colors.text, marginBottom: spacing.md },
  signOutBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, padding: spacing.lg },
  signOutText: { fontSize: fontSize.base, fontWeight: '700', color: colors.error },
});
