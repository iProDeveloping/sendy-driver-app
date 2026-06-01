import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
} from 'react-native';
import { showAlert } from '@/stores/uiStore';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import * as ImagePicker from 'expo-image-picker';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { TrackingMap } from '@/components/maps/TrackingMap';
import { Badge, getStatusBadgeVariant, getStatusLabel } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { Card } from '@/components/ui/Card';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchDeliveryById, updateDeliveryStatus } from '@/lib/api/trips';
import { useDriverLocation } from '@/hooks/useLocation';
import { useDeliveryRealtime } from '@/hooks/useRealtime';
import { useAuthStore } from '@/stores/authStore';
import { colors, spacing, fontSize, radius } from '@/constants/theme';
import type { DeliveryStatus } from '@/types';

const STATUS_PROGRESSION: Record<string, DeliveryStatus> = {
  accepted: 'driver_heading_to_pickup',
  driver_heading_to_pickup: 'arrived_at_pickup',
  arrived_at_pickup: 'picked_up',
  picked_up: 'in_transit',
  in_transit: 'arrived_at_dropoff',
  arrived_at_dropoff: 'delivered',
};

const STATUS_ACTIONS: Record<string, string> = {
  accepted: 'Start Heading to Pickup',
  driver_heading_to_pickup: 'I\'ve Arrived at Pickup',
  arrived_at_pickup: 'Item Picked Up',
  picked_up: 'Start Transit',
  in_transit: 'Arrived at Dropoff',
  arrived_at_dropoff: 'Mark as Delivered',
};

