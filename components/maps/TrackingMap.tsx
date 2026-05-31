import React from 'react';
import { StyleSheet, View, Text } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/constants/theme';
import type { Delivery } from '@/types';

interface TrackingMapProps {
  delivery: Delivery;
  height?: number;
}

export function TrackingMap({ delivery, height = 300 }: TrackingMapProps) {
  const errand = delivery.errand;

  return (
    <View style={[styles.placeholder, { height }]}>
      <Ionicons name="map-outline" size={36} color={colors.primary} />
      <Text style={styles.title}>Live Tracking Map</Text>
      {errand?.pickup_address && (
        <View style={styles.routeInfo}>
          <View style={styles.routeRow}>
            <View style={[styles.dot, { backgroundColor: colors.primary }]} />
            <Text style={styles.routeText} numberOfLines={1}>{errand.pickup_address}</Text>
          </View>
          <View style={styles.routeRow}>
            <View style={[styles.dot, { backgroundColor: colors.error }]} />
            <Text style={styles.routeText} numberOfLines={1}>{errand.delivery_address}</Text>
          </View>
        </View>
      )}
      <Text style={styles.note}>Map available in development build</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  placeholder: {
    backgroundColor: colors.gray[100],
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    gap: 8,
    paddingHorizontal: 20,
  },
  title: { fontSize: 15, fontWeight: '700', color: colors.text },
  routeInfo: { width: '100%', gap: 6, marginTop: 4 },
  routeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  dot: { width: 10, height: 10, borderRadius: 5 },
  routeText: { flex: 1, fontSize: 13, color: colors.textSecondary },
  note: { fontSize: 11, color: colors.textMuted, marginTop: 4 },
});
