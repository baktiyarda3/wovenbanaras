import { Router, Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { prisma } from '../prisma';
import { sendSuccess, sendError } from '../utils/response';
import { authenticateUser, requireAdmin, AuthenticatedRequest } from '../middlewares/auth.middleware';
import {
  getRazorpayCredentials,
  getRazorpayClient,
  isRazorpayConfigured,
  verifyRazorpaySignature,
  getStripeCredentials,
  isStripeConfigured,
  getPayPalCredentials,
  isPayPalConfigured,
} from '../utils/razorpay';

const router = Router();

async function getPayPalAccessToken(): Promise<{ token: string; baseUrl: string }> {
  const creds = getPayPalCredentials();
  if (!creds) {
    const err: any = new Error('PayPal credentials are not configured on the server.');
    err.statusCode = 503;
    err.code = 'PAYMENT_PROVIDER_NOT_CONFIGURED';
    throw err;
  }
  const baseUrl = creds.mode === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';
  const authHeader = 'Basic ' + Buffer.from(`${creds.clientId}:${creds.clientSecret}`).toString('base64');
  const res = await fetch(`${baseUrl}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: authHeader,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });
  if (!res.ok) {
    const txt = await res.text();
    throw new Error(`PayPal authentication failed: ${txt}`);
  }
  const json: any = await res.json();
  return { token: json.access_token, baseUrl };
}

// GET /api/payments/methods - Report real configured status & public keys
router.get('/methods', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const rzpCreds = getRazorpayCredentials();
    const stripeCreds = getStripeCredentials();
    const paypalCreds = getPayPalCredentials();

    const methods = [
      {
        id: 'RAZORPAY',
        name: 'Razorpay / UPI / Netbanking',
        enabled: isRazorpayConfigured(),
        configured: isRazorpayConfigured(),
        keyId: rzpCreds?.keyId || null,
      },
      {
        id: 'STRIPE',
        name: 'Credit / Debit Card (Stripe)',
        enabled: isStripeConfigured(),
        configured: isStripeConfigured(),
        publishableKey: stripeCreds?.publishableKey || null,
      },
      {
        id: 'PAYPAL',
        name: 'PayPal',
        enabled: isPayPalConfigured(),
        configured: isPayPalConfigured(),
        clientId: paypalCreds?.clientId || null,
      },
      {
        id: 'COD',
        name: 'Cash on Delivery',
        enabled: true,
        configured: true,
      },
    ];
    return sendSuccess(res, methods, 'Payment methods retrieved successfully');
  } catch (error) {
    next(error);
  }
});

// POST /api/payments/create-order - Create gateway order/intent strictly from DB Order total
router.post('/create-order', authenticateUser, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { orderId, gateway } = req.body;
    if (!orderId) {
      return sendError(res, 'Order ID is required', 400);
    }

    const order = await (prisma as any).order.findUnique({
      where: { id: orderId },
      include: { payments: true },
    });

    if (!order) {
      return sendError(res, 'Order not found', 404);
    }
    if (order.userId !== req.user!.userId && !req.user!.isAdmin) {
      return sendError(res, 'Unauthorized to initiate payment for this order', 403);
    }
    if (order.paymentStatus === 'PAID') {
      return sendError(res, 'Order is already paid', 400);
    }

    const selectedGateway = String(gateway || order.payments?.[0]?.gateway || 'RAZORPAY').toUpperCase();
    const grandTotalNum = Number(order.grandTotal);

    if (selectedGateway === 'RAZORPAY') {
      const client = getRazorpayClient();
      const creds = getRazorpayCredentials();
      if (!client || !creds) {
        return res.status(503).json({
          success: false,
          code: 'PAYMENT_PROVIDER_NOT_CONFIGURED',
          error: 'Razorpay payment gateway is not configured with live credentials on the server.',
        });
      }

      const rzpOrder: any = await client.orders.create({
        amount: Math.round(grandTotalNum * 100),
        currency: order.currency || 'INR',
        receipt: order.orderNumber,
      });

      const paymentRecord = order.payments?.[0];
      if (paymentRecord) {
        await (prisma as any).payment.update({
          where: { id: paymentRecord.id },
          data: { transactionId: rzpOrder.id, gateway: 'RAZORPAY' },
        });
      }

      return sendSuccess(res, {
        gateway: 'RAZORPAY',
        razorpayOrderId: rzpOrder.id,
        amount: rzpOrder.amount,
        currency: rzpOrder.currency,
        keyId: creds.keyId,
      });
    }

    if (selectedGateway === 'STRIPE') {
      const creds = getStripeCredentials();
      if (!creds) {
        return res.status(503).json({
          success: false,
          code: 'PAYMENT_PROVIDER_NOT_CONFIGURED',
          error: 'Stripe payment gateway is not configured with live credentials on the server.',
        });
      }

      const form = new URLSearchParams();
      form.append('amount', String(Math.round(grandTotalNum * 100)));
      form.append('currency', (order.currency || 'INR').toLowerCase());
      form.append('metadata[orderId]', order.id);
      form.append('metadata[orderNumber]', order.orderNumber);

      const stripeRes = await fetch('https://api.stripe.com/v1/payment_intents', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${creds.secretKey}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: form.toString(),
      });
      const intent: any = await stripeRes.json();
      if (!stripeRes.ok) {
        return sendError(res, intent?.error?.message || 'Failed to create Stripe PaymentIntent', 502);
      }

      const paymentRecord = order.payments?.[0];
      if (paymentRecord) {
        await (prisma as any).payment.update({
          where: { id: paymentRecord.id },
          data: { transactionId: intent.id, gateway: 'STRIPE' },
        });
      }

      return sendSuccess(res, {
        gateway: 'STRIPE',
        paymentIntentId: intent.id,
        clientSecret: intent.client_secret,
        publishableKey: creds.publishableKey || null,
        amount: intent.amount,
        currency: intent.currency,
      });
    }

    if (selectedGateway === 'PAYPAL') {
      const { token, baseUrl } = await getPayPalAccessToken();
      const ppRes = await fetch(`${baseUrl}/v2/checkout/orders`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          intent: 'CAPTURE',
          purchase_units: [
            {
              reference_id: order.orderNumber,
              amount: {
                currency_code: order.currency || 'USD',
                value: grandTotalNum.toFixed(2),
              },
            },
          ],
        }),
      });
      const ppOrder: any = await ppRes.json();
      if (!ppRes.ok) {
        return sendError(res, ppOrder?.message || 'Failed to create PayPal order', 502);
      }

      const paymentRecord = order.payments?.[0];
      if (paymentRecord) {
        await (prisma as any).payment.update({
          where: { id: paymentRecord.id },
          data: { transactionId: ppOrder.id, gateway: 'PAYPAL' },
        });
      }

      return sendSuccess(res, {
        gateway: 'PAYPAL',
        paypalOrderId: ppOrder.id,
        links: ppOrder.links || [],
      });
    }

    return sendError(res, `Unsupported online payment gateway: ${selectedGateway}`, 400);
  } catch (error) {
    next(error);
  }
});

// POST /api/payments/verify - Strictly verify real gateway signature / payment status server-side
router.post('/verify', authenticateUser, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const {
      orderId,
      gateway,
      razorpayOrderId,
      razorpayPaymentId,
      razorpaySignature,
      paymentIntentId,
      paypalOrderId,
    } = req.body;

    if (!orderId) {
      return sendError(res, 'Order ID is required for payment verification', 400);
    }

    const order = await (prisma as any).order.findUnique({
      where: { id: orderId },
      include: { payments: true },
    });

    if (!order) {
      return sendError(res, 'Order not found', 404);
    }
    if (order.userId !== req.user!.userId && !req.user!.isAdmin) {
      return sendError(res, 'Unauthorized to verify payment for this order', 403);
    }

    const payment = order.payments?.[0];
    if (!payment) {
      return sendError(res, 'Payment record not found for order', 404);
    }

    if (order.paymentStatus === 'PAID' && payment.status === 'PAID') {
      return sendSuccess(res, { verified: true, orderId: order.id, paymentId: payment.id }, 'Payment already verified');
    }

    const selectedGateway = String(gateway || payment.gateway || '').toUpperCase();
    const expectedPaise = Math.round(Number(order.grandTotal) * 100);
    let verifiedGatewayRef: string | null = null;
    let rawGatewayResponse: any = null;

    if (selectedGateway === 'RAZORPAY') {
      const creds = getRazorpayCredentials();
      const client = getRazorpayClient();
      if (!creds || !client) {
        return res.status(503).json({
          success: false,
          code: 'PAYMENT_PROVIDER_NOT_CONFIGURED',
          error: 'Razorpay credentials are not configured on the server.',
        });
      }

      const rzpOrderId = razorpayOrderId || payment.transactionId || '';
      if (!rzpOrderId || !razorpayPaymentId || !razorpaySignature) {
        return sendError(res, 'Missing Razorpay payment verification fields (orderId, paymentId, signature)', 400);
      }
      if (payment.transactionId && payment.transactionId !== rzpOrderId) {
        return sendError(res, 'Razorpay order ID does not match stored payment record', 400);
      }

      const sigValid = verifyRazorpaySignature(rzpOrderId, razorpayPaymentId, razorpaySignature, creds.keySecret);
      if (!sigValid) {
        await (prisma as any).$transaction([
          (prisma as any).payment.update({ where: { id: payment.id }, data: { status: 'FAILED' } }),
          (prisma as any).paymentTransaction.create({
            data: {
              paymentId: payment.id,
              type: 'VERIFY',
              status: 'FAILED',
              amount: order.grandTotal,
              gatewayRef: razorpayPaymentId,
              rawResponse: { error: 'Invalid HMAC signature' },
            },
          }),
        ]);
        return sendError(res, 'Razorpay payment signature verification failed', 400);
      }

      // Cross-verify live payment status and amount from Razorpay API
      const rzpPayment: any = await client.payments.fetch(razorpayPaymentId);
      if (
        !rzpPayment ||
        rzpPayment.order_id !== rzpOrderId ||
        !['captured', 'authorized'].includes(String(rzpPayment.status).toLowerCase()) ||
        Number(rzpPayment.amount) < expectedPaise
      ) {
        await (prisma as any).payment.update({
          where: { id: payment.id },
          data: { status: 'FAILED', gatewayResponse: rzpPayment || undefined },
        });
        return sendError(res, 'Razorpay payment is not captured or amount mismatch detected', 400);
      }

      verifiedGatewayRef = razorpayPaymentId;
      rawGatewayResponse = rzpPayment;
    } else if (selectedGateway === 'STRIPE') {
      const creds = getStripeCredentials();
      if (!creds) {
        return res.status(503).json({
          success: false,
          code: 'PAYMENT_PROVIDER_NOT_CONFIGURED',
          error: 'Stripe credentials are not configured on the server.',
        });
      }

      const intentId = paymentIntentId || payment.transactionId;
      if (!intentId) {
        return sendError(res, 'Stripe paymentIntentId is required', 400);
      }

      const stripeRes = await fetch(`https://api.stripe.com/v1/payment_intents/${encodeURIComponent(intentId)}`, {
        headers: { Authorization: `Bearer ${creds.secretKey}` },
      });
      const intent: any = await stripeRes.json();
      if (!stripeRes.ok || intent.status !== 'succeeded' || Number(intent.amount_received || 0) < expectedPaise) {
        await (prisma as any).payment.update({
          where: { id: payment.id },
          data: { status: 'FAILED', gatewayResponse: intent || undefined },
        });
        return sendError(res, 'Stripe PaymentIntent has not succeeded or amount mismatch detected', 400);
      }

      verifiedGatewayRef = intent.id;
      rawGatewayResponse = intent;
    } else if (selectedGateway === 'PAYPAL') {
      if (!isPayPalConfigured()) {
        return res.status(503).json({
          success: false,
          code: 'PAYMENT_PROVIDER_NOT_CONFIGURED',
          error: 'PayPal credentials are not configured on the server.',
        });
      }

      const ppOrderId = paypalOrderId || payment.transactionId;
      if (!ppOrderId) {
        return sendError(res, 'PayPal orderId is required', 400);
      }

      const { token, baseUrl } = await getPayPalAccessToken();
      const capRes = await fetch(`${baseUrl}/v2/checkout/orders/${encodeURIComponent(ppOrderId)}/capture`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
      });
      const capData: any = await capRes.json();
      if (!capRes.ok || capData.status !== 'COMPLETED') {
        await (prisma as any).payment.update({
          where: { id: payment.id },
          data: { status: 'FAILED', gatewayResponse: capData || undefined },
        });
        return sendError(res, 'PayPal payment capture verification failed', 400);
      }

      verifiedGatewayRef = ppOrderId;
      rawGatewayResponse = capData;
    } else {
      return sendError(res, `Payment gateway '${selectedGateway}' cannot be verified via online verification`, 400);
    }

    // Verified: atomically update Payment, PaymentTransaction, and Order
    const [updatedOrder, updatedPayment] = await (prisma as any).$transaction([
      (prisma as any).order.update({
        where: { id: order.id },
        data: {
          paymentStatus: 'PAID',
          status: order.status === 'PENDING' ? 'CONFIRMED' : order.status,
        },
        include: { items: true, shippingAddress: true, payments: true },
      }),
      (prisma as any).payment.update({
        where: { id: payment.id },
        data: {
          status: 'PAID',
          gatewayResponse: rawGatewayResponse,
        },
      }),
      (prisma as any).paymentTransaction.create({
        data: {
          paymentId: payment.id,
          type: 'CAPTURE',
          status: 'PAID',
          amount: order.grandTotal,
          gatewayRef: verifiedGatewayRef,
          rawResponse: rawGatewayResponse,
        },
      }),
    ]);

    return sendSuccess(
      res,
      {
        verified: true,
        orderId: updatedOrder.id,
        paymentId: updatedPayment.id,
        gatewayRef: verifiedGatewayRef,
        order: updatedOrder,
      },
      'Payment verified and confirmed successfully'
    );
  } catch (error) {
    next(error);
  }
});

