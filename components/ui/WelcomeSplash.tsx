import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { WelcomeVideo } from '@/components/ui/WelcomeVideo';
import { colors, spacing, fontSize } from '@/constants/theme';

// Branded loading screen with the animated welcome character. Used while the
// auth session is restoring, so the first thing users see is the Sendy mascot.
export function WelcomeSplash() {
  return (
    <View style={styles.container}>
      <WelcomeVideo size={200} contentFit="contain" backgroundColor="transparent" />
      <Text style={styles.brand}>Sendy</Text>
      <ActivityIndicator color={colors.primary} style={styles.spinner} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.background },
  brand: { fontSize: 36, fontWeight: '800', color: colors.text, letterSpacing: -1, marginTop: spacing.md },
  spinner: { marginTop: spacing.xl },
});
