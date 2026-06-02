import React, { useState } from 'react';
import { View, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Avatar } from '@/components/ui/Avatar';
import { uploadAvatar } from '@/lib/api/profile';
import { useAuthStore } from '@/stores/authStore';
import { showAlert, showToast } from '@/stores/uiStore';
import { colors } from '@/constants/theme';

export function EditableAvatar({ size = 88 }: { size?: number }) {
  const { profile, driverProfile, loadProfile } = useAuthStore();
  const [busy, setBusy] = useState(false);

  const pick = async () => {
    if (!profile) return;
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      showAlert('Permission needed', 'Allow photo access to update your picture.', undefined, { tone: 'warning' });
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (res.canceled || !res.assets?.[0]) return;

    setBusy(true);
    try {
      await uploadAvatar(profile.id, res.assets[0].uri);
      await loadProfile(profile.id);
      showToast('Profile photo updated', 'success');
    } catch (e: any) {
      showAlert('Upload failed', e?.message ?? 'Please try again.', undefined, { tone: 'error' });
    } finally {
      setBusy(false);
    }
  };

  const uri = driverProfile?.profile_photo_url ?? profile?.avatar_url ?? null;

  return (
    <TouchableOpacity onPress={pick} activeOpacity={0.85} disabled={busy}>
      <Avatar uri={uri} name={profile?.full_name} size={size} />
      <View style={[styles.badge, { width: size * 0.32, height: size * 0.32, borderRadius: size * 0.16 }]}>
        {busy ? (
          <ActivityIndicator size="small" color={colors.white} />
        ) : (
          <Ionicons name="camera" size={size * 0.18} color={colors.white} />
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.white,
  },
});