// POST /api/payments/webhook/stripe - Real Stripe Webhook Signature Verification
router.post('/webhook/stripe', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const creds = getStripeCredentials();
    if (!creds || !creds.webhookSecret) {
      return res.status(503).json({
        success: false,
        code: 'PAYMENT_PROVIDER_NOT_CONFIGURED',
        error: 'Stripe webhook secret is not configured on the server.',
      });
    }

    const sigHeader = String(req.headers['stripe-signature'] || '');
    const parts = Object.fromEntries(sigHeader.split(',').map((p) => p.split('=')));
    const timestamp = parts.t;
    const signature = parts.v1;
    if (!timestamp || !signature) {
      return sendError(res, 'Invalid Stripe-Signature header', 400);
    }

    const payloadString = typeof req.body === 'string' ? req.body : JSON.stringify(req.body);
    const expectedSig = crypto
      .createHmac('sha256', creds.webhookSecret)
      .update(`${timestamp}.${payloadString}`)
      .digest('hex');

    const a = Buffer.from(expectedSig, 'utf8');
    const b = Buffer.from(signature, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      return sendError(res, 'Stripe webhook signature verification failed', 400);
    }

    const event = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const intent = event?.data?.object;
    const orderId = intent?.metadata?.orderId;

    if (event?.type === 'payment_intent.succeeded' && orderId) {
      const payment = await (prisma as any).payment.findFirst({ where: { orderId } });
      if (payment && payment.status !== 'PAID') {
        await (prisma as any).$transaction([
          (prisma as any).payment.update({ where: { id: payment.id }, data: { status: 'PAID', gatewayResponse: intent } }),
          (prisma as any).order.update({ where: { id: orderId }, data: { paymentStatus: 'PAID', status: 'CONFIRMED' } }),
          (prisma as any).paymentTransaction.create({
            data: {
              paymentId: payment.id,
              type: 'CAPTURE',
              status: 'PAID',
              amount: payment.amount,
              gatewayRef: intent.id,
              rawResponse: intent,
            },
          }),
        ]);
      }
    } else if (event?.type === 'payment_intent.payment_failed' && orderId) {
      const payment = await (prisma as any).payment.findFirst({ where: { orderId } });
      if (payment) {
        await (prisma as any).payment.update({ where: { id: payment.id }, data: { status: 'FAILED', gatewayResponse: intent } });
      }
    }

    return sendSuccess(res, { received: true });
  } catch (error) {
    next(error);
  }
});

