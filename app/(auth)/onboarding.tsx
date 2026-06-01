import React, { useRef, useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity, useWindowDimensions, Animated,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as SecureStore from 'expo-secure-store';
import { WelcomeVideo } from '@/components/ui/WelcomeVideo';
import { Button } from '@/components/ui/Button';
import { colors, spacing, fontSize, radius, fonts } from '@/constants/theme';

export const ONBOARDED_KEY = 'sendy_onboarded_v1';

interface Slide {
  key: string;
  video?: boolean;
  icon?: string;
  color?: string;
  title: string;
  body: string;
}

const SLIDES: Slide[] = [
  { key: 'welcome', video: true, title: 'Welcome to Sendy', body: 'Anything delivered, anywhere — fast, friendly and on your terms.' },
  { key: 'post', icon: 'flash', color: colors.primary, title: 'Post in seconds', body: 'Tell us what to move and where. Drivers send you offers right away.' },
  { key: 'choose', icon: 'pricetags', color: colors.accent, title: 'Your price, your driver', body: 'Compare offers, check ratings, and pick the driver you trust.' },
  { key: 'track', icon: 'navigate', color: colors.warning, title: 'Track in real time', body: 'Follow your delivery live from pickup to drop-off — and chat along the way.' },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const { width } = useWindowDimensions();
  const scrollX = useRef(new Animated.Value(0)).current;
  const scrollRef = useRef<ScrollView>(null);
  const [index, setIndex] = useState(0);

  const finish = async () => {
    try { await SecureStore.setItemAsync(ONBOARDED_KEY, '1'); } catch {}
    router.replace('/(auth)/role-select');
  };

  const next = () => {
    if (index >= SLIDES.length - 1) return finish();
    scrollRef.current?.scrollTo({ x: width * (index + 1), animated: true });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <TouchableOpacity style={styles.skip} onPress={finish} hitSlop={12}>
        <Text style={styles.skipText}>Skip</Text>
      </TouchableOpacity>

      <Animated.ScrollView
        ref={scrollRef as any}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onScroll={Animated.event([{ nativeEvent: { contentOffset: { x: scrollX } } }], { useNativeDriver: true })}
        onMomentumScrollEnd={(e) => setIndex(Math.round(e.nativeEvent.contentOffset.x / width))}
        scrollEventThrottle={16}
      >
        {SLIDES.map((s) => (
          <View key={s.key} style={[styles.slide, { width }]}>
            <View style={styles.art}>
              {s.video ? (
                <WelcomeVideo size={220} />
              ) : (
                <View style={[styles.iconCircle, { backgroundColor: `${s.color}22` }]}>
                  <Ionicons name={s.icon as any} size={84} color={s.color} />
                </View>
              )}
            </View>
            <Text style={styles.title}>{s.title}</Text>
            <Text style={styles.body}>{s.body}</Text>
          </View>
        ))}
      </Animated.ScrollView>

      {/* Animated dots */}
      <View style={styles.dots}>
        {SLIDES.map((_, i) => {
          const inputRange = [(i - 1) * width, i * width, (i + 1) * width];
          const dotWidth = scrollX.interpolate({ inputRange, outputRange: [8, 24, 8], extrapolate: 'clamp' });
          const opacity = scrollX.interpolate({ inputRange, outputRange: [0.3, 1, 0.3], extrapolate: 'clamp' });
          return <Animated.View key={i} style={[styles.dot, { width: dotWidth, opacity }]} />;
        })}
      </View>

      <View style={styles.footer}>
        <Button
          title={index >= SLIDES.length - 1 ? 'Get Started' : 'Next'}
          onPress={next}
          fullWidth
        />
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.sage },
  skip: { alignSelf: 'flex-end', padding: spacing.lg },
  skipText: { fontSize: fontSize.base, fontFamily: fonts.bodySemibold, color: colors.textSecondary },
  slide: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: spacing.xxl },
  art: { marginBottom: spacing.xxxl },
  iconCircle: { width: 220, height: 220, borderRadius: 110, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: fontSize.display, fontFamily: fonts.displayBold, color: colors.ink, textAlign: 'center', marginBottom: spacing.md },
  body: { fontSize: fontSize.lg, fontFamily: fonts.body, color: colors.textSecondary, textAlign: 'center', lineHeight: 26 },
  dots: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', gap: spacing.xs, marginVertical: spacing.xl },
  dot: { height: 8, borderRadius: 4, backgroundColor: colors.primary },
  footer: { paddingHorizontal: spacing.xl, paddingBottom: spacing.lg },
});
