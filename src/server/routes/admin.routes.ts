import { Router } from 'express';
import { authenticateUser, requireAdmin, AuthenticatedRequest } from '../middlewares/auth.middleware';
import { prisma } from '../prisma';
import { sendSuccess, sendError } from '../utils/response';
import { OrderService } from '../services/order.service';

const router = Router();

router.use(authenticateUser);
router.use(requireAdmin);

function slugify(text: string): string {
  return String(text || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || `item-${Date.now()}`;
}

function normalizeOrderStatus(input: string): string {
  const s = String(input || '').trim().toUpperCase().replace(/\s+/g, '_');
  const map: Record<string, string> = {
    PENDING: 'PENDING',
    PROCESSING: 'PROCESSING',
    CONFIRMED: 'CONFIRMED',
    PACKED: 'PACKED',
    SHIPPED: 'SHIPPED',
    OUT_FOR_DELIVERY: 'OUT_FOR_DELIVERY',
    DELIVERED: 'DELIVERED',
    CANCELLED: 'CANCELLED',
    CANCELED: 'CANCELLED',
    RETURN_REQUESTED: 'RETURNED',
    RETURNED: 'RETURNED',
    REFUNDED: 'REFUNDED',
    FAILED: 'FAILED',
  };
  return map[s] || 'PENDING';
}

function normalizeDiscountType(input: string): 'PERCENTAGE' | 'FIXED_AMOUNT' | 'FREE_SHIPPING' | 'BUY_X_GET_Y' {
  const u = String(input || '').trim().toUpperCase();
  if (u === 'FIXED' || u === 'FIXED_AMOUNT' || u === 'FLAT') return 'FIXED_AMOUNT';
  if (u === 'FREE_SHIPPING') return 'FREE_SHIPPING';
  if (u === 'BUY_X_GET_Y') return 'BUY_X_GET_Y';
  return 'PERCENTAGE';
}

function mapProductToFrontend(p: any) {
  const specs = (typeof p.specifications === 'object' && p.specifications !== null ? p.specifications : {}) as any;
  const stock = (p.variants || []).reduce((sum: number, v: any) => sum + (v.inventory?.quantity || 0), 0);
  const reservedStock = (p.variants || []).reduce((sum: number, v: any) => sum + (v.inventory?.reservedStock || 0), 0);
  const lowStockAlert = p.variants?.[0]?.inventory?.lowStockAlert ?? 5;

  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    sku: p.sku,
    description: p.description,
    shortDesc: p.shortDesc,
    price: Number(p.basePrice),
    originalPrice: p.comparePrice ? Number(p.comparePrice) : undefined,
    costPrice: p.costPrice ? Number(p.costPrice) : undefined,
    category: p.category?.name || specs.category || 'Banarasi Saree',
    categoryId: p.categoryId,
    fabric: specs.fabric || 'Pure Silk',
    weave: specs.weave || 'Handloom',
    zariType: specs.zariType || '',
    color: specs.color || '',
    length: specs.length || '',
    weight: specs.weight || '',
    washCare: specs.washCare || '',
    blousePiece: specs.blousePiece ?? true,
    specifications: specs,
    images: (p.images || []).sort((a: any, b: any) => (a.sortOrder || 0) - (b.sortOrder || 0)).map((img: any) => img.url),
    tags: Array.isArray(p.tags) ? p.tags : [],
    stock,
    reservedStock,
    lowStockAlert,
    isActive: p.isActive,
    isFeatured: p.isFeatured,
    isNew: p.isNew,
    featured: p.isFeatured,
    bestseller: Boolean(specs.bestseller),
    createdAt: p.createdAt?.toISOString?.(),
    updatedAt: p.updatedAt?.toISOString?.(),
  };
}

// ==========================================
// DASHBOARD ANALYTICS
// ==========================================
router.get('/dashboard/stats', async (_req, res, next) => {
  try {
    const [totalUsers, totalOrders, totalProducts, totalRevenue] = await Promise.all([
      prisma.user.count({ where: { deletedAt: null } }),
      prisma.order.count({ where: { deletedAt: null } }),
      prisma.product.count({ where: { deletedAt: null } }),
      prisma.order.aggregate({ _sum: { grandTotal: true }, where: { status: 'DELIVERED', deletedAt: null } }),
    ]);

    return sendSuccess(res, {
      totalUsers,
      totalOrders,
      totalProducts,
      totalRevenue: Number(totalRevenue._sum.grandTotal || 0),
    });
  } catch (error) {
    next(error);
  }
});

