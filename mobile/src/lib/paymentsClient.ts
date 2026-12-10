import { Linking } from 'react-native'
import {
  DEFAULT_PAYMENT_FLAGS,
  MockUpiAdapter,
  type PaymentAdapter,
} from '../../../api/src/payments.ts'
import type { PaymentFlags, PaymentOrder } from '../../../api/src/types.ts'
import { supabase } from './supabase'

export function getEnvPaymentFlags(): PaymentFlags {
  return {
    enabled: process.env.EXPO_PUBLIC_PAYMENTS_ENABLED === 'true',
    provider: process.env.EXPO_PUBLIC_PAYMENTS_PROVIDER === 'razorpay' ? 'razorpay' : 'mock',
    freeWorkoutsLimit: Number(process.env.EXPO_PUBLIC_FREE_WORKOUTS_LIMIT ?? DEFAULT_PAYMENT_FLAGS.freeWorkoutsLimit),
    amountInr: Number(process.env.EXPO_PUBLIC_PRICE_INR ?? DEFAULT_PAYMENT_FLAGS.amountInr),
  }
}

/**
 * Fetches remote feature_flags override from Supabase if configured,
 * falling back cleanly to local env flags.
 */
export async function resolvePaymentFlags(): Promise<PaymentFlags> {
  const localFlags = getEnvPaymentFlags()
  if (!supabase) return localFlags

  try {
    const { data, error } = await supabase
      .from('feature_flags')
      .select('enabled, config')
      .eq('key', 'payments')
      .maybeSingle()

    if (error || !data) return localFlags
    return {
      enabled: Boolean(data.enabled),
      provider: data.config?.provider === 'razorpay' ? 'razorpay' : localFlags.provider,
      freeWorkoutsLimit: Number(data.config?.freeWorkoutsLimit ?? localFlags.freeWorkoutsLimit),
      amountInr: Number(data.config?.amountInr ?? localFlags.amountInr),
    }
  } catch {
    return localFlags
  }
}

class RazorpayEdgeAdapter implements PaymentAdapter {
  async createOrder(): Promise<PaymentOrder> {
    if (!supabase) throw new Error('Supabase must be configured for live Razorpay orders.')
    const { data, error } = await supabase.functions.invoke('payments-create-order', {
      body: { method: 'upi' },
    })
    if (error) throw error
    return data as PaymentOrder
  }

  async verifyPayment(input: {
    orderId: string
    paymentId: string
    signature?: string
  }): Promise<{ verified: boolean; orderId: string }> {
    if (!supabase) throw new Error('Supabase must be configured for live Razorpay verification.')
    const { data, error } = await supabase.functions.invoke('payments-verify', {
      body: input,
    })
    if (error) throw error
    return data as { verified: boolean; orderId: string }
  }
}

export function getPaymentAdapter(flags: PaymentFlags): PaymentAdapter {
  if (flags.provider === 'razorpay' && supabase) {
    return new RazorpayEdgeAdapter()
  }
  return new MockUpiAdapter(flags.amountInr)
}

export async function openUpiIntentIfAvailable(upiIntentUrl: string | null): Promise<boolean> {
  if (!upiIntentUrl) return false
  try {
    const supported = await Linking.canOpenURL(upiIntentUrl)
    if (supported) {
      await Linking.openURL(upiIntentUrl)
      return true
    }
  } catch {
    // Ignore when no UPI app is installed (e.g., simulator/web)
  }
  return false
}
