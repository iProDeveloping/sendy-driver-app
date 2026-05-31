import { useEffect } from 'react';
import { supabase } from '@/lib/supabase';
import type { Delivery, Message } from '@/types';

export function useDeliveryRealtime(
  deliveryId: string | undefined,
  onUpdate: (delivery: Partial<Delivery>) => void
) {
  useEffect(() => {
    if (!deliveryId) return;

    const channel = supabase
      .channel(`delivery:${deliveryId}`)
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'deliveries',
          filter: `id=eq.${deliveryId}`,
        },
        (payload) => onUpdate(payload.new as Partial<Delivery>)
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [deliveryId]);
}

export function useMessagesRealtime(
  deliveryId: string | undefined,
  onMessage: (message: Message) => void
) {
  useEffect(() => {
    if (!deliveryId) return;

    const channel = supabase
      .channel(`messages:${deliveryId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `delivery_id=eq.${deliveryId}`,
        },
        (payload) => onMessage(payload.new as Message)
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [deliveryId]);
}

export function useErrandOffersRealtime(
  errandId: string | undefined,
  onUpdate: () => void
) {
  useEffect(() => {
    if (!errandId) return;

    const channel = supabase
      .channel(`offers:${errandId}`)
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'errand_offers',
          filter: `errand_id=eq.${errandId}`,
        },
        () => onUpdate()
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [errandId]);
}

export function useNotificationsRealtime(
  userId: string | undefined,
  onNotification: () => void
) {
  useEffect(() => {
    if (!userId) return;

    const channel = supabase
      .channel(`notifications:${userId}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'app_notifications',
          filter: `user_id=eq.${userId}`,
        },
        () => onNotification()
      )
      .subscribe();

    return () => { supabase.removeChannel(channel); };
  }, [userId]);
}
