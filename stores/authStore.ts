import { create } from 'zustand';
import type { Session } from '@supabase/supabase-js';
import type { Profile, DriverProfile, UserRole } from '@/types';
import { supabase } from '@/lib/supabase';
import { useGuestStore } from '@/stores/guestStore';

interface AuthState {
  session: Session | null;
  profile: Profile | null;
  driverProfile: DriverProfile | null;
  loading: boolean;
  authError: string | null;
  setSession: (session: Session | null) => void;
  setProfile: (profile: Profile | null) => void;
  setDriverProfile: (dp: DriverProfile | null) => void;
  setLoading: (loading: boolean) => void;
  setAuthError: (error: string | null) => void;
  loadProfile: (userId: string) => Promise<void>;
  signOut: () => Promise<void>;
  role: UserRole | null;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  profile: null,
  driverProfile: null,
  loading: true,
  authError: null,

  get role() {
    return get().profile?.role ?? null;
  },

  setSession: (session) => set({ session }),
  setProfile: (profile) => set({ profile }),
  setDriverProfile: (driverProfile) => set({ driverProfile }),
  setLoading: (loading) => set({ loading }),
  setAuthError: (authError) => set({ authError }),

  loadProfile: async (userId: string) => {
    // maybeSingle() returns data:null (no error) when the row is missing,
    // letting us distinguish "no profile" from a real query/RLS failure.
    let { data: profile, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle();

    if (error) {
      console.error('[auth] loadProfile failed:', error);
      set({ profile: null, authError: `Couldn't load your profile: ${error.message}` });
      return;
    }

    if (!profile) {
      // The profile row is normally created by a DB trigger at signup. If it's
      // missing (trigger not installed, account created elsewhere, etc.),
      // recreate it from the auth user's metadata so the user isn't locked out.
      console.warn('[auth] no profile row; attempting self-heal for', userId);
      const { data: { user } } = await supabase.auth.getUser();
      const meta = (user?.user_metadata ?? {}) as { full_name?: string; phone?: string; role?: string };

      const { data: inserted, error: insertError } = await supabase
        .from('profiles')
        .insert({
          id: userId,
          full_name: meta.full_name ?? null,
          phone: meta.phone ?? null,
          role: meta.role ?? 'user',
        })
        .select('*')
        .maybeSingle();

      if (insertError || !inserted) {
        console.error('[auth] profile self-heal failed:', insertError);
        set({
          profile: null,
          authError:
            "Your account has no profile and one couldn't be created automatically. " +
            'Make sure the database migrations have been applied, then try again.',
        });
        return;
      }
      profile = inserted;
    }

    set({ profile, authError: null });

    if (profile.role === 'driver') {
      const { data: dp, error: dpError } = await supabase
        .from('driver_profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();

      if (dpError) {
        console.error('[auth] loadProfile (driver) failed:', dpError);
      }
      set({ driverProfile: dp ?? null });
    }
  },

  signOut: async () => {
    const { error } = await supabase.auth.signOut();
    if (error) console.error('[auth] signOut failed:', error);
    useGuestStore.getState().clear();
    set({ session: null, profile: null, driverProfile: null, authError: null });
  },
}));
