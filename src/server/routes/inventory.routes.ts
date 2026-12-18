import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../prisma';
import { sendSuccess, sendError } from '../utils/response';
import { requireAdmin } from '../middlewares/auth.middleware';

const router = Router();

router.use(requireAdmin);

// GET /api/inventory - Get all inventory with variant and product details
router.get('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const items = await prisma.inventory.findMany({
      where: { deletedAt: null },
      include: {
        variant: {
          include: {
            product: {
              include: { images: true, category: true },
            },
          },
        },
      },
      orderBy: { updatedAt: 'desc' },
    });
    return sendSuccess(res, items);
  } catch (error) {
    next(error);
  }
});

// GET /api/inventory/history - Get inventory transaction logs
router.get('/history', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { variantId, inventoryId } = req.query;
    const where: any = { deletedAt: null };
    if (variantId) where.inventory = { variantId: String(variantId) };
    if (inventoryId) where.inventoryId = String(inventoryId);

    const history = await prisma.inventoryHistory.findMany({
      where,
      include: {
        inventory: {
          include: {
            variant: {
              include: { product: true },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return sendSuccess(res, history);
  } catch (error) {
    next(error);
  }
});

// PUT /api/inventory/:variantId - Adjust stock & record audit history (accepts variantId or productId)
router.put('/:variantId', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const idOrProduct = req.params.variantId;
    const { quantity, action, notes, warehouseLocation, lowStockAlert } = req.body;

    const qtyNumber = Number(quantity);
    if (isNaN(qtyNumber)) {
      return sendError(res, 'Quantity must be a valid number', 400);
    }

    const result = await prisma.$transaction(async (tx) => {
      let resolvedVariantId = idOrProduct;
      let inv = await tx.inventory.findUnique({ where: { variantId: idOrProduct } });

      if (!inv) {
        const variant = await tx.productVariant.findFirst({
          where: { OR: [{ id: idOrProduct }, { productId: idOrProduct }], deletedAt: null },
          include: { inventory: true },
        });
        if (variant) {
          resolvedVariantId = variant.id;
          inv = variant.inventory;
        }
      }

      if (!inv) {
        inv = await tx.inventory.create({
          data: {
            variantId: resolvedVariantId,
            quantity: Math.max(0, qtyNumber),
            lowStockAlert: lowStockAlert || 5,
            warehouseLocation,
          },
        });
      } else {
        const newQty = action === 'ADJUSTMENT' ? Math.max(0, qtyNumber) : Math.max(0, inv.quantity + qtyNumber);
        inv = await tx.inventory.update({
          where: { id: inv.id },
          data: {
            quantity: newQty,
            lowStockAlert: lowStockAlert !== undefined ? lowStockAlert : inv.lowStockAlert,
            warehouseLocation: warehouseLocation !== undefined ? warehouseLocation : inv.warehouseLocation,
          },
        });
      }

      const history = await tx.inventoryHistory.create({
        data: {
          inventoryId: inv.id,
          changeQty: qtyNumber,
          action: action || 'ADJUSTMENT',
          notes: notes || 'Manual stock adjustment',
        },
      });

      return { inventory: inv, history };
    });

    return sendSuccess(res, result, 'Inventory updated successfully');
  } catch (error) {
    next(error);
  }
});

export default router;
