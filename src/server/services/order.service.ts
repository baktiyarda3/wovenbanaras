import { prisma } from '../prisma';
import {
  getRazorpayClient,
  getRazorpayCredentials,
  getStripeCredentials,
  getPayPalCredentials,
} from '../utils/razorpay';

export interface OrderItemRequest {
  productId: string;
  variantId?: string;
  sku?: string;
  selectedColor?: string;
  quantity: number;
}

export interface ShippingAddressInput {
  fullName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  state: string;
  postalCode: string;
  country?: string;
  tag?: string;
}

export interface CreateOrderInput {
  addressId?: string;
  shippingAddress?: ShippingAddressInput;
  items?: OrderItemRequest[];
  couponCode?: string;
  giftCardCode?: string;
  giftCardId?: string;
  shippingMethodId?: string;
  shippingMethodName?: string;
  idempotencyKey?: string;
  notes?: string;
  paymentGateway: 'STRIPE' | 'RAZORPAY' | 'PAYPAL' | 'COD' | 'WALLET';
}

export class OrderService {
  static async getCart(userId: string) {
    let cart = await prisma.cart.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            product: { include: { images: true } },
            variant: true,
          },
        },
      },
    });

    if (!cart) {
      cart = await prisma.cart.create({
        data: { userId },
        include: {
          items: {
            include: {
              product: { include: { images: true } },
              variant: true,
            },
          },
        },
      });
    }

    return cart;
  }

  static async addToCart(userId: string, data: { productId: string; variantId: string; quantity: number }) {
    const cart = await this.getCart(userId);

    const existingItem = await prisma.cartItem.findFirst({
      where: { cartId: cart.id, productId: data.productId, variantId: data.variantId },
    });

    if (existingItem) {
      return prisma.cartItem.update({
        where: { id: existingItem.id },
        data: { quantity: existingItem.quantity + data.quantity },
      });
    }

    return prisma.cartItem.create({
      data: {
        cartId: cart.id,
        productId: data.productId,
        variantId: data.variantId,
        quantity: data.quantity,
      },
    });
  }

  static async createOrder(userId: string, data: CreateOrderInput) {
    // 1. Pre-check payment provider configuration BEFORE starting transaction or touching stock
    if (data.paymentGateway === 'RAZORPAY' && (!getRazorpayClient() || !getRazorpayCredentials())) {
      throw {
        statusCode: 503,
        code: 'PAYMENT_PROVIDER_NOT_CONFIGURED',
        message: 'Razorpay payment gateway is not configured with live credentials on the server.',
      };
    }
    if (data.paymentGateway === 'STRIPE' && !getStripeCredentials()) {
      throw {
        statusCode: 503,
        code: 'PAYMENT_PROVIDER_NOT_CONFIGURED',
        message: 'Stripe payment gateway is not configured with live credentials on the server.',
      };
    }
    if (data.paymentGateway === 'PAYPAL' && !getPayPalCredentials()) {
      throw {
        statusCode: 503,
        code: 'PAYMENT_PROVIDER_NOT_CONFIGURED',
        message: 'PayPal payment gateway is not configured with live credentials on the server.',
      };
    }

    return prisma.$transaction(async (tx) => {
      // 2. Idempotency check to prevent duplicate orders on repeated submissions
      if (data.idempotencyKey) {
        const existingOrder = await tx.order.findUnique({
          where: { idempotencyKey: data.idempotencyKey },
          include: { items: true, shippingAddress: true, payments: true },
        });
        if (existingOrder) {
          if (existingOrder.userId !== userId) {
            throw { statusCode: 403, message: 'Idempotency key belongs to a different user' };
          }
          const existingPayment = existingOrder.payments?.[0] || null;
          return {
            order: existingOrder,
            payment: existingPayment,
            razorpayOrder: existingPayment?.gateway === 'RAZORPAY' && existingPayment.transactionId
              ? { id: existingPayment.transactionId, amount: Math.round(Number(existingOrder.grandTotal) * 100), currency: existingOrder.currency }
              : null,
            razorpayKeyId: getRazorpayCredentials()?.keyId || null,
            deduplicated: true,
          };
        }
      }

      // 3. Resolve or create delivery address owned by userId
      let address = null;
      if (data.addressId) {
        address = await tx.address.findUnique({ where: { id: data.addressId } });
        if (!address || address.userId !== userId || address.deletedAt) {
          throw { statusCode: 400, message: 'Invalid delivery address' };
        }
      } else if (data.shippingAddress) {
        address = await tx.address.create({
          data: {
            userId,
            fullName: data.shippingAddress.fullName.trim(),
            phone: data.shippingAddress.phone.trim(),
            addressLine1: data.shippingAddress.addressLine1.trim(),
            addressLine2: data.shippingAddress.addressLine2?.trim() || null,
            city: data.shippingAddress.city.trim(),
            state: data.shippingAddress.state.trim(),
            postalCode: data.shippingAddress.postalCode.trim(),
            country: (data.shippingAddress.country || 'India').trim(),
            tag: (data.shippingAddress.tag || 'Checkout').trim(),
            isDefault: false,
          },
        });
      }

      if (!address) {
        throw { statusCode: 400, message: 'Delivery address is required' };
      }

      // 4. Resolve line items from request items OR DB cart — ALWAYS look up prices & stock from MySQL DB
      const resolvedItems: Array<{
        productId: string;
        variantId: string;
        productName: string;
        variantName: string;
        sku: string;
        unitPrice: number;
        quantity: number;
        inventoryId: string | null;
      }> = [];

      const cart = await tx.cart.findUnique({
        where: { userId },
        include: { items: { where: { deletedAt: null, isSavedForLater: false }, include: { product: true, variant: { include: { inventory: true } } } } },
      });

      if (data.items && data.items.length > 0) {
        for (const reqItem of data.items) {
          const qty = Math.floor(Number(reqItem.quantity));
          if (!Number.isFinite(qty) || qty <= 0) {
            throw { statusCode: 400, message: 'Item quantity must be a positive integer' };
          }

          let product = await tx.product.findFirst({
            where: {
              OR: [
                { id: reqItem.productId },
                ...(reqItem.sku ? [{ sku: reqItem.sku }] : []),
                { slug: reqItem.productId },
              ],
              deletedAt: null,
            },
            include: { variants: { where: { deletedAt: null }, include: { inventory: true } } },
          });

          if (!product || !product.isActive) {
            throw { statusCode: 400, message: `Product '${reqItem.productId}' is unavailable or not found in catalog` };
          }

          let variant = null as (typeof product.variants)[number] | null;
          if (reqItem.variantId) {
            variant = product.variants.find((v) => v.id === reqItem.variantId) || null;
          }
          if (!variant && reqItem.selectedColor) {
            variant =
              product.variants.find(
                (v) => v.name.toLowerCase().includes(reqItem.selectedColor!.toLowerCase())
              ) || null;
          }
          if (!variant) {
            variant = product.variants[0] || null;
          }

          if (!variant) {
            variant = await tx.productVariant.create({
              data: {
                productId: product.id,
                name: reqItem.selectedColor || 'Standard',
                sku: `${product.sku}-${Date.now()}`,
                price: product.basePrice,
                comparePrice: product.comparePrice,
                attributes: reqItem.selectedColor ? { Color: reqItem.selectedColor } : {},
              },
              include: { inventory: true },
            });
          }

          const unitPrice = Number(variant.price || product.basePrice);
          resolvedItems.push({
            productId: product.id,
            variantId: variant.id,
            productName: product.name,
            variantName: reqItem.selectedColor || variant.name,
            sku: variant.sku || product.sku,
            unitPrice,
            quantity: qty,
            inventoryId: variant.inventory?.id || null,
          });
        }
      } else if (cart && cart.items.length > 0) {
        for (const item of cart.items) {
          if (!item.product.isActive || item.product.deletedAt) {
            throw { statusCode: 400, message: `Product '${item.product.name}' is no longer available` };
          }
          const unitPrice = Number(item.variant.price || item.product.basePrice);
          resolvedItems.push({
            productId: item.productId,
            variantId: item.variantId,
            productName: item.product.name,
            variantName: item.variant.name,
            sku: item.variant.sku || item.product.sku,
            unitPrice,
            quantity: item.quantity,
            inventoryId: item.variant.inventory?.id || null,
          });
        }
      }

      if (resolvedItems.length === 0) {
        throw { statusCode: 400, message: 'Cart is empty. Add items before placing an order.' };
      }

      // 5. Compute server-side subtotal
      let subTotal = 0;
      const orderItemsData = resolvedItems.map((item) => {
        const lineTotal = Math.round(item.unitPrice * item.quantity * 100) / 100;
        subTotal += lineTotal;
        return {
          productId: item.productId,
          variantId: item.variantId,
          productName: item.productName,
          variantName: item.variantName,
          sku: item.sku,
          price: item.unitPrice,
          discount: 0,
          quantity: item.quantity,
          total: lineTotal,
        };
      });
      subTotal = Math.round(subTotal * 100) / 100;

      // 6. Server-side coupon validation & discount calculation
      let couponDiscount = 0;
      let appliedCouponId: string | null = null;
      let grantsFreeShipping = false;

      if (data.couponCode && data.couponCode.trim()) {
        const normalizedCode = data.couponCode.trim().toUpperCase();
        const coupon = await tx.coupon.findUnique({ where: { code: normalizedCode } });
        const now = new Date();

        if (!coupon || !coupon.isActive || coupon.deletedAt) {
          throw { statusCode: 400, message: `Coupon code '${normalizedCode}' is invalid or inactive` };
        }
        if (coupon.startDate > now || coupon.endDate < now) {
          throw { statusCode: 400, message: `Coupon code '${normalizedCode}' has expired or is not active yet` };
        }
        if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) {
          throw { statusCode: 400, message: `Coupon code '${normalizedCode}' usage limit reached` };
        }
        if (coupon.minOrderAmount && subTotal < Number(coupon.minOrderAmount)) {
          throw { statusCode: 400, message: `Minimum order of ₹${Number(coupon.minOrderAmount)} required for coupon '${normalizedCode}'` };
        }

        const userUsageCount = await tx.couponUsage.count({
          where: { couponId: coupon.id, userId },
        });
        if (coupon.usageLimit && userUsageCount >= coupon.usageLimit) {
          throw { statusCode: 400, message: `You have already used coupon '${normalizedCode}' the maximum allowed times` };
        }

        if (coupon.discountType === 'PERCENTAGE') {
          couponDiscount = (subTotal * Number(coupon.discountValue)) / 100;
          if (coupon.maxDiscount) {
            couponDiscount = Math.min(couponDiscount, Number(coupon.maxDiscount));
          }
        } else if (coupon.discountType === 'FREE_SHIPPING') {
          grantsFreeShipping = true;
        } else {
          couponDiscount = Math.min(subTotal, Number(coupon.discountValue));
        }

        couponDiscount = Math.round(Math.min(subTotal, couponDiscount) * 100) / 100;
        appliedCouponId = coupon.id;
      }

      // 7. Server-side shipping cost resolution
      let shippingCost = 0;
      if (!grantsFreeShipping) {
        if (data.shippingMethodId) {
          const method = await tx.shippingMethod.findFirst({
            where: { id: data.shippingMethodId, isActive: true, deletedAt: null },
          });
          if (method) {
            shippingCost = Number(method.baseCost);
          }
        } else if (data.shippingMethodName) {
          const method = await tx.shippingMethod.findFirst({
            where: { name: data.shippingMethodName, isActive: true, deletedAt: null },
          });
          if (method) {
            shippingCost = Number(method.baseCost);
          }
        }
        if (shippingCost === 0 && !data.shippingMethodId) {
          const defaultShipping = await tx.shippingMethod.findFirst({
            where: { isActive: true, deletedAt: null },
            orderBy: { baseCost: 'asc' },
          });
          if (defaultShipping && subTotal <= 999) {
            shippingCost = Number(defaultShipping.baseCost);
          }
        }
      }

      // 8. Server-side tax calculation from Settings (or default 5%)
      const settingsRow = await tx.settings.findFirst({ where: { deletedAt: null } });
      const taxRatePct = settingsRow ? Number(settingsRow.taxPercentage) : 5.0;
      const taxableAmount = Math.max(0, subTotal - couponDiscount);
      const taxTotal = Math.round(((taxableAmount * taxRatePct) / 100) * 100) / 100;

      // 9. Server-side Gift Card redemption (atomic balance deduction)
      let giftCardDiscount = 0;
      const preGiftTotal = Math.max(0, taxableAmount + taxTotal + shippingCost);

      if ((data.giftCardCode || data.giftCardId) && preGiftTotal > 0) {
        const gc = await tx.giftCard.findFirst({
          where: {
            OR: [
              ...(data.giftCardId ? [{ id: data.giftCardId }] : []),
              ...(data.giftCardCode ? [{ code: data.giftCardCode.trim().toUpperCase() }] : []),
            ],
            isActive: true,
            deletedAt: null,
          },
        });
        if (!gc) {
          throw { statusCode: 400, message: 'Gift card is invalid or inactive' };
        }
        if (gc.expiresAt && gc.expiresAt < new Date()) {
          throw { statusCode: 400, message: 'Gift card has expired' };
        }
        const availBalance = Number(gc.currentBalance);
        if (availBalance <= 0) {
          throw { statusCode: 400, message: 'Gift card has zero remaining balance' };
        }
        const redeemAmount = Math.round(Math.min(preGiftTotal, availBalance) * 100) / 100;
        const deducted = await tx.giftCard.updateMany({
          where: {
            id: gc.id,
            isActive: true,
            currentBalance: { gte: redeemAmount },
          },
          data: {
            currentBalance: { decrement: redeemAmount },
          },
        });
        if (deducted.count !== 1) {
          throw { statusCode: 400, message: 'Gift card balance changed concurrently; please retry checkout' };
        }
        giftCardDiscount = redeemAmount;
      }

      const discountTotal = Math.round((couponDiscount + giftCardDiscount) * 100) / 100;
      const grandTotal = Math.max(0, Math.round((preGiftTotal - giftCardDiscount) * 100) / 100);
      const orderNumber = `WB-${Date.now().toString().slice(-8)}`;

      // 10. Create Order & OrderItems
      const order = await tx.order.create({
        data: {
          orderNumber,
          userId,
          addressId: address.id,
          idempotencyKey: data.idempotencyKey || null,
          status: data.paymentGateway === 'COD' ? 'CONFIRMED' : 'PENDING',
          paymentStatus: 'PENDING',
          subTotal,
          discountTotal,
          taxTotal,
          shippingCost,
          grandTotal,
          currency: settingsRow?.currency || 'INR',
          notes: data.notes || null,
          items: { create: orderItemsData },
        },
        include: { items: true, shippingAddress: true },
      });

      // 11. Atomic inventory deduction (prevents overselling) + InventoryHistory
      for (const item of resolvedItems) {
        const inv = await tx.inventory.findUnique({ where: { variantId: item.variantId } });
        if (!inv) continue;

        if (inv.quantity - inv.reservedStock < item.quantity) {
          throw {
            statusCode: 400,
            message: `Insufficient stock for ${item.productName} (${item.variantName}). Available: ${Math.max(0, inv.quantity - inv.reservedStock)}`,
          };
        }

        const updatedInv = await tx.inventory.updateMany({
          where: {
            id: inv.id,
            quantity: { gte: item.quantity },
          },
          data: {
            quantity: { decrement: item.quantity },
          },
        });

        if (updatedInv.count !== 1) {
          throw {
            statusCode: 400,
            message: `Insufficient stock for ${item.productName} (${item.variantName}) due to concurrent orders`,
          };
        }

        await tx.inventoryHistory.create({
          data: {
            inventoryId: inv.id,
            changeQty: -item.quantity,
            action: 'STOCK_OUT',
            referenceId: order.id,
            notes: `Order placed: ${orderNumber}`,
          },
        });
      }

      // 12. Record coupon usage atomically
      if (appliedCouponId) {
        await tx.couponUsage.create({
          data: {
            couponId: appliedCouponId,
            userId,
            orderId: order.id,
            discount: couponDiscount,
          },
        });
        await tx.coupon.update({
          where: { id: appliedCouponId },
          data: { usedCount: { increment: 1 } },
        });
      }

      // 13. Create Payment record (never mark online payment PAID until verified)
      const payment = await tx.payment.create({
        data: {
          orderId: order.id,
          gateway: data.paymentGateway,
          amount: grandTotal,
          currency: settingsRow?.currency || 'INR',
          status: 'PENDING',
        },
      });

      // 14. Initiate real online payment order/intent if online gateway selected
      let razorpayOrder: any = null;
      let stripeClientSecret: string | null = null;
      let stripePaymentIntentId: string | null = null;
      let paypalOrderId: string | null = null;

      if (data.paymentGateway === 'RAZORPAY') {
        const rzpClient = getRazorpayClient()!;
        razorpayOrder = await rzpClient.orders.create({
          amount: Math.round(grandTotal * 100),
          currency: settingsRow?.currency || 'INR',
          receipt: orderNumber,
        });
        await tx.payment.update({
          where: { id: payment.id },
          data: { transactionId: razorpayOrder.id },
        });
      } else if (data.paymentGateway === 'STRIPE') {
        const stripeCreds = getStripeCredentials()!;
        const form = new URLSearchParams();
        form.append('amount', String(Math.round(grandTotal * 100)));
        form.append('currency', (settingsRow?.currency || 'INR').toLowerCase());
        form.append('metadata[orderId]', order.id);
        form.append('metadata[orderNumber]', orderNumber);

        const stripeRes = await fetch('https://api.stripe.com/v1/payment_intents', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${stripeCreds.secretKey}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: form.toString(),
        });
        const intent: any = await stripeRes.json();
        if (!stripeRes.ok) {
          throw { statusCode: 502, message: intent?.error?.message || 'Stripe PaymentIntent creation failed' };
        }
        stripePaymentIntentId = intent.id;
        stripeClientSecret = intent.client_secret;
        await tx.payment.update({
          where: { id: payment.id },
          data: { transactionId: intent.id },
        });
      } else if (data.paymentGateway === 'PAYPAL') {
        const ppCreds = getPayPalCredentials()!;
        const baseUrl = ppCreds.mode === 'live' ? 'https://api-m.paypal.com' : 'https://api-m.sandbox.paypal.com';
        const authRes = await fetch(`${baseUrl}/v1/oauth2/token`, {
          method: 'POST',
          headers: {
            Authorization: 'Basic ' + Buffer.from(`${ppCreds.clientId}:${ppCreds.clientSecret}`).toString('base64'),
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: 'grant_type=client_credentials',
        });
        const authData: any = await authRes.json();
        const ppRes = await fetch(`${baseUrl}/v2/checkout/orders`, {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${authData.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            intent: 'CAPTURE',
            purchase_units: [
              {
                reference_id: orderNumber,
                amount: { currency_code: settingsRow?.currency || 'USD', value: grandTotal.toFixed(2) },
              },
            ],
          }),
        });
        const ppOrder: any = await ppRes.json();
        if (!ppRes.ok) {
          throw { statusCode: 502, message: ppOrder?.message || 'PayPal order creation failed' };
        }
        paypalOrderId = ppOrder.id;
        await tx.payment.update({
          where: { id: payment.id },
          data: { transactionId: ppOrder.id },
        });
      }

      // 15. Clear active user DB cart items (preserve saved-for-later items)
      if (cart) {
        await tx.cartItem.deleteMany({ where: { cartId: cart.id, isSavedForLater: false } });
      }

      return {
        order,
        payment,
        razorpayOrder,
        razorpayKeyId: data.paymentGateway === 'RAZORPAY' ? getRazorpayCredentials()?.keyId || null : null,
        stripeClientSecret,
        stripePaymentIntentId,
        stripePublishableKey: data.paymentGateway === 'STRIPE' ? getStripeCredentials()?.publishableKey || null : null,
        paypalOrderId,
      };
    });
  }

  static async cancelOrder(userId: string, orderId: string, reason?: string, isAdmin: boolean = false) {
    return prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id: orderId },
        include: { items: true, payments: true },
      });

      if (!order) {
        throw { statusCode: 404, message: 'Order not found' };
      }

      if (!isAdmin && order.userId !== userId) {
        throw { statusCode: 403, message: 'Unauthorized to cancel this order' };
      }

      if (['SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED', 'CANCELLED', 'RETURNED', 'REFUNDED'].includes(order.status)) {
        throw { statusCode: 400, message: `Cannot cancel order with status ${order.status}` };
      }

      const updatedOrder = await tx.order.update({
        where: { id: orderId },
        data: {
          status: 'CANCELLED',
          notes: reason ? `Cancellation reason: ${reason}` : order.notes,
        },
        include: { items: true, shippingAddress: true, payments: true },
      });

      // Restore inventory stock
      for (const item of order.items) {
        const inv = await tx.inventory.findUnique({ where: { variantId: item.variantId } });
        if (inv) {
          await tx.inventory.update({
            where: { id: inv.id },
            data: { quantity: { increment: item.quantity } },
          });
          await tx.inventoryHistory.create({
            data: {
              inventoryId: inv.id,
              changeQty: item.quantity,
              action: 'RELEASED',
              referenceId: order.id,
              notes: `Order cancelled: ${order.orderNumber}. ${reason || ''}`.trim(),
            },
          });
        }
      }

      // Cancel pending payments
      await tx.payment.updateMany({
        where: { orderId: order.id, status: 'PENDING' },
        data: { status: 'CANCELLED' },
      });

      return updatedOrder;
    });
  }

  static async createReturnRequest(userId: string, data: { orderId: string; reason: string; comments?: string; items: any[]; refundAmount?: number }) {
    const order = await prisma.order.findUnique({ where: { id: data.orderId } });
    if (!order || order.userId !== userId) {
      throw { statusCode: 400, message: 'Invalid order for return request' };
    }

    const calculatedRefund = Number(order.grandTotal);

    const returnReq = await prisma.returnRequest.create({
      data: {
        orderId: data.orderId,
        userId,
        reason: data.reason,
        comments: data.comments,
        refundAmount: calculatedRefund,
        items: data.items,
        status: 'REQUESTED',
      },
    });

    await prisma.order.update({
      where: { id: data.orderId },
      data: { status: 'RETURNED' },
    });

    return returnReq;
  }

  static async createExchangeRequest(userId: string, data: { orderId: string; reason: string; requestedVariantId: string }) {
    const order = await prisma.order.findUnique({ where: { id: data.orderId } });
    if (!order || order.userId !== userId) {
      throw { statusCode: 400, message: 'Invalid order for exchange request' };
    }

    return prisma.exchangeRequest.create({
      data: {
        orderId: data.orderId,
        userId,
        reason: data.reason,
        requestedVariantId: data.requestedVariantId,
        status: 'REQUESTED',
      },
    });
  }
}
