import '../global.css';
import React, { useEffect } from 'react';
import { Stack, useRouter, useSegments } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider, initialWindowMetrics } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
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
import { WelcomeSplash } from '@/components/ui/WelcomeSplash';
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

  useAuthListener();
  usePushNotifications(session?.user?.id);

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
  }, [session, profile, driverProfile, loading]);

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
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