// GET /api/payments/settings - Payment gateway & checkout display settings
router.get('/settings', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const isAdminReq = req.query.admin === 'true';
    const [gwCfg, gwListCfg, checkoutCfg] = await Promise.all([
      (prisma as any).storeConfig.findUnique({ where: { key: 'payment_gateways' } }),
      (prisma as any).storeConfig.findUnique({ where: { key: 'payment_gateways_list' } }),
      (prisma as any).storeConfig.findUnique({ where: { key: 'payment_checkout' } }),
    ]);

    const gateways = (gwCfg?.value as any) || {
      razorpay: { enabled: isRazorpayConfigured(), keyId: getRazorpayCredentials()?.keyId || '' },
      stripe: { enabled: isStripeConfigured(), publishableKey: getStripeCredentials()?.publishableKey || '' },
      paypal: { enabled: isPayPalConfigured(), clientId: getPayPalCredentials()?.clientId || '' },
      cod: { enabled: true, maxOrderAmount: 100000, charge: 0 },
    };

    const rawList = Array.isArray(gwListCfg?.value) ? (gwListCfg!.value as any[]) : null;
    const sanitizedList = rawList
      ? rawList.map((g) => (isAdminReq ? g : { ...g, secretKey: '', webhookSecret: '' }))
      : null;

    const sanitizedGateways = isAdminReq
      ? gateways
      : {
          razorpay: { enabled: Boolean(gateways.razorpay?.enabled), keyId: gateways.razorpay?.keyId || getRazorpayCredentials()?.keyId || '' },
          stripe: { enabled: Boolean(gateways.stripe?.enabled), publishableKey: gateways.stripe?.publishableKey || getStripeCredentials()?.publishableKey || '' },
          paypal: { enabled: Boolean(gateways.paypal?.enabled), clientId: gateways.paypal?.clientId || getPayPalCredentials()?.clientId || '' },
          cod: gateways.cod || { enabled: true, charge: 0 },
        };

    return sendSuccess(res, {
      gateways: sanitizedGateways,
      gatewaysList: sanitizedList,
      checkout: (checkoutCfg?.value as any) || { defaultMethod: 'RAZORPAY', showTrustBadges: true, retryLimit: 3 },
    });
  } catch (error) {
    next(error);
  }
});

