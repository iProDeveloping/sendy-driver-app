import React from 'react';
import { StyleSheet, View, Text } from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE } from 'react-native-maps';
import { Ionicons } from '@expo/vector-icons';
import { colors } from '@/constants/theme';
import type { Delivery } from '@/types';

interface TrackingMapProps {
  delivery: Delivery;
  height?: number;
}

export function TrackingMap({ delivery, height = 300 }: TrackingMapProps) {
  const errand = delivery.errand;
  const driverLat = delivery.driver_lat;
  const driverLng = delivery.driver_lng;

  const pickupLat = errand?.pickup_lat;
  const pickupLng = errand?.pickup_lng;
  const deliveryLat = errand?.delivery_lat;
  const deliveryLng = errand?.delivery_lng;

  if (!pickupLat || !pickupLng || !deliveryLat || !deliveryLng) {
    return (
      <View style={[styles.placeholder, { height }]}>
        <Ionicons name="map-outline" size={32} color={colors.gray[400]} />
        <Text style={styles.placeholderText}>Map unavailable</Text>
      </View>
    );
  }

  const centerLat = ((pickupLat + deliveryLat) / 2);
  const centerLng = ((pickupLng + deliveryLng) / 2);

  const latDelta = Math.abs(pickupLat - deliveryLat) * 1.5 + 0.02;
  const lngDelta = Math.abs(pickupLng - deliveryLng) * 1.5 + 0.02;

  return (
    <MapView
      style={[styles.map, { height }]}
      provider={PROVIDER_GOOGLE}
      initialRegion={{
        latitude: centerLat,
        longitude: centerLng,
        latitudeDelta: latDelta,
        longitudeDelta: lngDelta,
      }}
      showsUserLocation={false}
    >
      <Marker coordinate={{ latitude: pickupLat, longitude: pickupLng }} title="Pickup" pinColor={colors.primary} />
      <Marker coordinate={{ latitude: deliveryLat, longitude: deliveryLng }} title="Delivery" pinColor={colors.error} />

      {driverLat && driverLng && (
        <Marker
          coordinate={{ latitude: driverLat, longitude: driverLng }}
          title="Driver"
        >
          <View style={styles.driverMarker}>
            <Ionicons name="car" size={16} color={colors.white} />
          </View>
        </Marker>
      )}

      <Polyline
        coordinates={[
          { latitude: pickupLat, longitude: pickupLng },
          { latitude: deliveryLat, longitude: deliveryLng },
        ]}
        strokeColor={colors.primary}
        strokeWidth={3}
        lineDashPattern={[8, 4]}
      />
    </MapView>
  );
}

const styles = StyleSheet.create({
  map: {
    width: '100%',
  },
  placeholder: {
    backgroundColor: colors.gray[100],
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  placeholderText: {
    color: colors.gray[400],
    fontSize: 14,
  },
  driverMarker: {
    backgroundColor: colors.primary,
    borderRadius: 20,
    padding: 6,
    borderWidth: 2,
    borderColor: colors.white,
  },
});