// ==========================================
// PRODUCTS CRUD (with SareeProduct Adapter)
// ==========================================
router.get('/products', async (_req, res, next) => {
  try {
    const products = await prisma.product.findMany({
      where: { deletedAt: null },
      include: { category: true, images: true, variants: { include: { inventory: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, products.map(mapProductToFrontend));
  } catch (error) {
    next(error);
  }
});

router.post('/products', async (req, res, next) => {
  try {
    const b = req.body;
    // Resolve or create categoryId if caller sends category name
    let categoryId = b.categoryId;
    if (!categoryId && b.category) {
      const cat = await prisma.category.findFirst({
        where: { OR: [{ id: b.category }, { name: b.category }, { slug: slugify(b.category) }], deletedAt: null },
      });
      if (cat) {
        categoryId = cat.id;
      } else {
        const createdCat = await prisma.category.create({
          data: { name: String(b.category), slug: `${slugify(b.category)}-${Date.now().toString(36)}` },
        });
        categoryId = createdCat.id;
      }
    }
    if (!categoryId) {
      const firstCat = await prisma.category.findFirst({ where: { deletedAt: null } });
      if (firstCat) {
        categoryId = firstCat.id;
      } else {
        const defaultCat = await prisma.category.create({ data: { name: 'Banarasi Sarees', slug: 'banarasi-sarees' } });
        categoryId = defaultCat.id;
      }
    }

    const basePrice = Number(b.basePrice ?? b.price ?? 0);
    const comparePrice = b.comparePrice ?? b.originalPrice;
    const sku = b.sku ? String(b.sku).trim() : `WB-${Date.now()}`;
    const baseSlug = slugify(b.slug || b.name || sku);
    const existingSlug = await prisma.product.findUnique({ where: { slug: baseSlug } });
    const slug = existingSlug ? `${baseSlug}-${Date.now().toString(36)}` : baseSlug;

    const specs = {
      ...(typeof b.specifications === 'object' && b.specifications ? b.specifications : {}),
      ...(b.fabric ? { fabric: b.fabric } : {}),
      ...(b.weave ? { weave: b.weave } : {}),
      ...(b.zariType ? { zariType: b.zariType } : {}),
      ...(b.color ? { color: b.color } : {}),
      ...(b.length ? { length: b.length } : {}),
      ...(b.weight ? { weight: b.weight } : {}),
      ...(b.washCare ? { washCare: b.washCare } : {}),
      ...(b.blousePiece !== undefined ? { blousePiece: b.blousePiece } : {}),
      ...(b.bestseller !== undefined ? { bestseller: b.bestseller } : {}),
      ...(b.colors ? { colors: b.colors } : {}),
    };

    const images: string[] = Array.isArray(b.images) ? b.images.filter(Boolean) : b.image ? [b.image] : [];
    const stockQty = Number(b.stock ?? b.quantity ?? 0);
    const lowStockAlert = Number(b.lowStockAlert ?? 5);

    const product = await prisma.$transaction(async (tx) => {
      const created = await tx.product.create({
        data: {
          name: b.name || 'Untitled Saree',
          slug,
          sku,
          description: b.description || '',
          shortDesc: b.shortDesc || null,
          specifications: specs,
          basePrice,
          comparePrice: comparePrice !== undefined ? Number(comparePrice) : null,
          costPrice: b.costPrice !== undefined ? Number(b.costPrice) : null,
          categoryId,
          isActive: b.isActive !== undefined ? Boolean(b.isActive) : true,
          isFeatured: Boolean(b.isFeatured ?? b.featured ?? false),
          isNew: Boolean(b.isNew ?? false),
          tags: Array.isArray(b.tags) ? b.tags : [],
          images: images.length
            ? {
                create: images.map((url, idx) => ({
                  url: typeof url === 'string' ? url : (url as any).url,
                  sortOrder: idx,
                  isPrimary: idx === 0,
                })),
              }
            : undefined,
          variants: {
            create: {
              name: b.color || 'Standard',
              sku: `${sku}-STD`,
              price: basePrice,
              comparePrice: comparePrice !== undefined ? Number(comparePrice) : null,
              attributes: { Color: b.color || 'Standard' },
              inventory: {
                create: {
                  quantity: stockQty,
                  lowStockAlert,
                },
              },
            },
          },
        },
        include: { category: true, images: true, variants: { include: { inventory: true } } },
      });
      return created;
    });

    return sendSuccess(res, mapProductToFrontend(product), 'Product created successfully', 201);
  } catch (error) {
    next(error);
  }
});

router.put('/products/:id', async (req, res, next) => {
  try {
    const existing = await prisma.product.findUnique({
      where: { id: req.params.id },
      include: { variants: { include: { inventory: true } }, images: true },
    });
    if (!existing) return sendError(res, 'Product not found', 404);

    const b = req.body;
    let categoryId = b.categoryId;
    if (!categoryId && b.category) {
      const cat = await prisma.category.findFirst({
        where: { OR: [{ id: b.category }, { name: b.category }, { slug: slugify(b.category) }], deletedAt: null },
      });
      if (cat) categoryId = cat.id;
    }

    const existingSpecs = (typeof existing.specifications === 'object' && existing.specifications !== null ? existing.specifications : {}) as any;
    const specs = {
      ...existingSpecs,
      ...(typeof b.specifications === 'object' && b.specifications ? b.specifications : {}),
      ...(b.fabric !== undefined ? { fabric: b.fabric } : {}),
      ...(b.weave !== undefined ? { weave: b.weave } : {}),
      ...(b.zariType !== undefined ? { zariType: b.zariType } : {}),
      ...(b.color !== undefined ? { color: b.color } : {}),
      ...(b.length !== undefined ? { length: b.length } : {}),
      ...(b.weight !== undefined ? { weight: b.weight } : {}),
      ...(b.washCare !== undefined ? { washCare: b.washCare } : {}),
      ...(b.blousePiece !== undefined ? { blousePiece: b.blousePiece } : {}),
      ...(b.bestseller !== undefined ? { bestseller: b.bestseller } : {}),
      ...(b.colors !== undefined ? { colors: b.colors } : {}),
    };

    const nextBasePrice = b.basePrice !== undefined ? Number(b.basePrice) : b.price !== undefined ? Number(b.price) : undefined;
    const nextComparePrice = b.comparePrice !== undefined ? Number(b.comparePrice) : b.originalPrice !== undefined ? Number(b.originalPrice) : undefined;

    const updated = await prisma.$transaction(async (tx) => {
      if (Array.isArray(b.images)) {
        await tx.productImage.deleteMany({ where: { productId: existing.id } });
        const validImgs = b.images.filter(Boolean);
        if (validImgs.length > 0) {
          await tx.productImage.createMany({
            data: validImgs.map((url: any, idx: number) => ({
              productId: existing.id,
              url: typeof url === 'string' ? url : url.url,
              sortOrder: idx,
              isPrimary: idx === 0,
            })),
          });
        }
      }

      if (b.stock !== undefined && existing.variants[0]?.inventory) {
        await tx.inventory.update({
          where: { id: existing.variants[0].inventory.id },
          data: {
            quantity: Number(b.stock),
            ...(b.lowStockAlert !== undefined ? { lowStockAlert: Number(b.lowStockAlert) } : {}),
          },
        });
      }

      if (nextBasePrice !== undefined && existing.variants[0]) {
        await tx.productVariant.update({
          where: { id: existing.variants[0].id },
          data: {
            price: nextBasePrice,
            ...(nextComparePrice !== undefined ? { comparePrice: nextComparePrice } : {}),
          },
        });
      }

      return tx.product.update({
        where: { id: existing.id },
        data: {
          ...(b.name !== undefined ? { name: b.name } : {}),
          ...(b.slug !== undefined ? { slug: b.slug } : {}),
          ...(b.sku !== undefined ? { sku: b.sku } : {}),
          ...(b.description !== undefined ? { description: b.description } : {}),
          ...(b.shortDesc !== undefined ? { shortDesc: b.shortDesc } : {}),
          ...(nextBasePrice !== undefined ? { basePrice: nextBasePrice } : {}),
          ...(nextComparePrice !== undefined ? { comparePrice: nextComparePrice } : {}),
          ...(b.costPrice !== undefined ? { costPrice: Number(b.costPrice) } : {}),
          ...(categoryId ? { categoryId } : {}),
          ...(b.isActive !== undefined ? { isActive: Boolean(b.isActive) } : {}),
          ...(b.isFeatured !== undefined || b.featured !== undefined ? { isFeatured: Boolean(b.isFeatured ?? b.featured) } : {}),
          ...(b.isNew !== undefined ? { isNew: Boolean(b.isNew) } : {}),
          ...(Array.isArray(b.tags) ? { tags: b.tags } : {}),
          specifications: specs,
        },
        include: { category: true, images: true, variants: { include: { inventory: true } } },
      });
    });

    return sendSuccess(res, mapProductToFrontend(updated), 'Product updated successfully');
  } catch (error) {
    next(error);
  }
});

router.delete('/products/:id', async (req, res, next) => {
  try {
    await prisma.product.update({ where: { id: req.params.id }, data: { deletedAt: new Date(), isActive: false } });
    return sendSuccess(res, null, 'Product deleted successfully');
  } catch (error) {
    next(error);
  }
});

// ==========================================
// CATEGORIES CRUD
// ==========================================
router.get('/categories', async (_req, res, next) => {
  try {
    const categories = await prisma.category.findMany({
      where: { deletedAt: null },
      include: { subCategories: true },
      orderBy: { sortOrder: 'asc' },
    });
    return sendSuccess(res, categories);
  } catch (error) {
    next(error);
  }
});

router.post('/categories', async (req, res, next) => {
  try {
    const { name, slug, description, image, icon, parentId, isActive, sortOrder } = req.body;
    const category = await prisma.category.create({
      data: {
        name: name || 'Untitled Category',
        slug: slug || slugify(name),
        description: description || null,
        image: image || null,
        icon: icon || null,
        parentId: parentId || null,
        isActive: isActive !== undefined ? Boolean(isActive) : true,
        sortOrder: Number(sortOrder ?? 0),
      },
    });
    return sendSuccess(res, category, 'Category created successfully', 201);
  } catch (error) {
    next(error);
  }
});

router.put('/categories/:id', async (req, res, next) => {
  try {
    const { name, slug, description, image, icon, parentId, isActive, sortOrder } = req.body;
    const category = await prisma.category.update({
      where: { id: req.params.id },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(slug !== undefined ? { slug } : {}),
        ...(description !== undefined ? { description } : {}),
        ...(image !== undefined ? { image } : {}),
        ...(icon !== undefined ? { icon } : {}),
        ...(parentId !== undefined ? { parentId } : {}),
        ...(isActive !== undefined ? { isActive: Boolean(isActive) } : {}),
        ...(sortOrder !== undefined ? { sortOrder: Number(sortOrder) } : {}),
      },
    });
    return sendSuccess(res, category, 'Category updated successfully');
  } catch (error) {
    next(error);
  }
});

router.delete('/categories/:id', async (req, res, next) => {
  try {
    await prisma.category.update({
      where: { id: req.params.id },
      data: { deletedAt: new Date(), isActive: false },
    });
    return sendSuccess(res, null, 'Category deleted successfully');
  } catch (error) {
    next(error);
  }
});

// ==========================================
// ORDERS CRUD & STATUS / CANCELLATION / TRACKING
// ==========================================
router.get('/orders', async (_req, res, next) => {
  try {
    const orders = await prisma.order.findMany({
      where: { deletedAt: null },
      include: {
        user: {
          select: { id: true, email: true, phone: true, firstName: true, lastName: true, role: true },
        },
        items: { include: { product: { include: { images: { take: 1 } } } } },
        shippingAddress: true,
        payments: true,
        shipments: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, orders);
  } catch (error) {
    next(error);
  }
});

router.put('/orders/:id/status', async (req: AuthenticatedRequest, res, next) => {
  try {
    const { status, tracking, trackingNumber, carrier, internalNotes, notes, reason } = req.body;
    const normalizedStatus = normalizeOrderStatus(status);

    const existingOrder = await prisma.order.findUnique({
      where: { id: req.params.id },
      include: { shipments: true },
    });
    if (!existingOrder) {
      return sendError(res, 'Order not found', 404);
    }

    // If transitioning to CANCELLED cleanly from non-cancelled state, invoke atomic stock restoration
    if (normalizedStatus === 'CANCELLED' && existingOrder.status !== 'CANCELLED') {
      const cancelled = await OrderService.cancelOrder(req.user!.userId, existingOrder.id, reason || 'Cancelled by Admin', true);
      return sendSuccess(res, cancelled, 'Order cancelled and inventory restored');
    }

    const shipTracking = tracking?.trackingNumber || trackingNumber;
    const shipCarrier = tracking?.courier || carrier;

    const updatedOrder = await prisma.$transaction(async (tx) => {
      if (shipTracking || shipCarrier) {
        const shipStatus =
          normalizedStatus === 'DELIVERED'
            ? 'DELIVERED'
            : normalizedStatus === 'OUT_FOR_DELIVERY'
              ? 'OUT_FOR_DELIVERY'
              : normalizedStatus === 'SHIPPED'
                ? 'DISPATCHED'
                : 'PROCESSING';

        if (existingOrder.shipments.length > 0) {
          await tx.shipment.update({
            where: { id: existingOrder.shipments[0].id },
            data: {
              ...(shipTracking ? { trackingNumber: String(shipTracking) } : {}),
              ...(shipCarrier ? { carrier: String(shipCarrier) } : {}),
              status: shipStatus,
              ...(normalizedStatus === 'SHIPPED' ? { shippedAt: new Date() } : {}),
              ...(normalizedStatus === 'DELIVERED' ? { deliveredAt: new Date() } : {}),
            },
          });
        } else {
          await tx.shipment.create({
            data: {
              orderId: existingOrder.id,
              addressId: existingOrder.addressId,
              trackingNumber: shipTracking ? String(shipTracking) : null,
              carrier: shipCarrier ? String(shipCarrier) : 'Standard Courier',
              status: shipStatus,
              ...(normalizedStatus === 'SHIPPED' ? { shippedAt: new Date() } : {}),
              ...(normalizedStatus === 'DELIVERED' ? { deliveredAt: new Date() } : {}),
            },
          });
        }
      }

      return tx.order.update({
        where: { id: existingOrder.id },
        data: {
          status: normalizedStatus as any,
          ...(internalNotes !== undefined || notes !== undefined ? { notes: internalNotes ?? notes } : {}),
        },
        include: {
          user: { select: { id: true, email: true, phone: true, firstName: true, lastName: true, role: true } },
          items: true,
          shippingAddress: true,
          payments: true,
          shipments: true,
        },
      });
    });

    return sendSuccess(res, updatedOrder, 'Order status updated successfully');
  } catch (error) {
    next(error);
  }
});

// ==========================================
// CUSTOMERS
// ==========================================
router.get('/customers', async (_req, res, next) => {
  try {
    const customers = await prisma.user.findMany({
      where: { deletedAt: null },
      select: {
        id: true,
        email: true,
        phone: true,
        firstName: true,
        lastName: true,
        avatar: true,
        role: true,
        isEmailVerified: true,
        isPhoneVerified: true,
        isActive: true,
        createdAt: true,
        updatedAt: true,
        orders: true,
        addresses: true,
        loyaltyAccount: { select: { totalPoints: true, vipTier: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, customers);
  } catch (error) {
    next(error);
  }
});

// ==========================================
// COUPONS CRUD
// ==========================================
router.get('/coupons', async (_req, res, next) => {
  try {
    const coupons = await prisma.coupon.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, coupons);
  } catch (error) {
    next(error);
  }
});

router.post('/coupons', async (req, res, next) => {
  try {
    const b = req.body;
    const code = String(b.code || `COUPON-${Date.now()}`).trim().toUpperCase();
    const coupon = await prisma.coupon.create({
      data: {
        code,
        description: b.description || null,
        discountType: normalizeDiscountType(b.discountType || b.type),
        discountValue: Number(b.discountValue ?? b.value ?? 0),
        minOrderAmount: b.minOrderAmount !== undefined ? Number(b.minOrderAmount) : null,
        maxDiscount: b.maxDiscount !== undefined ? Number(b.maxDiscount) : null,
        usageLimit: b.usageLimit !== undefined ? Number(b.usageLimit) : null,
        startDate: b.startDate ? new Date(b.startDate) : new Date(),
        endDate: b.endDate ? new Date(b.endDate) : new Date(Date.now() + 90 * 86400000),
        isActive: b.isActive !== undefined ? Boolean(b.isActive) : true,
      },
    });
    return sendSuccess(res, coupon, 'Coupon created successfully', 201);
  } catch (error) {
    next(error);
  }
});

router.put('/coupons/:id', async (req, res, next) => {
  try {
    const b = req.body;
    const coupon = await prisma.coupon.update({
      where: { id: req.params.id },
      data: {
        ...(b.code !== undefined ? { code: String(b.code).trim().toUpperCase() } : {}),
        ...(b.description !== undefined ? { description: b.description } : {}),
        ...(b.discountType !== undefined || b.type !== undefined ? { discountType: normalizeDiscountType(b.discountType || b.type) } : {}),
        ...(b.discountValue !== undefined || b.value !== undefined ? { discountValue: Number(b.discountValue ?? b.value) } : {}),
        ...(b.minOrderAmount !== undefined ? { minOrderAmount: b.minOrderAmount ? Number(b.minOrderAmount) : null } : {}),
        ...(b.maxDiscount !== undefined ? { maxDiscount: b.maxDiscount ? Number(b.maxDiscount) : null } : {}),
        ...(b.usageLimit !== undefined ? { usageLimit: b.usageLimit ? Number(b.usageLimit) : null } : {}),
        ...(b.startDate !== undefined ? { startDate: new Date(b.startDate) } : {}),
        ...(b.endDate !== undefined ? { endDate: new Date(b.endDate) } : {}),
        ...(b.isActive !== undefined ? { isActive: Boolean(b.isActive) } : {}),
      },
    });
    return sendSuccess(res, coupon, 'Coupon updated successfully');
  } catch (error) {
    next(error);
  }
});

router.delete('/coupons/:id', async (req, res, next) => {
  try {
    await prisma.coupon.update({ where: { id: req.params.id }, data: { deletedAt: new Date(), isActive: false } });
    return sendSuccess(res, null, 'Coupon deleted successfully');
  } catch (error) {
    next(error);
  }
});

// ==========================================
// REVIEWS ADMIN CRUD
// ==========================================
router.get('/reviews', async (_req, res, next) => {
  try {
    const reviews = await prisma.review.findMany({
      where: { deletedAt: null },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true } },
        product: { select: { id: true, name: true, sku: true, images: { take: 1 } } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, reviews);
  } catch (error) {
    next(error);
  }
});

router.put('/reviews/:id', async (req, res, next) => {
  try {
    const review = await prisma.review.update({
      where: { id: req.params.id },
      data: req.body,
    });
    return sendSuccess(res, review, 'Review updated successfully');
  } catch (error) {
    next(error);
  }
});

router.delete('/reviews/:id', async (req, res, next) => {
  try {
    await prisma.review.update({
      where: { id: req.params.id },
      data: { deletedAt: new Date() },
    });
    return sendSuccess(res, null, 'Review deleted successfully');
  } catch (error) {
    next(error);
  }
});

// ==========================================
// GIFT CARDS ADMIN CRUD
// ==========================================
router.get('/gift-cards', async (_req, res, next) => {
  try {
    const giftCards = await prisma.giftCard.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, giftCards);
  } catch (error) {
    next(error);
  }
});

router.post('/gift-cards', async (req, res, next) => {
  try {
    const { code, initialBalance, currentBalance, expiresAt, isActive } = req.body;
    const finalCode = (code || `GC-${Math.random().toString(36).substring(2, 10).toUpperCase()}`).trim().toUpperCase();
    const balance = parseFloat(initialBalance || currentBalance || '0');

    const giftCard = await prisma.giftCard.create({
      data: {
        code: finalCode,
        initialBalance: balance,
        currentBalance: currentBalance !== undefined ? parseFloat(currentBalance) : balance,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
        isActive: isActive !== undefined ? isActive : true,
      },
    });
    return sendSuccess(res, giftCard, 'Gift card created successfully', 201);
  } catch (error) {
    next(error);
  }
});

router.put('/gift-cards/:id', async (req, res, next) => {
  try {
    const giftCard = await prisma.giftCard.update({
      where: { id: req.params.id },
      data: req.body,
    });
    return sendSuccess(res, giftCard, 'Gift card updated successfully');
  } catch (error) {
    next(error);
  }
});

router.delete('/gift-cards/:id', async (req, res, next) => {
  try {
    await prisma.giftCard.update({
      where: { id: req.params.id },
      data: { deletedAt: new Date(), isActive: false },
    });
    return sendSuccess(res, null, 'Gift card deleted successfully');
  } catch (error) {
    next(error);
  }
});

// ==========================================
// RETURNS & EXCHANGES MANAGEMENT
// ==========================================
router.get('/returns', async (_req, res, next) => {
  try {
    const rows = await prisma.returnRequest.findMany({
      where: { deletedAt: null },
      include: {
        order: { select: { orderNumber: true, grandTotal: true } },
        user: { select: { firstName: true, lastName: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, rows);
  } catch (error) {
    next(error);
  }
});

router.put('/returns/:id', async (req, res, next) => {
  try {
    const { status, comments } = req.body;
    const updated = await prisma.returnRequest.update({
      where: { id: req.params.id },
      data: {
        ...(status ? { status: String(status).toUpperCase() as any } : {}),
        ...(comments !== undefined ? { comments } : {}),
      },
    });
    return sendSuccess(res, updated, 'Return request updated');
  } catch (error) {
    next(error);
  }
});

router.get('/exchanges', async (_req, res, next) => {
  try {
    const rows = await prisma.exchangeRequest.findMany({
      where: { deletedAt: null },
      include: {
        order: { select: { orderNumber: true, grandTotal: true } },
        user: { select: { firstName: true, lastName: true, email: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, rows);
  } catch (error) {
    next(error);
  }
});

router.put('/exchanges/:id', async (req, res, next) => {
  try {
    const { status } = req.body;
    const updated = await prisma.exchangeRequest.update({
      where: { id: req.params.id },
      data: { ...(status ? { status: String(status).toUpperCase() as any } : {}) },
    });
    return sendSuccess(res, updated, 'Exchange request updated');
  } catch (error) {
    next(error);
  }
});

// ==========================================
// SUPPORT TICKETS MANAGEMENT
// ==========================================
router.get('/tickets', async (_req, res, next) => {
  try {
    const rows = await prisma.supportTicket.findMany({
      where: { deletedAt: null },
      include: { user: { select: { id: true, firstName: true, lastName: true, email: true } } },
      orderBy: { updatedAt: 'desc' },
    });
    return sendSuccess(res, rows);
  } catch (error) {
    next(error);
  }
});

router.post('/tickets/:id/reply', async (req: AuthenticatedRequest, res, next) => {
  try {
    const ticket = await prisma.supportTicket.findUnique({ where: { id: req.params.id } });
    if (!ticket) return sendError(res, 'Ticket not found', 404);
    const messages = Array.isArray(ticket.messages) ? [...(ticket.messages as any[])] : [];
    messages.push({
      sender: 'admin',
      senderEmail: req.user?.email || 'Support',
      message: req.body.message || req.body.reply || '',
      timestamp: new Date().toISOString(),
    });
    const updated = await prisma.supportTicket.update({
      where: { id: ticket.id },
      data: {
        messages,
        status: req.body.status ? String(req.body.status).toUpperCase() as any : 'WAITING_FOR_CUSTOMER',
      },
    });
    return sendSuccess(res, updated, 'Reply sent');
  } catch (error) {
    next(error);
  }
});

router.put('/tickets/:id/status', async (req, res, next) => {
  try {
    const status = String(req.body.status || 'OPEN').toUpperCase().replace(/\s+/g, '_');
    const updated = await prisma.supportTicket.update({
      where: { id: req.params.id },
      data: { status: status as any },
    });
    return sendSuccess(res, updated, 'Ticket status updated');
  } catch (error) {
    next(error);
  }
});

// ==========================================
// ACTIVITY LOGS & STORE SETTINGS
// ==========================================
router.get('/activity', async (_req, res, next) => {
  try {
    const logs = await prisma.activityLog.findMany({
      where: { deletedAt: null },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return sendSuccess(res, logs);
  } catch (error) {
    next(error);
  }
});

router.post('/activity', async (req: AuthenticatedRequest, res, next) => {
  try {
    const created = await prisma.activityLog.create({
      data: {
        userId: req.user?.userId || null,
        action: String(req.body?.action || req.body?.type || 'ADMIN_ACTION'),
        details: req.body || {},
        ipAddress: req.ip || null,
      },
    });
    return sendSuccess(res, created, 'Activity logged', 201);
  } catch (error) {
    next(error);
  }
});

router.get('/settings', async (_req, res, next) => {
  try {
    let settings = await prisma.settings.findFirst();
    if (!settings) {
      settings = await prisma.settings.create({ data: {} });
    }
    return sendSuccess(res, settings);
  } catch (error) {
    next(error);
  }
});

router.put('/settings', async (req, res, next) => {
  try {
    let settings = await prisma.settings.findFirst();
    if (!settings) {
      settings = await prisma.settings.create({ data: req.body });
    } else {
      settings = await prisma.settings.update({ where: { id: settings.id }, data: req.body });
    }
    return sendSuccess(res, settings, 'Settings updated successfully');
  } catch (error) {
    next(error);
  }
});

export default router;
