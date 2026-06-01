import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
} from 'react-native';
import { showAlert } from '@/stores/uiStore';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { RatingStars } from '@/components/ui/RatingStars';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchDeliveryById } from '@/lib/api/trips';
import { createReview, hasReviewedDelivery } from '@/lib/api/reviews';
import { useAuthStore } from '@/stores/authStore';
import { colors, spacing, fontSize, radius } from '@/constants/theme';

export default function ReviewScreen() {
  const { deliveryId } = useLocalSearchParams<{ deliveryId: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { profile } = useAuthStore();
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');

  const { data: delivery, isPending } = useQuery({
    queryKey: ['delivery', deliveryId],
    queryFn: () => fetchDeliveryById(deliveryId!),
    enabled: !!deliveryId,
  });

  const { data: alreadyReviewed } = useQuery({
    queryKey: ['review-check', deliveryId, profile?.id],
    queryFn: () => hasReviewedDelivery(deliveryId!, profile!.id),
    enabled: !!deliveryId && !!profile,
  });

  const reviewMutation = useMutation({
    mutationFn: createReview,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['delivery-history'] });
      showAlert('Review Submitted', 'Thank you for your feedback!', [
        { text: 'OK', onPress: () => router.back() },
      ]);
    },
    onError: (err: any) => showAlert('Error', err.message),
  });

  if (isPending || !delivery) return <LoadingSpinner fullScreen />;

  const isUser = profile?.role === 'user';
  const reviewee = isUser ? delivery.driver : delivery.user;
  const revieweeId = isUser ? delivery.driver_id : delivery.user_id;

  const handleSubmit = () => {
    if (!rating) {
      showAlert('Required', 'Please select a rating');
      return;
    }
    reviewMutation.mutate({
      delivery_id: deliveryId!,
      errand_id: delivery.errand_id,
      reviewee_id: revieweeId,
      rating,
      comment: comment || undefined,
    });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScreenHeader title="Leave a Review" showBack />
      <ScrollView contentContainerStyle={styles.scroll} keyboardShouldPersistTaps="handled">
        {alreadyReviewed ? (
          <View style={styles.alreadyReviewed}>
            <Text style={styles.alreadyText}>You've already reviewed this delivery.</Text>
          </View>
        ) : (
          <>
            <View style={styles.reviewee}>
              <Avatar uri={(reviewee as any)?.avatar_url} name={(reviewee as any)?.full_name} size={72} />
              <Text style={styles.name}>{(reviewee as any)?.full_name}</Text>
              <Text style={styles.role}>{isUser ? 'Driver' : 'Customer'}</Text>
            </View>

            <View style={styles.ratingSection}>
              <Text style={styles.ratingPrompt}>How was your experience?</Text>
              <RatingStars rating={rating} size={44} interactive onRate={setRating} />
              <Text style={styles.ratingLabel}>
                {['', 'Terrible', 'Bad', 'OK', 'Good', 'Excellent'][rating]}
              </Text>
            </View>

            <View style={styles.commentSection}>
              <Text style={styles.commentLabel}>Comment (optional)</Text>
              <TextInput
                style={styles.commentInput}
                placeholder="Tell others about your experience..."
                placeholderTextColor={colors.textMuted}
                value={comment}
                onChangeText={setComment}
                multiline
                numberOfLines={4}
                maxLength={500}
              />
              <Text style={styles.charCount}>{comment.length}/500</Text>
            </View>

            <Button
              title="Submit Review"
              onPress={handleSubmit}
              loading={reviewMutation.isPending}
              fullWidth
              size="lg"
              style={styles.submitBtn}
            />
          </>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  scroll: { padding: spacing.xl, paddingBottom: spacing.xxxl },
  reviewee: { alignItems: 'center', marginBottom: spacing.xl, gap: spacing.sm },
  name: { fontSize: fontSize.xxl, fontWeight: '800', color: colors.text },
  role: { fontSize: fontSize.base, color: colors.textSecondary },
  ratingSection: { alignItems: 'center', gap: spacing.md, marginBottom: spacing.xl },
  ratingPrompt: { fontSize: fontSize.lg, fontWeight: '700', color: colors.text },
  ratingLabel: { fontSize: fontSize.md, fontWeight: '600', color: colors.primary },
  commentSection: { marginBottom: spacing.xl },
  commentLabel: { fontSize: fontSize.sm, fontWeight: '600', color: colors.text, marginBottom: spacing.sm },
  commentInput: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: spacing.md,
    fontSize: fontSize.base,
    color: colors.text,
    borderWidth: 1,
    borderColor: colors.border,
    minHeight: 120,
    textAlignVertical: 'top',
  },
  charCount: { fontSize: fontSize.xs, color: colors.textMuted, textAlign: 'right', marginTop: spacing.xs },
  submitBtn: {},
  alreadyReviewed: { alignItems: 'center', paddingVertical: spacing.xxxl },
  alreadyText: { fontSize: fontSize.base, color: colors.textSecondary, textAlign: 'center' },
});
