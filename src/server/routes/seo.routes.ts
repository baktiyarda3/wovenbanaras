import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../prisma';
import { sendSuccess, sendError } from '../utils/response';
import { requireAdmin } from '../middlewares/auth.middleware';

const router = Router();

const DEFAULT_GLOBAL_SEO = {
  id: 'global',
  siteTitle: 'Woven Banaras Atelier',
  metaDescription: 'The Curated Luxury Saree House',
  keywords: 'saree, silk, luxury, wovenbanaras',
  canonicalUrl: 'https://wovenbanaras.atelier',
  robotsIndex: true,
  robotsFollow: true,
  authorName: 'Woven Banaras',
  themeColor: '#000000',
  ogImage: '',
  twitterImage: '',
  favicon: '',
  appleTouchIcon: '',
  robotsTxt: 'User-agent: *\nAllow: /',
  sitemapXml: '',
};

// GET /api/seo/global
router.get('/global', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const cfg = await prisma.storeConfig.findUnique({ where: { key: 'seo_global' } });
    return sendSuccess(res, { ...DEFAULT_GLOBAL_SEO, ...((cfg?.value as any) || {}) });
  } catch (error) {
    next(error);
  }
});

router.put('/global', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const existing = await prisma.storeConfig.findUnique({ where: { key: 'seo_global' } });
    const merged = { ...DEFAULT_GLOBAL_SEO, ...((existing?.value as any) || {}), ...(req.body || {}) };
    await prisma.storeConfig.upsert({
      where: { key: 'seo_global' },
      update: { value: merged, category: 'seo' },
      create: { key: 'seo_global', category: 'seo', value: merged },
    });
    return sendSuccess(res, merged, 'Global SEO settings saved');
  } catch (error) {
    next(error);
  }
});

// GET /api/seo/resolve?pageId=...&productId=...&categoryId=...
router.get('/resolve', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const pageId = req.query.pageId ? String(req.query.pageId) : undefined;
    const productId = req.query.productId ? String(req.query.productId) : undefined;
    const categoryId = req.query.categoryId ? String(req.query.categoryId) : undefined;

    const [globalCfg, pageRec, productRec, categoryRec] = await Promise.all([
      prisma.storeConfig.findUnique({ where: { key: 'seo_global' } }),
      pageId ? prisma.pageSeo.findUnique({ where: { pageKey: pageId } }) : Promise.resolve(null),
      productId ? prisma.productSeo.findUnique({ where: { productId } }) : Promise.resolve(null),
      categoryId ? prisma.categorySeo.findUnique({ where: { categoryId } }) : Promise.resolve(null),
    ]);

    return sendSuccess(res, {
      globalSeo: { ...DEFAULT_GLOBAL_SEO, ...((globalCfg?.value as any) || {}) },
      specificSeo: pageRec || productRec || categoryRec || null,
    });
  } catch (error) {
    next(error);
  }
});

// Page SEO CRUD
router.get('/pages', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const rows = await prisma.pageSeo.findMany({ orderBy: { pageKey: 'asc' } });
    return sendSuccess(
      res,
      rows.map((r) => ({
        id: r.pageKey,
        dbId: r.id,
        pageName: r.pageKey,
        slug: r.slug,
        metaTitle: r.title || '',
        metaDescription: r.metaDescription || '',
        keywords: r.keywords || '',
        canonicalUrl: r.canonicalUrl || '',
        ogTitle: r.ogTitle || '',
        ogDescription: r.ogDescription || '',
        ogImage: r.ogImage || '',
        twitterTitle: r.ogTitle || '',
        twitterDescription: r.ogDescription || '',
        twitterImage: r.ogImage || '',
      }))
    );
  } catch (error) {
    next(error);
  }
});