export default function JobDetailScreen() {
  const { jobId } = useLocalSearchParams<{ jobId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { profile } = useAuthStore();

  const { data: delivery, isPending, refetch } = useQuery({
    queryKey: ['delivery', jobId],
    queryFn: () => fetchDeliveryById(jobId!),
    enabled: !!jobId,
  });

  const isActiveJob = delivery && !['delivered', 'cancelled', 'failed'].includes(delivery.status);
  useDriverLocation(jobId, isActiveJob);

  useDeliveryRealtime(jobId, () => refetch());

  const updateMutation = useMutation({
    mutationFn: ({ status, extra }: { status: DeliveryStatus; extra?: Record<string, string> }) =>
      updateDeliveryStatus(jobId!, status, extra),
    onSuccess: () => {
      refetch();
      queryClient.invalidateQueries({ queryKey: ['driver-active-delivery'] });
    },
    onError: (err: any) => showAlert('Error', err.message),
  });

  const handleProgressStatus = async () => {
    if (!delivery) return;
    const nextStatus = STATUS_PROGRESSION[delivery.status];
    if (!nextStatus) return;

    if (nextStatus === 'delivered') {
      const photo = await ImagePicker.launchCameraAsync({ quality: 0.7 }).catch(() => null);
      const photoUri = !photo?.canceled ? photo?.assets?.[0]?.uri : undefined;
      showAlert('Confirm Delivery', 'Mark this delivery as completed?', [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm Delivered',
          onPress: () => updateMutation.mutate({
            status: 'delivered',
            extra: photoUri ? { delivery_photo_url: photoUri } : undefined,
          }),
        },
      ]);
    } else {
      updateMutation.mutate({ status: nextStatus });
    }
  };

  if (isPending || !delivery) return <LoadingSpinner fullScreen />;

  const nextAction = STATUS_ACTIONS[delivery.status];
  const user = delivery.user;

  return (
    <SafeAreaView style={styles.safe}>
      <ScreenHeader
        title={`#${delivery.tracking_code}`}
        showBack
        rightAction={{
          icon: 'chatbubble-ellipses-outline',
          onPress: () => router.push(`/chat/${delivery.id}` as any),
        }}
      />
      <ScrollView contentContainerStyle={styles.scroll}>
        <TrackingMap delivery={delivery} height={220} />

        <View style={styles.content}>
          <View style={styles.statusRow}>
            <Badge label={getStatusLabel(delivery.status)} variant={getStatusBadgeVariant(delivery.status)} />
            <Text style={styles.earnings}>${delivery.agreed_price.toFixed(2)}</Text>
          </View>

          {/* Customer */}
          {user && (
            <Card style={styles.card}>
              <Text style={styles.cardTitle}>Customer</Text>
              <View style={styles.personRow}>
                <Avatar uri={user.avatar_url} name={user.full_name} size={44} />
                <View style={styles.personInfo}>
                  <Text style={styles.personName}>{user.full_name}</Text>
                  <Text style={styles.personSub}>{user.phone}</Text>
                </View>
                <TouchableOpacity style={styles.callBtn}>
                  <Ionicons name="call" size={18} color={colors.primary} />
                </TouchableOpacity>
              </View>
            </Card>
          )}

          {/* Route */}
          <Card style={styles.card}>
            <Text style={styles.cardTitle}>Route</Text>
            <View style={styles.routeRow}>
              <Ionicons name="radio-button-on" size={16} color={colors.primary} />
              <View>
                <Text style={styles.routeLabel}>Pickup</Text>
                <Text style={styles.routeAddress}>{delivery.errand?.pickup_address}</Text>
              </View>
            </View>
            <View style={styles.routeDivider} />
            <View style={styles.routeRow}>
              <Ionicons name="location" size={16} color={colors.error} />
              <View>
                <Text style={styles.routeLabel}>Deliver To</Text>
                <Text style={styles.routeAddress}>{delivery.errand?.delivery_address}</Text>
              </View>
            </View>
          </Card>

          {/* Item Details */}
          {delivery.errand?.description && (
            <Card style={styles.card}>
              <Text style={styles.cardTitle}>Item Details</Text>
              <Text style={styles.description}>{delivery.errand.description}</Text>
              {delivery.errand.special_instructions && (
                <View style={styles.instructionRow}>
                  <Ionicons name="information-circle-outline" size={16} color={colors.primary} />
                  <Text style={styles.instructions}>{delivery.errand.special_instructions}</Text>
                </View>
              )}
            </Card>
          )}
        </View>
      </ScrollView>

      {nextAction && isActiveJob && (
        <View style={styles.footer}>
          <Button
            title={nextAction}
            onPress={handleProgressStatus}
            loading={updateMutation.isPending}
            variant="secondary"
            fullWidth
            size="lg"
          />
        </View>
      )}

      {delivery.status === 'delivered' && (
        <View style={styles.footer}>
          <View style={styles.completedBanner}>
            <Ionicons name="checkmark-circle" size={24} color={colors.success} />
            <Text style={styles.completedText}>Delivery Completed!</Text>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { paddingBottom: 100 },
  content: { padding: spacing.lg, gap: spacing.md },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  earnings: { fontSize: fontSize.xxl, fontWeight: '800', color: colors.success },
  card: {},
  cardTitle: { fontSize: fontSize.base, fontWeight: '700', color: colors.text, marginBottom: spacing.md },
  personRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  personInfo: { flex: 1 },
  personName: { fontSize: fontSize.base, fontWeight: '700', color: colors.text },
  personSub: { fontSize: fontSize.sm, color: colors.textSecondary },
  callBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  routeRow: { flexDirection: 'row', gap: spacing.sm },
  routeLabel: { fontSize: fontSize.xs, fontWeight: '600', color: colors.textMuted, textTransform: 'uppercase' },
  routeAddress: { fontSize: fontSize.sm, color: colors.text, marginTop: 2 },
  routeDivider: { height: 16, width: 1, backgroundColor: colors.border, marginLeft: 8, marginVertical: 4 },
  description: { fontSize: fontSize.base, color: colors.textSecondary, lineHeight: 22 },
  instructionRow: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.sm },
  instructions: { flex: 1, fontSize: fontSize.sm, color: colors.primary },
  footer: { position: 'absolute', bottom: 0, left: 0, right: 0, padding: spacing.lg, backgroundColor: colors.white, borderTopWidth: 1, borderTopColor: colors.border },
  completedBanner: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm, backgroundColor: colors.successLight, borderRadius: radius.lg, padding: spacing.md },
  completedText: { fontSize: fontSize.base, fontWeight: '700', color: colors.success },
});
