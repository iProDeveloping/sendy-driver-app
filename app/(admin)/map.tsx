import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/Card';
import { Badge, getStatusBadgeVariant, getStatusLabel } from '@/components/ui/Badge';
import { fetchActiveDeliveries } from '@/lib/api/trips';
import { fetchActiveDriverLocations } from '@/lib/api/drivers';
import { colors, spacing, fontSize, radius } from '@/constants/theme';
import type { Delivery } from '@/types';

export default function AdminMapScreen() {
  const [selectedDelivery, setSelectedDelivery] = useState<Delivery | null>(null);
  const [view, setView] = useState<'map' | 'list'>('map');

  const { data: deliveries = [], refetch, isRefetching } = useQuery({
    queryKey: ['admin-active-deliveries-map'],
    queryFn: fetchActiveDeliveries,
    refetchInterval: 10_000,
  });

  const { data: driverLocations = [] } = useQuery({
    queryKey: ['admin-driver-locations'],
    queryFn: fetchActiveDriverLocations,
    refetchInterval: 10_000,
  });

  const driversWithLocation = deliveries.filter(d => d.driver_lat && d.driver_lng);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>Live Map</Text>
        <View style={styles.headerRight}>
          <View style={styles.liveIndicator}>
            <View style={styles.liveDot} />
            <Text style={styles.liveText}>LIVE</Text>
          </View>
          <View style={styles.viewToggle}>
            <TouchableOpacity
              style={[styles.viewBtn, view === 'map' && styles.viewBtnActive]}
              onPress={() => setView('map')}
            >
              <Ionicons name="map" size={16} color={view === 'map' ? colors.white : colors.gray[400]} />
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.viewBtn, view === 'list' && styles.viewBtnActive]}
              onPress={() => setView('list')}
            >
              <Ionicons name="list" size={16} color={view === 'list' ? colors.white : colors.gray[400]} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <View style={styles.stats}>
        {[
          { label: 'Active', value: deliveries.length, color: colors.primary },
          { label: 'Online Drivers', value: driverLocations.length, color: colors.success },
        ].map(s => (
          <View key={s.label} style={styles.statChip}>
            <View style={[styles.statDot, { backgroundColor: s.color }]} />
            <Text style={styles.statChipText}>{s.value} {s.label}</Text>
          </View>
        ))}
      </View>

      {view === 'map' ? (
        <View style={styles.mapContainer}>
          <View style={styles.mapPlaceholder}>
            <Ionicons name="map-outline" size={48} color={colors.gray[500]} />
            <Text style={styles.mapPlaceholderTitle}>Live Driver Map</Text>
            <Text style={styles.mapPlaceholderSub}>
              {driversWithLocation.length > 0
                ? `${driversWithLocation.length} active driver${driversWithLocation.length > 1 ? 's' : ''} on the road`
                : 'No active drivers right now'}
            </Text>
            <Text style={styles.mapPlaceholderNote}>Map view available in development build</Text>
          </View>
          <TouchableOpacity style={styles.switchToList} onPress={() => setView('list')}>
            <Ionicons name="list" size={16} color={colors.white} />
            <Text style={styles.switchToListText}>View as list</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.primary} />}
        >
          {deliveries.length === 0 && (
            <View style={styles.empty}>
              <Ionicons name="map-outline" size={40} color={colors.gray[500]} />
              <Text style={styles.emptyText}>No active deliveries</Text>
            </View>
          )}
          {deliveries.map((delivery) => (
            <Card key={delivery.id} style={styles.deliveryCard}>
              <View style={styles.cardHeader}>
                <Text style={styles.trackingCode}>#{delivery.tracking_code}</Text>
                <Badge label={getStatusLabel(delivery.status)} variant={getStatusBadgeVariant(delivery.status)} />
              </View>
              <View style={styles.parties}>
                <View style={styles.party}>
                  <Ionicons name="car-outline" size={14} color={colors.accent} />
                  <Text style={styles.partyName}>{delivery.driver?.full_name ?? 'Unknown Driver'}</Text>
                </View>
                <Ionicons name="arrow-forward" size={14} color={colors.gray[400]} />
                <View style={styles.party}>
                  <Ionicons name="person-outline" size={14} color={colors.primary} />
                  <Text style={styles.partyName}>{delivery.user?.full_name ?? 'Unknown User'}</Text>
                </View>
              </View>
              <View style={styles.routeSmall}>
                <Text style={styles.routeSmallText} numberOfLines={1}>
                  {delivery.errand?.pickup_address} → {delivery.errand?.delivery_address}
                </Text>
              </View>
              <View style={styles.cardFooter}>
                <Text style={styles.price}>${delivery.agreed_price.toFixed(2)}</Text>
                {delivery.driver_lat && (
                  <View style={styles.locationBadge}>
                    <Ionicons name="location" size={12} color={colors.success} />
                    <Text style={styles.locationText}>Location active</Text>
                  </View>
                )}
              </View>
            </Card>
          ))}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.gray[900] },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', padding: spacing.lg, backgroundColor: colors.gray[900] },
  title: { fontSize: fontSize.xl, fontWeight: '800', color: colors.white },
  headerRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  liveIndicator: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  liveDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.error },
  liveText: { fontSize: fontSize.xs, fontWeight: '800', color: colors.error, letterSpacing: 1 },
  viewToggle: { flexDirection: 'row', backgroundColor: colors.gray[800], borderRadius: radius.md, padding: 2 },
  viewBtn: { padding: spacing.xs, borderRadius: radius.sm - 2 },
  viewBtnActive: { backgroundColor: colors.primary },
  stats: { flexDirection: 'row', gap: spacing.md, paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  statChip: { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: colors.gray[800], paddingHorizontal: spacing.sm, paddingVertical: 4, borderRadius: radius.full },
  statDot: { width: 8, height: 8, borderRadius: 4 },
  statChipText: { fontSize: fontSize.xs, fontWeight: '600', color: colors.gray[300] },
  mapContainer: { flex: 1, position: 'relative' },
  mapPlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: spacing.sm, paddingHorizontal: spacing.xl },
  mapPlaceholderTitle: { fontSize: fontSize.lg, fontWeight: '700', color: colors.gray[300] },
  mapPlaceholderSub: { fontSize: fontSize.sm, color: colors.gray[400], textAlign: 'center' },
  mapPlaceholderNote: { fontSize: fontSize.xs, color: colors.gray[600], marginTop: spacing.xs },
  switchToList: { position: 'absolute', bottom: spacing.xl, alignSelf: 'center', flexDirection: 'row', alignItems: 'center', gap: spacing.xs, backgroundColor: colors.primary, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm, borderRadius: radius.full },
  switchToListText: { fontSize: fontSize.sm, fontWeight: '600', color: colors.white },
  list: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.xxxl, gap: spacing.md },
  emptyText: { fontSize: fontSize.base, color: colors.gray[500] },
  deliveryCard: { marginBottom: spacing.md, backgroundColor: colors.gray[800], borderColor: colors.gray[700] },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  trackingCode: { fontSize: fontSize.sm, fontWeight: '700', color: colors.white, fontFamily: 'monospace' },
  parties: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.xs },
  party: { flexDirection: 'row', alignItems: 'center', gap: 4, flex: 1 },
  partyName: { fontSize: fontSize.sm, color: colors.gray[300], flex: 1 },
  routeSmall: { marginBottom: spacing.sm },
  routeSmallText: { fontSize: fontSize.xs, color: colors.gray[500] },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  price: { fontSize: fontSize.base, fontWeight: '700', color: colors.success },
  locationBadge: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  locationText: { fontSize: fontSize.xs, color: colors.success },
});
