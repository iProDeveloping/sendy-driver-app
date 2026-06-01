import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { createChunkedAdapter } from './secureStoreChunkedAdapter';

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL!;
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY!;

// SecureStore caps a single value at 2048 bytes; the Supabase session blob
// exceeds that, so we chunk large values across multiple keys. See the adapter.
const ExpoSecureStoreAdapter = createChunkedAdapter(SecureStore);

export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    storage: ExpoSecureStoreAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    flowType: 'pkce',
  },
});