router.put('/settings', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { gateways, gatewaysList, checkout } = req.body || {};
    if (gateways) {
      await (prisma as any).storeConfig.upsert({
        where: { key: 'payment_gateways' },
        update: { value: gateways, category: 'payment' },
        create: { key: 'payment_gateways', category: 'payment', value: gateways },
      });
    }
    if (Array.isArray(gatewaysList)) {
      await (prisma as any).storeConfig.upsert({
        where: { key: 'payment_gateways_list' },
        update: { value: gatewaysList, category: 'payment' },
        create: { key: 'payment_gateways_list', category: 'payment', value: gatewaysList },
      });
    }
    if (checkout) {
      await (prisma as any).storeConfig.upsert({
        where: { key: 'payment_checkout' },
        update: { value: checkout, category: 'payment' },
        create: { key: 'payment_checkout', category: 'payment', value: checkout },
      });
    }
    return sendSuccess(res, { gateways, gatewaysList, checkout }, 'Payment settings updated');
  } catch (error) {
    next(error);
  }
});

// Payment Sessions
router.get('/sessions', requireAdmin, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const sessions = await (prisma as any).paymentSession.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    return sendSuccess(res, sessions);
  } catch (error) {
    next(error);
  }
});

router.get('/', requireAdmin, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const payments = await (prisma as any).payment.findMany({
      include: { order: { select: { id: true, orderNumber: true, userId: true } }, transactions: true },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    return sendSuccess(res, payments);
  } catch (error) {
    next(error);
  }
});

