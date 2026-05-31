import { useEffect } from 'react';
import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { supabase } from '@/lib/supabase';

// Show notifications while the app is foregrounded.
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: true,
    shouldSetBadge: true,
    // legacy keys kept for older runtimes
    shouldShowAlert: true,
  } as Notifications.NotificationBehavior),
});

async function registerForPush(userId: string) {
  try {
    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync('default', {
        name: 'Default',
        importance: Notifications.AndroidImportance.HIGH,
        vibrationPattern: [0, 250, 250, 250],
        lightColor: '#D96727',
      });
    }

    const { status: existing } = await Notifications.getPermissionsAsync();
    let status = existing;
    if (existing !== 'granted') {
      status = (await Notifications.requestPermissionsAsync()).status;
    }
    if (status !== 'granted') return;

    const projectId =
      (Constants.expoConfig?.extra as any)?.eas?.projectId ??
      (Constants as any)?.easConfig?.projectId;

    const token = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
    if (!token) return;

    await supabase.from('profiles').update({ push_token: token }).eq('id', userId);
  } catch (e) {
    console.warn('[push] registration failed:', e);
  }
}

function routeFromData(router: ReturnType<typeof useRouter>, data: Record<string, any> | undefined) {
  if (!data) return;
  if (data.errandId) router.push(`/errand/${data.errandId}` as any);
  else if (data.deliveryId) router.push(`/chat/${data.deliveryId}` as any);
  else router.push('/notifications' as any);
}

/** Registers the device for push and routes taps. Call once with the signed-in user id. */
export function usePushNotifications(userId?: string | null) {
  const router = useRouter();

  useEffect(() => {
    if (!userId) return;
    registerForPush(userId);

    const sub = Notifications.addNotificationResponseReceivedListener((response) => {
      routeFromData(router, response.notification.request.content.data as any);
    });
    return () => sub.remove();
  }, [userId]);
}
