import { Router, Response, NextFunction } from 'express';
import { prisma } from '../prisma';
import { sendSuccess, sendError } from '../utils/response';
import { authenticateUser, AuthenticatedRequest } from '../middlewares/auth.middleware';

const router = Router();

router.use(authenticateUser);

// GET /api/cart - Get user cart
const handleGetCart = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const authUserId = req.user!.userId;
    const paramUserId = req.params.userId;
    if (paramUserId && paramUserId !== authUserId && !req.user!.isAdmin && req.user!.role !== 'ADMIN') {
      return sendError(res, 'Access denied to another user cart', 403);
    }
    const userId = paramUserId || authUserId;

    let cart = await prisma.cart.findFirst({
      where: { userId },
      include: {
        items: {
          where: { deletedAt: null },
          include: {
            product: {
              include: {
                images: true,
              },
            },
            variant: {
              include: {
                inventory: true,
              },
            },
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
              variant: { include: { inventory: true } },
            },
          },
        },
      });
    }

    return sendSuccess(res, cart, 'Cart retrieved successfully');
  } catch (error) {
    next(error);
  }
};

router.get('/', handleGetCart);
router.get('/:userId', handleGetCart);

// POST /api/cart/items - Add item to cart
router.post('/items', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;

    const { productId, variantId, quantity: rawQty, selectedColor, selectedColorHex, isSavedForLater } = req.body;
    const quantity = parseInt(rawQty || '1', 10);

    if (isNaN(quantity) || quantity <= 0) {
      return sendError(res, 'Quantity must be a positive integer greater than zero', 400);
    }

    if (!productId) {
      return sendError(res, 'Product ID is required', 400);
    }

    const product = await prisma.product.findFirst({
      where: { OR: [{ id: productId }, { slug: productId }, { sku: productId }], deletedAt: null },
      include: {
        variants: {
          where: { deletedAt: null },
          include: { inventory: true },
        },
      },
    });

    if (!product || !product.isActive) {
      return sendError(res, 'Product is unavailable, out of stock, or archived', 400);
    }

    let targetVariant = null;
    if (variantId) {
      targetVariant = product.variants.find((v) => v.id === variantId) || null;
      if (!targetVariant) {
        targetVariant = await prisma.productVariant.findUnique({
          where: { id: variantId },
          include: { inventory: true },
        });
      }
    }

    if (!targetVariant) {
      if (product.variants.length > 0) {
        targetVariant = product.variants[0];
      } else {
        targetVariant = await prisma.productVariant.create({
          data: {
            productId: product.id,
            name: selectedColor || 'Standard',
            sku: product.sku ? `${product.sku}-std-${Date.now()}` : `SKU-${Date.now()}`,
            price: product.basePrice,
            comparePrice: product.comparePrice,
            attributes: selectedColor ? { Color: selectedColor } : {},
          },
          include: { inventory: true },
        });
      }
    }

    const stockQty = targetVariant.inventory
      ? targetVariant.inventory.quantity - targetVariant.inventory.reservedStock
      : 999;

    const savedFlag = Boolean(isSavedForLater);

    const result = await prisma.$transaction(async (tx) => {
      let cart = await tx.cart.findFirst({ where: { userId } });
      if (!cart) {
        cart = await tx.cart.create({ data: { userId } });
      }

      const existingItem = await tx.cartItem.findFirst({
        where: {
          cartId: cart.id,
          productId: product.id,
          variantId: targetVariant.id,
          selectedColor: selectedColor || null,
          isSavedForLater: savedFlag,
          deletedAt: null,
        },
      });

      const totalRequestedQty = existingItem ? existingItem.quantity + quantity : quantity;
      if (!savedFlag && stockQty < totalRequestedQty) {
        throw new Error(`Requested quantity exceeds available stock (${stockQty} units remaining)`);
      }

      if (existingItem) {
        return await tx.cartItem.update({
          where: { id: existingItem.id },
          data: {
            quantity: totalRequestedQty,
            ...(selectedColorHex !== undefined && { selectedColorHex }),
          },
          include: { product: { include: { images: true } }, variant: true },
        });
      } else {
        return await tx.cartItem.create({
          data: {
            cartId: cart.id,
            productId: product.id,
            variantId: targetVariant.id,
            quantity: totalRequestedQty,
            selectedColor: selectedColor || null,
            selectedColorHex: selectedColorHex || null,
            isSavedForLater: savedFlag,
          },
          include: { product: { include: { images: true } }, variant: true },
        });
      }
    });

    return sendSuccess(res, result, 'Item added to cart successfully');
  } catch (error: any) {
    return sendError(res, error.message || 'Failed to add item to cart', 400);
  }
});

