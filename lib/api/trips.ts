import { supabase } from '@/lib/supabase';
import type { Delivery, DeliveryStatus } from '@/types';

export async function fetchActiveDelivery(userId: string, role: 'user' | 'driver'): Promise<Delivery | null> {
  const column = role === 'user' ? 'user_id' : 'driver_id';

  const { data, error } = await supabase
    .from('deliveries')
    .select(`
      *,
      errand:errands(id, title, category, pickup_address, delivery_address, pickup_lat, pickup_lng, delivery_lat, delivery_lng),
      driver:profiles!deliveries_driver_id_fkey(
        id, full_name, phone, avatar_url,
        driver_profile:driver_profiles(vehicle_type, license_plate, profile_photo_url, rating_avg)
      ),
      user:profiles!deliveries_user_id_fkey(id, full_name, phone, avatar_url)
    `)
    .eq(column, userId)
    .not('status', 'in', '("delivered","cancelled","failed")')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data as Delivery | null;
}

export async function fetchDeliveryById(id: string): Promise<Delivery> {
  const { data, error } = await supabase
    .from('deliveries')
    .select(`
      *,
      errand:errands(*),
      driver:profiles!deliveries_driver_id_fkey(
        id, full_name, phone, avatar_url,
        driver_profile:driver_profiles(vehicle_type, license_plate, profile_photo_url, rating_avg)
      ),
      user:profiles!deliveries_user_id_fkey(id, full_name, phone, avatar_url)
    `)
    .eq('id', id)
    .single();

  if (error) throw error;
  return data as Delivery;
}

export async function fetchDeliveryHistory(userId: string, role: 'user' | 'driver'): Promise<Delivery[]> {
  const column = role === 'user' ? 'user_id' : 'driver_id';

  const { data, error } = await supabase
    .from('deliveries')
    .select(`
      *,
      errand:errands(id, title, category, pickup_address, delivery_address, agreed_price),
      driver:profiles!deliveries_driver_id_fkey(id, full_name, avatar_url),
      user:profiles!deliveries_user_id_fkey(id, full_name, avatar_url)
    `)
    .eq(column, userId)
    .in('status', ['delivered', 'cancelled', 'failed'])
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data as Delivery[];
}

export async function updateDeliveryStatus(
  deliveryId: string,
  status: DeliveryStatus,
  extra?: { pickup_photo_url?: string; delivery_photo_url?: string; driver_notes?: string }
): Promise<void> {
  const updates: Record<string, unknown> = {
    status,
    updated_at: new Date().toISOString(),
    ...extra,
  };

  if (status === 'picked_up') updates.picked_up_at = new Date().toISOString();
  if (status === 'in_transit') updates.started_at = new Date().toISOString();
  if (status === 'delivered') updates.delivered_at = new Date().toISOString();

  const { error } = await supabase
    .from('deliveries')
    .update(updates)
    .eq('id', deliveryId);

  if (error) throw error;

  // If delivered, update errand status + transaction
  if (status === 'delivered') {
    const { data: delivery } = await supabase
      .from('deliveries')
      .select('errand_id')
      .eq('id', deliveryId)
      .single();

    if (delivery) {
      await supabase
        .from('errands')
        .update({ status: 'completed', updated_at: new Date().toISOString() })
        .eq('id', delivery.errand_id);

      await supabase
        .from('transactions')
        .update({ status: 'completed', updated_at: new Date().toISOString() })
        .eq('errand_id', delivery.errand_id);
    }
  }
}

export async function updateDriverLocation(deliveryId: string, lat: number, lng: number): Promise<void> {
  const { error } = await supabase
    .from('deliveries')
    .update({ driver_lat: lat, driver_lng: lng, updated_at: new Date().toISOString() })
    .eq('id', deliveryId);

  if (error) throw error;
}

export async function fetchAllDeliveries(filters?: {
  status?: string;
  limit?: number;
}): Promise<Delivery[]> {
  let query = supabase
    .from('deliveries')
    .select(`
      *,
      errand:errands(id, title, category, pickup_address, delivery_address),
      driver:profiles!deliveries_driver_id_fkey(id, full_name, phone),
      user:profiles!deliveries_user_id_fkey(id, full_name, phone)
    `)
    .order('created_at', { ascending: false });

  if (filters?.status) query = query.eq('status', filters.status);
  if (filters?.limit) query = query.limit(filters.limit);

  const { data, error } = await query;
  if (error) throw error;
  return data as Delivery[];
}

export async function fetchActiveDeliveries(): Promise<Delivery[]> {
  const { data, error } = await supabase
    .from('deliveries')
    .select(`
      *,
      errand:errands(id, title, pickup_address, delivery_address, pickup_lat, pickup_lng, delivery_lat, delivery_lng),
      driver:profiles!deliveries_driver_id_fkey(id, full_name, phone),
      user:profiles!deliveries_user_id_fkey(id, full_name, phone)
    `)
    .not('status', 'in', '("delivered","cancelled","failed")')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data as Delivery[];
}
