import '../global.css';
import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import { useFonts, Fredoka_500Medium, Fredoka_600SemiBold, Fredoka_700Bold } from '@expo-google-fonts/fredoka';
import {
  SpaceGrotesk_400Regular,
  SpaceGrotesk_500Medium,
  SpaceGrotesk_600SemiBold,
  SpaceGrotesk_700Bold,
} from '@expo-google-fonts/space-grotesk';
import { useAuthListener } from '@/hooks/useAuth';
import { usePushNotifications } from '@/hooks/usePushNotifications';
import { useAuthStore } from '@/stores/authStore';
import { useGuestStore } from '@/stores/guestStore';
import { showToast, showAlert } from '@/stores/uiStore';
import { createErrand } from '@/lib/api/errands';
import { WelcomeSplash } from '@/components/ui/WelcomeSplash';
import { AlertHost } from '@/components/ui/AlertHost';
import { ToastHost } from '@/components/ui/Toast';
import { colors } from '@/constants/theme';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 30_000, retry: 1 },
  },
});

function AuthGate() {
  const router = useRouter();
  const segments = useSegments();
  const { session, profile, driverProfile, loading } = useAuthStore();
  const { guestMode, pendingErrand, setPendingErrand } = useGuestStore();

  useAuthListener();
  usePushNotifications(session?.user?.id);

  // After a guest signs in, auto-post the errand they built before logging in.
  useEffect(() => {
    if (!session || !profile || !pendingErrand) return;
    const draft = pendingErrand;
    setPendingErrand(null);
    createErrand(draft)
      .then(() => {
        showToast('Errand posted! Drivers will send offers soon.', 'success');
        router.replace('/(user)/errands');
      })
      .catch((e: any) => showAlert('Could not post errand', e?.message ?? 'Please try again.', undefined, { tone: 'error' }));
  }, [session, profile, pendingErrand]);

  useEffect(() => {
    console.log('[gate]', {
      loading,
      hasSession: !!session,
      hasProfile: !!profile,
      role: profile?.role,
      segment: segments[0],
    });

    if (loading) return;

    const inAuth = segments[0] === '(auth)';

    if (!session) {
      // Guests may browse and build an errand in the (user) area without an
      // account; they're only asked to sign in at the confirm step.
      if (guestMode && segments[0] === '(user)') return;
      if (!inAuth) router.replace('/(auth)/role-select');
      return;
    }

    if (!profile) return;

    const role = profile.role;
    console.log('[gate] routing role:', role, 'inAuth:', inAuth);

    if (role === 'admin') {
      if (segments[0] !== '(admin)') router.replace('/(admin)/dashboard');
      return;
    }

    if (role === 'driver') {
      const isVerified = driverProfile?.verification_status === 'verified';
      const needsDocs = !driverProfile;
      if (needsDocs) {
        router.replace('/(auth)/driver-docs');
      } else if (!isVerified && segments[0] !== '(auth)') {
        router.replace('/(auth)/driver-docs');
      } else if (isVerified && segments[0] !== '(driver)') {
        router.replace('/(driver)/feed');
      }
      return;
    }

    // user role — route home from the auth screens or the bare root index
    // ('/' yields an empty segments array at runtime), but leave shared
    // top-level routes (notifications, chat, errand detail, etc.) alone so the
    // user isn't yanked out of them.
    if (inAuth || !segments[0]) router.replace('/(user)/home');
  }, [session, profile, driverProfile, loading, guestMode]);

  if (loading) return <WelcomeSplash />;

  return null;
}

export default function RootLayout() {
  const [fontsLoaded] = useFonts({
    Fredoka_500Medium,
    Fredoka_600SemiBold,
    Fredoka_700Bold,
    SpaceGrotesk_400Regular,
    SpaceGrotesk_500Medium,
    SpaceGrotesk_600SemiBold,
    SpaceGrotesk_700Bold,
    // Preload the icon glyph font so tab-bar / UI icons render on first paint.
    ...Ionicons.font,
  });

  if (!fontsLoaded) return <WelcomeSplash />;

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider initialMetrics={initialWindowMetrics}>
        <QueryClientProvider client={queryClient}>
          <StatusBar style="dark" />
          <AuthGate />
          <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.background } }}>
            <Stack.Screen name="(auth)" />
            <Stack.Screen name="(user)" />
            <Stack.Screen name="(driver)" />
            <Stack.Screen name="(admin)" />
            <Stack.Screen name="offer/[errandId]" options={{ presentation: 'modal' }} />
            <Stack.Screen name="chat/[deliveryId]" />
            <Stack.Screen name="driver/[driverId]" />
            <Stack.Screen name="errand/[errandId]" />
            <Stack.Screen name="notifications" />
            <Stack.Screen name="settings/notifications" />
            <Stack.Screen name="review/[deliveryId]" options={{ presentation: 'modal' }} />
          </Stack>
          <AlertHost />
          <ToastHost />
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
