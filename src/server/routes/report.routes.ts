import { Router } from 'express';
import { prisma } from '../prisma';
import { requireAdmin } from '../middlewares/auth.middleware';
import { sendSuccess } from '../utils/response';

const router = Router();
router.use(requireAdmin);

function mapOrderStatus(status: string): string {
  const map: Record<string, string> = {
    PENDING: 'Pending',
    PROCESSING: 'Processing',
    CONFIRMED: 'Confirmed',
    PACKED: 'Packed',
    SHIPPED: 'Shipped',
    OUT_FOR_DELIVERY: 'Out for Delivery',
    DELIVERED: 'Delivered',
    CANCELLED: 'Cancelled',
    RETURNED: 'Returned',
    REFUNDED: 'Refunded',
    FAILED: 'Failed',
  };
  return map[status] || status;
}

function mapPaymentStatus(status: string): string {
  const map: Record<string, string> = {
    PENDING: 'Pending',
    AUTHORIZED: 'Authorized',
    CAPTURED: 'Paid',
    PAID: 'Paid',
    FAILED: 'Failed',
    REFUNDED: 'Refunded',
    PARTIALLY_REFUNDED: 'Partially Refunded',
    CANCELLED: 'Cancelled',
  };
  return map[status] || status;
}

router.get('/overview', async (_req, res, next) => {
  try {
    const [orders, users, products, inventory, categories, returnRequests] = await Promise.all([
      (prisma as any).order.findMany({
        where: { deletedAt: null },
        include: {
          user: { select: { id: true, firstName: true, lastName: true, email: true } },
          items: { include: { product: { include: { images: { take: 1 } } } } },
          shippingAddress: true,
          payments: true,
          shipments: { include: { shippingMethod: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      (prisma as any).user.findMany({
        where: { deletedAt: null },
        select: {
          id: true, email: true, phone: true, firstName: true, lastName: true,
          role: true, isActive: true, createdAt: true, updatedAt: true,
        },
      }),
      (prisma as any).product.findMany({
        where: { deletedAt: null },
        include: {
          category: true,
          images: { orderBy: { sortOrder: 'asc' } },
          variants: { include: { inventory: true } },
          reviews: { select: { rating: true } },
        },
      }),
      (prisma as any).inventory.findMany({
        include: { variant: { include: { product: true } } },
      }),
      (prisma as any).category.findMany({ where: { deletedAt: null }, orderBy: { sortOrder: 'asc' } }),
      (prisma as any).returnRequest.findMany({ where: { deletedAt: null } }),
    ]);

    const returnOrderIds = new Set(returnRequests.map(r => r.orderId));

    const formattedOrders = orders.map(o => ({
      id: o.id,
      orderNumber: o.orderNumber,
      customerName: `${o.user?.firstName || ''} ${o.user?.lastName || ''}`.trim() || o.user?.email || 'Patron',
      customerEmail: o.user?.email || '',
      total: Number(o.grandTotal),
      subtotal: Number(o.subTotal),
      discount: Number(o.discountTotal),
      tax: Number(o.taxTotal),
      shipping: Number(o.shippingCost),
      status: mapOrderStatus(o.status),
      paymentStatus: mapPaymentStatus(o.paymentStatus),
      paymentMethod: o.payments?.[0]?.gateway?.toLowerCase() || 'cod',
      shippingMethod: o.shipments?.[0]?.shippingMethod?.name || 'Standard Delivery',
      shippingAddress: o.shippingAddress ? {
        name: o.shippingAddress.fullName,
        phone: o.shippingAddress.phone,
        city: o.shippingAddress.city,
        state: o.shippingAddress.state,
        pincode: o.shippingAddress.postalCode,
      } : undefined,
      returnDetails: returnOrderIds.has(o.id) ? { type: 'refund' } : undefined,
      items: o.items.map(i => ({
        productId: i.productId,
        productName: i.productName,
        productImage: i.product?.images?.[0]?.url || '',
        sku: i.sku,
        price: Number(i.price),
        quantity: i.quantity,
      })),
      createdAt: o.createdAt.toISOString(),
    }));

    const formattedUsers = users.map(u => ({
      uid: u.id,
      email: u.email,
      phone: u.phone || '',
      name: `${u.firstName || ''} ${u.lastName || ''}`.trim() || u.email,
      role: String(u.role || 'CUSTOMER').toLowerCase(),
      isActive: u.isActive,
      createdAt: u.createdAt.toISOString(),
    }));

    const formattedProducts = products.map(p => {
      const specs = (typeof p.specifications === 'object' && p.specifications !== null ? p.specifications : {}) as any;
      const stock = p.variants.reduce((sum, v) => sum + (v.inventory?.quantity || 0), 0);
      const reservedStock = p.variants.reduce((sum, v) => sum + (v.inventory?.reservedStock || 0), 0);
      const lowStockAlert = p.variants[0]?.inventory?.lowStockAlert ?? 5;
      const reviewCount = p.reviews.length;
      const rating = reviewCount > 0 ? p.reviews.reduce((a, r) => a + r.rating, 0) / reviewCount : 0;

      return {
        id: p.id,
        name: p.name,
        sku: p.sku,
        category: p.category?.name || 'Banarasi Saree',
        fabric: specs.fabric || 'Pure Silk',
        weave: specs.weave || 'Handloom',
        price: Number(p.basePrice),
        costPrice: p.costPrice ? Number(p.costPrice) : undefined,
        stock,
        reservedStock,
        lowStockAlert,
        reviewCount,
        rating,
        images: p.images.map(img => img.url),
        createdAt: p.createdAt.toISOString(),
      };
    });

    const formattedInventory = inventory.map(inv => ({
      id: inv.id,
      productId: inv.variant.productId,
      productName: inv.variant.product.name,
      sku: inv.variant.sku,
      quantity: inv.quantity,
      reservedStock: inv.reservedStock,
      lowStockAlert: inv.lowStockAlert,
      status: inv.quantity === 0 ? 'Out of Stock' : inv.quantity <= inv.lowStockAlert ? 'Low Stock' : 'In Stock',
    }));

    return sendSuccess(res, {
      orders: formattedOrders,
      users: formattedUsers,
      products: formattedProducts,
      inventory: formattedInventory,
      categories: categories.map(c => ({ id: c.id, name: c.name, slug: c.slug })),
    });
  } catch (error) {
    next(error);
  }
});

router.get('/diagnostics', async (_req, res) => {
  const start = Date.now();
  let dbConnected = false;
  let dbError: string | null = null;
  let tableStats: Record<string, number> = {};
  let otpConfig: any = null;
  let recentLogs: any[] = [];

  try {
    await (prisma as any).$queryRaw`SELECT 1`;
    dbConnected = true;

    const [
      productsCount,
      categoriesCount,
      usersCount,
      ordersCount,
      cmsConfigsCount,
      emailOtpCfg,
      logs,
    ] = await Promise.all([
      (prisma as any).product.count({ where: { deletedAt: null } }),
      (prisma as any).category.count({ where: { deletedAt: null } }),
      (prisma as any).user.count({ where: { deletedAt: null } }),
      (prisma as any).order.count({ where: { deletedAt: null } }),
      (prisma as any).storeConfig.count(),
      (prisma as any).storeConfig.findUnique({ where: { key: 'email_otp' } }),
      (prisma as any).notificationHistory.findMany({
        where: { channel: 'EMAIL_OTP' },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
    ]);

    tableStats = {
      products: productsCount,
      categories: categoriesCount,
      users: usersCount,
      orders: ordersCount,
      storeConfigs: cmsConfigsCount,
    };

    otpConfig = emailOtpCfg?.value || {
      enabled: false,
      provider: 'smtp',
      senderName: 'Woven Banaras',
      senderAddress: 'noreply@wovenbanaras.com',
    };

    recentLogs = logs.map((l) => {
      const meta = typeof l.metadata === 'object' && l.metadata !== null ? (l.metadata as any) : {};
      return {
        id: l.id,
        email: l.recipient || '',
        provider: meta.provider || 'smtp',
        status: l.status === 'SENT' || l.status === 'SUCCESS' ? 'success' : 'failed',
        timestamp: l.createdAt.toISOString(),
        responseTime: meta.responseTime,
        error: l.errorMessage || meta.error,
        isTest: Boolean(meta.isTest),
        diagnostics: meta.diagnostics,
      };
    });
  } catch (err: any) {
    dbConnected = false;
    dbError = err.message || 'Database connection failed';
  }

  return sendSuccess(res, {
    database: {
      engine: 'MySQL + Prisma ORM',
      status: dbConnected ? 'connected' : 'error',
      latencyMs: Date.now() - start,
      error: dbError,
      tableStats,
    },
    authEngine: {
      status: dbConnected ? 'connected' : 'error',
      type: 'JWT + Express REST API',
    },
    otpConfig,
    logs: recentLogs,
    timestamp: new Date().toISOString(),
  });
});

export default router;
