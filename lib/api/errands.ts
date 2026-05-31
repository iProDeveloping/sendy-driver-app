import { supabase } from '@/lib/supabase';
import type { CreateErrandInput, Errand, ErrandStatus } from '@/types';

export async function fetchOpenErrands(lat?: number, lng?: number): Promise<Errand[]> {
  const { data, error } = await supabase
    .from('errands')
    .select(`*, user:profiles!errands_user_id_fkey(id, full_name, avatar_url)`)
    .in('status', ['open', 'offers_received'])
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data as Errand[];
}

export async function fetchUserErrands(userId: string): Promise<Errand[]> {
  const { data, error } = await supabase
    .from('errands')
    .select(`
      *,
      user:profiles!errands_user_id_fkey(id, full_name, avatar_url),
      offers:errand_offers(
        id, proposed_price, message, eta_minutes, status, created_at,
        driver:profiles!errand_offers_driver_id_fkey(
          id, full_name, avatar_url,
          driver_profile:driver_profiles(vehicle_type, rating_avg, total_trips, profile_photo_url)
        )
      )
    `)
    .eq('user_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data as Errand[];
}

export async function fetchErrandById(id: string): Promise<Errand> {
  const { data, error } = await supabase
    .from('errands')
    .select(`
      *,
      user:profiles!errands_user_id_fkey(id, full_name, avatar_url, phone),
      offers:errand_offers(
        id, proposed_price, message, eta_minutes, status, created_at,
        driver:profiles!errand_offers_driver_id_fkey(
          id, full_name, avatar_url,
          driver_profile:driver_profiles(vehicle_type, rating_avg, total_trips, profile_photo_url, bio, is_available)
        )
      ),
      active_delivery:deliveries(id, status, tracking_code, driver_lat, driver_lng)
    `)
    .eq('id', id)
    .single();

  if (error) throw error;
  return data as Errand;
}

export async function createErrand(input: CreateErrandInput): Promise<Errand> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data, error } = await supabase
    .from('errands')
    .insert({ ...input, user_id: user.id })
    .select()
    .single();

  if (error) throw error;
  return data as Errand;
}

export async function updateErrandStatus(id: string, status: ErrandStatus): Promise<void> {
  const { error } = await supabase
    .from('errands')
    .update({ status, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) throw error;
}

export async function cancelErrand(id: string): Promise<void> {
  await updateErrandStatus(id, 'cancelled');
}

export async function fetchAllErrands(filters?: {
  status?: ErrandStatus;
  limit?: number;
  offset?: number;
}): Promise<Errand[]> {
  let query = supabase
    .from('errands')
    .select(`
      *,
      user:profiles!errands_user_id_fkey(id, full_name, phone),
      assigned_driver:profiles!errands_assigned_driver_id_fkey(id, full_name, phone)
    `)
    .order('created_at', { ascending: false });

  if (filters?.status) query = query.eq('status', filters.status);
  if (filters?.limit) query = query.limit(filters.limit);
  if (filters?.offset) query = query.range(filters.offset, (filters.offset + (filters.limit ?? 20)) - 1);

  const { data, error } = await query;
  if (error) throw error;
  return data as Errand[];
}

export async function adminUpdateErrand(id: string, updates: Partial<Errand>): Promise<void> {
  const { error } = await supabase
    .from('errands')
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq('id', id);

  if (error) throw error;
}
