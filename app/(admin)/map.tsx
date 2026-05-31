import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  SafeAreaView,
  TouchableOpacity,
  ScrollView,
  RefreshControl,
} from 'react-native';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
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
          <MapView
            style={styles.map}
            provider={PROVIDER_GOOGLE}
            initialRegion={{ latitude: 40.7128, longitude: -74.0060, latitudeDelta: 0.15, longitudeDelta: 0.15 }}
          >
            {driversWithLocation.map((delivery) => (
              <Marker
                key={delivery.id}
                coordinate={{ latitude: delivery.driver_lat!, longitude: delivery.driver_lng! }}
                onPress={() => setSelectedDelivery(delivery)}
              >
                <View style={[styles.driverPin, selectedDelivery?.id === delivery.id && styles.driverPinSelected]}>
                  <Ionicons name="car" size={14} color={colors.white} />
                </View>
              </Marker>
            ))}
          </MapView>

          {selectedDelivery && (
            <View style={styles.deliveryPopup}>
              <View style={styles.popupHeader}>
                <Text style={styles.popupCode}>#{selectedDelivery.tracking_code}</Text>
                <TouchableOpacity onPress={() => setSelectedDelivery(null)}>
                  <Ionicons name="close" size={18} color={colors.gray[600]} />
                </TouchableOpacity>
              </View>
              <Badge label={getStatusLabel(selectedDelivery.status)} variant={getStatusBadgeVariant(selectedDelivery.status)} />
              <Text style={styles.popupRoute} numberOfLines={1}>
                {selectedDelivery.errand?.pickup_address}
              </Text>
              <Text style={styles.popupArrow}>↓</Text>
              <Text style={styles.popupRoute} numberOfLines={1}>
                {selectedDelivery.errand?.delivery_address}
              </Text>
              <View style={styles.popupFooter}>
                <Text style={styles.popupDriver}>Driver: {selectedDelivery.driver?.full_name}</Text>
                <Text style={styles.popupPrice}>${selectedDelivery.agreed_price.toFixed(2)}</Text>
              </View>
            </View>
          )}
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
  map: { flex: 1 },
  driverPin: { backgroundColor: colors.primary, borderRadius: 14, padding: 5, borderWidth: 2, borderColor: colors.white },
  driverPinSelected: { backgroundColor: colors.accent, transform: [{ scale: 1.2 }] },
  deliveryPopup: {
    position: 'absolute',
    bottom: spacing.lg,
    left: spacing.lg,
    right: spacing.lg,
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing.lg,
    ...require('@/constants/theme').shadow.lg,
  },
  popupHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  popupCode: { fontSize: fontSize.md, fontWeight: '800', color: colors.text, fontFamily: 'monospace' },
  popupRoute: { fontSize: fontSize.sm, color: colors.textSecondary, marginTop: spacing.xs },
  popupArrow: { fontSize: fontSize.xs, color: colors.gray[400], marginLeft: spacing.xs },
  popupFooter: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: spacing.sm },
  popupDriver: { fontSize: fontSize.sm, color: colors.textSecondary },
  popupPrice: { fontSize: fontSize.md, fontWeight: '700', color: colors.success },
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
