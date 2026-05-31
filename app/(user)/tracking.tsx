import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { TrackingMap } from '@/components/maps/TrackingMap';
import { Avatar } from '@/components/ui/Avatar';
import { RatingStars } from '@/components/ui/RatingStars';
import { Badge, getStatusBadgeVariant, getStatusLabel } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchActiveDelivery } from '@/lib/api/trips';
import { useDeliveryRealtime } from '@/hooks/useRealtime';
import { useAuthStore } from '@/stores/authStore';
import { colors, spacing, fontSize, radius } from '@/constants/theme';
import type { Delivery } from '@/types';

const STATUS_STEPS = [
  { status: 'accepted', label: 'Driver Assigned', icon: 'checkmark-circle' },
  { status: 'driver_heading_to_pickup', label: 'Driver En Route', icon: 'navigate' },
  { status: 'arrived_at_pickup', label: 'Arrived at Pickup', icon: 'location' },
  { status: 'picked_up', label: 'Item Picked Up', icon: 'cube' },
  { status: 'in_transit', label: 'In Transit', icon: 'car' },
  { status: 'arrived_at_dropoff', label: 'Almost There!', icon: 'flag' },
  { status: 'delivered', label: 'Delivered!', icon: 'checkmark-done-circle' },
];

export default function TrackingScreen() {
  const router = useRouter();
  const { profile } = useAuthStore();
  const [delivery, setDelivery] = useState<Partial<Delivery> | null>(null);

  const { data: activeDelivery, isPending, refetch } = useQuery({
    queryKey: ['active-delivery', profile?.id],
    queryFn: () => fetchActiveDelivery(profile!.id, 'user'),
    enabled: !!profile,
    refetchInterval: 30_000,
  });

  useDeliveryRealtime(activeDelivery?.id, (update) => {
    setDelivery(update);
    refetch();
  });

  if (isPending) return <LoadingSpinner fullScreen />;

  if (!activeDelivery) {
    return (
      <SafeAreaView style={styles.safe}>
        <EmptyState
          icon="navigate-outline"
          title="No Active Delivery"
          description="Once you accept a driver's offer, you'll be able to track your delivery here in real-time."
          actionLabel="Post an Errand"
          onAction={() => router.push('/(user)/post')}
        />
      </SafeAreaView>
    );
  }

  const mergedDelivery = { ...activeDelivery, ...delivery };
  const currentStatusIndex = STATUS_STEPS.findIndex(s => s.status === mergedDelivery.status);
  const driver = activeDelivery.driver;
  const driverProfile = driver?.driver_profile;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>Live Tracking</Text>
        <View style={styles.trackingCode}>
          <Text style={styles.trackingCodeText}>#{activeDelivery.tracking_code}</Text>
        </View>
      </View>

      <ScrollView>
        <TrackingMap delivery={mergedDelivery as Delivery} height={260} />

        <ScrollView contentContainerStyle={styles.scroll}>
          {/* Status */}
          <Badge
            label={getStatusLabel(mergedDelivery.status ?? 'accepted')}
            variant={getStatusBadgeVariant(mergedDelivery.status ?? 'accepted')}
          />

          {/* Timeline */}
          <Card style={styles.timeline}>
            {STATUS_STEPS.map((step, i) => {
              const done = i <= currentStatusIndex;
              const active = i === currentStatusIndex;
              return (
                <View key={step.status} style={styles.timelineRow}>
                  <View style={[styles.timelineDot, done && styles.timelineDotDone, active && styles.timelineDotActive]}>
                    <Ionicons name={step.icon as any} size={12} color={done ? colors.white : colors.gray[400]} />
                  </View>
                  {i < STATUS_STEPS.length - 1 && (
                    <View style={[styles.timelineLine, i < currentStatusIndex && styles.timelineLineDone]} />
                  )}
                  <Text style={[styles.timelineLabel, done && styles.timelineLabelDone, active && styles.timelineLabelActive]}>
                    {step.label}
                  </Text>
                </View>
              );
            })}
          </Card>

          {/* Driver */}
          {driver && (
            <Card style={styles.driverCard}>
              <Text style={styles.cardTitle}>Your Driver</Text>
              <View style={styles.driverRow}>
                <Avatar uri={driverProfile?.profile_photo_url ?? driver.avatar_url} name={driver.full_name} size={52} />
                <View style={styles.driverInfo}>
                  <Text style={styles.driverName}>{driver.full_name}</Text>
                  <RatingStars rating={driverProfile?.rating_avg ?? 0} size={14} />
                  <Text style={styles.driverSub}>{driverProfile?.total_trips ?? 0} trips completed</Text>
                </View>
                <TouchableOpacity style={styles.callBtn} onPress={() => {}}>
                  <Ionicons name="call" size={20} color={colors.primary} />
                </TouchableOpacity>
              </View>
            </Card>
          )}

          {/* Route */}
          <Card style={styles.routeCard}>
            <View style={styles.routeRow}>
              <Ionicons name="radio-button-on" size={16} color={colors.primary} />
              <Text style={styles.routeText} numberOfLines={2}>{activeDelivery.errand?.pickup_address}</Text>
            </View>
            <View style={styles.routeArrow}>
              <View style={styles.routeLine} />
              <Ionicons name="arrow-down" size={16} color={colors.gray[400]} />
            </View>
            <View style={styles.routeRow}>
              <Ionicons name="location" size={16} color={colors.error} />
              <Text style={styles.routeText} numberOfLines={2}>{activeDelivery.errand?.delivery_address}</Text>
            </View>
          </Card>

          {/* Chat Button */}
          <TouchableOpacity
            style={styles.chatBtn}
            onPress={() => router.push(`/chat/${activeDelivery.id}` as any)}
          >
            <Ionicons name="chatbubble-ellipses" size={20} color={colors.white} />
            <Text style={styles.chatBtnText}>Chat with Driver</Text>
          </TouchableOpacity>
        </ScrollView>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.lg, backgroundColor: colors.white, borderBottomWidth: 1, borderBottomColor: colors.border },
  title: { fontSize: fontSize.xl, fontWeight: '800', color: colors.text },
  trackingCode: { backgroundColor: colors.gray[100], paddingHorizontal: spacing.sm, paddingVertical: spacing.xs, borderRadius: radius.sm },
  trackingCodeText: { fontSize: fontSize.sm, fontWeight: '700', color: colors.text, fontFamily: 'monospace' },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxxl, gap: spacing.md },
  timeline: { marginTop: spacing.sm },
  timelineRow: { flexDirection: 'row', alignItems: 'center', marginBottom: 4 },
  timelineDot: { width: 24, height: 24, borderRadius: 12, backgroundColor: colors.gray[200], alignItems: 'center', justifyContent: 'center', marginRight: spacing.md },
  timelineDotDone: { backgroundColor: colors.success },
  timelineDotActive: { backgroundColor: colors.primary },
  timelineLine: { position: 'absolute', left: 11, top: 24, width: 2, height: 20, backgroundColor: colors.gray[200] },
  timelineLineDone: { backgroundColor: colors.success },
  timelineLabel: { fontSize: fontSize.sm, color: colors.textMuted },
  timelineLabelDone: { color: colors.text },
  timelineLabelActive: { color: colors.primary, fontWeight: '700' },
  driverCard: {},
  cardTitle: { fontSize: fontSize.base, fontWeight: '700', color: colors.text, marginBottom: spacing.md },
  driverRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  driverInfo: { flex: 1 },
  driverName: { fontSize: fontSize.base, fontWeight: '700', color: colors.text },
  driverSub: { fontSize: fontSize.xs, color: colors.textSecondary, marginTop: 2 },
  callBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  routeCard: { gap: spacing.xs },
  routeRow: { flexDirection: 'row', gap: spacing.sm, alignItems: 'flex-start' },
  routeText: { flex: 1, fontSize: fontSize.sm, color: colors.text },
  routeArrow: { alignItems: 'center', marginLeft: 7 },
  routeLine: { width: 2, height: 12, backgroundColor: colors.border },
  chatBtn: { backgroundColor: colors.primary, borderRadius: radius.lg, padding: spacing.md, flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.sm },
  chatBtnText: { color: colors.white, fontWeight: '700', fontSize: fontSize.base },
});
