import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { useQuery } from '@tanstack/react-query';
import { ErrandCard } from '@/components/errand/ErrandCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchUserErrands } from '@/lib/api/errands';
import { useAuthStore } from '@/stores/authStore';
import { colors, spacing, fontSize, radius } from '@/constants/theme';
import type { ErrandStatus } from '@/types';

const FILTERS: { label: string; statuses: ErrandStatus[] }[] = [
  { label: 'Active', statuses: ['open', 'offers_received', 'assigned', 'in_progress'] },
  { label: 'Completed', statuses: ['completed'] },
  { label: 'Cancelled', statuses: ['cancelled', 'expired'] },
  { label: 'All', statuses: [] },
];

export default function ErrandsScreen() {
  const router = useRouter();
  const { profile } = useAuthStore();
  const [filter, setFilter] = useState(0);

  const { data: errands = [], isPending, isRefetching, refetch } = useQuery({
    queryKey: ['user-errands', profile?.id],
    queryFn: () => fetchUserErrands(profile!.id),
    enabled: !!profile,
  });

  const filterStatuses = FILTERS[filter].statuses;
  const filtered = filterStatuses.length
    ? errands.filter(e => filterStatuses.includes(e.status))
    : errands;

  if (isPending) return <LoadingSpinner fullScreen />;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>My Errands</Text>
        <TouchableOpacity style={styles.postBtn} onPress={() => router.push('/(user)/post')}>
          <Text style={styles.postBtnText}>+ Post</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.filters}>
        {FILTERS.map((f, i) => (
          <TouchableOpacity
            key={f.label}
            style={[styles.filterChip, i === filter && styles.filterChipActive]}
            onPress={() => setFilter(i)}
          >
            <Text style={[styles.filterLabel, i === filter && styles.filterLabelActive]}>{f.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(e) => e.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.primary} />}
        renderItem={({ item }) => (
          <ErrandCard
            errand={item}
            showOfferCount
            onPress={() => router.push(`/(user)/errands/${item.id}` as any)}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            icon="cube-outline"
            title="No errands here"
            description={filter === 0 ? "Post an errand and drivers will send you offers" : "Nothing to show"}
            actionLabel={filter === 0 ? "Post an Errand" : undefined}
            onAction={filter === 0 ? () => router.push('/(user)/post') : undefined}
          />
        }
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.lg, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.border },
  title: { fontSize: fontSize.xl, fontWeight: '800', color: colors.text },
  postBtn: { backgroundColor: colors.primary, paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.full },
  postBtnText: { color: colors.white, fontWeight: '700', fontSize: fontSize.sm },
  filters: { flexDirection: 'row', gap: spacing.sm, padding: spacing.md, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.border },
  filterChip: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.full, borderWidth: 1, borderColor: colors.border, backgroundColor: colors.white },
  filterChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterLabel: { fontSize: fontSize.sm, fontWeight: '600', color: colors.textSecondary },
  filterLabelActive: { color: colors.white },
  list: { padding: spacing.lg, paddingBottom: spacing.xxxl },
});
