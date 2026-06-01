import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
} from 'react-native';
import { showAlert } from '@/stores/uiStore';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/Card';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { Badge } from '@/components/ui/Badge';
import { fetchAdminStats } from '@/lib/api/admin';
import { fetchAllDrivers } from '@/lib/api/drivers';
import { fetchAllDeliveries } from '@/lib/api/trips';
import { useAuthStore } from '@/stores/authStore';
import { colors, spacing, fontSize, radius, shadow } from '@/constants/theme';
import { format } from 'date-fns';

export default function AdminDashboardScreen() {
  const router = useRouter();
  const { profile, signOut } = useAuthStore();

  const { data: stats, isPending: loadingStats, refetch: refetchStats, isRefetching } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: fetchAdminStats,
    refetchInterval: 30_000,
  });

  const { data: pendingDrivers = [] } = useQuery({
    queryKey: ['admin-drivers', 'pending'],
    queryFn: () => fetchAllDrivers({ verification_status: 'pending' }),
    refetchInterval: 60_000,
  });

  const { data: activeDeliveries = [] } = useQuery({
    queryKey: ['admin-active-deliveries'],
    queryFn: () => fetchAllDeliveries({ status: 'in_transit', limit: 5 }),
    refetchInterval: 15_000,
  });

  if (loadingStats) return <LoadingSpinner fullScreen />;

  const statCards = [
    { label: 'Active Deliveries', value: stats?.active_deliveries ?? 0, icon: 'navigate', color: colors.primary, bg: colors.primaryLight, onPress: () => router.push('/(admin)/map') },
    { label: 'Open Errands', value: stats?.open_errands ?? 0, icon: 'cube', color: '#8B5CF6', bg: '#EDE9FE', onPress: () => router.push('/(admin)/trips') },
    { label: 'Pending Approvals', value: stats?.pending_verifications ?? 0, icon: 'time', color: colors.warning, bg: colors.warningLight, onPress: () => router.push('/(admin)/drivers') },
    { label: "Today's Trips", value: stats?.completed_today ?? 0, icon: 'checkmark-circle', color: colors.success, bg: colors.successLight, onPress: () => router.push('/(admin)/trips') },
    { label: 'Total Users', value: stats?.total_users ?? 0, icon: 'people', color: colors.text, bg: colors.gray[100], onPress: () => router.push('/(admin)/users') },
    { label: 'Verified Drivers', value: stats?.verified_drivers ?? 0, icon: 'car', color: colors.accent, bg: colors.accentLight, onPress: () => router.push('/(admin)/drivers') },
  ];

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <View>
          <Text style={styles.title}>Admin Panel</Text>
          <Text style={styles.subtitle}>{format(new Date(), 'EEEE, MMM d')}</Text>
        </View>
        <TouchableOpacity
          style={styles.signOutBtn}
          onPress={() => showAlert('Sign Out', 'Sign out of admin?', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Sign Out', style: 'destructive', onPress: signOut },
          ])}
        >
          <Ionicons name="log-out-outline" size={20} color={colors.gray[600]} />
        </TouchableOpacity>
      </View>

      <ScrollView
        contentContainerStyle={styles.scroll}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetchStats} tintColor={colors.primary} />}
      >
        {/* Revenue Banner */}
        <View style={styles.revenueBanner}>
          <View>
            <Text style={styles.revenueLabel}>Revenue Today</Text>
            <Text style={styles.revenueValue}>${stats?.revenue_today?.toFixed(2) ?? '0.00'}</Text>
          </View>
          <View style={styles.revenueDivider} />
          <View>
            <Text style={styles.revenueLabel}>Total Revenue</Text>
            <Text style={styles.revenueValue}>${stats?.revenue_total?.toFixed(2) ?? '0.00'}</Text>
          </View>
          <TouchableOpacity
            style={styles.revenueBtn}
            onPress={() => router.push('/(admin)/transactions')}
          >
            <Text style={styles.revenueBtnText}>Details</Text>
            <Ionicons name="chevron-forward" size={14} color={colors.white} />
          </TouchableOpacity>
        </View>

        {/* Stat Cards Grid */}
        <View style={styles.statsGrid}>
          {statCards.map((card) => (
            <TouchableOpacity key={card.label} style={styles.statCard} onPress={card.onPress} activeOpacity={0.8}>
              <View style={[styles.statIcon, { backgroundColor: card.bg }]}>
                <Ionicons name={card.icon as any} size={22} color={card.color} />
              </View>
              <Text style={styles.statValue}>{card.value}</Text>
              <Text style={styles.statLabel}>{card.label}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Pending Driver Approvals */}
        {pendingDrivers.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Pending Verifications</Text>
              <TouchableOpacity onPress={() => router.push('/(admin)/drivers')}>
                <Text style={styles.seeAll}>See all</Text>
              </TouchableOpacity>
            </View>
            {pendingDrivers.slice(0, 3).map((driver) => (
              <TouchableOpacity
                key={driver.id}
                style={styles.pendingCard}
                onPress={() => router.push('/(admin)/drivers')}
              >
                <View style={[styles.pendingAvatar, { backgroundColor: colors.warningLight }]}>
                  <Ionicons name="car" size={20} color={colors.warning} />
                </View>
                <View style={styles.pendingInfo}>
                  <Text style={styles.pendingName}>{driver.profile?.full_name ?? 'Driver'}</Text>
                  <Text style={styles.pendingDetail}>{driver.vehicle_type} · {driver.profile?.phone}</Text>
                </View>
                <Badge label="Pending" variant="warning" />
              </TouchableOpacity>
            ))}
          </View>
        )}

        {/* Active Deliveries */}
        {activeDeliveries.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Active Deliveries</Text>
              <TouchableOpacity onPress={() => router.push('/(admin)/map')}>
                <Text style={styles.seeAll}>Live Map</Text>
              </TouchableOpacity>
            </View>
            {activeDeliveries.map((delivery) => (
              <Card key={delivery.id} style={styles.deliveryRow}>
                <View style={styles.deliveryRowInner}>
                  <View style={styles.deliveryInfo}>
                    <Text style={styles.deliveryCode}>#{delivery.tracking_code}</Text>
                    <Text style={styles.deliveryDetails} numberOfLines={1}>
                      {delivery.driver?.full_name} → {delivery.user?.full_name}
                    </Text>
                  </View>
                  <Text style={styles.deliveryPrice}>${delivery.agreed_price.toFixed(2)}</Text>
                </View>
              </Card>
            ))}
          </View>
        )}

        {/* Quick Actions */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.quickActions}>
          {[
            { label: 'Live Map', icon: 'map', color: colors.primary, route: '/(admin)/map' },
            { label: 'All Trips', icon: 'cube', color: '#8B5CF6', route: '/(admin)/trips' },
            { label: 'Drivers', icon: 'car', color: colors.accent, route: '/(admin)/drivers' },
            { label: 'Payments', icon: 'card', color: colors.success, route: '/(admin)/transactions' },
          ].map((action) => (
            <TouchableOpacity
              key={action.label}
              style={styles.quickAction}
              onPress={() => router.push(action.route as any)}
            >
              <View style={[styles.quickActionIcon, { backgroundColor: `${action.color}20` }]}>
                <Ionicons name={action.icon as any} size={22} color={action.color} />
              </View>
              <Text style={styles.quickActionLabel}>{action.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.gray[900] },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.lg, backgroundColor: colors.gray[900] },
  title: { fontSize: fontSize.xxl, fontWeight: '800', color: colors.white },
  subtitle: { fontSize: fontSize.sm, color: colors.gray[400], marginTop: 2 },
  signOutBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.gray[800], alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  revenueBanner: {
    backgroundColor: colors.primary,
    borderRadius: radius.xl,
    padding: spacing.xl,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  revenueLabel: { fontSize: fontSize.xs, color: 'rgba(255,255,255,0.7)', marginBottom: 4 },
  revenueValue: { fontSize: fontSize.xxl, fontWeight: '800', color: colors.white },
  revenueDivider: { width: 1, height: 40, backgroundColor: 'rgba(255,255,255,0.3)', marginHorizontal: spacing.lg },
  revenueBtn: { marginLeft: 'auto', flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(255,255,255,0.2)', paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.full },
  revenueBtnText: { fontSize: fontSize.sm, color: colors.white, fontWeight: '600' },
  statsGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.xl },
  statCard: {
    width: '31%',
    backgroundColor: colors.gray[800],
    borderRadius: radius.lg,
    padding: spacing.md,
    gap: spacing.xs,
  },
  statIcon: { width: 40, height: 40, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  statValue: { fontSize: fontSize.xxl, fontWeight: '800', color: colors.white },
  statLabel: { fontSize: fontSize.xs, color: colors.gray[400] },
  section: { marginBottom: spacing.xl },
  sectionHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.md },
  sectionTitle: { fontSize: fontSize.md, fontWeight: '700', color: colors.white, marginBottom: spacing.md },
  seeAll: { fontSize: fontSize.sm, fontWeight: '600', color: colors.primary },
  pendingCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.gray[800],
    borderRadius: radius.lg,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  pendingAvatar: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  pendingInfo: { flex: 1 },
  pendingName: { fontSize: fontSize.base, fontWeight: '700', color: colors.white },
  pendingDetail: { fontSize: fontSize.sm, color: colors.gray[400] },
  deliveryRow: { marginBottom: spacing.sm, backgroundColor: colors.gray[800], borderColor: colors.gray[700] },
  deliveryRowInner: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  deliveryInfo: { flex: 1 },
  deliveryCode: { fontSize: fontSize.sm, fontWeight: '700', color: colors.white, fontFamily: 'monospace' },
  deliveryDetails: { fontSize: fontSize.xs, color: colors.gray[400] },
  deliveryPrice: { fontSize: fontSize.base, fontWeight: '700', color: colors.success },
  quickActions: { flexDirection: 'row', gap: spacing.sm },
  quickAction: { flex: 1, backgroundColor: colors.gray[800], borderRadius: radius.lg, padding: spacing.md, alignItems: 'center', gap: spacing.xs },
  quickActionIcon: { width: 44, height: 44, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  quickActionLabel: { fontSize: fontSize.xs, fontWeight: '600', color: colors.gray[300], textAlign: 'center' },
});
