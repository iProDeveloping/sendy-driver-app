import { supabase } from '@/lib/supabase';
import type { CreateReviewInput, Review } from '@/types';

export async function createReview(input: CreateReviewInput): Promise<Review> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  const { data, error } = await supabase
    .from('reviews')
    .insert({
      ...input,
      reviewer_id: user.id,
      reviewer_role: profile?.role === 'driver' ? 'driver' : 'user',
    })
    .select()
    .single();

  if (error) throw error;
  return data as Review;
}

export async function fetchReviewsForUser(userId: string): Promise<Review[]> {
  const { data, error } = await supabase
    .from('reviews')
    .select(`
      *,
      reviewer:profiles!reviews_reviewer_id_fkey(id, full_name, avatar_url)
    `)
    .eq('reviewee_id', userId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data as Review[];
}

export async function hasReviewedDelivery(deliveryId: string, reviewerId: string): Promise<boolean> {
  const { data } = await supabase
    .from('reviews')
    .select('id')
    .eq('delivery_id', deliveryId)
    .eq('reviewer_id', reviewerId)
    .maybeSingle();

  return !!data;
}

export async function fetchAllReviews(): Promise<Review[]> {
  const { data, error } = await supabase
    .from('reviews')
    .select(`
      *,
      reviewer:profiles!reviews_reviewer_id_fkey(id, full_name),
      reviewee:profiles!reviews_reviewee_id_fkey(id, full_name)
    `)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data as Review[];
}
