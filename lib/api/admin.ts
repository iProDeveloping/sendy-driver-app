import { supabase } from '@/lib/supabase';
import type { AdminStats, Profile, Transaction, TransactionStatus } from '@/types';

export async function fetchAdminStats(): Promise<AdminStats> {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [
    { count: total_users },
    { count: total_drivers },
    { count: verified_drivers },
    { count: pending_verifications },
    { count: open_errands },
    { count: active_deliveries },
    { count: completed_today },
    { data: revenueToday },
    { data: revenueTotal },
  ] = await Promise.all([
    supabase.from('profiles').select('*', { count: 'exact', head: true }).eq('role', 'user'),
    supabase.from('profiles').select('*', { count: 'exact', head: true }).in('role', ['driver']),
    supabase.from('driver_profiles').select('*', { count: 'exact', head: true }).eq('verification_status', 'verified'),
    supabase.from('driver_profiles').select('*', { count: 'exact', head: true }).eq('verification_status', 'pending'),
    supabase.from('errands').select('*', { count: 'exact', head: true }).in('status', ['open', 'offers_received']),
    supabase.from('deliveries').select('*', { count: 'exact', head: true }).not('status', 'in', '("delivered","cancelled","failed")'),
    supabase.from('deliveries').select('*', { count: 'exact', head: true }).eq('status', 'delivered').gte('delivered_at', today.toISOString()),
    supabase.from('transactions').select('amount').eq('status', 'completed').gte('created_at', today.toISOString()),
    supabase.from('transactions').select('amount').eq('status', 'completed'),
  ]);

  const revenue_today = (revenueToday ?? []).reduce((sum, t) => sum + t.amount, 0);
  const revenue_total = (revenueTotal ?? []).reduce((sum, t) => sum + t.amount, 0);

  return {
    total_users: total_users ?? 0,
    total_drivers: total_drivers ?? 0,
    verified_drivers: verified_drivers ?? 0,
    pending_verifications: pending_verifications ?? 0,
    open_errands: open_errands ?? 0,
    active_deliveries: active_deliveries ?? 0,
    completed_today: completed_today ?? 0,
    revenue_today,
    revenue_total,
  };
}

export async function fetchAllUsers(): Promise<Profile[]> {
  const { data, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('role', 'user')
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data as Profile[];
}

export async function fetchAllTransactions(filters?: {
  status?: TransactionStatus;
  limit?: number;
}): Promise<Transaction[]> {
  let query = supabase
    .from('transactions')
    .select(`
      *,
      user:profiles!transactions_user_id_fkey(id, full_name, phone),
      driver:profiles!transactions_driver_id_fkey(id, full_name, phone),
      errand:errands(id, title, category)
    `)
    .order('created_at', { ascending: false });

  if (filters?.status) query = query.eq('status', filters.status);
  if (filters?.limit) query = query.limit(filters.limit);

  const { data, error } = await query;
  if (error) throw error;
  return data as Transaction[];
}

export async function updateTransactionStatus(
  transactionId: string,
  status: TransactionStatus,
  notes?: string
): Promise<void> {
  const { error } = await supabase
    .from('transactions')
    .update({ status, notes, updated_at: new Date().toISOString() })
    .eq('id', transactionId);

  if (error) throw error;
}

export async function sendAdminNotification(
  userId: string,
  title: string,
  body: string,
  data?: Record<string, unknown>
): Promise<void> {
  const { error } = await supabase.from('app_notifications').insert({
    user_id: userId,
    type: 'admin_message',
    title,
    body,
    data,
  });

  if (error) throw error;
}

export async function fetchNotifications(userId: string) {
  const { data, error } = await supabase
    .from('app_notifications')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) throw error;
  return data;
}

export async function markNotificationsRead(userId: string): Promise<void> {
  await supabase
    .from('app_notifications')
    .update({ is_read: true })
    .eq('user_id', userId)
    .eq('is_read', false);
}