// PUT /api/cart/items/:id - Update item quantity / save state
router.put('/items/:id', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const { id } = req.params;
    const { quantity: rawQty, isSavedForLater } = req.body;

    const cartItem = await prisma.cartItem.findUnique({
      where: { id },
      include: {
        cart: true,
        product: true,
        variant: { include: { inventory: true } },
      },
    });

    if (!cartItem || cartItem.cart.userId !== userId || cartItem.deletedAt) {
      return sendError(res, 'Cart item not found', 404);
    }

    if (rawQty !== undefined) {
      const quantity = parseInt(rawQty, 10);
      if (isNaN(quantity) || quantity <= 0) {
        await prisma.cartItem.delete({ where: { id } });
        return sendSuccess(res, null, 'Item removed from cart');
      }

      const stockQty = cartItem.variant?.inventory
        ? cartItem.variant.inventory.quantity - cartItem.variant.inventory.reservedStock
        : 999;

      if (!(isSavedForLater ?? cartItem.isSavedForLater) && quantity > stockQty) {
        return sendError(res, `Requested quantity exceeds available stock (${stockQty} units remaining)`, 400);
      }

      const updatedItem = await prisma.cartItem.update({
        where: { id },
        data: {
          quantity,
          ...(typeof isSavedForLater === 'boolean' && { isSavedForLater }),
        },
        include: { product: { include: { images: true } }, variant: true },
      });

      return sendSuccess(res, updatedItem, 'Cart item updated');
    }

    const updatedItem = await prisma.cartItem.update({
      where: { id },
      data: {
        ...(typeof isSavedForLater === 'boolean' && { isSavedForLater }),
      },
      include: { product: { include: { images: true } }, variant: true },
    });

    return sendSuccess(res, updatedItem, 'Cart item updated');
  } catch (error) {
    next(error);
  }
});

// POST /api/cart/save-for-later - Move active cart item to saved-for-later
router.post('/save-for-later', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const { itemId, productId, selectedColor } = req.body;

    const cart = await prisma.cart.findFirst({ where: { userId } });
    if (!cart) return sendError(res, 'Cart not found', 404);

    let target = itemId
      ? await prisma.cartItem.findFirst({ where: { id: itemId, cartId: cart.id, deletedAt: null } })
      : await prisma.cartItem.findFirst({
          where: {
            cartId: cart.id,
            productId,
            ...(selectedColor ? { selectedColor } : {}),
            isSavedForLater: false,
            deletedAt: null,
          },
        });

    if (!target) return sendError(res, 'Cart item not found', 404);

    const updated = await prisma.cartItem.update({
      where: { id: target.id },
      data: { isSavedForLater: true },
      include: { product: { include: { images: true } }, variant: true },
    });

    return sendSuccess(res, updated, 'Item saved for later');
  } catch (error) {
    next(error);
  }
});