router.post('/sessions', authenticateUser, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { orderId, gateway, amount, currency, status, reason, gatewayOrderId, metadata } = req.body || {};
    const session = await (prisma as any).paymentSession.create({
      data: {
        userId: req.user!.userId,
        orderId: orderId || null,
        gateway: String(gateway || 'RAZORPAY').toUpperCase(),
        amount: Number(amount || 0),
        currency: currency || 'INR',
        status: status || 'CREATED',
        reason: reason || null,
        gatewayOrderId: gatewayOrderId || null,
        metadata: metadata ?? null,
      },
    });
    return sendSuccess(res, session, 'Payment session created', 201);
  } catch (error) {
    next(error);
  }
});

router.put('/sessions/:id', authenticateUser, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const existing = await (prisma as any).paymentSession.findUnique({ where: { id: req.params.id } });
    if (!existing) return sendError(res, 'Payment session not found', 404);
    if (existing.userId !== req.user!.userId && !req.user!.isAdmin) {
      return sendError(res, 'Forbidden', 403);
    }
    const { status, reason, gatewayOrderId, metadata } = req.body || {};
    const updated = await (prisma as any).paymentSession.update({
      where: { id: existing.id },
      data: {
        ...(status !== undefined && { status: String(status).toUpperCase() }),
        ...(reason !== undefined && { reason }),
        ...(gatewayOrderId !== undefined && { gatewayOrderId }),
        ...(metadata !== undefined && { metadata }),
      },
    });
    return sendSuccess(res, updated, 'Payment session updated');
  } catch (error) {
    next(error);
  }
});

