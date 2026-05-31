import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useQuery } from '@tanstack/react-query';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { LoadingSpinner } from '@/components/ui/LoadingSpinner';
import { Avatar } from '@/components/ui/Avatar';
import { supabase } from '@/lib/supabase';
import { useMessagesRealtime } from '@/hooks/useRealtime';
import { useAuthStore } from '@/stores/authStore';
import { colors, spacing, fontSize, radius } from '@/constants/theme';
import type { Message } from '@/types';
import { format } from 'date-fns';

export default function ChatScreen() {
  const { deliveryId } = useLocalSearchParams<{ deliveryId: string }>();
  const { profile } = useAuthStore();
  const [text, setText] = useState('');
  const [messages, setMessages] = useState<Message[]>([]);
  const [sending, setSending] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  const { data: delivery } = useQuery({
    queryKey: ['delivery', deliveryId],
    queryFn: async () => {
      const { data } = await supabase
        .from('deliveries')
        .select(`
          driver:profiles!deliveries_driver_id_fkey(id, full_name, avatar_url),
          user:profiles!deliveries_user_id_fkey(id, full_name, avatar_url)
        `)
        .eq('id', deliveryId!)
        .single();
      return data;
    },
    enabled: !!deliveryId,
  });

  useEffect(() => {
    if (!deliveryId) return;
    supabase
      .from('messages')
      .select(`*, sender:profiles!messages_sender_id_fkey(id, full_name, avatar_url)`)
      .eq('delivery_id', deliveryId)
      .order('created_at', { ascending: true })
      .then(({ data }) => {
        if (data) setMessages(data as Message[]);
      });
  }, [deliveryId]);

  useMessagesRealtime(deliveryId, (msg) => {
    setMessages(prev => [...prev, msg]);
    setTimeout(() => flatListRef.current?.scrollToEnd(), 100);
  });

  const sendMessage = async () => {
    if (!text.trim() || sending) return;
    setSending(true);
    const content = text.trim();
    setText('');

    const { error } = await supabase.from('messages').insert({
      delivery_id: deliveryId!,
      sender_id: profile!.id,
      content,
    });

    if (error) {
      setText(content);
    }
    setSending(false);
    setTimeout(() => flatListRef.current?.scrollToEnd(), 100);
  };

  const otherParty = profile?.id === (delivery as any)?.driver?.id
    ? (delivery as any)?.user
    : (delivery as any)?.driver;

  return (
    <SafeAreaView style={styles.safe}>
      <ScreenHeader
        title={otherParty?.full_name ?? 'Chat'}
        showBack
      />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'} keyboardVerticalOffset={80}>
        <FlatList
          ref={flatListRef}
          data={messages}
          keyExtractor={m => m.id}
          contentContainerStyle={styles.messageList}
          onContentSizeChange={() => flatListRef.current?.scrollToEnd()}
          renderItem={({ item, index }) => {
            const isMine = item.sender_id === profile?.id;
            const showAvatar = !isMine && (index === 0 || messages[index - 1].sender_id !== item.sender_id);
            return (
              <View style={[styles.messageRow, isMine && styles.messageRowMine]}>
                {!isMine && (
                  <View style={styles.avatarSpace}>
                    {showAvatar && <Avatar uri={item.sender?.avatar_url} name={item.sender?.full_name} size={28} />}
                  </View>
                )}
                <View style={[styles.bubble, isMine ? styles.bubbleMine : styles.bubbleTheirs]}>
                  <Text style={[styles.bubbleText, isMine && styles.bubbleTextMine]}>{item.content}</Text>
                  <Text style={[styles.bubbleTime, isMine && styles.bubbleTimeMine]}>
                    {format(new Date(item.created_at), 'h:mm a')}
                  </Text>
                </View>
              </View>
            );
          }}
          ListEmptyComponent={
            <View style={styles.emptyChat}>
              <Text style={styles.emptyChatText}>No messages yet. Say hi! 👋</Text>
            </View>
          }
        />

        <View style={styles.inputBar}>
          <TextInput
            style={styles.input}
            placeholder="Type a message..."
            placeholderTextColor={colors.textMuted}
            value={text}
            onChangeText={setText}
            multiline
            maxLength={500}
          />
          <TouchableOpacity
            style={[styles.sendBtn, !text.trim() && styles.sendBtnDisabled]}
            onPress={sendMessage}
            disabled={!text.trim() || sending}
          >
            <Ionicons name="send" size={18} color={text.trim() ? colors.white : colors.gray[400]} />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  messageList: { padding: spacing.md, paddingBottom: spacing.lg },
  messageRow: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: spacing.sm },
  messageRowMine: { flexDirection: 'row-reverse' },
  avatarSpace: { width: 32, marginRight: spacing.xs },
  bubble: { maxWidth: '72%', borderRadius: radius.lg, padding: spacing.sm + 2, paddingHorizontal: spacing.md },
  bubbleMine: { backgroundColor: colors.primary, borderBottomRightRadius: 4 },
  bubbleTheirs: { backgroundColor: colors.white, borderBottomLeftRadius: 4, borderWidth: 1, borderColor: colors.border },
  bubbleText: { fontSize: fontSize.base, color: colors.text, lineHeight: 20 },
  bubbleTextMine: { color: colors.white },
  bubbleTime: { fontSize: 10, color: colors.textMuted, marginTop: 4, textAlign: 'right' },
  bubbleTimeMine: { color: 'rgba(255,255,255,0.7)' },
  emptyChat: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingVertical: spacing.xxxl },
  emptyChatText: { color: colors.textMuted, fontSize: fontSize.base },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    padding: spacing.md,
    backgroundColor: colors.white,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    gap: spacing.sm,
  },
  input: {
    flex: 1,
    backgroundColor: colors.gray[100],
    borderRadius: radius.xl,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    fontSize: fontSize.base,
    color: colors.text,
    maxHeight: 100,
  },
  sendBtn: { width: 44, height: 44, borderRadius: 22, backgroundColor: colors.primary, alignItems: 'center', justifyContent: 'center' },
  sendBtnDisabled: { backgroundColor: colors.gray[200] },
});
