import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/Card';
import { Badge, getStatusBadgeVariant, getStatusLabel } from '@/components/ui/Badge';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchDeliveryHistory } from '@/lib/api/trips';
import { useAuthStore } from '@/stores/authStore';
import { colors, spacing, fontSize, radius, shadow } from '@/constants/theme';
import { format, startOfWeek, endOfWeek, startOfMonth, isWithinInterval } from 'date-fns';

export default function EarningsScreen() {
  const { profile, driverProfile } = useAuthStore();
  const [period, setPeriod] = useState<'week' | 'month' | 'all'>('week');

  const { data: history = [], isPending, refetch, isRefetching } = useQuery({
    queryKey: ['driver-delivery-history', profile?.id],
    queryFn: () => fetchDeliveryHistory(profile!.id, 'driver'),
    enabled: !!profile,
  });

  const completed = history.filter(d => d.status === 'delivered');

  const filterByPeriod = (deliveries: typeof completed) => {
    const now = new Date();
    if (period === 'week') {
      const start = startOfWeek(now);
      const end = endOfWeek(now);
      return deliveries.filter(d => isWithinInterval(new Date(d.delivered_at ?? d.created_at), { start, end }));
    }
    if (period === 'month') {
      const start = startOfMonth(now);
      return deliveries.filter(d => new Date(d.delivered_at ?? d.created_at) >= start);
    }
    return deliveries;
  };

  const periodDeliveries = filterByPeriod(completed);
  const totalEarnings = periodDeliveries.reduce((s, d) => s + (d.agreed_price * 0.9), 0);
  const platformFee = periodDeliveries.reduce((s, d) => s + (d.agreed_price * 0.1), 0);

  if (isPending) return <LoadingSpinner fullScreen />;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>Earnings</Text>
      </View>
      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.accent} />}
      >
        {/* Period Tabs */}
        <View style={styles.periodTabs}>
          {(['week', 'month', 'all'] as const).map(p => (
            <TouchableOpacity
              key={p}
              style={[styles.periodTab, period === p && styles.periodTabActive]}
              onPress={() => setPeriod(p)}
            >
              <Text style={[styles.periodLabel, period === p && styles.periodLabelActive]}>
                {p === 'week' ? 'This Week' : p === 'month' ? 'This Month' : 'All Time'}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Earnings Summary */}
        <View style={styles.earningsCard}>
          <Text style={styles.earningsLabel}>Your Earnings</Text>
          <Text style={styles.earningsValue}>${totalEarnings.toFixed(2)}</Text>
          <Text style={styles.earningsSub}>{periodDeliveries.length} completed trips</Text>
        </View>

        {/* Stats Grid */}
        <View style={styles.statsGrid}>
          <View style={[styles.statCard, { backgroundColor: colors.primaryLight }]}>
            <Ionicons name="car" size={24} color={colors.primary} />
            <Text style={[styles.statValue, { color: colors.primary }]}>{driverProfile?.total_trips ?? 0}</Text>
            <Text style={styles.statLabel}>Total Trips</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.successLight }]}>
            <Ionicons name="star" size={24} color={colors.success} />
            <Text style={[styles.statValue, { color: colors.success }]}>{driverProfile?.rating_avg?.toFixed(1) ?? '0.0'}</Text>
            <Text style={styles.statLabel}>Avg Rating</Text>
          </View>
          <View style={[styles.statCard, { backgroundColor: colors.warningLight }]}>
            <Ionicons name="pricetag" size={24} color={colors.warning} />
            <Text style={[styles.statValue, { color: colors.warning }]}>${platformFee.toFixed(2)}</Text>
            <Text style={styles.statLabel}>Platform Fee</Text>
          </View>
        </View>

        {/* Recent Trips */}
        <Text style={styles.sectionTitle}>Trip History</Text>
        {periodDeliveries.length === 0 && (
          <Card style={styles.emptyCard}>
            <Text style={styles.emptyText}>No completed trips for this period</Text>
          </Card>
        )}
        {periodDeliveries.map(delivery => (
          <Card key={delivery.id} style={styles.tripCard}>
            <View style={styles.tripRow}>
              <View style={styles.tripInfo}>
                <Text style={styles.tripCode}>#{delivery.tracking_code}</Text>
                <Text style={styles.tripAddress} numberOfLines={1}>
                  {delivery.errand?.pickup_address} → {delivery.errand?.delivery_address}
                </Text>
                <Text style={styles.tripTime}>
                  {format(new Date(delivery.delivered_at ?? delivery.created_at), 'MMM d, h:mm a')}
                </Text>
              </View>
              <View style={styles.tripRight}>
                <Text style={styles.tripEarning}>${(delivery.agreed_price * 0.9).toFixed(2)}</Text>
                <Badge label="Delivered" variant="success" />
              </View>
            </View>
          </Card>
        ))}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { padding: spacing.lg, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.border },
  title: { fontSize: fontSize.xl, fontWeight: '800', color: colors.text },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  periodTabs: { flexDirection: 'row', backgroundColor: colors.gray[100], borderRadius: radius.full, padding: 4, marginBottom: spacing.lg },
  periodTab: { flex: 1, paddingVertical: spacing.sm, alignItems: 'center', borderRadius: radius.full },
  periodTabActive: { backgroundColor: colors.white, ...shadow.sm },
  periodLabel: { fontSize: fontSize.sm, fontWeight: '600', color: colors.textSecondary },
  periodLabelActive: { color: colors.text },
  earningsCard: { backgroundColor: colors.accent, borderRadius: radius.xxl, padding: spacing.xxl, alignItems: 'center', marginBottom: spacing.lg },
  earningsLabel: { fontSize: fontSize.base, fontWeight: '600', color: 'rgba(255,255,255,0.8)', marginBottom: spacing.xs },
  earningsValue: { fontSize: 44, fontWeight: '800', color: colors.white },
  earningsSub: { fontSize: fontSize.sm, color: 'rgba(255,255,255,0.8)', marginTop: spacing.xs },
  statsGrid: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.xl },
  statCard: { flex: 1, borderRadius: radius.lg, padding: spacing.md, alignItems: 'center', gap: spacing.xs },
  statValue: { fontSize: fontSize.xl, fontWeight: '800' },
  statLabel: { fontSize: fontSize.xs, color: colors.textSecondary, textAlign: 'center' },
  sectionTitle: { fontSize: fontSize.md, fontWeight: '700', color: colors.text, marginBottom: spacing.md },
  emptyCard: { alignItems: 'center', padding: spacing.xl },
  emptyText: { color: colors.textSecondary },
  tripCard: { marginBottom: spacing.sm },
  tripRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  tripInfo: { flex: 1, marginRight: spacing.md },
  tripCode: { fontSize: fontSize.sm, fontWeight: '700', color: colors.text, fontFamily: 'monospace' },
  tripAddress: { fontSize: fontSize.sm, color: colors.textSecondary, marginTop: 2 },
  tripTime: { fontSize: fontSize.xs, color: colors.textMuted, marginTop: 4 },
  tripRight: { alignItems: 'flex-end', gap: spacing.xs },
  tripEarning: { fontSize: fontSize.lg, fontWeight: '800', color: colors.success },
});
