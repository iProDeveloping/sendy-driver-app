import { supabase } from '@/lib/supabase';
import { notify } from '@/lib/api/notifications';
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

  // Notify the errand owner that a new offer arrived.
  const { data: errand } = await supabase
    .from('errands')
    .select('user_id, title')
    .eq('id', input.errand_id)
    .single();
  if (errand?.user_id) {
    notify({
      userId: errand.user_id,
      category: 'offers',
      type: 'offer_received',
      title: 'New offer on your errand',
      body: `A driver offered $${input.proposed_price} for "${errand.title}".`,
      data: { errandId: input.errand_id },
    });
  }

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

  // Notify the winning driver.
  notify({
    userId: offer.driver_id,
    category: 'offer_updates',
    type: 'offer_accepted',
    title: 'Your offer was accepted! 🎉',
    body: "You've been assigned this delivery. Tap to get started.",
    data: { errandId },
  });
}

export async function rejectOffer(offerId: string): Promise<void> {
  const { data: offer } = await supabase
    .from('errand_offers')
    .select('driver_id, errand_id')
    .eq('id', offerId)
    .single();

  const { error } = await supabase
    .from('errand_offers')
    .update({ status: 'rejected', updated_at: new Date().toISOString() })
    .eq('id', offerId);

  if (error) throw error;

  if (offer?.driver_id) {
    notify({
      userId: offer.driver_id,
      category: 'offer_updates',
      type: 'offer_rejected',
      title: 'Offer not selected',
      body: "Your offer wasn't chosen this time — keep bidding!",
      data: { errandId: offer.errand_id },
    });
  }
}

export async function withdrawOffer(offerId: string): Promise<void> {
  const { error } = await supabase
    .from('errand_offers')
    .update({ status: 'withdrawn', updated_at: new Date().toISOString() })
    .eq('id', offerId);

  if (error) throw error;
}
