import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Switch, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import {
  getNotificationPreferences,
  setChannelPreference,
  setMasterChannel,
} from '@/lib/api/notifications';
import { useAuthStore } from '@/stores/authStore';
import { colors, spacing, fontSize, radius, fonts } from '@/constants/theme';
import type {
  NotificationCategory,
  NotificationChannel,
  NotificationPreferences,
} from '@/types';

const CATEGORIES: { key: NotificationCategory; label: string; icon: string; desc: string }[] = [
  { key: 'offers', label: 'New Offers', icon: 'chatbubble-ellipses', desc: 'When drivers bid on your errands' },
  { key: 'offer_updates', label: 'Offer Updates', icon: 'checkmark-circle', desc: 'When your offer is accepted or declined' },
  { key: 'delivery_updates', label: 'Delivery Updates', icon: 'navigate', desc: 'Live status of an active delivery' },
  { key: 'messages', label: 'Messages', icon: 'mail', desc: 'Chat messages on a delivery' },
  { key: 'verification', label: 'Driver Verification', icon: 'shield-checkmark', desc: 'Document approval results' },
  { key: 'payments', label: 'Payments & Earnings', icon: 'card', desc: 'Receipts, payouts and earnings' },
  { key: 'account', label: 'Account & Security', icon: 'lock-closed', desc: 'Sign-in, password and account alerts' },
  { key: 'marketing', label: 'Promotions & News', icon: 'megaphone', desc: 'Offers, tips and product news' },
];

const CHANNELS: { key: NotificationChannel; label: string; icon: string }[] = [
  { key: 'in_app', label: 'In-app', icon: 'notifications' },
  { key: 'push', label: 'Push', icon: 'phone-portrait' },
  { key: 'sms', label: 'SMS', icon: 'chatbox' },
  { key: 'email', label: 'Email', icon: 'mail-outline' },
];

function defaultPrefs(userId: string): NotificationPreferences {
  const ch = (sms = false, email = false, push = true) => ({ in_app: true, push, sms, email });
  return {
    user_id: userId,
    channels: {
      offers: ch(),
      offer_updates: ch(),
      delivery_updates: ch(true),
      messages: ch(),
      verification: ch(false, true),
      payments: ch(false, true),
      account: ch(false, true),
      marketing: { in_app: true, push: false, sms: false, email: false },
    },
    push_enabled: true,
    sms_enabled: true,
    email_enabled: true,
    updated_at: new Date().toISOString(),
  };
}

export default function NotificationSettingsScreen() {
  const { profile } = useAuthStore();
  // Start from sensible defaults so the screen is usable immediately even if the
  // server row/table isn't there yet — never an infinite spinner.
  const [prefs, setPrefs] = useState<NotificationPreferences>(() => defaultPrefs(profile?.id ?? ''));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!profile) return;
    let active = true;
    getNotificationPreferences(profile.id)
      .then((p) => { if (active && p) setPrefs({ ...defaultPrefs(profile.id), ...p, channels: { ...defaultPrefs(profile.id).channels, ...(p.channels ?? {}) } }); })
      .catch((e) => console.warn('[prefs] load failed (using defaults):', e))
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [profile?.id]);

  const toggleChannel = async (category: NotificationCategory, channel: NotificationChannel, value: boolean) => {
    if (!profile) return;
    // optimistic
    setPrefs({
      ...prefs,
      channels: {
        ...prefs.channels,
        [category]: { ...prefs.channels[category], [channel]: value },
      },
    });
    try {
      await setChannelPreference(profile.id, category, channel, value);
    } catch (e) {
      console.warn('[prefs] save failed', e);
    }
  };

  const toggleMaster = async (
    master: 'push_enabled' | 'sms_enabled' | 'email_enabled',
    value: boolean
  ) => {
    if (!profile) return;
    setPrefs({ ...prefs, [master]: value });
    try {
      await setMasterChannel(profile.id, master, value);
    } catch (e) {
      console.warn('[prefs] master save failed', e);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScreenHeader title="Notifications" showBack />
      {(
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={styles.sectionTitle}>Master switches</Text>
          <View style={styles.card}>
            <MasterRow label="Push notifications" value={prefs.push_enabled} onChange={(v) => toggleMaster('push_enabled', v)} />
            <MasterRow label="SMS (text messages)" value={prefs.sms_enabled} onChange={(v) => toggleMaster('sms_enabled', v)} />
            <MasterRow label="Email" value={prefs.email_enabled} onChange={(v) => toggleMaster('email_enabled', v)} last />
          </View>

          <Text style={styles.sectionTitle}>Choose how you get each alert</Text>
          {CATEGORIES.map((cat) => (
            <View key={cat.key} style={styles.card}>
              <View style={styles.catHeader}>
                <View style={styles.catIcon}>
                  <Ionicons name={cat.icon as any} size={18} color={colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.catLabel}>{cat.label}</Text>
                  <Text style={styles.catDesc}>{cat.desc}</Text>
                </View>
              </View>
              <View style={styles.channelRow}>
                {CHANNELS.map((ch) => {
                  const on = prefs.channels[cat.key]?.[ch.key] ?? false;
                  return (
                    <View key={ch.key} style={styles.channelCell}>
                      <Text style={styles.channelLabel}>{ch.label}</Text>
                      <Switch
                        value={on}
                        onValueChange={(v) => toggleChannel(cat.key, ch.key, v)}
                        trackColor={{ true: colors.primary, false: colors.gray[300] }}
                        thumbColor={colors.white}
                      />
                    </View>
                  );
                })}
              </View>
            </View>
          ))}
          <Text style={styles.footnote}>
            Account & security alerts may still be sent for important events even if disabled.
          </Text>
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

function MasterRow({ label, value, onChange, last }: { label: string; value: boolean; onChange: (v: boolean) => void; last?: boolean }) {
  return (
    <View style={[styles.masterRow, !last && styles.masterRowBorder]}>
      <Text style={styles.masterLabel}>{label}</Text>
      <Switch value={value} onValueChange={onChange} trackColor={{ true: colors.primary, false: colors.gray[300] }} thumbColor={colors.white} />
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  scroll: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  sectionTitle: { fontSize: fontSize.sm, fontFamily: fonts.bodySemibold, color: colors.textMuted, textTransform: 'uppercase', marginBottom: spacing.sm, marginTop: spacing.md },
  card: { backgroundColor: colors.white, borderRadius: radius.lg, padding: spacing.md, marginBottom: spacing.md, borderWidth: 1, borderColor: colors.border },
  masterRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: spacing.sm },
  masterRowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
  masterLabel: { fontSize: fontSize.base, fontFamily: fonts.bodyMedium, color: colors.text },
  catHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.md },
  catIcon: { width: 36, height: 36, borderRadius: radius.md, backgroundColor: colors.primaryLight, alignItems: 'center', justifyContent: 'center' },
  catLabel: { fontSize: fontSize.base, fontFamily: fonts.display, color: colors.ink },
  catDesc: { fontSize: fontSize.xs, fontFamily: fonts.body, color: colors.textSecondary },
  channelRow: { flexDirection: 'row', justifyContent: 'space-between' },
  channelCell: { alignItems: 'center', gap: 4, flex: 1 },
  channelLabel: { fontSize: fontSize.xs, fontFamily: fonts.body, color: colors.textSecondary },
  footnote: { fontSize: fontSize.xs, fontFamily: fonts.body, color: colors.textMuted, marginTop: spacing.sm, textAlign: 'center' },
});
