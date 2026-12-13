import React, { useState } from 'react'
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native'
import { supabase } from '../lib/supabase'
import { colors, radius, spacing, typography } from '../theme/tokens'

type AuthMode = 'signin' | 'signup' | 'otp'

export function AuthScreen() {
  const [mode, setMode] = useState<AuthMode>('signin')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [otpCode, setOtpCode] = useState('')
  const [otpSent, setOtpSent] = useState(false)
  const [signupNeedsVerify, setSignupNeedsVerify] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  async function handleResendCode() {
    if (!supabase) return
    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail) return

    setError('')
    setNotice('')
    setLoading(true)
    try {
      if (mode === 'signup') {
        const { error: resendErr } = await supabase.auth.resend({
          type: 'signup',
          email: cleanEmail,
        })
        if (resendErr) throw resendErr
      } else {
        const { error: otpErr } = await supabase.auth.signInWithOtp({
          email: cleanEmail,
        })
        if (otpErr) throw otpErr
      }
      setNotice('Sent a fresh verification code to your email.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not resend code.')
    } finally {
      setLoading(false)
    }
  }

  async function handleSubmit() {
    setError('')
    setNotice('')

    if (!supabase) {
      setError('Supabase is not configured. Check mobile/.env.local.')
      return
    }

    const cleanEmail = email.trim().toLowerCase()
    if (!cleanEmail) {
      setError('Please enter your email address.')
      return
    }

    setLoading(true)
    try {
      if (mode === 'signin') {
        if (!password) {
          setError('Please enter your password.')
          return
        }
        const { error: signInErr } = await supabase.auth.signInWithPassword({
          email: cleanEmail,
          password,
        })
        if (signInErr) throw signInErr
      } else if (mode === 'signup') {
        if (!signupNeedsVerify) {
          if (password.length < 6) {
            setError('Password must be at least 6 characters.')
            return
          }
          const { data, error: signUpErr } = await supabase.auth.signUp({
            email: cleanEmail,
            password,
            options: {
              data: { name: name.trim() || undefined },
            },
          })
          if (signUpErr) throw signUpErr
          if (!data.session) {
            setSignupNeedsVerify(true)
            setOtpCode('')
            setNotice('Enter the confirmation code sent to your email.')
          }
        } else {
          if (!otpCode.trim()) {
            setError('Enter the confirmation code from your email.')
            return
          }
          const { error: verifyErr } = await supabase.auth.verifyOtp({
            email: cleanEmail,
            token: otpCode.trim(),
            type: 'signup',
          })
          if (verifyErr) throw verifyErr
        }
      } else if (mode === 'otp') {
        if (!otpSent) {
          const { error: otpErr } = await supabase.auth.signInWithOtp({
            email: cleanEmail,
          })
          if (otpErr) throw otpErr
          setOtpSent(true)
          setOtpCode('')
          setNotice('Enter the sign-in code sent to your email.')
        } else {
          if (!otpCode.trim()) {
            setError('Enter the code from your email.')
            return
          }
          const { error: verifyErr } = await supabase.auth.verifyOtp({
            email: cleanEmail,
            token: otpCode.trim(),
            type: 'email',
          })
          if (verifyErr) throw verifyErr
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to authenticate.')
    } finally {
      setLoading(false)
    }
  }

  function switchMode(nextMode: AuthMode) {
    setMode(nextMode)
    setError('')
    setNotice('')
    setShowPassword(false)
    setOtpSent(false)
    setSignupNeedsVerify(false)
    setOtpCode('')
  }

  const awaitingCode = (mode === 'signup' && signupNeedsVerify) || (mode === 'otp' && otpSent)

  return (
    <KeyboardAvoidingView
      style={styles.root}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <ScrollView contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
        <Text style={styles.eyebrow}>RUNWISE</Text>
        <Text style={styles.title}>
          {mode === 'signup' ? 'Create your account' : 'Sign in to RunWise'}
        </Text>
        <Text style={styles.subtitle}>
          Run your first 5K. Your plan and progress stay synced across devices.
        </Text>

        <View style={styles.modeTabs}>
          {(
            [
              { id: 'signin', label: 'Sign in' },
              { id: 'signup', label: 'Create account' },
              { id: 'otp', label: 'Email code' },
            ] as const
          ).map((item) => {
            const active = mode === item.id
            return (
              <Pressable
                key={item.id}
                style={[styles.modeTab, active && styles.modeTabActive]}
                onPress={() => switchMode(item.id)}
              >
                <Text style={[styles.modeTabText, active && styles.modeTabTextActive]}>
                  {item.label}
                </Text>
              </Pressable>
            )
          })}
        </View>

        <View style={styles.form}>
          {mode === 'signup' && !signupNeedsVerify && (
            <View style={styles.field}>
              <Text style={styles.label}>Name</Text>
              <TextInput
                style={styles.input}
                value={name}
                onChangeText={setName}
                placeholder="Your name"
                placeholderTextColor={colors.textMuted}
                autoCapitalize="words"
              />
            </View>
          )}

          <View style={styles.field}>
            <Text style={styles.label}>Email</Text>
            <TextInput
              style={styles.input}
              value={email}
              onChangeText={setEmail}
              placeholder="you@email.com"
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              keyboardType="email-address"
              autoComplete="email"
              editable={!awaitingCode}
              returnKeyType="next"
              onSubmitEditing={handleSubmit}
            />
          </View>

          {mode !== 'otp' && !signupNeedsVerify && (
            <View style={styles.field}>
              <Text style={styles.label}>Password</Text>
              <View style={styles.passwordRow}>
                <TextInput
                  style={styles.passwordInput}
                  value={password}
                  onChangeText={setPassword}
                  placeholder="At least 6 characters"
                  placeholderTextColor={colors.textMuted}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  returnKeyType="go"
                  onSubmitEditing={handleSubmit}
                />
                <Pressable
                  style={styles.toggleBtn}
                  onPress={() => setShowPassword((prev) => !prev)}
                  accessibilityRole="button"
                  accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                >
                  <Text style={styles.toggleText}>{showPassword ? 'Hide' : 'Show'}</Text>
                </Pressable>
              </View>
            </View>
          )}

          {awaitingCode && (
            <View style={styles.field}>
              <Text style={styles.label}>Verification code</Text>
              <TextInput
                style={styles.input}
                value={otpCode}
                onChangeText={setOtpCode}
                placeholder="Enter code from email"
                placeholderTextColor={colors.textMuted}
                keyboardType="number-pad"
                autoComplete="one-time-code"
                textContentType="oneTimeCode"
                returnKeyType="go"
                onSubmitEditing={handleSubmit}
              />
            </View>
          )}

          {error ? <Text style={styles.error}>{error}</Text> : null}
          {notice ? <Text style={styles.notice}>{notice}</Text> : null}

          <Pressable style={styles.cta} onPress={handleSubmit} disabled={loading}>
            <Text style={styles.ctaText}>
              {loading
                ? 'Please wait…'
                : awaitingCode
                ? 'Verify code'
                : mode === 'signup'
                ? 'Create account'
                : mode === 'otp'
                ? 'Send email code'
                : 'Sign in'}
            </Text>
          </Pressable>

          {awaitingCode && (
            <Pressable style={styles.resendBtn} onPress={handleResendCode} disabled={loading}>
              <Text style={styles.resendText}>Resend code</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  )
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingTop: spacing.xxl, gap: spacing.md },
  eyebrow: { ...typography.caption, color: colors.textMuted, letterSpacing: 1 },
  title: { ...typography.h1, color: colors.textPrimary },
  subtitle: { ...typography.body, color: colors.textMuted },
  modeTabs: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    borderRadius: radius.medium,
    padding: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  modeTab: {
    flex: 1,
    paddingVertical: spacing.sm,
    alignItems: 'center',
    borderRadius: radius.small,
  },
  modeTabActive: { backgroundColor: colors.accent },
  modeTabText: { ...typography.caption, color: colors.textMuted },
  modeTabTextActive: { color: colors.textPrimary, fontWeight: '700' },
  form: { gap: spacing.md, marginTop: spacing.xs },
  field: { gap: spacing.xs },
  label: { ...typography.caption, color: colors.textPrimary },
  input: {
    backgroundColor: colors.surface,
    borderRadius: radius.medium,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    fontSize: 16,
    color: colors.textPrimary,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderRadius: radius.medium,
    borderWidth: 1,
    borderColor: colors.border,
    paddingLeft: spacing.md,
    paddingRight: spacing.xs,
  },
  passwordInput: {
    flex: 1,
    paddingVertical: spacing.md,
    fontSize: 16,
    color: colors.textPrimary,
  },
  toggleBtn: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.sm,
  },
  toggleText: {
    ...typography.caption,
    fontWeight: '600',
    color: colors.textMuted,
  },
  error: { ...typography.caption, color: colors.danger },
  notice: { ...typography.caption, color: colors.success },
  cta: {
    marginTop: spacing.sm,
    backgroundColor: colors.accent,
    borderRadius: radius.large,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  ctaText: { ...typography.body, fontWeight: '700', color: colors.textPrimary },
  resendBtn: { alignItems: 'center', paddingVertical: spacing.xs },
  resendText: { ...typography.caption, color: colors.textMuted, textDecorationLine: 'underline' },
})
