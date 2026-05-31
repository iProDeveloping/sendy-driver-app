import { useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';

export function useAuthListener() {
  const { setSession, setLoading, loadProfile, setProfile, setAuthError } = useAuthStore();

  useEffect(() => {
    let mounted = true;

    // Initial session restore on app launch.
    (async () => {
      try {
        const { data: { session }, error } = await supabase.auth.getSession();
        if (error) {
          console.error('[auth] getSession failed:', error);
          setAuthError(`Couldn't restore your session: ${error.message}`);
        }
        if (!mounted) return;
        setSession(session);
        if (session?.user) await loadProfile(session.user.id);
      } catch (e: any) {
        console.error('[auth] session init threw:', e);
        if (mounted) setAuthError(e?.message ?? 'Failed to start the app session.');
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        try {
          setSession(session);
          if (session?.user) {
            await loadProfile(session.user.id);
          } else {
            setProfile(null);
          }
        } catch (e: any) {
          console.error('[auth] onAuthStateChange threw:', e);
          setAuthError(e?.message ?? 'Something went wrong while signing you in.');
        } finally {
          setLoading(false);
        }
      }
    );

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);
}
