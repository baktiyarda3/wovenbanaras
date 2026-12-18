import { Router, Response, NextFunction } from 'express';
import { prisma } from '../prisma';
import { sendSuccess, sendError } from '../utils/response';
import { authenticateUser, AuthenticatedRequest } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticateUser);

// GET /api/wishlist & GET /api/wishlist/:userId
const handleGetWishlist = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const authUserId = req.user!.userId;
    const paramUserId = req.params.userId;
    if (paramUserId && paramUserId !== authUserId && !req.user!.isAdmin && req.user!.role !== 'ADMIN') {
      return sendError(res, 'Access denied to another user wishlist', 403);
    }
    const userId = paramUserId || authUserId;

    let wishlist = await prisma.wishlist.findFirst({
      where: { userId },
      include: {
        items: {
          where: { deletedAt: null },
          include: {
            product: {
              include: { images: true },
            },
            variant: true,
          },
        },
      },
    });

    if (!wishlist) {
      wishlist = await prisma.wishlist.create({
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

    return sendSuccess(res, wishlist, 'Wishlist retrieved successfully');
  } catch (error) {
    next(error);
  }
};

router.get('/', handleGetWishlist);
router.get('/:userId', handleGetWishlist);

// POST /api/wishlist & POST /api/wishlist/items - Add product to wishlist
const handleAddWishlistItem = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;

    const { productId, variantId } = req.body;
    if (!productId) {
      return sendError(res, 'Product ID is required', 400);
    }

    const product = await prisma.product.findFirst({
      where: { OR: [{ id: productId }, { slug: productId }, { sku: productId }], deletedAt: null },
      include: { variants: { where: { deletedAt: null } } },
    });

    if (!product || !product.isActive) {
      return sendError(res, 'Product not found or unavailable', 404);
    }

    let selectedVariantId = variantId;
    if (!selectedVariantId) {
      if (product.variants.length > 0) {
        selectedVariantId = product.variants[0].id;
      } else {
        const newVar = await prisma.productVariant.create({
          data: {
            productId: product.id,
            name: 'Standard',
            sku: product.sku ? `${product.sku}-std-w-${Date.now()}` : `SKU-${Date.now()}`,
            price: product.basePrice,
            attributes: {},
          },
        });
        selectedVariantId = newVar.id;
      }
    }

    let wishlist = await prisma.wishlist.findFirst({ where: { userId } });
    if (!wishlist) {
      wishlist = await prisma.wishlist.create({ data: { userId } });
    }

    const existing = await prisma.wishlistItem.findFirst({
      where: {
        wishlistId: wishlist.id,
        productId: product.id,
        deletedAt: null,
      },
    });

    if (existing) {
      return sendSuccess(res, { item: existing, added: false }, 'Product is already in wishlist');
    }

    const newItem = await prisma.wishlistItem.create({
      data: {
        wishlistId: wishlist.id,
        productId: product.id,
        variantId: selectedVariantId,
      },
      include: { product: { include: { images: true } }, variant: true },
    });

    return sendSuccess(res, { item: newItem, added: true }, 'Product added to wishlist', 201);
  } catch (error) {
    next(error);
  }
};

router.post('/', handleAddWishlistItem);
router.post('/items', handleAddWishlistItem);

