import { useEffect, useRef, useState } from 'react';
import * as Location from 'expo-location';
import { updateDriverLocation as updateDriverLocationInDelivery } from '@/lib/api/trips';
import { updateDriverLocation as updateProfileLocation } from '@/lib/api/drivers';

export function useDriverLocation(deliveryId?: string, active = false) {
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const watchRef = useRef<Location.LocationSubscription | null>(null);

  useEffect(() => {
    if (!active) {
      watchRef.current?.remove();
      return;
    }

    (async () => {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setError('Location permission required');
        return;
      }

      watchRef.current = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 5000,
          distanceInterval: 10,
        },
        async (loc) => {
          const { latitude: lat, longitude: lng } = loc.coords;
          setLocation({ lat, lng });
          await updateProfileLocation(lat, lng);
          if (deliveryId) {
            await updateDriverLocationInDelivery(deliveryId, lat, lng);
          }
        }
      );
    })();

    return () => {
      watchRef.current?.remove();
    };
  }, [active, deliveryId]);

  return { location, error };
}

export async function getCurrentLocation() {
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') throw new Error('Location permission required');

  const loc = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.Balanced,
  });

  return {
    lat: loc.coords.latitude,
    lng: loc.coords.longitude,
  };
}
