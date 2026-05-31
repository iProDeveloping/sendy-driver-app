import { supabase } from '@/lib/supabase';
import type { CreateOfferInput, ErrandOffer } from '@/types';

export async function createOffer(input: CreateOfferInput): Promise<ErrandOffer> {
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  const { data, error } = await supabase
    .from('errand_offers')
    .insert({ ...input, driver_id: user.id })
    .select()
    .single();

  if (error) throw error;
  return data as ErrandOffer;
}

export async function fetchDriverOffers(driverId: string): Promise<ErrandOffer[]> {
  const { data, error } = await supabase
    .from('errand_offers')
    .select(`
      *,
      errand:errands(
        id, title, category, pickup_address, delivery_address, suggested_price, status, created_at,
        user:profiles!errands_user_id_fkey(id, full_name, avatar_url)
      )
    `)
    .eq('driver_id', driverId)
    .order('created_at', { ascending: false });

  if (error) throw error;
  return data as ErrandOffer[];
}

export async function acceptOffer(offerId: string, errandId: string): Promise<void> {
  const { data: offer, error: offerError } = await supabase
    .from('errand_offers')
    .select('driver_id, proposed_price')
    .eq('id', offerId)
    .single();

  if (offerError) throw offerError;

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) throw new Error('Not authenticated');

  // Reject all other offers
  await supabase
    .from('errand_offers')
    .update({ status: 'rejected', updated_at: new Date().toISOString() })
    .eq('errand_id', errandId)
    .neq('id', offerId);

  // Accept this offer
  await supabase
    .from('errand_offers')
    .update({ status: 'accepted', updated_at: new Date().toISOString() })
    .eq('id', offerId);

  // Update errand
  await supabase
    .from('errands')
    .update({
      status: 'assigned',
      assigned_driver_id: offer.driver_id,
      agreed_price: offer.proposed_price,
      updated_at: new Date().toISOString(),
    })
    .eq('id', errandId);

  // Create delivery record
  const { error: deliveryError } = await supabase
    .from('deliveries')
    .insert({
      errand_id: errandId,
      driver_id: offer.driver_id,
      user_id: user.id,
      agreed_price: offer.proposed_price,
    });

  if (deliveryError) throw deliveryError;

  // Create transaction record
  const platformFee = Math.round(offer.proposed_price * 0.1 * 100) / 100;
  await supabase.from('transactions').insert({
    errand_id: errandId,
    user_id: user.id,
    driver_id: offer.driver_id,
    amount: offer.proposed_price,
    platform_fee: platformFee,
    driver_earnings: offer.proposed_price - platformFee,
    type: 'payment',
    status: 'pending',
  });
}

export async function rejectOffer(offerId: string): Promise<void> {
  const { error } = await supabase
    .from('errand_offers')
    .update({ status: 'rejected', updated_at: new Date().toISOString() })
    .eq('id', offerId);

  if (error) throw error;
}

export async function withdrawOffer(offerId: string): Promise<void> {
  const { error } = await supabase
    .from('errand_offers')
    .update({ status: 'withdrawn', updated_at: new Date().toISOString() })
    .eq('id', offerId);

  if (error) throw error;
}
