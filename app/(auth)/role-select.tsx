import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Image,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as SecureStore from 'expo-secure-store';
import { WelcomeVideo } from '@/components/ui/WelcomeVideo';
import { useGuestStore } from '@/stores/guestStore';
import { ONBOARDED_KEY } from '@/app/(auth)/onboarding';
import { colors, spacing, radius, fontSize, shadow, fonts } from '@/constants/theme';

const ROLES = [
  {
    id: 'user',
    title: 'I Need a Delivery',
    subtitle: 'Post errands, get quotes from drivers, track in real-time',
    icon: 'bag-handle',
    color: colors.primary,
    bg: colors.primaryLight,
  },
  {
    id: 'driver',
    title: "I'm a Driver",
    subtitle: 'Browse local jobs, set your own rates, earn on your schedule',
    icon: 'car',
    color: colors.accent,
    bg: colors.accentLight,
  },
] as const;

export default function RoleSelectScreen() {
  const router = useRouter();
  const { setGuestMode } = useGuestStore();
  const [ready, setReady] = useState(false);

  // First launch -> show the onboarding carousel once.
  useEffect(() => {
    SecureStore.getItemAsync(ONBOARDED_KEY)
      .then((seen) => {
        if (!seen) router.replace('/(auth)/onboarding');
        else setReady(true);
      })
      .catch(() => setReady(true));
  }, []);

  const onSelect = (roleId: 'user' | 'driver') => {
    if (roleId === 'user') {
      // Let users explore and build an errand first; sign-in happens at confirm.
      setGuestMode(true);
      router.replace('/(user)/home');
    } else {
      router.push({ pathname: '/(auth)/sign-up', params: { role: roleId } });
    }
  };

  if (!ready) return <View style={styles.safe} />;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.logo}>
          <View style={styles.logoMark}>
            <WelcomeVideo size={140} />
          </View>
          <Text style={styles.brand}>Sendy</Text>
          <Text style={styles.tagline}>Fast, reliable deliveries on-demand</Text>
        </View>

        <View style={styles.cards}>
          {ROLES.map((role) => (
            <TouchableOpacity
              key={role.id}
              style={[styles.card, shadow.md]}
              onPress={() => onSelect(role.id)}
              activeOpacity={0.9}
            >
              <View style={[styles.iconCircle, { backgroundColor: role.bg }]}>
                <Ionicons name={role.icon as any} size={32} color={role.color} />
              </View>
              <View style={styles.cardText}>
                <Text style={styles.cardTitle}>{role.title}</Text>
                <Text style={styles.cardSubtitle}>{role.subtitle}</Text>
              </View>
              <Ionicons name="chevron-forward" size={20} color={colors.gray[400]} />
            </TouchableOpacity>
          ))}
        </View>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Already have an account? </Text>
          <TouchableOpacity onPress={() => router.push('/(auth)/sign-in')}>
            <Text style={styles.signIn}>Sign In</Text>
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.sage },
  container: { flex: 1, padding: spacing.xl, justifyContent: 'center' },
  logo: { alignItems: 'center', marginBottom: spacing.xxxl },
  logoMark: { marginBottom: spacing.md },
  brand: { fontSize: 42, fontFamily: fonts.displayBold, color: colors.primary, letterSpacing: 0.5 },
  tagline: { fontSize: fontSize.base, fontFamily: fonts.body, color: colors.ink, marginTop: spacing.xs },
  cards: { gap: spacing.md, marginBottom: spacing.xxxl },
  card: {
    backgroundColor: colors.white,
    borderRadius: radius.xl,
    padding: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconCircle: {
    width: 64,
    height: 64,
    borderRadius: radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  cardText: { flex: 1 },
  cardTitle: { fontSize: fontSize.lg, fontWeight: '700', color: colors.text, marginBottom: 4 },
  cardSubtitle: { fontSize: fontSize.sm, color: colors.textSecondary, lineHeight: 18 },
  footer: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  footerText: { fontSize: fontSize.base, color: colors.textSecondary },
  signIn: { fontSize: fontSize.base, fontWeight: '700', color: colors.primary },
});
