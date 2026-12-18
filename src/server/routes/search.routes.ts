import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../prisma';
import { sendSuccess, sendError } from '../utils/response';
import { authenticateUser, requireAdmin, AuthenticatedRequest } from '../middlewares/auth.middleware';

const router = Router();

const DEFAULT_SEARCH_SETTINGS = {
  isEnabled: true,
  autocompleteEnabled: true,
  maxResults: 100,
  analyticsEnabled: true,
};

// GET /api/search/settings
router.get('/settings', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const cfg = await prisma.storeConfig.findUnique({ where: { key: 'search_settings' } });
    return sendSuccess(res, { ...DEFAULT_SEARCH_SETTINGS, ...((cfg?.value as any) || {}) });
  } catch (error) {
    next(error);
  }
});

// PUT /api/search/settings (Admin)
router.put('/settings', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const existing = await prisma.storeConfig.findUnique({ where: { key: 'search_settings' } });
    const merged = { ...DEFAULT_SEARCH_SETTINGS, ...((existing?.value as any) || {}), ...(req.body || {}) };
    await prisma.storeConfig.upsert({
      where: { key: 'search_settings' },
      update: { value: merged, category: 'search' },
      create: { key: 'search_settings', category: 'search', value: merged },
    });
    return sendSuccess(res, merged, 'Search settings updated');
  } catch (error) {
    next(error);
  }
});

// GET /api/search/trending
router.get('/trending', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const items = await prisma.trendingSearch.findMany({
      where: { isActive: true },
      orderBy: [{ isPinned: 'desc' }, { searchCount: 'desc' }],
      take: 20,
    });
    return sendSuccess(
      res,
      items.map((i) => ({
        id: i.id,
        keyword: i.term,
        score: i.searchCount,
        clickCount: i.clickCount,
        isPinned: i.isPinned,
        isActive: i.isActive,
      }))
    );
  } catch (error) {
    next(error);
  }
});

router.post('/trending', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const keyword = String(req.body?.keyword || req.body?.term || '').trim();
    if (!keyword) return sendError(res, 'keyword is required', 400);
    const saved = await prisma.trendingSearch.upsert({
      where: { term: keyword },
      update: {
        searchCount: Number(req.body?.score ?? req.body?.searchCount ?? 1),
        isPinned: req.body?.isPinned !== undefined ? Boolean(req.body.isPinned) : false,
        isActive: req.body?.isActive !== undefined ? Boolean(req.body.isActive) : true,
        lastSearchedAt: new Date(),
      },
      create: {
        term: keyword,
        searchCount: Number(req.body?.score ?? req.body?.searchCount ?? 1),
        isPinned: Boolean(req.body?.isPinned),
        isActive: req.body?.isActive !== undefined ? Boolean(req.body.isActive) : true,
      },
    });
    return sendSuccess(res, { id: saved.id, keyword: saved.term, score: saved.searchCount }, 'Trending search saved', 201);
  } catch (error) {
    next(error);
  }
});

router.delete('/trending/:id', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await prisma.trendingSearch.delete({ where: { id: req.params.id } });
    return sendSuccess(res, null, 'Trending search deleted');
  } catch (error) {
    next(error);
  }
});

// GET /api/search/popular
router.get('/popular', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const rows = await prisma.popularSearch.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'desc' }, { updatedAt: 'desc' }],
      take: 20,
    });
    return sendSuccess(
      res,
      rows.map((r) => ({
        id: r.id,
        keyword: r.term,
        count: r.sortOrder,
        category: r.category,
      }))
    );
  } catch (error) {
    next(error);
  }
});

// Synonyms CRUD
router.get('/synonyms', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const rows = await prisma.searchSynonym.findMany({
      where: { isActive: true },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(
      res,
      rows.map((r) => ({
        id: r.id,
        word: r.term,
        synonyms: Array.isArray(r.synonyms) ? r.synonyms : [],
      }))
    );
  } catch (error) {
    next(error);
  }
});

router.post('/synonyms', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const word = String(req.body?.word || req.body?.term || '').trim().toLowerCase();
    const synonyms = Array.isArray(req.body?.synonyms) ? req.body.synonyms : [];
    if (!word) return sendError(res, 'word is required', 400);

    const saved = await prisma.searchSynonym.upsert({
      where: { term: word },
      update: { synonyms, isActive: true },
      create: { term: word, synonyms, isActive: true },
    });
    return sendSuccess(res, { id: saved.id, word: saved.term, synonyms: saved.synonyms }, 'Synonym saved', 201);
  } catch (error) {
    next(error);
  }
});

