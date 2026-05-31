import { supabase } from '@/lib/supabase';
import type {
  AppNotification,
  NotificationCategory,
  NotificationChannel,
  NotificationPreferences,
} from '@/types';

// ---- In-app notification feed ------------------------------------------------

export async function fetchNotifications(userId: string): Promise<AppNotification[]> {
  const { data, error } = await supabase
    .from('app_notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(100);
  if (error) throw error;
  return data ?? [];
}

export async function fetchUnreadCount(userId: string): Promise<number> {
  const { count, error } = await supabase
    .from('app_notifications')
    .select('*', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('is_read', false);
  if (error) throw error;
  return count ?? 0;
}

export async function markNotificationsRead(userId: string): Promise<void> {
  const { error } = await supabase
    .from('app_notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false);
  if (error) throw error;
}

// ---- Dispatch ----------------------------------------------------------------

interface NotifyParams {
  userId: string;
  category: NotificationCategory;
  type?: string;
  title: string;
  body?: string;
  data?: Record<string, unknown>;
  force?: NotificationChannel[];
}

/**
 * Fire a notification through the `notify` edge function (in-app + push + sms +
 * email, per the recipient's preferences). Best-effort: failures are logged but
 * never block the calling user flow.
 */
export async function notify(params: NotifyParams): Promise<void> {
  try {
    const { error } = await supabase.functions.invoke('notify', { body: params });
    if (error) console.warn('[notify] dispatch failed:', error.message);
  } catch (e) {
    console.warn('[notify] dispatch threw:', e);
  }
}

// ---- Preferences -------------------------------------------------------------

export async function getNotificationPreferences(
  userId: string
): Promise<NotificationPreferences | null> {
  const { data, error } = await supabase
    .from('notification_preferences')
    .select('*')
    .eq('user_id', userId)
    .maybeSingle();
  if (error) throw error;
  return data as NotificationPreferences | null;
}

export async function setChannelPreference(
  userId: string,
  category: NotificationCategory,
  channel: NotificationChannel,
  enabled: boolean
): Promise<void> {
  const prefs = await getNotificationPreferences(userId);
  const channels = { ...(prefs?.channels ?? {}) } as NotificationPreferences['channels'];
  channels[category] = { ...channels[category], [channel]: enabled };

  const { error } = await supabase
    .from('notification_preferences')
    .upsert({ user_id: userId, channels, updated_at: new Date().toISOString() });
  if (error) throw error;
}

export async function setMasterChannel(
  userId: string,
  channel: 'push_enabled' | 'sms_enabled' | 'email_enabled',
  enabled: boolean
): Promise<void> {
  const { error } = await supabase
    .from('notification_preferences')
    .upsert({ user_id: userId, [channel]: enabled, updated_at: new Date().toISOString() });
  if (error) throw error;
}
