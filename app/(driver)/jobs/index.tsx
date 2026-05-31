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
import { Card } from '@/components/ui/Card';
import { Badge, getStatusBadgeVariant, getStatusLabel } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchActiveDelivery, fetchDeliveryHistory } from '@/lib/api/trips';
import { useAuthStore } from '@/stores/authStore';
import { colors, spacing, fontSize, radius } from '@/constants/theme';
import type { Delivery } from '@/types';
import { format } from 'date-fns';
import { Ionicons } from '@expo/vector-icons';

export default function DriverJobsScreen() {
  const router = useRouter();
  const { profile } = useAuthStore();
  const [tab, setTab] = useState<'active' | 'history'>('active');

  const { data: activeDelivery, isPending: loadingActive, refetch: refetchActive } = useQuery({
    queryKey: ['driver-active-delivery', profile?.id],
    queryFn: () => fetchActiveDelivery(profile!.id, 'driver'),
    enabled: !!profile,
    refetchInterval: 10_000,
  });

  const { data: history = [], isPending: loadingHistory, refetch: refetchHistory } = useQuery({
    queryKey: ['driver-delivery-history', profile?.id],
    queryFn: () => fetchDeliveryHistory(profile!.id, 'driver'),
    enabled: !!profile && tab === 'history',
  });

  const isLoading = tab === 'active' ? loadingActive : loadingHistory;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>My Jobs</Text>
      </View>

      <View style={styles.tabs}>
        {(['active', 'history'] as const).map(t => (
          <TouchableOpacity
            key={t}
            style={[styles.tab, tab === t && styles.tabActive]}
            onPress={() => setTab(t)}
          >
            <Text style={[styles.tabLabel, tab === t && styles.tabLabelActive]}>
              {t === 'active' ? 'Active' : 'History'}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {isLoading && <LoadingSpinner />}

      {tab === 'active' && !isLoading && (
        <FlatList
          data={activeDelivery ? [activeDelivery] : []}
          keyExtractor={d => d.id}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={false} onRefresh={refetchActive} tintColor={colors.accent} />}
          renderItem={({ item }) => <DeliveryCard delivery={item} onPress={() => router.push(`/(driver)/jobs/${item.id}` as any)} />}
          ListEmptyComponent={
            <EmptyState
              icon="briefcase-outline"
              title="No active job"
              description="Accept offers from the feed to start earning"
              actionLabel="Browse Jobs"
              onAction={() => router.push('/(driver)/feed')}
            />
          }
        />
      )}

      {tab === 'history' && !isLoading && (
        <FlatList
          data={history}
          keyExtractor={d => d.id}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={false} onRefresh={refetchHistory} tintColor={colors.accent} />}
          renderItem={({ item }) => <DeliveryCard delivery={item} onPress={() => router.push(`/(driver)/jobs/${item.id}` as any)} />}
          ListEmptyComponent={<EmptyState icon="time-outline" title="No history yet" description="Completed jobs will appear here" />}
        />
      )}
    </SafeAreaView>
  );
}

function DeliveryCard({ delivery, onPress }: { delivery: Delivery; onPress: () => void }) {
  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.9}>
      <Card style={styles.deliveryCard}>
        <View style={styles.deliveryHeader}>
          <Text style={styles.trackingCode}>#{delivery.tracking_code}</Text>
          <Badge label={getStatusLabel(delivery.status)} variant={getStatusBadgeVariant(delivery.status)} />
        </View>
        <View style={styles.deliveryRoute}>
          <View style={styles.routeRow}>
            <Ionicons name="radio-button-on" size={14} color={colors.primary} />
            <Text style={styles.routeText} numberOfLines={1}>{delivery.errand?.pickup_address}</Text>
          </View>
          <View style={styles.routeRow}>
            <Ionicons name="location" size={14} color={colors.error} />
            <Text style={styles.routeText} numberOfLines={1}>{delivery.errand?.delivery_address}</Text>
          </View>
        </View>
        <View style={styles.deliveryFooter}>
          <Text style={styles.earnings}>${delivery.agreed_price.toFixed(2)}</Text>
          <Text style={styles.time}>{format(new Date(delivery.created_at), 'MMM d, h:mm a')}</Text>
        </View>
      </Card>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { padding: spacing.lg, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.border },
  title: { fontSize: fontSize.xl, fontWeight: '800', color: colors.text },
  tabs: { flexDirection: 'row', backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.border },
  tab: { flex: 1, paddingVertical: spacing.md, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: colors.accent },
  tabLabel: { fontSize: fontSize.base, fontWeight: '600', color: colors.textSecondary },
  tabLabelActive: { color: colors.accent },
  list: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  deliveryCard: { marginBottom: spacing.md },
  deliveryHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  trackingCode: { fontSize: fontSize.sm, fontWeight: '700', color: colors.text, fontFamily: 'monospace' },
  deliveryRoute: { gap: spacing.xs, marginBottom: spacing.sm },
  routeRow: { flexDirection: 'row', gap: spacing.xs, alignItems: 'center' },
  routeText: { flex: 1, fontSize: fontSize.sm, color: colors.textSecondary },
  deliveryFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  earnings: { fontSize: fontSize.lg, fontWeight: '800', color: colors.success },
  time: { fontSize: fontSize.xs, color: colors.textMuted },
});
