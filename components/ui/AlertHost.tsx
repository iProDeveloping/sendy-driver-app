import React from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useUIStore, AlertButton } from '@/stores/uiStore';
import { colors, spacing, radius, fontSize, fonts, shadow } from '@/constants/theme';

const TONE: Record<string, { color: string; bg: string; icon: string }> = {
  default: { color: colors.primary, bg: colors.primaryLight, icon: 'information-circle' },
  success: { color: colors.success, bg: colors.successLight, icon: 'checkmark-circle' },
  error: { color: colors.error, bg: colors.errorLight, icon: 'alert-circle' },
  warning: { color: colors.warning, bg: colors.warningLight, icon: 'warning' },
};

/** Renders the custom (non-native) alert dialog. Mount once near the app root. */
export function AlertHost() {
  const { alert, hideAlert } = useUIStore();
  if (!alert) return null;

  const tone = TONE[alert.tone ?? 'default'] ?? TONE.default;
  const buttons: AlertButton[] = alert.buttons?.length ? alert.buttons : [{ text: 'OK', style: 'default' }];

  const press = (b: AlertButton) => {
    hideAlert();
    // run after dismiss so any navigation in onPress lands cleanly
    requestAnimationFrame(() => b.onPress?.());
  };

  return (
    <Modal visible transparent animationType="fade" statusBarTranslucent onRequestClose={hideAlert}>
      <Pressable style={styles.overlay} onPress={hideAlert}>
        <Pressable style={[styles.card, shadow.lg]} onPress={() => {}}>
          <View style={[styles.iconCircle, { backgroundColor: tone.bg }]}>
            <Ionicons name={(alert.icon ?? tone.icon) as any} size={28} color={tone.color} />
          </View>
          <Text style={styles.title}>{alert.title}</Text>
          {!!alert.message && <Text style={styles.message}>{alert.message}</Text>}

          <View style={[styles.buttons, buttons.length > 2 && styles.buttonsStacked]}>
            {buttons.map((b, i) => {
              const isCancel = b.style === 'cancel';
              const isDestructive = b.style === 'destructive';
              return (
                <TouchableOpacity
                  key={`${b.text}-${i}`}
                  style={[
                    styles.btn,
                    isCancel && styles.btnCancel,
                    isDestructive && styles.btnDestructive,
                    !isCancel && !isDestructive && styles.btnDefault,
                    buttons.length > 2 && styles.btnFull,
                  ]}
                  activeOpacity={0.85}
                  onPress={() => press(b)}
                >
                  <Text
                    style={[
                      styles.btnText,
                      isCancel && styles.btnTextCancel,
                      (isDestructive || !isCancel) && styles.btnTextLight,
                    ]}
                  >
                    {b.text}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(22,35,27,0.55)', alignItems: 'center', justifyContent: 'center', padding: spacing.xl },
  card: { width: '100%', maxWidth: 360, backgroundColor: colors.white, borderRadius: radius.xxl, padding: spacing.xl, alignItems: 'center' },
  iconCircle: { width: 56, height: 56, borderRadius: 28, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.md },
  title: { fontSize: fontSize.xl, fontFamily: fonts.displayBold, color: colors.ink, textAlign: 'center' },
  message: { fontSize: fontSize.base, fontFamily: fonts.body, color: colors.textSecondary, textAlign: 'center', marginTop: spacing.sm, lineHeight: 21 },
  buttons: { flexDirection: 'row', gap: spacing.sm, marginTop: spacing.xl, width: '100%' },
  buttonsStacked: { flexDirection: 'column-reverse' },
  btn: { flex: 1, paddingVertical: spacing.md, borderRadius: radius.lg, alignItems: 'center', justifyContent: 'center' },
  btnFull: { width: '100%' },
  btnDefault: { backgroundColor: colors.primary },
  btnDestructive: { backgroundColor: colors.error },
  btnCancel: { backgroundColor: colors.gray[100] },
  btnText: { fontSize: fontSize.base, fontFamily: fonts.bodySemibold },
  btnTextLight: { color: colors.white },
  btnTextCancel: { color: colors.textSecondary },
});
