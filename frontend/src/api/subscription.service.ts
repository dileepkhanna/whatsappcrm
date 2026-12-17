import { client } from './client';

export const subscriptionAPI = {
  // Get full current user (includes plan JSON field, plan_expire, trial flag, contact count)
  getMe: () => client.get('/api/user/get_me?userOnly=true'),

  // Get all purchasable plans ordered by price
  getAvailablePlans: () => client.get('/api/user/get_available_plans'),

  // Get payment gateway config (web_private row + userData)
  getPaymentDetails: () => client.get('/api/user/get_payment_details'),

  // Activate a free-trial plan (plan must have price === 0 and is_trial === 1)
  startFreeTrial: (planId: number) =>
    client.post('/api/user/start_free_trial', { planId }),

  // Renew / re-activate a free plan (price 0) — not one-time like the trial.
  renewFreePlan: (planId: number) =>
    client.post('/api/user/renew_free_plan', { planId }),

  // Start Stripe checkout — returns { success, session: { url, id, … } }
  createStripeSession: (planId: number) =>
    client.post('/api/user/create_stripe_session', { planId }),

  // Start MercadoPago preference — returns { success, init_point }
  createMercadoPagoPreference: (planId: number) =>
    client.post('/api/user/create_mercadopago_preference', { planId }),

  // Verify/capture a Razorpay payment after the checkout succeeds.
  // Sends the Razorpay payment id + the plan; backend captures and upgrades the plan.
  payWithRazorpay: (data: { rz_payment_id: string; plan: { id: number }; amount?: number }) =>
    client.post('/api/user/pay_with_rz', data),
};
