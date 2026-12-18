import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../prisma';
import { sendSuccess, sendError } from '../utils/response';
import { authenticateUser, requireAdmin, AuthenticatedRequest } from '../middlewares/auth.middleware';

const router = Router();

const DEFAULT_INTERACTION_SETTINGS = {
  wishlist: { isEnabled: true, maxItems: 100 },
  compare: { isEnabled: true, maxItems: 4 },
  recentlyViewed: { isEnabled: true, maxItems: 20 },
};

// GET /api/interactions/settings
router.get('/settings', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const cfg = await prisma.storeConfig.findUnique({ where: { key: 'interaction_settings' } });
    const val = (cfg?.value as any) || {};
    return sendSuccess(res, {
      wishlist: { ...DEFAULT_INTERACTION_SETTINGS.wishlist, ...(val.wishlist || {}) },
      compare: { ...DEFAULT_INTERACTION_SETTINGS.compare, ...(val.compare || {}) },
      recentlyViewed: { ...DEFAULT_INTERACTION_SETTINGS.recentlyViewed, ...(val.recentlyViewed || {}) },
    });
  } catch (error) {
    next(error);
  }
});

// PUT /api/interactions/settings (Admin)
router.put('/settings', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const existing = await prisma.storeConfig.findUnique({ where: { key: 'interaction_settings' } });
    const prev = (existing?.value as any) || DEFAULT_INTERACTION_SETTINGS;
    const nextVal = {
      wishlist: { ...DEFAULT_INTERACTION_SETTINGS.wishlist, ...(prev.wishlist || {}), ...(req.body?.wishlist || {}) },
      compare: { ...DEFAULT_INTERACTION_SETTINGS.compare, ...(prev.compare || {}), ...(req.body?.compare || {}) },
      recentlyViewed: {
        ...DEFAULT_INTERACTION_SETTINGS.recentlyViewed,
        ...(prev.recentlyViewed || {}),
        ...(req.body?.recentlyViewed || {}),
      },
    };
    await prisma.storeConfig.upsert({
      where: { key: 'interaction_settings' },
      update: { value: nextVal, category: 'interactions' },
      create: { key: 'interaction_settings', category: 'interactions', value: nextVal },
    });
    return sendSuccess(res, nextVal, 'Interaction settings saved');
  } catch (error) {
    next(error);
  }
});

// Compare List Routes
router.get('/compare', authenticateUser, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const items = await prisma.compareItem.findMany({
      where: { userId: req.user!.userId },
      include: { product: { include: { images: true } } },
      orderBy: { addedAt: 'desc' },
    });
    return sendSuccess(
      res,
      items.map((i) => ({
        id: i.id,
        productId: i.productId,
        userId: i.userId,
        addedAt: i.addedAt.toISOString(),
        product: i.product,
      }))
    );
  } catch (error) {
    next(error);
  }
});

router.post('/compare', authenticateUser, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { productId } = req.body || {};
    if (!productId) return sendError(res, 'productId is required', 400);

    const cfg = await prisma.storeConfig.findUnique({ where: { key: 'interaction_settings' } });
    const maxItems = (cfg?.value as any)?.compare?.maxItems || 4;

    const existing = await prisma.compareItem.findUnique({
      where: { userId_productId: { userId: req.user!.userId, productId } },
    });

    if (existing) {
      return sendSuccess(res, existing, 'Already in compare list');
    }

    const count = await prisma.compareItem.count({ where: { userId: req.user!.userId } });
    if (count >= maxItems) {
      return sendError(res, `You can only compare up to ${maxItems} products at once.`, 400);
    }

    const created = await prisma.compareItem.create({
      data: { userId: req.user!.userId, productId },
    });
    return sendSuccess(res, created, 'Added to compare list', 201);
  } catch (error) {
    next(error);
  }
});

router.post('/compare/sync', authenticateUser, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const productIds: string[] = Array.isArray(req.body?.productIds) ? req.body.productIds : [];
    for (const productId of productIds.slice(0, 4)) {
      if (!productId) continue;
      await prisma.compareItem.upsert({
        where: { userId_productId: { userId: req.user!.userId, productId } },
        update: {},
        create: { userId: req.user!.userId, productId },
      });
    }
    const items = await prisma.compareItem.findMany({ where: { userId: req.user!.userId } });
    return sendSuccess(res, items);
  } catch (error) {
    next(error);
  }
});

router.delete('/compare/:productId', authenticateUser, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    await prisma.compareItem.deleteMany({
      where: { userId: req.user!.userId, productId: req.params.productId },
    });
    return sendSuccess(res, null, 'Removed from compare list');
  } catch (error) {
    next(error);
  }
});

router.delete('/compare', authenticateUser, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    await prisma.compareItem.deleteMany({ where: { userId: req.user!.userId } });
    return sendSuccess(res, null, 'Compare list cleared');
  } catch (error) {
    next(error);
  }
});

// Recently Viewed Routes
router.get('/recently-viewed', authenticateUser, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const items = await prisma.recentlyViewedItem.findMany({
      where: { userId: req.user!.userId },
      include: { product: { include: { images: true } } },
      orderBy: { viewedAt: 'desc' },
      take: 25,
    });
    return sendSuccess(
      res,
      items.map((i) => ({
        id: i.id,
        productId: i.productId,
        userId: i.userId,
        viewedAt: i.viewedAt.toISOString(),
        product: i.product,
      }))
    );
  } catch (error) {
    next(error);
  }
});

router.post('/recently-viewed', authenticateUser, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const { productId } = req.body || {};
    if (!productId) return sendError(res, 'productId is required', 400);

    const saved = await prisma.recentlyViewedItem.upsert({
      where: { userId_productId: { userId: req.user!.userId, productId } },
      update: { viewedAt: new Date() },
      create: { userId: req.user!.userId, productId },
    });
    return sendSuccess(res, saved, 'Recently viewed recorded', 201);
  } catch (error) {
    next(error);
  }
});

router.post('/recently-viewed/sync', authenticateUser, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const items: Array<{ productId: string; viewedAt?: string }> = Array.isArray(req.body?.items) ? req.body.items : [];
    for (const item of items.slice(0, 20)) {
      if (!item?.productId) continue;
      await prisma.recentlyViewedItem.upsert({
        where: { userId_productId: { userId: req.user!.userId, productId: item.productId } },
        update: { viewedAt: item.viewedAt ? new Date(item.viewedAt) : new Date() },
        create: { userId: req.user!.userId, productId: item.productId, viewedAt: item.viewedAt ? new Date(item.viewedAt) : new Date() },
      });
    }
    const list = await prisma.recentlyViewedItem.findMany({
      where: { userId: req.user!.userId },
      orderBy: { viewedAt: 'desc' },
    });
    return sendSuccess(res, list);
  } catch (error) {
    next(error);
  }
});

router.delete('/recently-viewed', authenticateUser, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    await prisma.recentlyViewedItem.deleteMany({ where: { userId: req.user!.userId } });
    return sendSuccess(res, null, 'Recently viewed history cleared');
  } catch (error) {
    next(error);
  }
});

// Analytics event recording
router.post('/analytics', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { type, productId } = req.body || {};
    if (!type || !productId) return sendSuccess(res, { recorded: false });
    await prisma.analytics.create({
      data: {
        metric: `INTERACTION_${String(type).toUpperCase()}`,
        value: 1,
        date: new Date(),
        metadata: { productId },
      },
    });
    return sendSuccess(res, { recorded: true }, 'Interaction tracked', 201);
  } catch (error) {
    next(error);
  }
});

export default router;