// Payment Logs
router.get('/logs', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const logs = await (prisma as any).paymentLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    return sendSuccess(res, logs);
  } catch (error) {
    next(error);
  }
});

router.post('/logs', authenticateUser, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { orderId, gateway, event, status, amount, transactionId, payload } = req.body || {};
    const log = await (prisma as any).paymentLog.create({
      data: {
        userId: req.user!.userId,
        orderId: orderId || null,
        gateway: String(gateway || 'SYSTEM').toUpperCase(),
        event: String(event || 'PAYMENT_EVENT'),
        status: String(status || 'INFO'),
        amount: amount != null ? Number(amount) : null,
        transactionId: transactionId || null,
        payload: payload ?? null,
      },
    });
    return sendSuccess(res, log, 'Payment log recorded', 201);
  } catch (error) {
    next(error);
  }
});

// Refunds
router.get('/refunds', authenticateUser, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const isAdmin = Boolean(req.user?.isAdmin);
    const refunds = await (prisma as any).refundRecord.findMany({
      where: isAdmin ? {} : { userId: req.user!.userId },
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    return sendSuccess(res, refunds);
  } catch (error) {
    next(error);
  }
});

router.post('/refunds', requireAdmin, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { orderId, paymentId, userId, amount, reason, status, method, gatewayRefundId } = req.body || {};
    if (!orderId || amount == null) {
      return sendError(res, 'orderId and amount are required', 400);
    }

    const record = await (prisma as any).$transaction(async (tx) => {
      const created = await tx.refundRecord.create({
        data: {
          orderId,
          paymentId: paymentId || null,
          userId: userId || null,
          amount: Number(amount),
          reason: reason || null,
          status: String(status || 'PROCESSED').toUpperCase(),
          method: method || 'ORIGINAL',
          gatewayRefundId: gatewayRefundId || null,
          processedBy: req.user?.userId || null,
        },
      });

      if (created.status === 'PROCESSED') {
        const order = await tx.order.findUnique({ where: { id: orderId } });
        if (order) {
          const isFullRefund = Number(amount) >= Number(order.grandTotal);
          await tx.order.update({
            where: { id: orderId },
            data: {
              paymentStatus: isFullRefund ? 'REFUNDED' : 'PARTIALLY_REFUNDED',
              ...(isFullRefund ? { status: 'REFUNDED' } : {}),
            },
          });
        }
      }
      return created;
    });

    return sendSuccess(res, record, 'Refund recorded', 201);
  } catch (error) {
    next(error);
  }
});

router.put('/refunds/:id', requireAdmin, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { status } = req.body || {};
    if (!status) {
      return sendError(res, 'status is required', 400);
    }
    const existing = await (prisma as any).refundRecord.findUnique({ where: { id: req.params.id } });
    if (!existing) {
      return sendError(res, 'Refund record not found', 404);
    }
    const nextStatus = String(status).toUpperCase();
    const updated = await (prisma as any).$transaction(async (tx) => {
      const rec = await tx.refundRecord.update({
        where: { id: existing.id },
        data: { status: nextStatus },
      });
      if (nextStatus === 'COMPLETED' || nextStatus === 'PROCESSED') {
        const order = await tx.order.findUnique({ where: { id: existing.orderId } });
        if (order) {
          const isFullRefund = Number(existing.amount) >= Number(order.grandTotal);
          await tx.order.update({
            where: { id: existing.orderId },
            data: {
              paymentStatus: isFullRefund ? 'REFUNDED' : 'PARTIALLY_REFUNDED',
              ...(isFullRefund ? { status: 'REFUNDED' } : {}),
            },
          });
        }
      }
      return rec;
    });
    return sendSuccess(res, updated, 'Refund status updated');
  } catch (error) {
    next(error);
  }
});

export default router;
