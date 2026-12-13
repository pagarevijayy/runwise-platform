const posthogKey = process.env.EXPO_PUBLIC_POSTHOG_KEY
const posthogHost = (process.env.EXPO_PUBLIC_POSTHOG_HOST || 'https://us.i.posthog.com').replace(
  /\/$/,
  ''
)

export type FunnelEvent =
  | 'auth_completed'
  | 'onboarding_completed'
  | 'workout_started'
  | 'workout_completed'
  | 'paywall_viewed'
  | 'upi_payment_succeeded'

/**
 * Lightweight PostHog HTTP capture for Expo Go and standalone builds.
 * Fire-and-forget; never blocks UI or throws when offline.
 */
export function trackEvent(
  event: FunnelEvent,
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
      properties: {
        ...properties,
        app: 'runwise-mobile',
      },
      timestamp: new Date().toISOString(),
    }),
  }).catch(() => {})
}