router.put('/pages/:pageKey', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const pageKey = String(req.params.pageKey || req.body?.id || '').trim();
    if (!pageKey) return sendError(res, 'pageKey is required', 400);

    const b = req.body || {};
    const saved = await prisma.pageSeo.upsert({
      where: { pageKey },
      update: {
        slug: b.slug ?? null,
        title: b.metaTitle ?? b.title ?? null,
        metaDescription: b.metaDescription ?? null,
        keywords: b.keywords ?? null,
        ogTitle: b.ogTitle ?? null,
        ogDescription: b.ogDescription ?? null,
        ogImage: b.ogImage ?? null,
        canonicalUrl: b.canonicalUrl ?? null,
        robots: b.robots ?? null,
        schemaMarkup: b.schemaMarkup ?? null,
      },
      create: {
        pageKey,
        slug: b.slug ?? null,
        title: b.metaTitle ?? b.title ?? null,
        metaDescription: b.metaDescription ?? null,
        keywords: b.keywords ?? null,
        ogTitle: b.ogTitle ?? null,
        ogDescription: b.ogDescription ?? null,
        ogImage: b.ogImage ?? null,
        canonicalUrl: b.canonicalUrl ?? null,
        robots: b.robots ?? null,
        schemaMarkup: b.schemaMarkup ?? null,
      },
    });
    return sendSuccess(res, { id: saved.pageKey, ...saved }, 'Page SEO saved');
  } catch (error) {
    next(error);
  }
});

router.delete('/pages/:pageKey', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await prisma.pageSeo.deleteMany({
      where: { OR: [{ pageKey: req.params.pageKey }, { id: req.params.pageKey }] },
    });
    return sendSuccess(res, null, 'Page SEO deleted');
  } catch (error) {
    next(error);
  }
});

// Product SEO CRUD
router.get('/products', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const rows = await prisma.productSeo.findMany();
    return sendSuccess(
      res,
      rows.map((r) => ({
        id: r.productId,
        dbId: r.id,
        seoTitle: r.metaTitle || '',
        seoDescription: r.metaDescription || '',
        keywords: r.keywords || '',
        canonicalUrl: r.canonicalUrl || '',
        ogImage: r.ogImage || '',
        twitterImage: r.ogImage || '',
        customSlug: r.slug || '',
      }))
    );
  } catch (error) {
    next(error);
  }
});

router.put('/products/:productId', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const productId = String(req.params.productId || req.body?.id || '').trim();
    if (!productId) return sendError(res, 'productId is required', 400);
    const b = req.body || {};

    const saved = await prisma.productSeo.upsert({
      where: { productId },
      update: {
        slug: b.customSlug ?? b.slug ?? null,
        metaTitle: b.seoTitle ?? b.metaTitle ?? null,
        metaDescription: b.seoDescription ?? b.metaDescription ?? null,
        keywords: b.keywords ?? null,
        ogImage: b.ogImage ?? null,
        canonicalUrl: b.canonicalUrl ?? null,
        noIndex: Boolean(b.noIndex),
        schemaMarkup: b.schemaMarkup ?? null,
      },
      create: {
        productId,
        slug: b.customSlug ?? b.slug ?? null,
        metaTitle: b.seoTitle ?? b.metaTitle ?? null,
        metaDescription: b.seoDescription ?? b.metaDescription ?? null,
        keywords: b.keywords ?? null,
        ogImage: b.ogImage ?? null,
        canonicalUrl: b.canonicalUrl ?? null,
        noIndex: Boolean(b.noIndex),
        schemaMarkup: b.schemaMarkup ?? null,
      },
    });
    if (b.customSlug) {
      await prisma.product.updateMany({
        where: { id: productId },
        data: { slug: String(b.customSlug).trim() },
      }).catch(() => {});
    }
    return sendSuccess(res, { id: saved.productId, ...saved }, 'Product SEO saved');
  } catch (error) {
    next(error);
  }
});

