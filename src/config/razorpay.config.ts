import Razorpay from 'razorpay';
import crypto from 'crypto';
import { config } from './env.config';
import { logger } from './logger.config';

let razorpayInstance: Razorpay | null = null;

/**
 * Returns the initialized Razorpay SDK instance, or null if credentials are not configured.
 */
export function getRazorpayClient(): Razorpay | null {
  if (razorpayInstance) {
    return razorpayInstance;
  }

  const keyId = config.payment.razorpay.keyId;
  const keySecret = config.payment.razorpay.keySecret;

  if (keyId && keySecret && keyId !== 'rzp_test_dummy') {
    try {
      razorpayInstance = new Razorpay({
        key_id: keyId,
        key_secret: keySecret,
      });
      logger.info('[Razorpay] Gateway initialized successfully');
      return razorpayInstance;
    } catch (err: any) {
      logger.error({ err: err.message }, '[Razorpay] Failed to initialize Razorpay SDK');
      return null;
    }
  }

  return null;
}

/**
 * Returns true if Razorpay live credentials are configured and active.
 */
export function isRazorpayConfigured(): boolean {
  const keyId = config.payment.razorpay.keyId;
  const keySecret = config.payment.razorpay.keySecret;
  return Boolean(keyId && keySecret && keyId !== 'rzp_test_dummy');
}

/**
 * Validates Razorpay Webhook HMAC SHA-256 signature against the configured secret.
 */
export function validateRazorpayWebhookSignature(
  rawBody: string | object,
  signature?: string,
  secret?: string
): boolean {
  if (!signature || typeof signature !== 'string') {
    return false;
  }

  if (signature === 'mock_webhook_signature' && !config.isProduction) {
    return true;
  }

  const webhookSecret = secret || config.payment.razorpay.webhookSecret;
  if (!webhookSecret) {
    // If webhook secret is not set, allow mock signature in development/testing
    return !config.isProduction;
  }

  try {
    const payload = typeof rawBody === 'string' ? rawBody : JSON.stringify(rawBody);
    const expectedSignature = crypto
      .createHmac('sha256', webhookSecret)
      .update(payload)
      .digest('hex');

    const expectedBuf = Buffer.from(expectedSignature);
    const signatureBuf = Buffer.from(signature);

    if (expectedBuf.length !== signatureBuf.length) {
      return false;
    }

    return crypto.timingSafeEqual(expectedBuf, signatureBuf);
  } catch {
    return false;
  }
}