// POST /api/wishlist/sync - Merge guest wishlist productIds into MySQL
router.post('/sync', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const { productIds } = req.body || {};
    if (!Array.isArray(productIds)) {
      return sendError(res, 'productIds array is required', 400);
    }

    let wishlist = await prisma.wishlist.findFirst({ where: { userId } });
    if (!wishlist) {
      wishlist = await prisma.wishlist.create({ data: { userId } });
    }

    for (const pid of productIds) {
      if (!pid || typeof pid !== 'string') continue;
      const product = await prisma.product.findFirst({
        where: { OR: [{ id: pid }, { slug: pid }, { sku: pid }], isActive: true, deletedAt: null },
        include: { variants: { where: { deletedAt: null } } },
      });
      if (!product) continue;
      const existing = await prisma.wishlistItem.findFirst({
        where: { wishlistId: wishlist.id, productId: product.id, deletedAt: null },
      });
      if (existing) continue;

      let variantId = product.variants[0]?.id;
      if (!variantId) {
        const v = await prisma.productVariant.create({
          data: {
            productId: product.id,
            name: 'Standard',
            sku: `${product.sku}-w-${Date.now()}`,
            price: product.basePrice,
            attributes: {},
          },
        });
        variantId = v.id;
      }

      await prisma.wishlistItem.create({
        data: { wishlistId: wishlist.id, productId: product.id, variantId },
      });
    }

    const updated = await prisma.wishlist.findFirst({
      where: { id: wishlist.id },
      include: {
        items: {
          where: { deletedAt: null },
          include: { product: { include: { images: true } }, variant: true },
        },
      },
    });
    return sendSuccess(res, updated, 'Wishlist synchronized');
  } catch (error) {
    next(error);
  }
});

// POST /api/wishlist/toggle - Toggle wishlist item
router.post('/toggle', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;

    const { productId, variantId } = req.body;
    if (!productId) {
      return sendError(res, 'Product ID is required', 400);
    }

    let wishlist = await prisma.wishlist.findFirst({ where: { userId } });
    if (!wishlist) {
      wishlist = await prisma.wishlist.create({ data: { userId } });
    }

    const existing = await prisma.wishlistItem.findFirst({
      where: {
        wishlistId: wishlist.id,
        productId,
        deletedAt: null,
      },
    });

    if (existing) {
      await prisma.wishlistItem.delete({ where: { id: existing.id } });
      return sendSuccess(res, { added: false }, 'Product removed from wishlist');
    } else {
      const product = await prisma.product.findUnique({
        where: { id: productId },
        include: { variants: true },
      });

      if (!product) {
        return sendError(res, 'Product not found', 404);
      }

      let selectedVariantId = variantId;
      if (!selectedVariantId) {
        if (product.variants.length > 0) {
          selectedVariantId = product.variants[0].id;
        } else {
          const newVar = await prisma.productVariant.create({
            data: {
              productId: product.id,
              name: 'Standard',
              sku: product.sku ? `${product.sku}-std-t-${Date.now()}` : `SKU-${Date.now()}`,
              price: product.basePrice,
              attributes: {},
            },
          });
          selectedVariantId = newVar.id;
        }
      }

      const item = await prisma.wishlistItem.create({
        data: {
          wishlistId: wishlist.id,
          productId,
          variantId: selectedVariantId,
        },
        include: { product: true },
      });

      return sendSuccess(res, { item, added: true }, 'Product added to wishlist');
    }
  } catch (error) {
    next(error);
  }
});

// DELETE /api/wishlist - Clear all items
router.delete('/', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const wishlist = await prisma.wishlist.findFirst({ where: { userId } });
    if (wishlist) {
      await prisma.wishlistItem.deleteMany({ where: { wishlistId: wishlist.id } });
    }
    return sendSuccess(res, null, 'Wishlist cleared successfully');
  } catch (error) {
    next(error);
  }
});

// DELETE /api/wishlist/items/:productId & DELETE /api/wishlist/:productId
const handleRemoveWishlistItem = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const { productId } = req.params;
    const wishlist = await prisma.wishlist.findFirst({ where: { userId } });
    if (!wishlist) {
      return sendSuccess(res, null, 'Wishlist is empty');
    }

    await prisma.wishlistItem.deleteMany({
      where: {
        wishlistId: wishlist.id,
        OR: [{ productId }, { id: productId }],
      },
    });

    return sendSuccess(res, null, 'Product removed from wishlist');
  } catch (error) {
    next(error);
  }
};

router.delete('/items/:productId', handleRemoveWishlistItem);
router.delete('/:productId', handleRemoveWishlistItem);

export default router;
