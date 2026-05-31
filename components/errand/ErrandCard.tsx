import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { format } from 'date-fns';
import { Card } from '@/components/ui/Card';
import { Badge, getStatusBadgeVariant, getStatusLabel } from '@/components/ui/Badge';
import { Avatar } from '@/components/ui/Avatar';
import type { Errand } from '@/types';
import { colors, spacing, fontSize, ERRAND_CATEGORIES } from '@/constants/theme';

interface ErrandCardProps {
  errand: Errand;
  onPress?: () => void;
  showUser?: boolean;
  showOfferCount?: boolean;
}

export function ErrandCard({ errand, onPress, showUser, showOfferCount }: ErrandCardProps) {
  const router = useRouter();
  const category = ERRAND_CATEGORIES.find(c => c.id === errand.category);

  const handlePress = () => {
    if (onPress) return onPress();
    router.push(`/errand/${errand.id}`);
  };

  return (
    <TouchableOpacity onPress={handlePress} activeOpacity={0.9}>
      <Card style={styles.card}>
        <View style={styles.header}>
          <View style={[styles.categoryIcon, { backgroundColor: `${category?.color}20` }]}>
            <Ionicons name={category?.icon as any ?? 'cube'} size={20} color={category?.color ?? colors.primary} />
          </View>
          <View style={styles.headerMid}>
            <Text style={styles.title} numberOfLines={1}>{errand.title}</Text>
            <Text style={styles.category}>{category?.label ?? errand.category}</Text>
          </View>
          <Badge
            label={getStatusLabel(errand.status)}
            variant={getStatusBadgeVariant(errand.status)}
          />
        </View>

        <View style={styles.route}>
          <View style={styles.routeRow}>
            <Ionicons name="radio-button-on" size={14} color={colors.primary} />
            <Text style={styles.address} numberOfLines={1}>{errand.pickup_address}</Text>
          </View>
          <View style={styles.routeLine} />
          <View style={styles.routeRow}>
            <Ionicons name="location" size={14} color={colors.error} />
            <Text style={styles.address} numberOfLines={1}>{errand.delivery_address}</Text>
          </View>
        </View>

        <View style={styles.footer}>
          {errand.suggested_price ? (
            <Text style={styles.price}>${errand.suggested_price.toFixed(2)}</Text>
          ) : (
            <Text style={styles.openPrice}>Open to offers</Text>
          )}
          <View style={styles.footerRight}>
            {showOfferCount && errand.offer_count > 0 && (
              <View style={styles.offerBadge}>
                <Ionicons name="chatbubble-ellipses" size={12} color={colors.primary} />
                <Text style={styles.offerCount}>{errand.offer_count} offer{errand.offer_count !== 1 ? 's' : ''}</Text>
              </View>
            )}
            {showUser && errand.user && (
              <View style={styles.user}>
                <Avatar uri={errand.user.avatar_url} name={errand.user.full_name} size={22} />
                <Text style={styles.userName}>{errand.user.full_name}</Text>
              </View>
            )}
            <Text style={styles.time}>
              {format(new Date(errand.created_at), 'MMM d, h:mm a')}
            </Text>
          </View>
        </View>
      </Card>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: spacing.md },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.md },
  categoryIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.sm,
  },
  headerMid: { flex: 1, marginRight: spacing.sm },
  title: { fontSize: fontSize.base, fontWeight: '700', color: colors.text },
  category: { fontSize: fontSize.xs, color: colors.textSecondary, marginTop: 2 },
  route: { backgroundColor: colors.gray[50], borderRadius: 8, padding: spacing.sm, marginBottom: spacing.md },
  routeRow: { flexDirection: 'row', alignItems: 'center' },
  routeLine: { height: 12, width: 1, backgroundColor: colors.border, marginLeft: 7, marginVertical: 2 },
  address: { fontSize: fontSize.sm, color: colors.textSecondary, marginLeft: spacing.xs, flex: 1 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  price: { fontSize: fontSize.lg, fontWeight: '700', color: colors.success },
  openPrice: { fontSize: fontSize.sm, color: colors.textSecondary, fontStyle: 'italic' },
  footerRight: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  offerBadge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: colors.primaryLight, borderRadius: 12, paddingHorizontal: 8, paddingVertical: 3 },
  offerCount: { fontSize: fontSize.xs, color: colors.primaryDark, fontWeight: '600' },
  user: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  userName: { fontSize: fontSize.xs, color: colors.textSecondary },
  time: { fontSize: fontSize.xs, color: colors.textMuted },
});
