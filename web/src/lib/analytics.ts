const posthogKey = import.meta.env.VITE_POSTHOG_KEY as string | undefined
const posthogHost = (
  (import.meta.env.VITE_POSTHOG_HOST as string | undefined) || 'https://us.i.posthog.com'
).replace(/\/$/, '')

export type WebFunnelEvent =
  | 'web_plan_previewed'
  | 'auth_completed'
  | 'web_plan_saved'
  | 'paywall_viewed'
  | 'upi_payment_succeeded'

export function trackWebEvent(
  event: WebFunnelEvent,
  distinctId: string,
  properties: Record<string, string | number | boolean | undefined> = {}
): void {
  if (!posthogKey || !distinctId) return
  fetch(`${posthogHost}/capture/`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      api_key: posthogKey,
      event,
      distinct_id: distinctId,
      properties: { ...properties, app: 'runwise-web' },
      timestamp: new Date().toISOString(),
    }),
  }).catch(() => {})
}
