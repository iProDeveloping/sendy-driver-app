import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  Image,
} from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { colors, spacing, radius, fontSize, shadow } from '@/constants/theme';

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

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <View style={styles.logo}>
          <View style={styles.logoCircle}>
            <Ionicons name="navigate-circle" size={48} color={colors.primary} />
          </View>
          <Text style={styles.brand}>Sendy</Text>
          <Text style={styles.tagline}>Fast, reliable deliveries on-demand</Text>
        </View>

        <View style={styles.cards}>
          {ROLES.map((role) => (
            <TouchableOpacity
              key={role.id}
              style={[styles.card, shadow.md]}
              onPress={() => router.push({ pathname: '/(auth)/sign-up', params: { role: role.id } })}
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
  safe: { flex: 1, backgroundColor: colors.background },
  container: { flex: 1, padding: spacing.xl, justifyContent: 'center' },
  logo: { alignItems: 'center', marginBottom: spacing.xxxl },
  logoCircle: {
    width: 80,
    height: 80,
    borderRadius: 20,
    backgroundColor: colors.primaryLight,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  brand: { fontSize: 36, fontWeight: '800', color: colors.text, letterSpacing: -1 },
  tagline: { fontSize: fontSize.base, color: colors.textSecondary, marginTop: spacing.xs },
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
