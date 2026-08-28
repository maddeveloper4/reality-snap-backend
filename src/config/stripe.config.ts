import Stripe from 'stripe';
import { config } from './env.config';
import { logger } from './logger.config';

let stripeInstance: Stripe | null = null;

/**
 * Returns the initialized Stripe SDK instance, or null if credentials are not configured.
 */
export function getStripeClient(): Stripe | null {
  if (stripeInstance) {
    return stripeInstance;
  }

  const secretKey = config.payment.stripe.secretKey;

  if (secretKey && !secretKey.includes('your_stripe')) {
    try {
      stripeInstance = new Stripe(secretKey, {
        apiVersion: '2024-06-20' as any,
      });
      logger.info('[Stripe] Gateway initialized successfully');
      return stripeInstance;
    } catch (err: any) {
      logger.error({ err: err.message }, '[Stripe] Failed to initialize Stripe SDK');
      return null;
    }
  }

  return null;
}

/**
 * Returns true if Stripe live credentials are configured and active.
 */
export function isStripeConfigured(): boolean {
  const secretKey = config.payment.stripe.secretKey;
  return Boolean(secretKey && !secretKey.includes('your_stripe'));
}
