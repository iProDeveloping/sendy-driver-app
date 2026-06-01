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
} from 'react-native';
import { showAlert } from '@/stores/uiStore';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Card } from '@/components/ui/Card';
import { Badge, getStatusBadgeVariant, getStatusLabel } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchAllDeliveries, updateDeliveryStatus } from '@/lib/api/trips';
import { fetchAllErrands, adminUpdateErrand } from '@/lib/api/errands';
import { colors, spacing, fontSize, radius } from '@/constants/theme';
import type { Delivery, DeliveryStatus, Errand } from '@/types';
import { format } from 'date-fns';

export default function AdminTripsScreen() {
  const [tab, setTab] = useState<'deliveries' | 'errands'>('deliveries');
  const [selected, setSelected] = useState<Delivery | Errand | null>(null);
  const queryClient = useQueryClient();

  const { data: deliveries = [], isPending: loadingDeliveries, refetch: refetchDeliveries, isRefetching: refetchingDeliveries } = useQuery({
    queryKey: ['admin-all-deliveries'],
    queryFn: () => fetchAllDeliveries(),
  });

  const { data: errands = [], isPending: loadingErrands, refetch: refetchErrands } = useQuery({
    queryKey: ['admin-all-errands'],
    queryFn: () => fetchAllErrands(),
    enabled: tab === 'errands',
  });

  const updateDeliveryMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: DeliveryStatus }) => updateDeliveryStatus(id, status),
    onSuccess: () => {
      refetchDeliveries();
      setSelected(null);
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    },
    onError: (err: any) => showAlert('Error', err.message),
  });

  const cancelErrandMutation = useMutation({
    mutationFn: (id: string) => adminUpdateErrand(id, { status: 'cancelled' }),
    onSuccess: () => {
      refetchErrands();
      setSelected(null);
    },
  });

  const isDelivery = (item: Delivery | Errand): item is Delivery => 'tracking_code' in item;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>Trips & Errands</Text>
      </View>

      <View style={styles.tabs}>
        {(['deliveries', 'errands'] as const).map(t => (
          <TouchableOpacity key={t} style={[styles.tab, tab === t && styles.tabActive]} onPress={() => setTab(t)}>
            <Text style={[styles.tabLabel, tab === t && styles.tabLabelActive]}>
              {t === 'deliveries' ? `Deliveries (${deliveries.length})` : `Errands (${errands.length})`}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {tab === 'deliveries' && (
        loadingDeliveries ? <LoadingSpinner /> : (
          <FlatList
            data={deliveries}
            keyExtractor={d => d.id}
            contentContainerStyle={styles.list}
            refreshControl={<RefreshControl refreshing={refetchingDeliveries} onRefresh={refetchDeliveries} tintColor={colors.primary} />}
            renderItem={({ item }) => (
              <TouchableOpacity onPress={() => setSelected(item)} activeOpacity={0.9}>
                <Card style={styles.card}>
                  <View style={styles.cardRow}>
                    <Text style={styles.code}>#{item.tracking_code}</Text>
                    <Badge label={getStatusLabel(item.status)} variant={getStatusBadgeVariant(item.status)} />
                  </View>
                  <View style={styles.parties}>
                    <View style={styles.party}>
                      <Ionicons name="car-outline" size={12} color={colors.accent} />
                      <Text style={styles.partyName}>{item.driver?.full_name ?? '—'}</Text>
                    </View>
                    <Ionicons name="arrow-forward" size={12} color={colors.gray[400]} />
                    <View style={styles.party}>
                      <Ionicons name="person-outline" size={12} color={colors.primary} />
                      <Text style={styles.partyName}>{item.user?.full_name ?? '—'}</Text>
                    </View>
                  </View>
                  <View style={styles.cardFooter}>
                    <Text style={styles.price}>${item.agreed_price.toFixed(2)}</Text>
                    <Text style={styles.time}>{format(new Date(item.created_at), 'MMM d, h:mm a')}</Text>
                  </View>
                </Card>
              </TouchableOpacity>
            )}
          />
        )
      )}

      {tab === 'errands' && (
        loadingErrands ? <LoadingSpinner /> : (
          <FlatList
            data={errands}
            keyExtractor={e => e.id}
            contentContainerStyle={styles.list}
            refreshControl={<RefreshControl refreshing={false} onRefresh={refetchErrands} tintColor={colors.primary} />}
            renderItem={({ item }) => (
              <TouchableOpacity onPress={() => setSelected(item)} activeOpacity={0.9}>
                <Card style={styles.card}>
                  <View style={styles.cardRow}>
                    <Text style={styles.errandTitle} numberOfLines={1}>{item.title}</Text>
                    <Badge label={getStatusLabel(item.status)} variant={getStatusBadgeVariant(item.status)} />
                  </View>
                  <Text style={styles.errandAddress} numberOfLines={1}>{item.pickup_address}</Text>
                  <View style={styles.cardFooter}>
                    <Text style={styles.price}>{item.agreed_price ? `$${item.agreed_price.toFixed(2)}` : item.suggested_price ? `~$${item.suggested_price.toFixed(2)}` : 'Open'}</Text>
                    <Text style={styles.time}>{format(new Date(item.created_at), 'MMM d')}</Text>
                  </View>
                </Card>
              </TouchableOpacity>
            )}
          />
        )
      )}

      {/* Detail Modal */}
      <Modal visible={!!selected} transparent animationType="slide" onRequestClose={() => setSelected(null)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalSheet}>
            <View style={styles.modalHandle} />
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>
                {selected && isDelivery(selected) ? `Delivery #${(selected as Delivery).tracking_code}` : (selected as Errand)?.title}
              </Text>
              <TouchableOpacity onPress={() => setSelected(null)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>

            {selected && isDelivery(selected) && (
              <ScrollView>
                <View style={styles.modalSection}>
                  <Text style={styles.modalLabel}>Status</Text>
                  <Badge label={getStatusLabel((selected as Delivery).status)} variant={getStatusBadgeVariant((selected as Delivery).status)} />
                </View>
                <View style={styles.modalSection}>
                  <Text style={styles.modalLabel}>Driver</Text>
                  <Text style={styles.modalValue}>{(selected as Delivery).driver?.full_name ?? '—'}</Text>
                </View>
                <View style={styles.modalSection}>
                  <Text style={styles.modalLabel}>Customer</Text>
                  <Text style={styles.modalValue}>{(selected as Delivery).user?.full_name ?? '—'}</Text>
                </View>
                <View style={styles.modalSection}>
                  <Text style={styles.modalLabel}>Amount</Text>
                  <Text style={styles.modalValue}>${(selected as Delivery).agreed_price.toFixed(2)}</Text>
                </View>
                <Text style={styles.actionTitle}>Update Status</Text>
                <View style={styles.actionGrid}>
                  {(['delivered', 'cancelled', 'failed'] as DeliveryStatus[]).map(s => (
                    <Button
                      key={s}
                      title={getStatusLabel(s)}
                      variant={s === 'delivered' ? 'primary' : s === 'cancelled' ? 'outline' : 'danger'}
                      size="sm"
                      onPress={() => showAlert('Confirm', `Mark as ${getStatusLabel(s)}?`, [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'Confirm', onPress: () => updateDeliveryMutation.mutate({ id: (selected as Delivery).id, status: s }) },
                      ])}
                      loading={updateDeliveryMutation.isPending}
                    />
                  ))}
                </View>
              </ScrollView>
            )}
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
  tabs: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: colors.gray[700] },
  tab: { flex: 1, paddingVertical: spacing.md, alignItems: 'center' },
  tabActive: { borderBottomWidth: 2, borderBottomColor: colors.primary },
  tabLabel: { fontSize: fontSize.sm, fontWeight: '600', color: colors.gray[400] },
  tabLabelActive: { color: colors.primary },
  list: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  card: { marginBottom: spacing.md, backgroundColor: colors.gray[800], borderColor: colors.gray[700] },
  cardRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.sm },
  code: { fontSize: fontSize.sm, fontWeight: '700', color: colors.white, fontFamily: 'monospace' },
  errandTitle: { fontSize: fontSize.sm, fontWeight: '700', color: colors.white, flex: 1, marginRight: spacing.sm },
  errandAddress: { fontSize: fontSize.xs, color: colors.gray[400], marginBottom: spacing.xs },
  parties: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginBottom: spacing.sm },
  party: { flexDirection: 'row', alignItems: 'center', gap: 4, flex: 1 },
  partyName: { fontSize: fontSize.xs, color: colors.gray[300], flex: 1 },
  cardFooter: { flexDirection: 'row', justifyContent: 'space-between' },
  price: { fontSize: fontSize.base, fontWeight: '700', color: colors.success },
  time: { fontSize: fontSize.xs, color: colors.gray[500] },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
  modalSheet: { backgroundColor: colors.white, borderTopLeftRadius: radius.xxl, borderTopRightRadius: radius.xxl, padding: spacing.lg, maxHeight: '70%' },
  modalHandle: { width: 40, height: 4, backgroundColor: colors.gray[300], borderRadius: 2, alignSelf: 'center', marginBottom: spacing.lg },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  modalTitle: { fontSize: fontSize.lg, fontWeight: '800', color: colors.text, flex: 1 },
  modalSection: { marginBottom: spacing.md },
  modalLabel: { fontSize: fontSize.xs, fontWeight: '600', color: colors.textMuted, textTransform: 'uppercase', marginBottom: 4 },
  modalValue: { fontSize: fontSize.base, color: colors.text },
  actionTitle: { fontSize: fontSize.base, fontWeight: '700', color: colors.text, marginTop: spacing.md, marginBottom: spacing.sm },
  actionGrid: { flexDirection: 'row', gap: spacing.sm },
});
