# API Routes

## /plans
- GET - fetch active plan

## /workouts/{id}
- GET - fetch workout details
- POST - start workout

## /progress
- POST - record completed workout

## /payments (feature-flagged: PAYMENTS_ENABLED)
- GET - fetch payment config & user entitlement
- POST - create UPI-enabled payment order (Razorpay / Mock)
- POST - verify payment signature and unlock entitlement
