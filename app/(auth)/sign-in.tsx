import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { showAlert } from '@/stores/uiStore';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { Input } from '@/components/ui/Input';
import { Button } from '@/components/ui/Button';
import { WelcomeVideo } from '@/components/ui/WelcomeVideo';
import { SocialAuthButtons } from '@/components/ui/SocialAuthButtons';
import { supabase } from '@/lib/supabase';
import { useAuthStore } from '@/stores/authStore';
import { colors, spacing, fontSize, fonts } from '@/constants/theme';

export default function SignInScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const { authError, setAuthError } = useAuthStore();

  // Sign-in itself can succeed while loading the profile fails (missing row,
  // RLS, network). Those surface via authError instead of the call below.
  useEffect(() => {
    if (authError) {
      showAlert('Sign In Problem', authError);
      setAuthError(null);
    }
  }, [authError]);

  const handleSignIn = async () => {
    if (!email.trim() || !password) {
      showAlert('Missing Information', 'Please enter your email and password.');
      return;
    }
    setLoading(true);
    try {
      const { error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });
      if (error) {
        showAlert('Sign In Failed', error.message);
      }
      // On success the auth listener loads the profile and AuthGate redirects;
      // any profile-load failure is reported through the authError effect above.
    } catch (e: any) {
      console.error('[auth] signIn threw:', e);
      showAlert(
        'Sign In Failed',
        e?.message ?? 'Something went wrong. Check your connection and try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email) {
      showAlert('Enter Email', 'Please enter your email address first');
      return;
    }
    const { error } = await supabase.auth.resetPasswordForEmail(email);
    if (error) showAlert('Error', error.message);
    else showAlert('Check your email', 'Password reset link sent!');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
        <TouchableOpacity onPress={() => (router.canGoBack() ? router.back() : router.replace('/(auth)/role-select'))} style={styles.back}>
          <Ionicons name="arrow-back" size={22} color={colors.text} />
        </TouchableOpacity>

        <View style={styles.header}>
          <View style={styles.logoMark}>
            <WelcomeVideo size={120} />
          </View>
          <Text style={styles.title}>Welcome Back</Text>
          <Text style={styles.subtitle}>Sign in to your Sendy account</Text>
        </View>

        <View style={styles.form}>
          <Input
            label="Email"
            placeholder="john@example.com"
            value={email}
            onChangeText={setEmail}
            leftIcon="mail-outline"
            keyboardType="email-address"
            autoCapitalize="none"
          />
          <Input
            label="Password"
            placeholder="Your password"
            value={password}
            onChangeText={setPassword}
            leftIcon="lock-closed-outline"
            secureTextEntry
          />

          <TouchableOpacity onPress={handleForgotPassword} style={styles.forgot}>
            <Text style={styles.forgotText}>Forgot Password?</Text>
          </TouchableOpacity>

          <Button title="Sign In" onPress={handleSignIn} loading={loading} fullWidth style={styles.button} />

          <SocialAuthButtons />

          <View style={styles.signUpRow}>
            <Text style={styles.signUpText}>New to Sendy? </Text>
            <TouchableOpacity onPress={() => router.push('/(auth)/role-select')}>
              <Text style={styles.signUpLink}>Create Account</Text>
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
  form: {},
  forgot: { alignSelf: 'flex-end', marginBottom: spacing.md },
  forgotText: { fontSize: fontSize.sm, color: colors.primary, fontWeight: '600' },
  button: { marginBottom: spacing.lg },
  signUpRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  signUpText: { fontSize: fontSize.base, color: colors.textSecondary },
  signUpLink: { fontSize: fontSize.base, fontWeight: '700', color: colors.primary },
});