router.delete('/synonyms/:id', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await prisma.searchSynonym.delete({ where: { id: req.params.id } });
    return sendSuccess(res, null, 'Synonym deleted');
  } catch (error) {
    next(error);
  }
});

// Search History (authenticated customer)
router.get('/history', authenticateUser, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const rows = await prisma.searchHistory.findMany({
      where: { userId: req.user!.userId },
      orderBy: { createdAt: 'desc' },
      take: 10,
    });
    return sendSuccess(res, rows.map((r) => r.query));
  } catch (error) {
    next(error);
  }
});

router.post('/history', authenticateUser, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const keyword = String(req.body?.keyword || req.body?.query || '').trim().toLowerCase();
    if (!keyword) return sendError(res, 'keyword is required', 400);
    const saved = await prisma.searchHistory.create({
      data: {
        userId: req.user!.userId,
        query: keyword,
        resultsCount: Number(req.body?.resultsCount ?? 0),
        filters: req.body?.filters ?? null,
      },
    });
    return sendSuccess(res, saved, 'Search history recorded', 201);
  } catch (error) {
    next(error);
  }
});

router.delete('/history', authenticateUser, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    await prisma.searchHistory.deleteMany({ where: { userId: req.user!.userId } });
    return sendSuccess(res, null, 'Search history cleared');
  } catch (error) {
    next(error);
  }
});

// Search Analytics
router.post('/analytics', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const keyword = String(req.body?.keyword || req.body?.query || '').trim().toLowerCase();
    if (!keyword) return sendSuccess(res, { recorded: false });

    const existingPopular = await prisma.popularSearch.findUnique({ where: { term: keyword } });
    if (existingPopular) {
      await prisma.popularSearch.update({
        where: { id: existingPopular.id },
        data: { sortOrder: { increment: 1 } },
      });
    } else {
      await prisma.popularSearch.create({
        data: { term: keyword, sortOrder: 1, isActive: true },
      });
    }

    await prisma.searchAnalytic.create({
      data: {
        query: keyword,
        resultsCount: Number(req.body?.resultsCount ?? 0),
        clickedProductId: req.body?.clickedProductId || null,
        userId: req.body?.userId || null,
        sessionId: req.body?.sessionId || null,
      },
    });

    return sendSuccess(res, { recorded: true }, 'Search analytic logged', 201);
  } catch (error) {
    next(error);
  }
});

router.get('/analytics', requireAdmin, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const [recent, popular, trending] = await Promise.all([
      prisma.searchAnalytic.findMany({ orderBy: { createdAt: 'desc' }, take: 100 }),
      prisma.popularSearch.findMany({ orderBy: { sortOrder: 'desc' }, take: 20 }),
      prisma.trendingSearch.findMany({ orderBy: { searchCount: 'desc' }, take: 20 }),
    ]);
    return sendSuccess(res, { recent, popular, trending });
  } catch (error) {
    next(error);
  }
});

// GET /api/search/query?q=...
router.get('/query', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const rawQ = String(req.query.q || '').trim().toLowerCase();
    if (!rawQ) return sendSuccess(res, { products: [], categories: [] });

    const synonymRow = await prisma.searchSynonym.findFirst({
      where: { term: rawQ, isActive: true },
    });
    const extraTerms: string[] = synonymRow && Array.isArray(synonymRow.synonyms)
      ? (synonymRow.synonyms as string[]).map((s) => String(s).trim()).filter(Boolean)
      : [];
    const terms = [rawQ, ...extraTerms];

    const [products, categories] = await Promise.all([
      prisma.product.findMany({
        where: {
          isActive: true,
          deletedAt: null,
          OR: terms.flatMap((t) => [
            { name: { contains: t } },
            { description: { contains: t } },
            { sku: { contains: t } },
          ]),
        },
        include: { images: true, category: true, variants: { include: { inventory: true } } },
        take: 50,
      }),
      prisma.category.findMany({
        where: {
          isActive: true,
          deletedAt: null,
          OR: terms.map((t) => ({ name: { contains: t } })),
        },
        take: 10,
      }),
    ]);

    return sendSuccess(res, { products, categories });
  } catch (error) {
    next(error);
  }
});

export default router;
