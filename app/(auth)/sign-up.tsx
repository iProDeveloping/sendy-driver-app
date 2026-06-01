import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { showAlert } from '@/stores/uiStore';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter, useLocalSearchParams } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { WelcomeVideo } from '@/components/ui/WelcomeVideo';
import { SocialAuthButtons } from '@/components/ui/SocialAuthButtons';
import { supabase } from '@/lib/supabase';
import { notify } from '@/lib/api/notifications';
import { colors, spacing, fontSize, fonts } from '@/constants/theme';

export default function SignUpScreen() {
  const router = useRouter();
  const { role = 'user' } = useLocalSearchParams<{ role: 'user' | 'driver' }>();

  const [form, setForm] = useState({ fullName: '', email: '', phone: '', password: '', confirm: '' });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);

  const validate = () => {
    const e: Record<string, string> = {};
    if (!form.fullName.trim()) e.fullName = 'Name is required';
    if (!form.email.includes('@')) e.email = 'Valid email required';
    if (form.phone.length < 10) e.phone = 'Valid phone required';
    if (form.password.length < 8) e.password = 'Min 8 characters';
    if (form.password !== form.confirm) e.confirm = 'Passwords do not match';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const handleSignUp = async () => {
    if (!validate()) return;
    setLoading(true);

    try {
      const { data, error } = await supabase.auth.signUp({
        email: form.email,
        password: form.password,
        options: {
          data: {
            full_name: form.fullName,
            phone: form.phone,
            role,
          },
        },
      });

      if (error) throw error;

      if (data.user) {
        // Welcome notification (in-app + the user's chosen channels).
        notify({
          userId: data.user.id,
          category: 'account',
          type: 'welcome',
          title: `Welcome to Sendy${form.fullName ? ', ' + form.fullName.split(' ')[0] : ''}! 👋`,
          body: isDriver
            ? 'Complete your driver profile to start earning.'
            : 'Post your first errand and get it delivered fast.',
          force: ['in_app'],
        });

        if (role === 'driver') {
          router.replace('/(auth)/driver-docs');
        } else {
          router.replace('/(user)/home');
        }
      }
    } catch (err: any) {
      showAlert('Sign Up Failed', err.message);
    } finally {
      setLoading(false);
    }
  };

  const isDriver = role === 'driver';

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <TouchableOpacity onPress={() => (router.canGoBack() ? router.back() : router.replace('/(auth)/role-select'))} style={styles.back}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>

        <View style={styles.header}>
          <View style={styles.logoMark}>
            <WelcomeVideo size={96} />
          </View>
          <Text style={styles.title}>Create Account</Text>
          <Text style={styles.subtitle}>
            {isDriver ? 'Join as a driver & start earning' : 'Get errands done, fast'}
          </Text>
        </View>

        <View style={styles.form}>
          <Input
            label="Full Name"
            placeholder="John Smith"
            value={form.fullName}
            onChangeText={(v) => setForm(f => ({ ...f, fullName: v }))}
            error={errors.fullName}
            leftIcon="person-outline"
            autoCapitalize="words"
          />
          <Input
            label="Email"
            placeholder="john@example.com"
            value={form.email}
            onChangeText={(v) => setForm(f => ({ ...f, email: v }))}
            error={errors.email}
            leftIcon="mail-outline"
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <Input
            label="Phone Number"
            placeholder="+1 (555) 000-0000"
            value={form.phone}
            onChangeText={(v) => setForm(f => ({ ...f, phone: v }))}
            error={errors.phone}
            leftIcon="call-outline"
            keyboardType="phone-pad"
          />
          <Input
            label="Password"
            placeholder="Min. 8 characters"
            value={form.password}
            onChangeText={(v) => setForm(f => ({ ...f, password: v }))}
            error={errors.password}
            leftIcon="lock-closed-outline"
            secureTextEntry
          />
          <Input
            label="Confirm Password"
            placeholder="Re-enter password"
            value={form.confirm}
            onChangeText={(v) => setForm(f => ({ ...f, confirm: v }))}
            error={errors.confirm}
            leftIcon="lock-closed-outline"
            secureTextEntry
          />

          <Button
            title="Create Account"
            onPress={handleSignUp}
            loading={loading}
            fullWidth
            style={styles.button}
            variant={isDriver ? 'secondary' : 'primary'}
          />

          {!isDriver && <SocialAuthButtons />}

          <View style={styles.signInRow}>
            <Text style={styles.signInText}>Already have an account? </Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/sign-in')}>
              <Text style={[styles.signInLink, { color: isDriver ? colors.accent : colors.primary }]}>
                Sign In
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.sage },
  container: { padding: spacing.xl, paddingBottom: spacing.xxxl },
  back: { marginBottom: spacing.lg, alignSelf: 'flex-start' },
  header: { alignItems: 'center', marginBottom: spacing.xl },
  logoMark: { marginBottom: spacing.md },
  title: { fontSize: fontSize.xxxl, fontFamily: fonts.displayBold, color: colors.ink, marginBottom: spacing.xs },
  subtitle: { fontSize: fontSize.base, fontFamily: fonts.body, color: colors.textSecondary },
  form: { gap: spacing.xs },
  button: { marginTop: spacing.md },
  signInRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center', marginTop: spacing.lg },
  signInText: { fontSize: fontSize.base, color: colors.textSecondary },
  signInLink: { fontSize: fontSize.base, fontWeight: '700' },
});
