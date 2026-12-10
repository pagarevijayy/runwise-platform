import React, { useState } from 'react'
import { Modal, Pressable, StyleSheet, Text, View } from 'react-native'
import type { PaymentFlags } from '../../../api/src/types.ts'
import { getPaymentAdapter, openUpiIntentIfAvailable } from '../lib/paymentsClient'
import { colors, radius, spacing, typography } from '../theme/tokens'

interface Props {
  visible: boolean
  userId: string
  flags: PaymentFlags
  onUnlocked: () => void
  onClose: () => void
}

export function PaymentsModal({ visible, userId, flags, onUnlocked, onClose }: Props) {
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  async function handlePayWithUpi() {
    setError('')
    setLoading(true)
    try {
      const adapter = getPaymentAdapter(flags)
      const order = await adapter.createOrder({
        userId,
        method: 'upi',
        amountInr: flags.amountInr,
      })

      if (order.status === 'bypassed') {
        onUnlocked()
        return
      }

      if (order.upiIntentUrl) {
        await openUpiIntentIfAvailable(order.upiIntentUrl)
      }

      const verify = await adapter.verifyPayment({
        orderId: order.orderId,
        paymentId: `upi_txn_${Date.now()}`,
      })

      if (verify.verified) {
        onUnlocked()
      } else {
        setError('Payment could not be verified. Please try again.')
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to start UPI payment.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.backdrop}>
        <View style={styles.sheet}>
          <Text style={styles.eyebrow}>RUNWISE PRO · PLUG & PLAY</Text>
          <Text style={styles.title}>Continue your 5K plan</Text>
          <Text style={styles.subtitle}>
            Unlock all 8 weeks of guided workouts, audio cues, and progress tracking.
          </Text>

          <View style={styles.priceBox}>
            <Text style={styles.price}>₹{flags.amountInr} / month</Text>
            <Text style={styles.upiApps}>UPI enabled · GPay · PhonePe · Paytm · BHIM</Text>
          </View>

          {error ? <Text style={styles.error}>{error}</Text> : null}

          <Pressable style={styles.cta} onPress={handlePayWithUpi} disabled={loading}>
            <Text style={styles.ctaText}>
              {loading ? 'Starting UPI…' : `Pay ₹${flags.amountInr} with UPI`}
            </Text>
          </Pressable>

          <Pressable style={styles.dismiss} onPress={onClose}>
            <Text style={styles.dismissText}>Not now</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  )
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(23, 34, 29, 0.45)',
    justifyContent: 'flex-end',
  },
  sheet: {
    backgroundColor: colors.background,
    borderTopLeftRadius: radius.large,
    borderTopRightRadius: radius.large,
    padding: spacing.lg,
    gap: spacing.md,
  },
  eyebrow: { ...typography.caption, color: colors.textMuted, letterSpacing: 1 },
  title: { ...typography.h2, color: colors.textPrimary },
  subtitle: { ...typography.body, color: colors.textMuted },
  priceBox: {
    backgroundColor: colors.surface,
    borderRadius: radius.medium,
    padding: spacing.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  price: { ...typography.h2, color: colors.textPrimary },
  upiApps: { ...typography.caption, color: colors.success, marginTop: 4 },
  error: { ...typography.caption, color: colors.danger },
  cta: {
    backgroundColor: colors.accent,
    borderRadius: radius.large,
    paddingVertical: spacing.md,
    alignItems: 'center',
  },
  ctaText: { ...typography.body, fontWeight: '700', color: colors.textPrimary },
  dismiss: { alignItems: 'center', paddingVertical: spacing.sm },
  dismissText: { ...typography.caption, color: colors.textMuted },
})
