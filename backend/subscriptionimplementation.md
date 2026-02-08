# Subscription Implementation with Lemon Squeezy

## Overview

This document outlines the subscription system implementation using Lemon Squeezy as the payment provider for global payments.

## Pricing Plans

| Plan | Monthly | Annual | Savings |
|------|---------|--------|---------|
| Free | $0 | $0 | - |
| Pro | $5/month | $50/year | $10/year (17%) |
| Premium | $10/month | $96/year | $24/year (20%) |

## Lemon Squeezy Integration

### Environment Variables

```env
LEMONSQUEEZY_API_KEY=your_api_key
LEMONSQUEEZY_STORE_ID=your_store_id
LEMONSQUEEZY_WEBHOOK_SECRET=your_webhook_secret

# Product Variant IDs (from Lemon Squeezy dashboard)
LEMONSQUEEZY_PRO_MONTHLY_VARIANT_ID=variant_id
LEMONSQUEEZY_PRO_ANNUAL_VARIANT_ID=variant_id
LEMONSQUEEZY_PREMIUM_MONTHLY_VARIANT_ID=variant_id
LEMONSQUEEZY_PREMIUM_ANNUAL_VARIANT_ID=variant_id
```

### API Endpoints

#### POST /subscriptions/checkout
Creates a checkout session for subscription purchase.

Request:
```json
{
  "userId": "uuid",
  "planType": "pro" | "premium",
  "billingCycle": "monthly" | "yearly"
}
```

Response:
```json
{
  "success": true,
  "checkoutUrl": "https://checkout.lemonsqueezy.com/..."
}
```

#### POST /subscriptions/webhook
Handles Lemon Squeezy webhook events.

Events to handle:
- `subscription_created` - New subscription activated
- `subscription_updated` - Plan changed or renewed
- `subscription_cancelled` - User cancelled
- `subscription_expired` - Subscription ended
- `subscription_payment_success` - Payment received
- `subscription_payment_failed` - Payment failed

#### GET /subscriptions/status/:userId
Returns current subscription status for a user.

Response:
```json
{
  "success": true,
  "subscription": {
    "planType": "pro",
    "status": "active",
    "billingCycle": "monthly",
    "currentPeriodEnd": "2026-02-10T00:00:00Z",
    "cancelAtPeriodEnd": false
  }
}
```

#### POST /subscriptions/cancel
Cancels user's subscription at period end.

#### POST /subscriptions/portal
Returns Lemon Squeezy customer portal URL for managing subscription.

### Webhook Flow

```
Lemon Squeezy → POST /subscriptions/webhook
                      ↓
              Verify webhook signature
                      ↓
              Parse event type
                      ↓
              Update database:
              - subscriptions table
              - users.plan_type
              - users.plan_expires_at
```

### Database Updates on Webhook Events

#### subscription_created
```sql
INSERT INTO subscriptions (user_id, plan_type, status, price, billing_cycle, started_at, expires_at, transaction_id)
VALUES ($1, $2, 'active', $3, $4, NOW(), $5, $6);

UPDATE users SET plan_type = $2, plan_expires_at = $5 WHERE id = $1;
```

#### subscription_cancelled
```sql
UPDATE subscriptions SET status = 'cancelled', cancelled_at = NOW() WHERE user_id = $1 AND status = 'active';
```

#### subscription_expired
```sql
UPDATE subscriptions SET status = 'expired' WHERE user_id = $1 AND status = 'active';
UPDATE users SET plan_type = 'free', plan_expires_at = NULL WHERE id = $1;
```

## Frontend Integration

### Checkout Flow
1. User clicks "Subscribe" on pricing page
2. Frontend calls POST /subscriptions/checkout
3. Redirect user to Lemon Squeezy checkout URL
4. After payment, Lemon Squeezy redirects to success/cancel URL
5. Webhook updates database in background

### Customer Portal
- Users can manage billing via Lemon Squeezy customer portal
- Access via POST /subscriptions/portal endpoint

## Security Considerations

- Always verify webhook signatures
- Use HTTPS for all API calls
- Store API keys in environment variables
- Validate user ownership before subscription operations
