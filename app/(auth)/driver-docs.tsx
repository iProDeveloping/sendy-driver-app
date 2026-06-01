import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Image,
} from 'react-native';
import { showAlert } from '@/stores/uiStore';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';
import { upsertDriverProfile, uploadDriverDocument } from '@/lib/api/drivers';
import { useAuthStore } from '@/stores/authStore';
import { VEHICLE_TYPES } from '@/constants/theme';
import { colors, spacing, radius, fontSize } from '@/constants/theme';
import type { VehicleType } from '@/types';

export default function DriverDocsScreen() {
  const router = useRouter();
  const { profile, driverProfile, loadProfile } = useAuthStore();

  const [vehicleType, setVehicleType] = useState<VehicleType>('car');
  const [licensePlate, setLicensePlate] = useState('');
  const [bio, setBio] = useState('');
  const [licensePhoto, setLicensePhoto] = useState<string | null>(null);
  const [regPhoto, setRegPhoto] = useState<string | null>(null);
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const isPending = driverProfile?.verification_status === 'pending' || driverProfile?.verification_status === 'under_review';
  const isRejected = driverProfile?.verification_status === 'rejected';

  const pickImage = async (setter: (uri: string) => void) => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });
    if (!result.canceled && result.assets[0]) {
      setter(result.assets[0].uri);
    }
  };

  const handleSubmit = async () => {
    if (!licensePhoto) {
      showAlert('Required', 'Please upload your driver\'s license');
      return;
    }
    if (!licensePlate) {
      showAlert('Required', 'Please enter your license plate');
      return;
    }
    setLoading(true);

    try {
      const userId = profile!.id;
      let licenseUrl = driverProfile?.drivers_license_url ?? null;
      let regUrl = driverProfile?.vehicle_registration_url ?? null;
      let photoUrl = driverProfile?.profile_photo_url ?? null;

      if (licensePhoto && !licensePhoto.startsWith('http')) {
        licenseUrl = await uploadDriverDocument(
          { uri: licensePhoto, type: 'image/jpeg', name: 'license.jpg' },
          'driver-docs',
          `${userId}/license.jpg`
        );
      }
      if (regPhoto && !regPhoto.startsWith('http')) {
        regUrl = await uploadDriverDocument(
          { uri: regPhoto, type: 'image/jpeg', name: 'registration.jpg' },
          'driver-docs',
          `${userId}/registration.jpg`
        );
      }
      if (profilePhoto && !profilePhoto.startsWith('http')) {
        photoUrl = await uploadDriverDocument(
          { uri: profilePhoto, type: 'image/jpeg', name: 'profile.jpg' },
          'driver-docs',
          `${userId}/profile.jpg`
        );
      }

      await upsertDriverProfile({
        vehicle_type: vehicleType,
        license_plate: licensePlate,
        bio,
        drivers_license_url: licenseUrl,
        vehicle_registration_url: regUrl,
        profile_photo_url: photoUrl,
        verification_status: 'pending',
      });

      await loadProfile(userId);
      showAlert('Submitted!', 'Your application is under review. We\'ll notify you within 24 hours.', [
        { text: 'OK' }
      ]);
    } catch (err: any) {
      showAlert('Error', err.message);
    } finally {
      setLoading(false);
    }
  };

  if (isPending) {
    return (
      <SafeAreaView style={styles.safe}>
        <View style={styles.pendingContainer}>
          <View style={styles.pendingIcon}>
            <Ionicons name="time" size={48} color={colors.warning} />
          </View>
          <Text style={styles.pendingTitle}>Under Review</Text>
          <Text style={styles.pendingText}>
            Your application is being reviewed. This usually takes 24–48 hours. You'll receive a notification once approved.
          </Text>
          {isRejected && (
            <View style={styles.rejectedNote}>
              <Ionicons name="warning" size={16} color={colors.error} />
              <Text style={styles.rejectedText}>
                Rejected: {driverProfile?.rejection_reason ?? 'Please resubmit your documents.'}
              </Text>
            </View>
          )}
          <Button title="Sign Out" variant="outline" onPress={() => useAuthStore.getState().signOut()} style={styles.signOutBtn} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <View style={styles.header}>
          <Text style={styles.title}>Driver Verification</Text>
          <Text style={styles.subtitle}>Upload your documents to start accepting jobs</Text>
        </View>

        {isRejected && (
          <Card style={styles.rejectedCard}>
            <Ionicons name="close-circle" size={20} color={colors.error} />
            <Text style={styles.rejectedCardText}>
              Previous submission rejected: {driverProfile?.rejection_reason ?? 'Please resubmit.'}
            </Text>
          </Card>
        )}

        <Text style={styles.sectionTitle}>Vehicle Type</Text>
        <View style={styles.vehicleGrid}>
          {VEHICLE_TYPES.map((v) => (
            <TouchableOpacity
              key={v.id}
              style={[styles.vehicleBtn, vehicleType === v.id && styles.vehicleBtnActive]}
              onPress={() => setVehicleType(v.id)}
            >
              <Ionicons name={v.icon as any} size={22} color={vehicleType === v.id ? colors.white : colors.textSecondary} />
              <Text style={[styles.vehicleBtnText, vehicleType === v.id && styles.vehicleBtnTextActive]}>
                {v.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Input
          label="License Plate"
          placeholder="ABC-1234"
          value={licensePlate}
          onChangeText={setLicensePlate}
          leftIcon="car-outline"
          autoCapitalize="characters"
        />
        <Input
          label="Bio (Optional)"
          placeholder="Tell customers about yourself..."
          value={bio}
          onChangeText={setBio}
          leftIcon="person-outline"
          multiline
          numberOfLines={3}
        />

        <Text style={styles.sectionTitle}>Documents</Text>

        {[
          { label: "Driver's License *", key: 'license', state: licensePhoto, setter: setLicensePhoto },
          { label: 'Vehicle Registration', key: 'reg', state: regPhoto, setter: setRegPhoto },
          { label: 'Profile Photo', key: 'profile', state: profilePhoto, setter: setProfilePhoto },
        ].map((doc) => (
          <TouchableOpacity
            key={doc.key}
            style={styles.docPicker}
            onPress={() => pickImage(doc.setter)}
          >
            {doc.state ? (
              <Image source={{ uri: doc.state }} style={styles.docPreview} />
            ) : (
              <>
                <Ionicons name="cloud-upload-outline" size={28} color={colors.primary} />
                <Text style={styles.docLabel}>{doc.label}</Text>
                <Text style={styles.docHint}>Tap to upload</Text>
              </>
            )}
          </TouchableOpacity>
        ))}

        <Button
          title="Submit for Verification"
          onPress={handleSubmit}
          loading={loading}
          fullWidth
          variant="secondary"
          style={styles.submitBtn}
        />

        <TouchableOpacity onPress={() => useAuthStore.getState().signOut()} style={styles.signOut}>
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  container: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  header: { marginBottom: spacing.xl },
  title: { fontSize: fontSize.xxl, fontWeight: '800', color: colors.text, marginBottom: spacing.xs },
  subtitle: { fontSize: fontSize.base, color: colors.textSecondary },
  sectionTitle: { fontSize: fontSize.md, fontWeight: '700', color: colors.text, marginBottom: spacing.md, marginTop: spacing.lg },
  vehicleGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.lg },
  vehicleBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.white,
  },
  vehicleBtnActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  vehicleBtnText: { fontSize: fontSize.sm, fontWeight: '600', color: colors.textSecondary },
  vehicleBtnTextActive: { color: colors.white },
  docPicker: {
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
    borderRadius: radius.lg,
    height: 100,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
    backgroundColor: colors.white,
    overflow: 'hidden',
  },
  docPreview: { width: '100%', height: '100%', resizeMode: 'cover' },
  docLabel: { fontSize: fontSize.sm, fontWeight: '600', color: colors.text, marginTop: spacing.xs },
  docHint: { fontSize: fontSize.xs, color: colors.textMuted },
  submitBtn: { marginTop: spacing.lg },
  signOut: { alignItems: 'center', marginTop: spacing.lg },
  signOutText: { fontSize: fontSize.sm, color: colors.error, fontWeight: '600' },
  pendingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: spacing.xxl },
  pendingIcon: { width: 96, height: 96, borderRadius: 48, backgroundColor: colors.warningLight, alignItems: 'center', justifyContent: 'center', marginBottom: spacing.lg },
  pendingTitle: { fontSize: fontSize.xxl, fontWeight: '800', color: colors.text, marginBottom: spacing.md },
  pendingText: { fontSize: fontSize.base, color: colors.textSecondary, textAlign: 'center', lineHeight: 24, marginBottom: spacing.xl },
  rejectedNote: { flexDirection: 'row', gap: spacing.xs, backgroundColor: colors.errorLight, padding: spacing.md, borderRadius: radius.md, marginBottom: spacing.xl },
  rejectedText: { fontSize: fontSize.sm, color: colors.error, flex: 1 },
  rejectedCard: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.lg, backgroundColor: colors.errorLight },
  rejectedCardText: { fontSize: fontSize.sm, color: colors.error, flex: 1 },
  signOutBtn: { marginTop: spacing.md },
});
