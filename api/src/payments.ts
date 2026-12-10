import type { PaymentFlags, PaymentMethod, PaymentOrder } from './types.ts'

export const DEFAULT_PAYMENT_FLAGS: PaymentFlags = {
  enabled: false,
  freeWorkoutsLimit: 2,
  provider: 'mock',
  amountInr: 149,
}

/**
 * Determines whether the user should see the upgrade/UPI paywall before starting a workout.
 * Always returns false when payments are disabled via feature flag.
 */
export function isWorkoutPaywalled(
  completedWorkoutsCount: number,
  hasActiveEntitlement: boolean,
  flags: PaymentFlags
): boolean {
  if (!flags.enabled) return false
  if (hasActiveEntitlement) return false
  return completedWorkoutsCount >= flags.freeWorkoutsLimit
}

export interface CreateOrderInput {
  userId: string
  method?: PaymentMethod
  amountInr?: number
}

export interface VerifyOrderInput {
  orderId: string
  paymentId: string
  signature?: string
}

export interface PaymentAdapter {
  createOrder(input: CreateOrderInput): Promise<PaymentOrder>
  verifyPayment(input: VerifyOrderInput): Promise<{ verified: boolean; orderId: string }>
}

export class MockUpiAdapter implements PaymentAdapter {
  private readonly amountInr: number

  constructor(amountInr = 149) {
    this.amountInr = amountInr
  }

  async createOrder(input: CreateOrderInput): Promise<PaymentOrder> {
    const amount = input.amountInr ?? this.amountInr
    const orderId = `mock_ord_${Date.now()}`
    const upiIntentUrl = `upi://pay?pa=runwise@upi&pn=RunWise&am=${amount}&cu=INR&tn=RunWise%20Pro%20Monthly&tr=${orderId}`
    return {
      orderId,
      userId: input.userId,
      provider: 'mock',
      method: input.method ?? 'upi',
      amountInr: amount,
      currency: 'INR',
      planTier: 'monthly_pro',
      status: 'created',
      upiIntentUrl,
    }
  }

  async verifyPayment(input: VerifyOrderInput): Promise<{ verified: boolean; orderId: string }> {
    return {
      verified: Boolean(input.orderId && input.paymentId),
      orderId: input.orderId,
    }
  }
}
