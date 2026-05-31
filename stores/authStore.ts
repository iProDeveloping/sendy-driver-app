import { create } from 'zustand';
import type { Session } from '@supabase/supabase-js';
import type { Profile, DriverProfile, UserRole } from '@/types';
import { supabase } from '@/lib/supabase';

interface AuthState {
  session: Session | null;
  profile: Profile | null;
  driverProfile: DriverProfile | null;
  loading: boolean;
  setSession: (session: Session | null) => void;
  setProfile: (profile: Profile | null) => void;
  setDriverProfile: (dp: DriverProfile | null) => void;
  setLoading: (loading: boolean) => void;
  loadProfile: (userId: string) => Promise<void>;
  signOut: () => Promise<void>;
  role: UserRole | null;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  session: null,
  profile: null,
  driverProfile: null,
  loading: true,

  get role() {
    return get().profile?.role ?? null;
  },

  setSession: (session) => set({ session }),
  setProfile: (profile) => set({ profile }),
  setDriverProfile: (driverProfile) => set({ driverProfile }),
  setLoading: (loading) => set({ loading }),

  loadProfile: async (userId: string) => {
    const { data: profile } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single();

    if (profile) {
      set({ profile });

      if (profile.role === 'driver') {
        const { data: dp } = await supabase
          .from('driver_profiles')
          .select('*')
          .eq('id', userId)
          .maybeSingle();

        set({ driverProfile: dp });
      }
    }
  },

  signOut: async () => {
    await supabase.auth.signOut();
    set({ session: null, profile: null, driverProfile: null });
  },
}));
