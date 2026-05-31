import { supabase } from '@/lib/supabase';
import { notify } from '@/lib/api/notifications';
import type { DriverProfile, VerificationStatus } from '@/types';

export async function fetchDriverProfile(driverId: string): Promise<DriverProfile | null> {
  const { data, error } = await supabase
    .from('driver_profiles')
    .select(`*, profile:profiles(id, full_name, phone, avatar_url, push_token)`)
    .eq('id', driverId)
    .maybeSingle();

  if (error) throw error;
  return data as DriverProfile | null;
}

export async function upsertDriverProfile(updates: Partial<DriverProfile>): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { error } = await supabase
    .from('driver_profiles')
    .upsert({ ...updates, id: user.id, updated_at: new Date().toISOString() });

  if (error) throw error;
}

export async function updateDriverAvailability(isAvailable: boolean): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { error } = await supabase
    .from('driver_profiles')
    .update({ is_available: isAvailable, updated_at: new Date().toISOString() })
    .eq('id', user.id);

  if (error) throw error;
}

export async function updateDriverLocation(lat: number, lng: number): Promise<void> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { error } = await supabase
    .from('driver_profiles')
    .update({
      current_lat: lat,
      current_lng: lng,
      last_location_update: new Date().toISOString(),
    })
    .eq('id', user.id);

  if (error) throw error;
}

export async function fetchAllDrivers(filters?: {
  verification_status?: VerificationStatus;
}): Promise<DriverProfile[]> {
  let query = supabase
    .from('driver_profiles')
    .select(`*, profile:profiles(id, full_name, phone, avatar_url, created_at)`)
    .order('created_at', { ascending: false });

  if (filters?.verification_status) {
    query = query.eq('verification_status', filters.verification_status);
  }

  const { data, error } = await query;
  if (error) throw error;
  return data as DriverProfile[];
}

export async function adminUpdateDriverVerification(
  driverId: string,
  status: VerificationStatus,
  reason?: string
): Promise<void> {
  const { error } = await supabase
    .from('driver_profiles')
    .update({
      verification_status: status,
      rejection_reason: reason ?? null,
      updated_at: new Date().toISOString(),
    })
    .eq('id', driverId);

  if (error) throw error;

  // Update role in profiles if verified
  if (status === 'verified') {
    await supabase
      .from('profiles')
      .update({ role: 'driver' })
      .eq('id', driverId);
  }

  // Notify the driver of the verification result.
  if (status === 'verified') {
    notify({
      userId: driverId,
      category: 'verification',
      type: 'verification_approved',
      title: "You're verified! ✅",
      body: 'Your driver account is approved. Start accepting jobs now!',
    });
  } else if (status === 'rejected') {
    notify({
      userId: driverId,
      category: 'verification',
      type: 'verification_rejected',
      title: 'Verification needs attention',
      body: reason ? `Reason: ${reason}` : 'Please review and resubmit your documents.',
    });
  }
}

export async function fetchActiveDriverLocations(): Promise<DriverProfile[]> {
  const { data, error } = await supabase
    .from('driver_profiles')
    .select(`*, profile:profiles(id, full_name, phone)`)
    .eq('is_available', true)
    .not('current_lat', 'is', null)
    .not('current_lng', 'is', null);

  if (error) throw error;
  return data as DriverProfile[];
}

export async function uploadDriverDocument(
  file: { uri: string; type: string; name: string },
  bucket: string,
  path: string
): Promise<string> {
  const response = await fetch(file.uri);
  const blob = await response.blob();

  const { data, error } = await supabase.storage
    .from(bucket)
    .upload(path, blob, { contentType: file.type });

  if (error) throw error;

  const { data: urlData } = supabase.storage.from(bucket).getPublicUrl(data.path);
  return urlData.publicUrl;
}
