import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { format } from 'date-fns';
import { Card } from '@/components/ui/Card';
import { RatingStars } from '@/components/ui/RatingStars';
import { Avatar } from '@/components/ui/Avatar';
import type { Review } from '@/types';
import { colors, spacing, fontSize } from '@/constants/theme';

interface ReviewCardProps {
  review: Review;
}

export function ReviewCard({ review }: ReviewCardProps) {
  return (
    <Card style={styles.card}>
      <View style={styles.header}>
        <Avatar
          uri={review.reviewer?.avatar_url}
          name={review.reviewer?.full_name}
          size={36}
        />
        <View style={styles.meta}>
          <Text style={styles.name}>{review.reviewer?.full_name ?? 'Anonymous'}</Text>
          <View style={styles.ratingRow}>
            <RatingStars rating={review.rating} size={14} />
            <Text style={styles.date}>{format(new Date(review.created_at), 'MMM d, yyyy')}</Text>
          </View>
        </View>
      </View>
      {review.comment && <Text style={styles.comment}>{review.comment}</Text>}
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { marginBottom: spacing.sm },
  header: { flexDirection: 'row', alignItems: 'center', marginBottom: spacing.sm },
  meta: { marginLeft: spacing.sm, flex: 1 },
  name: { fontSize: fontSize.sm, fontWeight: '600', color: colors.text, marginBottom: 2 },
  ratingRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  date: { fontSize: fontSize.xs, color: colors.textMuted },
  comment: { fontSize: fontSize.sm, color: colors.textSecondary, lineHeight: 20 },
});