// Category SEO CRUD
router.get('/categories', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const rows = await prisma.categorySeo.findMany();
    return sendSuccess(
      res,
      rows.map((r) => ({
        id: r.categoryId,
        dbId: r.id,
        seoTitle: r.metaTitle || '',
        seoDescription: r.metaDescription || '',
        keywords: r.keywords || '',
        slug: r.slug || '',
        ogImage: r.ogImage || '',
      }))
    );
  } catch (error) {
    next(error);
  }
});

router.put('/categories/:categoryId', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const categoryId = String(req.params.categoryId || req.body?.id || '').trim();
    if (!categoryId) return sendError(res, 'categoryId is required', 400);
    const b = req.body || {};

    const saved = await prisma.categorySeo.upsert({
      where: { categoryId },
      update: {
        slug: b.slug ?? null,
        metaTitle: b.seoTitle ?? b.metaTitle ?? null,
        metaDescription: b.seoDescription ?? b.metaDescription ?? null,
        keywords: b.keywords ?? null,
        ogImage: b.ogImage ?? null,
        canonicalUrl: b.canonicalUrl ?? null,
        noIndex: Boolean(b.noIndex),
      },
      create: {
        categoryId,
        slug: b.slug ?? null,
        metaTitle: b.seoTitle ?? b.metaTitle ?? null,
        metaDescription: b.seoDescription ?? b.metaDescription ?? null,
        keywords: b.keywords ?? null,
        ogImage: b.ogImage ?? null,
        canonicalUrl: b.canonicalUrl ?? null,
        noIndex: Boolean(b.noIndex),
      },
    });
    if (b.slug) {
      await prisma.category.updateMany({
        where: { id: categoryId },
        data: { slug: String(b.slug).trim() },
      }).catch(() => {});
    }
    return sendSuccess(res, { id: saved.categoryId, ...saved }, 'Category SEO saved');
  } catch (error) {
    next(error);
  }
});

// Redirect Rules CRUD
router.get('/redirects', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const rows = await prisma.redirectRule.findMany({ orderBy: { createdAt: 'desc' } });
    return sendSuccess(
      res,
      rows.map((r) => ({
        id: r.id,
        sourceUrl: r.sourcePath,
        targetUrl: r.targetPath,
        type: r.statusCode as 301 | 302,
        isActive: r.isActive,
        hitCount: r.hitCount,
        createdAt: r.createdAt.toISOString(),
      }))
    );
  } catch (error) {
    next(error);
  }
});

router.post('/redirects', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const sourcePath = String(req.body?.sourceUrl || req.body?.sourcePath || '').trim();
    const targetPath = String(req.body?.targetUrl || req.body?.targetPath || '').trim();
    if (!sourcePath || !targetPath) {
      return sendError(res, 'sourceUrl and targetUrl are required', 400);
    }

    const saved = await prisma.redirectRule.upsert({
      where: { sourcePath },
      update: {
        targetPath,
        statusCode: Number(req.body?.type ?? req.body?.statusCode ?? 301) || 301,
        isActive: req.body?.isActive !== undefined ? Boolean(req.body.isActive) : true,
      },
      create: {
        sourcePath,
        targetPath,
        statusCode: Number(req.body?.type ?? req.body?.statusCode ?? 301) || 301,
        isActive: req.body?.isActive !== undefined ? Boolean(req.body.isActive) : true,
      },
    });
    return sendSuccess(
      res,
      {
        id: saved.id,
        sourceUrl: saved.sourcePath,
        targetUrl: saved.targetPath,
        type: saved.statusCode,
        isActive: saved.isActive,
        createdAt: saved.createdAt.toISOString(),
      },
      'Redirect rule saved',
      201
    );
  } catch (error) {
    next(error);
  }
});

router.delete('/redirects/:id', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await prisma.redirectRule.delete({ where: { id: req.params.id } });
    return sendSuccess(res, null, 'Redirect rule deleted');
  } catch (error) {
    next(error);
  }
});

export default router;
