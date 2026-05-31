import React from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { WelcomeVideo } from '@/components/ui/WelcomeVideo';
import { colors, spacing, fonts } from '@/constants/theme';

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
  container: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.sage },
  brand: { fontSize: 40, fontFamily: fonts.displayBold, color: colors.primary, letterSpacing: 0.5, marginTop: spacing.md },
  spinner: { marginTop: spacing.xl },
});
