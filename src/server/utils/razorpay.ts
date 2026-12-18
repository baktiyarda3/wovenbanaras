import Razorpay from 'razorpay';
import crypto from 'crypto';

const PLACEHOLDER_KEYS = new Set([
  '',
  'rzp_test_mockkeyid',
  'mocksecret',
  'your_key_id',
  'your_key_secret',
  'test_key',
  'test_secret',
]);

function isValidKey(val?: string | null): boolean {
  if (!val) return false;
  const trimmed = val.trim();
  return trimmed.length > 0 && !PLACEHOLDER_KEYS.has(trimmed);
}

export function getRazorpayCredentials(): { keyId: string; keySecret: string } | null {
  const keyId = process.env.RAZORPAY_KEY_ID || process.env.PAYMENT_KEY_ID || '';
  const keySecret = process.env.RAZORPAY_KEY_SECRET || process.env.PAYMENT_KEY_SECRET || '';
  if (!isValidKey(keyId) || !isValidKey(keySecret)) {
    return null;
  }
  return { keyId: keyId.trim(), keySecret: keySecret.trim() };
}

export function isRazorpayConfigured(): boolean {
  return getRazorpayCredentials() !== null;
}

export function getRazorpayClient(): Razorpay | null {
  const creds = getRazorpayCredentials();
  if (!creds) return null;
  return new Razorpay({
    key_id: creds.keyId,
    key_secret: creds.keySecret,
  });
}

export function verifyRazorpaySignature(
  razorpayOrderId: string,
  razorpayPaymentId: string,
  razorpaySignature: string,
  keySecret: string
): boolean {
  if (!razorpayOrderId || !razorpayPaymentId || !razorpaySignature || !keySecret) {
    return false;
  }
  const expected = crypto
    .createHmac('sha256', keySecret)
    .update(`${razorpayOrderId}|${razorpayPaymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(razorpaySignature.trim(), 'utf8');
  if (expectedBuf.length !== providedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, providedBuf);
}

export function getStripeCredentials(): { secretKey: string; publishableKey?: string; webhookSecret?: string } | null {
  const secretKey = process.env.STRIPE_SECRET_KEY || '';
  if (!isValidKey(secretKey) || !secretKey.trim().startsWith('sk_')) {
    return null;
  }
  return {
    secretKey: secretKey.trim(),
    publishableKey: process.env.STRIPE_PUBLISHABLE_KEY?.trim() || undefined,
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET?.trim() || undefined,
  };
}

export function isStripeConfigured(): boolean {
  return getStripeCredentials() !== null;
}

export function getPayPalCredentials(): { clientId: string; clientSecret: string; mode: 'sandbox' | 'live' } | null {
  const clientId = process.env.PAYPAL_CLIENT_ID || '';
  const clientSecret = process.env.PAYPAL_CLIENT_SECRET || '';
  if (!isValidKey(clientId) || !isValidKey(clientSecret)) {
    return null;
  }
  return {
    clientId: clientId.trim(),
    clientSecret: clientSecret.trim(),
    mode: process.env.PAYPAL_MODE === 'live' ? 'live' : 'sandbox',
  };
}

export function isPayPalConfigured(): boolean {
  return getPayPalCredentials() !== null;
}
