import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, radius, spacing, fontSize } from '@/constants/theme';

type BadgeVariant = 'default' | 'success' | 'warning' | 'error' | 'info' | 'muted';

interface BadgeProps {
  label: string;
  variant?: BadgeVariant;
}

const variantStyles: Record<BadgeVariant, { bg: string; text: string }> = {
  default: { bg: colors.primaryLight, text: colors.primaryDark },
  success: { bg: colors.successLight, text: colors.success },
  warning: { bg: colors.warningLight, text: colors.warning },
  error: { bg: colors.errorLight, text: colors.error },
  info: { bg: '#EDE9FE', text: '#6D28D9' },
  muted: { bg: colors.gray[100], text: colors.gray[500] },
};

export function Badge({ label, variant = 'default' }: BadgeProps) {
  const s = variantStyles[variant];
  return (
    <View style={[styles.badge, { backgroundColor: s.bg }]}>
      <Text style={[styles.text, { color: s.text }]}>{label}</Text>
    </View>
  );
}

export function getStatusBadgeVariant(status: string): BadgeVariant {
  const map: Record<string, BadgeVariant> = {
    open: 'default',
    offers_received: 'info',
    assigned: 'warning',
    in_progress: 'warning',
    completed: 'success',
    delivered: 'success',
    cancelled: 'error',
    failed: 'error',
    expired: 'muted',
    pending: 'warning',
    accepted: 'success',
    rejected: 'error',
    withdrawn: 'muted',
    verified: 'success',
    under_review: 'info',
    processing: 'info',
    refunded: 'muted',
    driver_heading_to_pickup: 'info',
    arrived_at_pickup: 'info',
    picked_up: 'warning',
    in_transit: 'warning',
    arrived_at_dropoff: 'warning',
  };
  return map[status] ?? 'muted';
}

export function getStatusLabel(status: string): string {
  return status.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');
}

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
    alignSelf: 'flex-start',
  },
  text: {
    fontSize: fontSize.xs,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
});
