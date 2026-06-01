import React, { useEffect, useRef } from 'react';
import { Text, StyleSheet, Animated, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useUIStore } from '@/stores/uiStore';
import { colors, spacing, radius, fontSize, fonts, shadow } from '@/constants/theme';

const TONE = {
  success: { bg: colors.accent, icon: 'checkmark-circle' },
  error: { bg: colors.error, icon: 'alert-circle' },
  info: { bg: colors.ink, icon: 'information-circle' },
};

/** Lightweight top toast for non-blocking feedback. Mount once near the app root. */
export function ToastHost() {
  const { toast, hideToast } = useUIStore();
  const insets = useSafeAreaInsets();
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!toast) return;
    Animated.spring(anim, { toValue: 1, useNativeDriver: true, friction: 8 }).start();
    const t = setTimeout(() => {
      Animated.timing(anim, { toValue: 0, duration: 200, useNativeDriver: true }).start(() => hideToast());
    }, 2800);
    return () => clearTimeout(t);
  }, [toast?.id]);

  if (!toast) return null;
  const tone = TONE[toast.type];

  return (
    <Animated.View
      pointerEvents="box-none"
      style={[
        styles.wrap,
        { top: insets.top + spacing.sm, opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [-24, 0] }) }] },
      ]}
    >
      <TouchableOpacity activeOpacity={0.9} onPress={hideToast} style={[styles.toast, { backgroundColor: tone.bg }, shadow.md]}>
        <Ionicons name={tone.icon as any} size={18} color={colors.white} />
        <Text style={styles.text} numberOfLines={2}>{toast.message}</Text>
      </TouchableOpacity>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrap: { position: 'absolute', left: spacing.lg, right: spacing.lg, zIndex: 1000, alignItems: 'center' },
  toast: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, paddingVertical: spacing.md, paddingHorizontal: spacing.lg, borderRadius: radius.full, maxWidth: 420 },
  text: { flex: 1, color: colors.white, fontSize: fontSize.sm, fontFamily: fonts.bodyMedium },
});
