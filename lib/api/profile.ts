import { supabase } from '@/lib/supabase';

/**
 * Uploads an avatar image to the `avatars` storage bucket and saves the public
 * URL onto the user's profile. Requires a public bucket named `avatars`.
 */
export async function uploadAvatar(userId: string, uri: string): Promise<string> {
  const response = await fetch(uri);
  const blob = await response.blob();
  const ext = (uri.split('.').pop() || 'jpg').split('?')[0].toLowerCase();
  const path = `${userId}/avatar_${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('avatars')
    .upload(path, blob, { upsert: true, contentType: blob.type || `image/${ext}` });
  if (uploadError) throw uploadError;

  const { data } = supabase.storage.from('avatars').getPublicUrl(path);
  const url = data.publicUrl;

  const { error: updateError } = await supabase
    .from('profiles')
    .update({ avatar_url: url, updated_at: new Date().toISOString() })
    .eq('id', userId);
  if (updateError) throw updateError;

  // Keep the driver profile photo in sync when present.
  await supabase
    .from('driver_profiles')
    .update({ profile_photo_url: url, updated_at: new Date().toISOString() })
    .eq('id', userId);

  return url;
}
