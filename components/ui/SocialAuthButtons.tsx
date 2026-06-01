import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { signInWithProvider, OAuthProvider } from '@/lib/api/socialAuth';
import { showAlert } from '@/stores/uiStore';
import { colors, spacing, radius, fontSize, fonts } from '@/constants/theme';

export function SocialAuthButtons({ label = 'or continue with' }: { label?: string }) {
  const [busy, setBusy] = useState<OAuthProvider | null>(null);

  const handle = async (provider: OAuthProvider) => {
    setBusy(provider);
    try {
      await signInWithProvider(provider);
      // success -> AuthGate redirects from the new session
    } catch (e: any) {
      showAlert('Sign-in failed', e?.message ?? 'Please try again.', undefined, { tone: 'error' });
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={styles.wrap}>
      <View style={styles.dividerRow}>
        <View style={styles.line} />
        <Text style={styles.dividerText}>{label}</Text>
        <View style={styles.line} />
      </View>

      <TouchableOpacity style={styles.btn} activeOpacity={0.85} onPress={() => handle('google')} disabled={!!busy}>
        {busy === 'google' ? (
          <ActivityIndicator color={colors.ink} size="small" />
        ) : (
          <>
            <Ionicons name="logo-google" size={20} color="#DB4437" />
            <Text style={styles.btnText}>Continue with Google</Text>
          </>
        )}
      </TouchableOpacity>

      {Platform.OS === 'ios' && (
        <TouchableOpacity style={[styles.btn, styles.apple]} activeOpacity={0.85} onPress={() => handle('apple')} disabled={!!busy}>
          {busy === 'apple' ? (
            <ActivityIndicator color={colors.white} size="small" />
          ) : (
            <>
              <Ionicons name="logo-apple" size={20} color={colors.white} />
              <Text style={[styles.btnText, styles.appleText]}>Continue with Apple</Text>
            </>
          )}
        </TouchableOpacity>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { gap: spacing.sm, marginTop: spacing.sm },
  dividerRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.sm },
  line: { flex: 1, height: 1, backgroundColor: colors.sageDark },
  dividerText: { fontSize: fontSize.sm, fontFamily: fonts.body, color: colors.textSecondary },
  btn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: spacing.sm,
    backgroundColor: colors.white, borderWidth: 1, borderColor: colors.border,
    borderRadius: radius.lg, paddingVertical: spacing.md,
  },
  apple: { backgroundColor: colors.ink, borderColor: colors.ink },
  btnText: { fontSize: fontSize.base, fontFamily: fonts.bodySemibold, color: colors.ink },
  appleText: { color: colors.white },
});
