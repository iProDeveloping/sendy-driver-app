import { useLocalSearchParams, useRouter } from 'expo-router';
import { useAuthStore } from '@/stores/authStore';
import { useEffect } from 'react';

export default function ErrandRedirect() {
  const { errandId } = useLocalSearchParams<{ errandId: string }>();
  const router = useRouter();
  const { profile } = useAuthStore();

  useEffect(() => {
    if (!errandId) return;
    if (profile?.role === 'driver') {
      router.replace(`/offer/${errandId}` as any);
    } else {
      router.replace(`/(user)/errands/${errandId}` as any);
    }
  }, [errandId, profile]);

  return null;
}
