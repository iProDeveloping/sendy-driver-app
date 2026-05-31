import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  TextInput,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { Card } from '@/components/ui/Card';
import { Avatar } from '@/components/ui/Avatar';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { fetchAllUsers } from '@/lib/api/admin';
import { colors, spacing, fontSize, radius } from '@/constants/theme';
import type { Profile } from '@/types';
import { format } from 'date-fns';

export default function AdminUsersScreen() {
  const [search, setSearch] = useState('');

  const { data: users = [], isPending, refetch, isRefetching } = useQuery({
    queryKey: ['admin-users'],
    queryFn: fetchAllUsers,
  });

  const filtered = search
    ? users.filter(u =>
        u.full_name?.toLowerCase().includes(search.toLowerCase()) ||
        u.phone?.includes(search)
      )
    : users;

  if (isPending) return <LoadingSpinner fullScreen />;

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}>
        <Text style={styles.title}>Users ({users.length})</Text>
      </View>

      <View style={styles.searchBar}>
        <Ionicons name="search-outline" size={18} color={colors.gray[400]} />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by name or phone..."
          placeholderTextColor={colors.gray[500]}
          value={search}
          onChangeText={setSearch}
        />
        {search ? (
          <TouchableOpacity onPress={() => setSearch('')}>
            <Ionicons name="close-circle" size={18} color={colors.gray[400]} />
          </TouchableOpacity>
        ) : null}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={u => u.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={isRefetching} onRefresh={refetch} tintColor={colors.primary} />}
        renderItem={({ item }) => <UserCard user={item} />}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="people-outline" size={40} color={colors.gray[500]} />
            <Text style={styles.emptyText}>{search ? 'No results' : 'No users yet'}</Text>
          </View>
        }
      />
    </SafeAreaView>
  );
}

function UserCard({ user }: { user: Profile }) {
  return (
    <Card style={styles.userCard}>
      <View style={styles.userRow}>
        <Avatar uri={user.avatar_url} name={user.full_name} size={48} />
        <View style={styles.userInfo}>
          <Text style={styles.userName}>{user.full_name ?? 'Unnamed User'}</Text>
          <Text style={styles.userPhone}>{user.phone ?? 'No phone'}</Text>
          <Text style={styles.userJoined}>Joined {format(new Date(user.created_at), 'MMM d, yyyy')}</Text>
        </View>
        <Ionicons name="chevron-forward" size={16} color={colors.gray[500]} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.gray[900] },
  header: { padding: spacing.lg, backgroundColor: colors.gray[900] },
  title: { fontSize: fontSize.xl, fontWeight: '800', color: colors.white },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    backgroundColor: colors.gray[800],
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    borderRadius: radius.full,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  searchInput: { flex: 1, fontSize: fontSize.base, color: colors.white },
  list: { padding: spacing.lg, paddingBottom: spacing.xxxl },
  userCard: { marginBottom: spacing.sm, backgroundColor: colors.gray[800], borderColor: colors.gray[700] },
  userRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  userInfo: { flex: 1 },
  userName: { fontSize: fontSize.base, fontWeight: '700', color: colors.white },
  userPhone: { fontSize: fontSize.sm, color: colors.gray[400], marginTop: 2 },
  userJoined: { fontSize: fontSize.xs, color: colors.gray[500], marginTop: 2 },
  empty: { alignItems: 'center', paddingVertical: spacing.xxxl, gap: spacing.md },
  emptyText: { fontSize: fontSize.base, color: colors.gray[500] },
});
