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
import { fetchAllTransactions, updateTransactionStatus, fetchAdminStats } from '@/lib/api/admin';
import { colors, spacing, fontSize, radius } from '@/constants/theme';
import type { Transaction, TransactionStatus } from '@/types';
import { format } from 'date-fns';

const STATUS_FILTERS: { label: string; value: TransactionStatus | 'all' }[] = [
  { label: 'All', value: 'all' },
  { label: 'Pending', value: 'pending' },
  { label: 'Completed', value: 'completed' },
  { label: 'Failed', value: 'failed' },
];

export default function AdminTransactionsScreen() {
  const [statusFilter, setStatusFilter] = useState<TransactionStatus | 'all'>('all');
  const [selected, setSelected] = useState<Transaction | null>(null);
  const queryClient = useQueryClient();

  const { data: stats } = useQuery({
    queryKey: ['admin-stats'],
    queryFn: fetchAdminStats,
  });

  const { data: transactions = [], isPending, refetch, isRefetching } = useQuery({
    queryKey: ['admin-transactions', statusFilter],
    queryFn: () => fetchAllTransactions(statusFilter !== 'all' ? { status: statusFilter } : undefined),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: TransactionStatus }) =>
      updateTransactionStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-transactions'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
      setSelected(null);
    },
    onError: (err: any) => showAlert('Error', err.message),
  });

  const totalRevenue = transactions
    .filter(t => t.status === 'completed')
    .reduce((s, t) => s + t.platform_fee, 0);

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>Transactions</Text>
      </View>

      {/* Revenue Summary */}
      <View style={styles.summaryRow}>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Total Revenue</Text>
          <Text style={styles.summaryValue}>${stats?.revenue_total?.toFixed(2) ?? '0.00'}</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Today</Text>
          <Text style={[styles.summaryValue, { color: colors.success }]}>${stats?.revenue_today?.toFixed(2) ?? '0.00'}</Text>
        </View>
        <View style={styles.summaryCard}>
          <Text style={styles.summaryLabel}>Filtered Fees</Text>
          <Text style={[styles.summaryValue, { color: colors.accent }]}>${totalRevenue.toFixed(2)}</Text>
        </View>
      </View>

      {/* Filters */}
      <View style={styles.filterRow}>
        {STATUS_FILTERS.map(f => (
          <TouchableOpacity
            key={f.value}
            style={[styles.filterChip, statusFilter === f.value && styles.filterChipActive]}
            onPress={() => setStatusFilter(f.value)}
          >
            <Text style={[styles.filterLabel, statusFilter === f.value && styles.filterLabelActive]}>{f.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {isPending ? <LoadingSpinner /> : (
        <FlatList
          data={transactions}
          keyExtractor={t => t.id}
          contentContainerStyle={styles.list}
          refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.primary} />}
          renderItem={({ item }) => (
            <TouchableOpacity onPress={() => setSelected(item)} activeOpacity={0.9}>
              <Card style={styles.txCard}>
                <View style={styles.txRow}>
                  <View style={styles.txIcon}>
                    <Ionicons
                      name={item.type === 'payment' ? 'card' : item.type === 'payout' ? 'wallet' : 'refresh-circle'}
                      size={20}
                      color={item.type === 'payment' ? colors.primary : item.type === 'payout' ? colors.success : colors.warning}
                    />
                  </View>
                  <View style={styles.txInfo}>
                    <Text style={styles.txTitle}>{item.errand?.title ?? 'Transaction'}</Text>
                    <Text style={styles.txParties}>
                      {item.user?.full_name ?? '—'}{item.driver ? ` → ${item.driver.full_name}` : ''}
                    </Text>
                    <Text style={styles.txTime}>{format(new Date(item.created_at), 'MMM d, h:mm a')}</Text>
                  </View>
                  <View style={styles.txRight}>
                    <Text style={styles.txAmount}>${item.amount.toFixed(2)}</Text>
                    <Badge label={getStatusLabel(item.status)} variant={getStatusBadgeVariant(item.status)} />
                  </View>
                </View>
              </Card>
            </TouchableOpacity>
          )}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Ionicons name="card-outline" size={40} color={colors.gray[500]} />
              <Text style={styles.emptyText}>No transactions</Text>
            </View>
          }
        />
      )}

      {/* Transaction Detail Modal */}
      <Modal visible={!!selected} transparent animationType="slide" onRequestClose={() => setSelected(null)}>
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <View style={styles.handle} />
            <View style={styles.sheetHeader}>
              <Text style={styles.sheetTitle}>Transaction Details</Text>
              <TouchableOpacity onPress={() => setSelected(null)}>
                <Ionicons name="close" size={22} color={colors.text} />
              </TouchableOpacity>
            </View>

            {selected && (
              <ScrollView>
                <View style={styles.detailGrid}>
                  {[
                    { label: 'Amount', value: `$${selected.amount.toFixed(2)}` },
                    { label: 'Platform Fee', value: `$${selected.platform_fee.toFixed(2)}` },
                    { label: 'Driver Earnings', value: `$${selected.driver_earnings?.toFixed(2) ?? '0.00'}` },
                    { label: 'Type', value: selected.type.charAt(0).toUpperCase() + selected.type.slice(1) },
                    { label: 'Method', value: selected.payment_method ?? 'Cash' },
                    { label: 'Customer', value: selected.user?.full_name ?? '—' },
                    { label: 'Driver', value: selected.driver?.full_name ?? '—' },
                    { label: 'Date', value: format(new Date(selected.created_at), 'MMM d, yyyy h:mm a') },
                  ].map(info => (
                    <View key={info.label} style={styles.detailItem}>
                      <Text style={styles.detailLabel}>{info.label}</Text>
                      <Text style={styles.detailValue}>{info.value}</Text>
                    </View>
                  ))}
                </View>

                <View style={styles.statusRow}>
                  <Text style={styles.detailLabel}>Current Status</Text>
                  <Badge label={getStatusLabel(selected.status)} variant={getStatusBadgeVariant(selected.status)} />
                </View>

                <Text style={styles.actionTitle}>Update Status</Text>
                <View style={styles.actionGrid}>
                  {(['completed', 'failed', 'refunded'] as TransactionStatus[]).map(s => (
                    <Button
                      key={s}
                      title={getStatusLabel(s)}
                      variant={s === 'completed' ? 'primary' : s === 'refunded' ? 'outline' : 'danger'}
                      size="sm"
                      disabled={selected.status === s}
                      loading={updateMutation.isPending}
                      onPress={() => showAlert('Confirm', `Mark as ${getStatusLabel(s)}?`, [
                        { text: 'Cancel', style: 'cancel' },
                        { text: 'Confirm', onPress: () => updateMutation.mutate({ id: selected.id, status: s }) },
                      ])}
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
  summaryRow: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  summaryCard: { flex: 1, backgroundColor: colors.gray[800], borderRadius: radius.lg, padding: spacing.md },
  summaryLabel: { fontSize: fontSize.xs, color: colors.gray[400], marginBottom: 4 },
  summaryValue: { fontSize: fontSize.lg, fontWeight: '800', color: colors.white },
  filterRow: { flexDirection: 'row', gap: spacing.sm, paddingHorizontal: spacing.lg, paddingBottom: spacing.md, borderBottomWidth: 1, borderBottomColor: colors.gray[700] },
  filterChip: { paddingHorizontal: spacing.md, paddingVertical: spacing.xs, borderRadius: radius.full, borderWidth: 1, borderColor: colors.gray[600] },
  filterChipActive: { backgroundColor: colors.primary, borderColor: colors.primary },
  filterLabel: { fontSize: fontSize.sm, fontWeight: '600', color: colors.gray[400] },
  filterLabelActive: { color: colors.white },
  list: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  txCard: { marginBottom: spacing.sm, backgroundColor: colors.gray[800], borderColor: colors.gray[700] },
  txRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  txIcon: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.gray[700], alignItems: 'center', justifyContent: 'center' },
  txInfo: { flex: 1 },
  txTitle: { fontSize: fontSize.sm, fontWeight: '700', color: colors.white },
  txParties: { fontSize: fontSize.xs, color: colors.gray[400], marginTop: 2 },
  txTime: { fontSize: fontSize.xs, color: colors.gray[500], marginTop: 2 },
  txRight: { alignItems: 'flex-end', gap: spacing.xs },
  txAmount: { fontSize: fontSize.md, fontWeight: '800', color: colors.success },
  empty: { alignItems: 'center', paddingVertical: spacing.xxxl, gap: spacing.md },
  emptyText: { fontSize: fontSize.base, color: colors.gray[500] },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: colors.white, borderTopLeftRadius: radius.xxl, borderTopRightRadius: radius.xxl, padding: spacing.lg, maxHeight: '80%' },
  handle: { width: 40, height: 4, backgroundColor: colors.gray[300], borderRadius: 2, alignSelf: 'center', marginBottom: spacing.lg },
  sheetHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  sheetTitle: { fontSize: fontSize.lg, fontWeight: '800', color: colors.text },
  detailGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm, marginBottom: spacing.lg },
  detailItem: { width: '47%', backgroundColor: colors.gray[50], borderRadius: radius.md, padding: spacing.md },
  detailLabel: { fontSize: fontSize.xs, color: colors.textMuted, textTransform: 'uppercase', fontWeight: '600', marginBottom: 4 },
  detailValue: { fontSize: fontSize.base, fontWeight: '700', color: colors.text },
  statusRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: spacing.lg },
  actionTitle: { fontSize: fontSize.base, fontWeight: '700', color: colors.text, marginBottom: spacing.sm },
  actionGrid: { flexDirection: 'row', gap: spacing.sm, marginBottom: spacing.xl },
});
