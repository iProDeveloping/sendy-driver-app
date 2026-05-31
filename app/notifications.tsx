import React, { useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useMutation } from '@tanstack/react-query';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { EmptyState } from '@/components/ui/EmptyState';
import { fetchNotifications, markNotificationsRead } from '@/lib/api/admin';
import { useAuthStore } from '@/stores/authStore';
import { colors, spacing, fontSize, radius } from '@/constants/theme';
import { format } from 'date-fns';
import type { AppNotification } from '@/types';

const NOTIFICATION_ICONS: Record<string, { icon: string; color: string }> = {
  offer_received: { icon: 'chatbubble-ellipses', color: colors.primary },
  offer_accepted: { icon: 'checkmark-circle', color: colors.success },
  delivery_update: { icon: 'navigate', color: colors.accent },
  verification_approved: { icon: 'shield-checkmark', color: colors.success },
  verification_rejected: { icon: 'close-circle', color: colors.error },
  admin_message: { icon: 'megaphone', color: '#8B5CF6' },
  default: { icon: 'notifications', color: colors.primary },
};

export default function NotificationsScreen() {
  const { profile } = useAuthStore();

  const { data: notifications = [], isPending } = useQuery({
    queryKey: ['notifications', profile?.id],
    queryFn: () => fetchNotifications(profile!.id),
    enabled: !!profile,
  });

  const markReadMutation = useMutation({
    mutationFn: () => markNotificationsRead(profile!.id),
  });

  useEffect(() => {
    if (profile && notifications.some(n => !n.is_read)) {
      markReadMutation.mutate();
    }
  }, [notifications.length]);

  if (isPending) return <LoadingSpinner fullScreen />;

  return (
    <SafeAreaView style={styles.safe}>
      <ScreenHeader title="Notifications" showBack />
      <FlatList
        data={notifications}
        keyExtractor={n => n.id}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => <NotificationItem notification={item} />}
        ListEmptyComponent={
          <EmptyState
            icon="notifications-outline"
            title="No notifications"
            description="You'll be notified about offers, deliveries, and updates here"
          />
        }
      />
    </SafeAreaView>
  );
}

function NotificationItem({ notification }: { notification: AppNotification }) {
  const { icon, color } = NOTIFICATION_ICONS[notification.type] ?? NOTIFICATION_ICONS.default;

  return (
    <View style={[styles.item, !notification.is_read && styles.itemUnread]}>
      <View style={[styles.iconCircle, { backgroundColor: `${color}20` }]}>
        <Ionicons name={icon as any} size={20} color={color} />
      </View>
      <View style={styles.content}>
        <Text style={styles.title}>{notification.title}</Text>
        {notification.body && <Text style={styles.body}>{notification.body}</Text>}
        <Text style={styles.time}>{format(new Date(notification.created_at), 'MMM d, h:mm a')}</Text>
      </View>
      {!notification.is_read && <View style={styles.unreadDot} />}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  list: { paddingBottom: spacing.xxxl },
  item: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    padding: spacing.lg,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    backgroundColor: colors.white,
    gap: spacing.md,
  },
  itemUnread: { backgroundColor: '#F0F9FF' },
  iconCircle: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  content: { flex: 1 },
  title: { fontSize: fontSize.sm, fontWeight: '700', color: colors.text, marginBottom: 2 },
  body: { fontSize: fontSize.sm, color: colors.textSecondary, lineHeight: 18 },
  time: { fontSize: fontSize.xs, color: colors.textMuted, marginTop: 4 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.primary, marginTop: 6 },
});
