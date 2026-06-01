import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Switch,
  RefreshControl,
} from 'react-native';
import { showAlert } from '@/stores/uiStore';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useMutation } from '@tanstack/react-query';
import { ErrandCard } from '@/components/errand/ErrandCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { Avatar } from '@/components/ui/Avatar';
import { SendyLogo } from '@/components/ui/SendyLogo';
import { Badge } from '@/components/ui/Badge';
import { fetchOpenErrands } from '@/lib/api/errands';
import { updateDriverAvailability } from '@/lib/api/drivers';
import { useAuthStore } from '@/stores/authStore';
import { ERRAND_CATEGORIES, colors, spacing, fontSize, radius } from '@/constants/theme';
import type { ErrandCategory } from '@/types';

export default function DriverFeedScreen() {
  const router = useRouter();
  const { profile, driverProfile, loadProfile } = useAuthStore();
  const [categoryFilter, setCategoryFilter] = useState<ErrandCategory | null>(null);

  const { data: errands = [], isPending, isRefetching, refetch } = useQuery({
    queryKey: ['open-errands'],
    queryFn: () => fetchOpenErrands(),
    refetchInterval: 30_000,
  });

  const availabilityMutation = useMutation({
    mutationFn: updateDriverAvailability,
    onSuccess: () => loadProfile(profile!.id),
    onError: (err: any) => showAlert('Error', err.message),
  });

  const isAvailable = driverProfile?.is_available ?? false;

  const filtered = categoryFilter
    ? errands.filter(e => e.category === categoryFilter)
    : errands;

  if (isPending) return <LoadingSpinner fullScreen />;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md }}>
        <SendyLogo width={92} height={28} />
      </View>

      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Avatar uri={profile?.avatar_url} name={profile?.full_name} size={36} />
          <View>
            <Text style={styles.greeting}>Find Jobs</Text>
            <Text style={styles.subGreeting}>{filtered.length} available nearby</Text>
          </View>
        </View>
        <View style={styles.availabilityToggle}>
          <Text style={[styles.availabilityLabel, { color: isAvailable ? colors.success : colors.textMuted }]}>
            {isAvailable ? 'Online' : 'Offline'}
          </Text>
          <Switch
            value={isAvailable}
            onValueChange={(v) => availabilityMutation.mutate(v)}
            trackColor={{ true: colors.success, false: colors.gray[300] }}
            thumbColor={colors.white}
          />
        </View>
      </View>

      {/* Category Filter */}
      <View style={styles.filterRow}>
        <TouchableOpacity
          style={[styles.filterChip, !categoryFilter && styles.filterChipActive]}
          onPress={() => setCategoryFilter(null)}
        >
          <Text style={[styles.filterLabel, !categoryFilter && styles.filterLabelActive]}>All</Text>
        </TouchableOpacity>
        {ERRAND_CATEGORIES.slice(0, 4).map(cat => (
          <TouchableOpacity
            key={cat.id}
            style={[styles.filterChip, categoryFilter === cat.id && styles.filterChipActive]}
            onPress={() => setCategoryFilter(prev => prev === cat.id ? null : cat.id)}
          >
            <Ionicons name={cat.icon as any} size={12} color={categoryFilter === cat.id ? colors.white : colors.textSecondary} />
            <Text style={[styles.filterLabel, categoryFilter === cat.id && styles.filterLabelActive]}>
              {cat.label.split(' ')[0]}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {!isAvailable && (
        <View style={styles.offlineBanner}>
          <Ionicons name="power" size={16} color={colors.warning} />
          <Text style={styles.offlineBannerText}>You're offline. Toggle Online to receive jobs.</Text>
        </View>
      )}

      <FlatList
        data={filtered}
        keyExtractor={(e) => e.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.accent} />}
        renderItem={({ item }) => (
          <ErrandCard
            errand={item}
            showUser
            onPress={() => router.push(`/offer/${item.id}` as any)}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            icon="search-outline"
            title="No jobs available"
            description="Pull to refresh or check back in a few minutes"
            actionLabel="Refresh"
            onAction={refetch}
          />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.lg, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.border },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  greeting: { fontSize: fontSize.lg, fontWeight: '800', color: colors.text },
  subGreeting: { fontSize: fontSize.xs, color: colors.textSecondary },
  availabilityToggle: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  availabilityLabel: { fontSize: fontSize.sm, fontWeight: '700' },
  filterRow: { flexDirection: 'row', gap: spacing.sm, padding: spacing.md, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.border },
  filterChip: { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.full, borderWidth: 1, borderColor: colors.border },
  filterChipActive: { backgroundColor: colors.accent, borderColor: colors.accent },
  filterLabel: { fontSize: fontSize.xs, fontWeight: '600', color: colors.textSecondary },
  filterLabelActive: { color: colors.white },
  offlineBanner: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.warningLight, padding: spacing.md, margin: spacing.md, borderRadius: radius.md },
  offlineBannerText: { fontSize: fontSize.sm, color: colors.warning, flex: 1 },
  list: { padding: spacing.lg, paddingBottom: spacing.xxxl },
});
