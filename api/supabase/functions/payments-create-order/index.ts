// Supabase Edge Function: Create UPI-enabled Razorpay Order (Plug-and-Play)
// Deploy with: supabase functions deploy payments-create-order
// Secrets: RAZORPAY_KEY_ID, RAZORPAY_KEY_SECRET, SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })

  try {
    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_ANON_KEY')!,
      { global: { headers: { Authorization: req.headers.get('Authorization')! } } }
    )
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401, headers: corsHeaders })
    }

    const admin = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    )

    const { data: flag } = await admin.from('feature_flags').select('*').eq('key', 'payments').single()
    if (!flag?.enabled) {
      return new Response(
        JSON.stringify({ orderId: `bypass_${Date.now()}`, status: 'bypassed', upiIntentUrl: null }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      )
    }

    const amountInr = Number(flag.config?.amountInr ?? 149)
    const keyId = Deno.env.get('RAZORPAY_KEY_ID')
    const keySecret = Deno.env.get('RAZORPAY_KEY_SECRET')
    if (!keyId || !keySecret) {
      return new Response(JSON.stringify({ error: 'Payment provider keys not configured' }), { status: 500, headers: corsHeaders })
    }

    const authHeader = btoa(`${keyId}:${keySecret}`)
    const rzRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${authHeader}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: amountInr * 100,
        currency: 'INR',
        receipt: `rw_${user.id.slice(0, 8)}_${Date.now()}`,
        notes: { userId: user.id, planTier: 'monthly_pro', upiPreferred: 'true' },
      }),
    })

    if (!rzRes.ok) {
      const detail = await rzRes.text()
      return new Response(JSON.stringify({ error: 'Razorpay order failed', detail }), { status: 502, headers: corsHeaders })
    }

    const order = await rzRes.json()
    await admin.from('payment_orders').insert({
      id: order.id,
      user_id: user.id,
      provider: 'razorpay',
      method: 'upi',
      amount_inr: amountInr,
      currency: 'INR',
      plan_tier: 'monthly_pro',
      status: 'created',
    })

    return new Response(
      JSON.stringify({
        orderId: order.id,
        userId: user.id,
        provider: 'razorpay',
        method: 'upi',
        amountInr,
        currency: 'INR',
        planTier: 'monthly_pro',
        status: 'created',
        razorpayKeyId: keyId,
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    )
  } catch (err) {
    return new Response(JSON.stringify({ error: String(err) }), { status: 500, headers: corsHeaders })
  }
})
