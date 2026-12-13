import { DEFAULT_PAYMENT_FLAGS, MockUpiAdapter } from '@api/payments.ts'
import type { PaymentFlags, PaymentOrder } from '@api/types.ts'
import { supabase } from './supabase'

export function getWebEnvPaymentFlags(): PaymentFlags {
  return {
    enabled: import.meta.env.VITE_PAYMENTS_ENABLED === 'true',
    provider: import.meta.env.VITE_PAYMENTS_PROVIDER === 'razorpay' ? 'razorpay' : 'mock',
    freeWorkoutsLimit: Number(
      import.meta.env.VITE_FREE_WORKOUTS_LIMIT ?? DEFAULT_PAYMENT_FLAGS.freeWorkoutsLimit
    ),
    amountInr: Number(import.meta.env.VITE_PRICE_INR ?? DEFAULT_PAYMENT_FLAGS.amountInr),
  }
}

export async function resolveWebPaymentFlags(): Promise<PaymentFlags> {
  const local = getWebEnvPaymentFlags()
  if (!supabase) return local

  try {
    const { data, error } = await supabase
      .from('feature_flags')
      .select('enabled, config')
      .eq('key', 'payments')
      .maybeSingle()

    if (error || !data) return local
    return {
      enabled: Boolean(data.enabled),
      provider: data.config?.provider === 'razorpay' ? 'razorpay' : local.provider,
      freeWorkoutsLimit: Number(data.config?.freeWorkoutsLimit ?? local.freeWorkoutsLimit),
      amountInr: Number(data.config?.amountInr ?? local.amountInr),
    }
  } catch {
    return local
  }
}

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false)
  if ((window as unknown as { Razorpay?: unknown }).Razorpay) return Promise.resolve(true)
  return new Promise((resolve) => {
    const script = document.createElement('script')
    script.src = 'https://checkout.razorpay.com/v1/checkout.js'
    script.onload = () => resolve(true)
    script.onerror = () => resolve(false)
    document.body.appendChild(script)
  })
}

export async function runWebUpiCheckout(options: {
  userId: string
  email?: string
  name?: string
  flags: PaymentFlags
}): Promise<{ unlocked: boolean; message?: string }> {
  const { userId, email, name, flags } = options

  if (!flags.enabled) {
    return { unlocked: true }
  }

  if (flags.provider === 'razorpay' && supabase) {
    const { data: orderData, error: orderErr } = await supabase.functions.invoke(
      'payments-create-order',
      { body: { method: 'upi' } }
    )
    if (orderErr) throw new Error(orderErr.message || 'Failed to create payment order.')

    const order = orderData as PaymentOrder
    if (order.status === 'bypassed') return { unlocked: true }

    const loaded = await loadRazorpayScript()
    if (!loaded || !order.razorpayKeyId) {
      throw new Error('Could not load Razorpay checkout.')
    }

    return new Promise((resolve, reject) => {
      const RazorpayCtor = (
        window as unknown as {
          Razorpay: new (cfg: Record<string, unknown>) => { open: () => void }
        }
      ).Razorpay

      const rz = new RazorpayCtor({
        key: order.razorpayKeyId,
        amount: order.amountInr * 100,
        currency: 'INR',
        name: 'RunWise',
        description: 'RunWise Pro Monthly Plan',
        order_id: order.orderId,
        prefill: { name: name ?? '', email: email ?? '' },
        theme: { color: '#17221D' },
        handler: async (response: {
          razorpay_order_id: string
          razorpay_payment_id: string
          razorpay_signature: string
        }) => {
          try {
            const { data: verifyData, error: verifyErr } = await supabase!.functions.invoke(
              'payments-verify',
              {
                body: {
                  orderId: response.razorpay_order_id,
                  paymentId: response.razorpay_payment_id,
                  signature: response.razorpay_signature,
                },
              }
            )
            if (verifyErr || !verifyData?.verified) {
              reject(new Error('Payment verification failed.'))
              return
            }
            resolve({ unlocked: true })
          } catch (err) {
            reject(err)
          }
        },
        modal: {
          ondismiss: () => resolve({ unlocked: false, message: 'Checkout closed.' }),
        },
      })

      rz.open()
    })
  }

  // Mock UPI test adapter
  const mock = new MockUpiAdapter(flags.amountInr)
  const order = await mock.createOrder({ userId, method: 'upi', amountInr: flags.amountInr })
  const verify = await mock.verifyPayment({
    orderId: order.orderId,
    paymentId: `mock_web_${Date.now()}`,
  })
  return { unlocked: verify.verified }
}
