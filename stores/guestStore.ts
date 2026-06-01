import { create } from 'zustand';
import type { CreateErrandInput } from '@/types';

interface GuestState {
  // True once a visitor chooses to browse as a guest (no account yet).
  guestMode: boolean;
  // An errand the guest built but must sign in to confirm/post.
  pendingErrand: CreateErrandInput | null;
  setGuestMode: (v: boolean) => void;
  setPendingErrand: (errand: CreateErrandInput | null) => void;
  clear: () => void;
}

export const useGuestStore = create<GuestState>((set) => ({
  guestMode: false,
  pendingErrand: null,
  setGuestMode: (guestMode) => set({ guestMode }),
  setPendingErrand: (pendingErrand) => set({ pendingErrand }),
  clear: () => set({ guestMode: false, pendingErrand: null }),
}));