// POST /api/cart/move-to-cart - Move saved-for-later item back to cart
router.post('/move-to-cart', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const { itemId, productId } = req.body;

    const cart = await prisma.cart.findFirst({ where: { userId } });
    if (!cart) return sendError(res, 'Cart not found', 404);

    let target = itemId
      ? await prisma.cartItem.findFirst({ where: { id: itemId, cartId: cart.id, deletedAt: null } })
      : await prisma.cartItem.findFirst({
          where: { cartId: cart.id, productId, isSavedForLater: true, deletedAt: null },
        });

    if (!target) return sendError(res, 'Saved item not found', 404);

    const updated = await prisma.cartItem.update({
      where: { id: target.id },
      data: { isSavedForLater: false },
      include: { product: { include: { images: true } }, variant: true },
    });

    return sendSuccess(res, updated, 'Item moved to bag');
  } catch (error) {
    next(error);
  }
});

// POST /api/cart/sync - Merge guest local cart/saved items into MySQL on login
router.post('/sync', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const { items = [], savedForLater = [] } = req.body || {};

    let cart = await prisma.cart.findFirst({ where: { userId } });
    if (!cart) {
      cart = await prisma.cart.create({ data: { userId } });
    }

    const processList = async (list: any[], isSaved: boolean) => {
      for (const entry of list) {
        const pid = entry?.productId || entry?.product?.id;
        if (!pid) continue;
        const product = await prisma.product.findFirst({
          where: { OR: [{ id: pid }, { slug: pid }, { sku: pid }], isActive: true, deletedAt: null },
          include: { variants: { where: { deletedAt: null } } },
        });
        if (!product) continue;

        let variant = product.variants[0];
        if (!variant) {
          variant = await prisma.productVariant.create({
            data: {
              productId: product.id,
              name: entry.selectedColor || 'Standard',
              sku: `${product.sku}-std-${Date.now()}`,
              price: product.basePrice,
              attributes: {},
            },
          });
        }

        const existing = await prisma.cartItem.findFirst({
          where: {
            cartId: cart!.id,
            productId: product.id,
            variantId: variant.id,
            selectedColor: entry.selectedColor || null,
            isSavedForLater: isSaved,
            deletedAt: null,
          },
        });

        const qty = Math.max(1, parseInt(entry.quantity || '1', 10));
        if (existing) {
          await prisma.cartItem.update({
            where: { id: existing.id },
            data: { quantity: isSaved ? 1 : existing.quantity + qty },
          });
        } else {
          await prisma.cartItem.create({
            data: {
              cartId: cart!.id,
              productId: product.id,
              variantId: variant.id,
              quantity: isSaved ? 1 : qty,
              selectedColor: entry.selectedColor || null,
              selectedColorHex: entry.selectedColorHex || null,
              isSavedForLater: isSaved,
            },
          });
        }
      }
    };

    if (Array.isArray(items)) await processList(items, false);
    if (Array.isArray(savedForLater)) await processList(savedForLater, true);

    const updatedCart = await prisma.cart.findFirst({
      where: { id: cart.id },
      include: {
        items: {
          where: { deletedAt: null },
          include: {
            product: { include: { images: true } },
            variant: { include: { inventory: true } },
          },
        },
      },
    });

    return sendSuccess(res, updatedCart, 'Cart synchronized successfully');
  } catch (error) {
    next(error);
  }
});

// DELETE /api/cart/items/:id - Remove single cart item
router.delete('/items/:id', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const { id } = req.params;
    const cartItem = await prisma.cartItem.findUnique({
      where: { id },
      include: { cart: true },
    });

    if (!cartItem || cartItem.cart.userId !== userId) {
      return sendError(res, 'Cart item not found', 404);
    }

    await prisma.cartItem.delete({ where: { id } });
    return sendSuccess(res, null, 'Cart item removed successfully');
  } catch (error) {
    next(error);
  }
});

// DELETE /api/cart - Clear active cart items (preserve savedForLater unless ?all=true)
router.delete('/', async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const clearAll = req.query.all === 'true';

    const cart = await prisma.cart.findFirst({ where: { userId } });
    if (cart) {
      await prisma.cartItem.deleteMany({
        where: clearAll ? { cartId: cart.id } : { cartId: cart.id, isSavedForLater: false },
      });
    }

    return sendSuccess(res, null, 'Cart cleared successfully');
  } catch (error) {
    next(error);
  }
});

export default router;
