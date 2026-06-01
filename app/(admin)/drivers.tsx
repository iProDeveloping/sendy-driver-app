import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Modal,
  ScrollView,
  Image,
  TextInput,
} from 'react-native';
import { showAlert } from '@/stores/uiStore';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from '@/components/ui/Card';
import { Badge, getStatusBadgeVariant, getStatusLabel } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/ui/Avatar';
import { RatingStars } from '@/components/ui/RatingStars';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchAllDrivers, adminUpdateDriverVerification } from '@/lib/api/drivers';
import { colors, spacing, fontSize, radius, VEHICLE_TYPES } from '@/constants/theme';
import type { DriverProfile, VerificationStatus } from '@/types';

const FILTERS: { label: string; value: VerificationStatus | 'all' }[] = [
  { label: 'Pending', value: 'pending' },
  { label: 'Verified', value: 'verified' },
  { label: 'Rejected', value: 'rejected' },
  { label: 'All', value: 'all' },
];

export default function AdminDriversScreen() {
  const [filter, setFilter] = useState<VerificationStatus | 'all'>('pending');
  const [selected, setSelected] = useState<DriverProfile | null>(null);
  const [rejectionReason, setRejectionReason] = useState('');
  const queryClient = useQueryClient();

  const { data: drivers = [], isPending, refetch, isRefetching } = useQuery({
    queryKey: ['admin-drivers', filter],
    queryFn: () => fetchAllDrivers(filter !== 'all' ? { verification_status: filter } : undefined),
  });

  const verifyMutation = useMutation({
    mutationFn: ({ id, status, reason }: { id: string; status: VerificationStatus; reason?: string }) =>
      adminUpdateDriverVerification(id, status, reason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-drivers'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      setSelected(null);
      setRejectionReason('');
    },
    onError: (err: any) => showAlert('Error', err.message),
  });

  const vehicle = (dp: DriverProfile | null | undefined) =>
    dp ? VEHICLE_TYPES.find(v => v.id === dp.vehicle_type) : undefined;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>Drivers</Text>
      </View>

      <View style={styles.filterRow}>
        {FILTERS.map(f => (
          <TouchableOpacity
            key={f.value}
            style={[styles.filterChip, filter === f.value && styles.filterChipActive]}
            onPress={() => setFilter(f.value)}
          >
            <Text style={[styles.filterLabel, filter === f.value && styles.filterLabelActive]}>{f.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {isPending ? <LoadingSpinner /> : (
        <FlatList
          data={drivers}
          keyExtractor={d => d.id}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.primary} />}
          renderItem={({ item }) => (
            <TouchableOpacity onPress={() => setSelected(item)} activeOpacity={0.9}>
              <Card style={styles.driverCard}>
                <View style={styles.driverRow}>
                  <Avatar uri={item.profile_photo_url ?? item.profile?.avatar_url} name={item.profile?.full_name} size={52} />
                  <View style={styles.driverInfo}>
                    <Text style={styles.driverName}>{item.profile?.full_name ?? 'Driver'}</Text>
                    <Text style={styles.driverDetail}>{item.profile?.phone}</Text>
                    <View style={styles.driverMeta}>
                      <Ionicons name={vehicle(item)?.icon as any ?? 'car'} size={12} color={colors.gray[400]} />
                      <Text style={styles.driverMetaText}>{vehicle(item)?.label} · {item.license_plate ?? 'No plate'}</Text>
                    </View>
                    <View style={styles.driverStats}>
                      <RatingStars rating={item.rating_avg ?? 0} size={12} />
                      <Text style={styles.driverTrips}>{item.total_trips} trips</Text>
                    </View>
                  </View>
                  <Badge label={getStatusLabel(item.verification_status)} variant={getStatusBadgeVariant(item.verification_status)} />
                </View>
              </Card>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="car-outline" size={40} color={colors.gray[500]} />
              <Text style={styles.emptyText}>No drivers in this category</Text>
            </View>
          }
        />
      )}

      {/* Driver Detail Modal */}
      <Modal visible={!!selected} transparent animationType="slide" onRequestClose={() => setSelected(null)}>
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <View style={styles.handle} />
            <ScrollView>
              <View style={styles.sheetHeader}>
                <Avatar uri={selected?.profile_photo_url} name={selected?.profile?.full_name} size={64} />
                <View>
                  <Text style={styles.sheetName}>{selected?.profile?.full_name}</Text>
                  <Text style={styles.sheetPhone}>{selected?.profile?.phone}</Text>
                  <Badge label={getStatusLabel(selected?.verification_status ?? '')} variant={getStatusBadgeVariant(selected?.verification_status ?? '')} />
                </View>
                <TouchableOpacity style={styles.closeBtn} onPress={() => setSelected(null)}>
                  <Ionicons name="close" size={22} color={colors.text} />
                </TouchableOpacity>
              </View>

              <View style={styles.infoGrid}>
                {[
                  { label: 'Vehicle', value: `${vehicle(selected)?.label ?? 'N/A'}` },
                  { label: 'Plate', value: selected?.license_plate ?? 'N/A' },
                  { label: 'Rating', value: `${selected?.rating_avg?.toFixed(1) ?? '0.0'} ⭐` },
                  { label: 'Trips', value: String(selected?.total_trips ?? 0) },
                ].map(info => (
                  <View key={info.label} style={styles.infoItem}>
                    <Text style={styles.infoLabel}>{info.label}</Text>
                    <Text style={styles.infoValue}>{info.value}</Text>
                  </View>
                ))}
              </View>

              {/* Uploaded Documents */}
              <Text style={styles.docsTitle}>Documents</Text>
              <View style={styles.docsRow}>
                {selected?.drivers_license_url && (
                  <View style={styles.doc}>
                    <Image source={{ uri: selected.drivers_license_url }} style={styles.docImage} />
                    <Text style={styles.docLabel}>Driver's License</Text>
                  </View>
                )}
                {selected?.vehicle_registration_url && (
                  <View style={styles.doc}>
                    <Image source={{ uri: selected.vehicle_registration_url }} style={styles.docImage} />
                    <Text style={styles.docLabel}>Registration</Text>
                  </View>
                )}
              </View>

              {/* Bio */}
              {selected?.bio && (
                <View style={styles.bioSection}>
                  <Text style={styles.docsTitle}>Bio</Text>
                  <Text style={styles.bioText}>{selected.bio}</Text>
                </View>
              )}

              {/* Actions */}
              {selected?.verification_status !== 'verified' && (
                <View style={styles.actions}>
                  <Button
                    title="Approve Driver"
                    variant="primary"
                    fullWidth
                    loading={verifyMutation.isPending}
                    onPress={() => showAlert('Approve', `Approve ${selected?.profile?.full_name}?`, [
                      { text: 'Cancel', style: 'cancel' },
                      { text: 'Approve', onPress: () => verifyMutation.mutate({ id: selected!.id, status: 'verified' }) },
                    ])}
                  />
                </View>
              )}

              {selected?.verification_status !== 'rejected' && (
                <View style={styles.rejectSection}>
                  <Text style={styles.docsTitle}>Rejection Reason</Text>
                  <TextInput
                    style={styles.reasonInput}
                    placeholder="Enter reason for rejection..."
                    value={rejectionReason}
                    onChangeText={setRejectionReason}
                    multiline
                    placeholderTextColor={colors.textMuted}
                  />
                  <Button
                    title="Reject Driver"
                    variant="danger"
                    fullWidth
                    loading={verifyMutation.isPending}
                    onPress={() => {
                      if (!rejectionReason.trim()) {
                        showAlert('Required', 'Please enter a rejection reason');
                        return;
                      }
                      showAlert('Reject', `Reject ${selected?.profile?.full_name}?`, [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'Reject', style: 'destructive', onPress: () => verifyMutation.mutate({ id: selected!.id, status: 'rejected', reason: rejectionReason }) },
                      ]);
                    }}
                  />
                </View>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.gray[900] },
  header: { padding: spacing.lg, backgroundColor: colors.gray[900] },
  title: { fontSize: fontSize.xl, fontWeight: '800', color: colors.white },
  filterRow: { flexDirection: 'row', gap: spacing.sm, padding: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.gray[700] },
  filterChip: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.full, borderWidth: 1, borderColor: colors.gray[600] },
  filterChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterLabel: { fontSize: fontSize.sm, fontWeight: '600', color: colors.gray[400] },
  filterLabelActive: { color: colors.white },
  list: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  driverCard: { marginBottom: spacing.md, backgroundColor: colors.gray[800], borderColor: colors.gray[700] },
  driverRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  driverInfo: { flex: 1 },
  driverName: { fontSize: fontSize.base, fontWeight: '700', color: colors.white },
  driverDetail: { fontSize: fontSize.sm, color: colors.gray[400] },
  driverMeta: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 2 },
  driverMetaText: { fontSize: fontSize.xs, color: colors.gray[500] },
  driverStats: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: 4 },
  driverTrips: { fontSize: fontSize.xs, color: colors.gray[500] },
  empty: { alignItems: 'center', paddingVertical: spacing.xxxl, gap: spacing.md },
  emptyText: { fontSize: fontSize.base, color: colors.gray[500] },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.white, borderTopLeftRadius: radius.xxl, borderTopRightRadius: radius.xxl, padding: spacing.lg, maxHeight: '85%' },
  handle: { width: 40, height: 4, backgroundColor: colors.gray[300], borderRadius: 2, alignSelf: 'center', marginBottom: spacing.lg },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.md, marginBottom: spacing.lg },
  sheetName: { fontSize: fontSize.lg, fontWeight: '800', color: colors.text },
  sheetPhone: { fontSize: fontSize.sm, color: colors.textSecondary, marginBottom: spacing.xs },
  closeBtn: { marginLeft: 'auto' },
  infoGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md, marginBottom: spacing.lg },
  infoItem: { width: '47%', backgroundColor: colors.gray[50], borderRadius: radius.md, padding: spacing.md },
  infoLabel: { fontSize: fontSize.xs, color: colors.textMuted, textTransform: 'uppercase', fontWeight: '600', marginBottom: 4 },
  infoValue: { fontSize: fontSize.base, fontWeight: '700', color: colors.text },
  docsTitle: { fontSize: fontSize.base, fontWeight: '700', color: colors.text, marginBottom: spacing.md },
  docsRow: { flexDirection: 'row', gap: spacing.md, marginBottom: spacing.lg },
  doc: { flex: 1, alignItems: 'center' },
  docImage: { width: '100%', height: 100, borderRadius: radius.md, marginBottom: spacing.xs },
  docLabel: { fontSize: fontSize.xs, color: colors.textSecondary },
  bioSection: { marginBottom: spacing.lg },
  bioText: { fontSize: fontSize.base, color: colors.textSecondary, lineHeight: 22 },
  actions: { marginBottom: spacing.md },
  rejectSection: { gap: spacing.sm, marginBottom: spacing.xl },
  reasonInput: { backgroundColor: colors.gray[50], borderRadius: radius.md, padding: spacing.md, fontSize: fontSize.base, color: colors.text, borderWidth: 1, borderColor: colors.border, minHeight: 80, textAlignVertical: 'top' },
});
