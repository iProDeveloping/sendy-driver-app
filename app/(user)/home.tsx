import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { ErrandCard } from '@/components/errand/ErrandCard';
import { Card } from '@/components/ui/Card';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { Avatar } from '@/components/ui/Avatar';
import { SendyLogo } from '@/components/ui/SendyLogo';
import { fetchUserErrands } from '@/lib/api/errands';
import { fetchActiveDelivery } from '@/lib/api/trips';
import { useAuthStore } from '@/stores/authStore';
import { colors, spacing, fontSize, radius, ERRAND_CATEGORIES } from '@/constants/theme';

export default function UserHomeScreen() {
  const router = useRouter();
  const { profile } = useAuthStore();

  const { data: errands = [], isRefetching, refetch } = useQuery({
    queryKey: ['user-errands', profile?.id],
    queryFn: () => fetchUserErrands(profile!.id),
    enabled: !!profile,
  });

  const { data: activeDelivery } = useQuery({
    queryKey: ['active-delivery', profile?.id],
    queryFn: () => fetchActiveDelivery(profile!.id, 'user'),
    enabled: !!profile,
    refetchInterval: 10_000,
  });

  const firstName = profile?.full_name?.split(' ')[0] ?? 'there';
  const activeErrands = errands.filter(e => ['open', 'offers_received', 'assigned', 'in_progress'].includes(e.status));

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.primary} />}
      >
        <View style={{ marginBottom: spacing.lg }}>
          <SendyLogo width={92} height={28} />
        </View>

        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>Hey, {firstName} 👋</Text>
            <Text style={styles.subGreeting}>What do you need done today?</Text>
          </View>
          <TouchableOpacity onPress={() => router.push('/notifications' as any)}>
            <Avatar uri={profile?.avatar_url} name={profile?.full_name} size={40} />
          </TouchableOpacity>
        </View>

        {/* Active Delivery Banner */}
        {activeDelivery && (
          <TouchableOpacity
            style={styles.activeBanner}
            onPress={() => router.push('/(user)/tracking')}
            activeOpacity={0.9}
          >
            <View style={styles.activePulse} />
            <View style={styles.activeBannerContent}>
              <Ionicons name="navigate" size={20} color={colors.white} />
              <View style={{ flex: 1 }}>
                <Text style={styles.activeBannerTitle}>Delivery in Progress</Text>
                <Text style={styles.activeBannerSub}>Tracking code: {activeDelivery.tracking_code}</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.white} />
            </View>
          </TouchableOpacity>
        )}

        {/* Post Errand CTA */}
        <TouchableOpacity
          style={styles.postCTA}
          onPress={() => router.push('/(user)/post')}
          activeOpacity={0.9}
        >
          <View style={styles.postCTALeft}>
            <Text style={styles.postCTATitle}>Post an Errand</Text>
            <Text style={styles.postCTASub}>Get quotes from nearby drivers</Text>
          </View>
          <View style={styles.postCTAIcon}>
            <Ionicons name="add" size={28} color={colors.white} />
          </View>
        </TouchableOpacity>

        {/* Category Tiles */}
        <Text style={styles.sectionTitle}>What do you need?</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryScroll}>
          {ERRAND_CATEGORIES.map((cat) => (
            <TouchableOpacity
              key={cat.id}
              style={[styles.catTile, { backgroundColor: `${cat.color}15` }]}
              onPress={() => router.push({ pathname: '/(user)/post', params: { category: cat.id } })}
            >
              <Ionicons name={cat.icon as any} size={24} color={cat.color} />
              <Text style={[styles.catLabel, { color: cat.color }]}>{cat.label}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        {/* Recent Errands */}
        {activeErrands.length > 0 && (
          <>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Active Errands</Text>
              <TouchableOpacity onPress={() => router.push('/(user)/errands')}>
                <Text style={styles.seeAll}>See all</Text>
              </TouchableOpacity>
            </View>
            {activeErrands.slice(0, 3).map((errand) => (
              <ErrandCard
                key={errand.id}
                errand={errand}
                showOfferCount
                onPress={() => router.push(`/(user)/errands/${errand.id}` as any)}
              />
            ))}
          </>
        )}

        {activeErrands.length === 0 && (
          <Card style={styles.emptyCard}>
            <Ionicons name="cube-outline" size={36} color={colors.gray[300]} />
            <Text style={styles.emptyTitle}>No active errands</Text>
            <Text style={styles.emptyText}>Post your first errand and get quotes from drivers nearby</Text>
            <TouchableOpacity style={styles.emptyBtn} onPress={() => router.push('/(user)/post')}>
              <Text style={styles.emptyBtnText}>Post an Errand</Text>
            </TouchableOpacity>
          </Card>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.xl },
  greeting: { fontSize: fontSize.xxl, fontWeight: '800', color: colors.text },
  subGreeting: { fontSize: fontSize.sm, color: colors.textSecondary, marginTop: 2 },
  activeBanner: {
    backgroundColor: colors.primary,
    borderRadius: radius.xl,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    overflow: 'hidden',
  },
  activePulse: {
    position: 'absolute',
    top: -20,
    right: -20,
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  activeBannerContent: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  activeBannerTitle: { fontSize: fontSize.base, fontWeight: '700', color: colors.white },
  activeBannerSub: { fontSize: fontSize.xs, color: 'rgba(255,255,255,0.8)', marginTop: 2 },
  postCTA: {
    backgroundColor: colors.text,
    borderRadius: radius.xl,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xl,
  },
  postCTALeft: { flex: 1 },
  postCTATitle: { fontSize: fontSize.lg, fontWeight: '800', color: colors.white },
  postCTASub: { fontSize: fontSize.sm, color: 'rgba(255,255,255,0.7)', marginTop: 2 },
  postCTAIcon: { width: 48, height: 48, borderRadius: 24, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  sectionTitle: { fontSize: fontSize.md, fontWeight: '700', color: colors.text, marginBottom: spacing.md },
  seeAll: { fontSize: fontSize.sm, fontWeight: '600', color: colors.primary },
  categoryScroll: { marginBottom: spacing.xl, marginHorizontal: -spacing.lg },
  catTile: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    marginHorizontal: spacing.xs,
    minWidth: 90,
    gap: spacing.xs,
  },
  catLabel: { fontSize: fontSize.xs, fontWeight: '700', textAlign: 'center' },
  emptyCard: { alignItems: 'center', padding: spacing.xxl, gap: spacing.sm },
  emptyTitle: { fontSize: fontSize.lg, fontWeight: '700', color: colors.text },
  emptyText: { fontSize: fontSize.sm, color: colors.textSecondary, textAlign: 'center', lineHeight: 20 },
  emptyBtn: { backgroundColor: colors.primary, paddingHorizontal: spacing.xl, paddingVertical: spacing.sm, borderRadius: radius.full, marginTop: spacing.sm },
  emptyBtnText: { color: colors.white, fontWeight: '700', fontSize: fontSize.sm },
});
