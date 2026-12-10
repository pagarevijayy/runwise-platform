// Supabase Edge Function: Verify Razorpay Payment Signature & Unlock Entitlement
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

async function hmacSha256Hex(secret: string, message: string): Promise<string> {
  const enc = new TextEncoder()
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = await crypto.subtle.sign('HMAC', key, enc.encode(message))
  return Array.from(new Uint8Array(sig)).map((b) => b.toString(16).padStart(2, '0')).join('')
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const { orderId, paymentId, signature } = await req.json()
    if (!orderId || !paymentId || !signature) {
      return new Response(JSON.stringify({ error: 'Missing payment verification fields' }), { status: 400, headers: corsHeaders })
    }

    const secret = Deno.env.get('RAZORPAY_KEY_SECRET')
    if (!secret) {
      return new Response(JSON.stringify({ error: 'Missing RAZORPAY_KEY_SECRET' }), { status: 500, headers: corsHeaders })
    }

    const expected = await hmacSha256Hex(secret, `${orderId}|${paymentId}`)
    if (expected !== signature) {
      return new Response(JSON.stringify({ verified: false, error: 'Invalid signature' }), { status: 400, headers: corsHeaders })
    }

    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    const { data: order } = await admin
      .from('payment_orders')
      .update({ status: 'paid', provider_payment_id: paymentId, updated_at: new Date().toISOString() })
      .eq('id', orderId)
      .select('user_id, plan_tier')
      .single()

    if (order?.user_id) {
      const validUntil = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
      await admin.from('entitlements').upsert({
        user_id: order.user_id,
        plan_tier: order.plan_tier,
        status: 'active',
        valid_until: validUntil,
        updated_at: new Date().toISOString(),
      })
    }

    return new Response(JSON.stringify({ verified: true, orderId }), {
      status: 200,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    })
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: corsHeaders })
  }
})
