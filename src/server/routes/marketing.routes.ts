import { Router } from 'express';
import { prisma } from '../prisma';
import { authenticateUser, requireAdmin, AuthenticatedRequest } from '../middlewares/auth.middleware';
import { sendSuccess, sendError } from '../utils/response';

const router = Router();

function mapPromotion(p: any) {
  return {
    id: p.id,
    campaignName: p.campaignName,
    subtitle: p.subtitle || '',
    bannerImage: p.bannerImage || '',
    startDate: p.startDate ? p.startDate.toISOString().split('T')[0] : '',
    endDate: p.endDate ? p.endDate.toISOString().split('T')[0] : '',
    targetProducts: Array.isArray(p.targetProducts) ? p.targetProducts : [],
    targetCategories: Array.isArray(p.targetCategories) ? p.targetCategories : [],
    discountRules: p.discountRules || { type: 'flat_discount', value: 0 },
    priority: p.priority ?? 1,
    enabled: p.enabled,
    createdAt: p.createdAt?.toISOString?.() || new Date().toISOString(),
    updatedAt: p.updatedAt?.toISOString?.() || new Date().toISOString(),
  };
}

function mapCarousel(c: any) {
  const meta = typeof c.prompt === 'string' && c.prompt.startsWith('{') ? JSON.parse(c.prompt) : {};
  const cards = Array.isArray(c.slides) ? c.slides : [];
  return {
    id: c.id,
    title: c.title,
    status: String(c.status || 'DRAFT').toLowerCase() === 'published' ? 'published' : 'draft',
    designTheme: meta.designTheme || 'black-gold',
    aspectRatio: c.aspectRatio || 'square',
    cardCount: cards.length,
    cards,
    createdAt: c.createdAt?.toISOString?.() || new Date().toISOString(),
  };
}

function mapVideo(v: any) {
  let meta: any = {};
  try {
    if (typeof v.prompt === 'string' && v.prompt.startsWith('{')) {
      meta = JSON.parse(v.prompt);
    }
  } catch {
    meta = {};
  }
  return {
    id: v.id,
    campaignName: v.title,
    productId: meta.productId || '',
    productName: meta.productName || v.title,
    productPrice: Number(meta.productPrice || 0),
    productImageUrl: v.thumbnailUrl || meta.productImageUrl || '',
    videoType: meta.videoType || 'Instagram Reel (9:16)',
    duration: v.durationSeconds || 15,
    animationStyle: meta.animationStyle || 'Luxury Zoom',
    musicTrack: meta.musicTrack || 'Luxury',
    voiceoverOption: meta.voiceoverOption || 'Premium Luxury Voice',
    subtitlesFont: meta.subtitlesFont || 'Playfair Display',
    headline: meta.headline || v.title,
    tagline: meta.tagline || '',
    cta: meta.cta || 'Shop The Masterpiece',
    videoUrl: v.videoUrl || undefined,
    status: String(v.status || 'DRAFT').toLowerCase(),
    createdAt: v.createdAt?.toISOString?.() || new Date().toISOString(),
  };
}

// ==========================================
// PROMOTIONS (Public active read + Admin CRUD)
// ==========================================
router.get('/promotions', async (req, res, next) => {
  try {
    const activeOnly = req.query.active === 'true';
    const promotions = await (prisma as any).promotion.findMany({
      where: {
        deletedAt: null,
        ...(activeOnly ? { enabled: true } : {}),
      },
      orderBy: [{ priority: 'desc' }, { createdAt: 'desc' }],
    });
    return sendSuccess(res, promotions.map(mapPromotion));
  } catch (error) {
    next(error);
  }
});

router.post('/promotions', authenticateUser, requireAdmin, async (req, res, next) => {
  try {
    const { campaignName, subtitle, bannerImage, startDate, endDate, targetProducts, targetCategories, discountRules, priority, enabled } = req.body;
    const created = await (prisma as any).promotion.create({ data: {
        campaignName: campaignName || 'Untitled Campaign',
        subtitle: subtitle || null,
        bannerImage: bannerImage || null,
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null,
        targetProducts: Array.isArray(targetProducts) ? targetProducts : [],
        targetCategories: Array.isArray(targetCategories) ? targetCategories : [],
        discountRules: discountRules || { type: 'flat_discount', value: 0 },
        priority: Number(priority ?? 1),
        enabled: enabled !== undefined ? Boolean(enabled) : true,
      },
    });
    return sendSuccess(res, mapPromotion(created), 'Promotion created', 201);
  } catch (error) {
    next(error);
  }
});

router.put('/promotions/:id', authenticateUser, requireAdmin, async (req, res, next) => {
  try {
    const existing = await (prisma as any).promotion.findUnique({ where: { id: req.params.id } });
    const { campaignName, subtitle, bannerImage, startDate, endDate, targetProducts, targetCategories, discountRules, priority, enabled } = req.body;

    if (!existing) {
      const created = await (prisma as any).promotion.create({ data: {
          campaignName: campaignName || 'Untitled Campaign',
          subtitle: subtitle || null,
          bannerImage: bannerImage || null,
          startDate: startDate ? new Date(startDate) : null,
          endDate: endDate ? new Date(endDate) : null,
          targetProducts: Array.isArray(targetProducts) ? targetProducts : [],
          targetCategories: Array.isArray(targetCategories) ? targetCategories : [],
          discountRules: discountRules || { type: 'flat_discount', value: 0 },
          priority: Number(priority ?? 1),
          enabled: enabled !== undefined ? Boolean(enabled) : true,
        },
      });
      return sendSuccess(res, mapPromotion(created), 'Promotion created');
    }

    const updated = await (prisma as any).promotion.update({
      where: { id: req.params.id },
      data: {
        ...(campaignName !== undefined ? { campaignName } : {}),
        ...(subtitle !== undefined ? { subtitle } : {}),
        ...(bannerImage !== undefined ? { bannerImage } : {}),
        ...(startDate !== undefined ? { startDate: startDate ? new Date(startDate) : null } : {}),
        ...(endDate !== undefined ? { endDate: endDate ? new Date(endDate) : null } : {}),
        ...(targetProducts !== undefined ? { targetProducts } : {}),
        ...(targetCategories !== undefined ? { targetCategories } : {}),
        ...(discountRules !== undefined ? { discountRules } : {}),
        ...(priority !== undefined ? { priority: Number(priority) } : {}),
        ...(enabled !== undefined ? { enabled: Boolean(enabled) } : {}),
      },
    });
    return sendSuccess(res, mapPromotion(updated), 'Promotion updated');
  } catch (error) {
    next(error);
  }
});

router.post('/promotions/:id/duplicate', authenticateUser, requireAdmin, async (req, res, next) => {
  try {
    const existing = await (prisma as any).promotion.findUnique({ where: { id: req.params.id } });
    if (!existing) return sendError(res, 'Promotion not found', 404);
    const created = await (prisma as any).promotion.create({ data: {
        campaignName: `${existing.campaignName} (Copy)`,
        subtitle: existing.subtitle,
        bannerImage: existing.bannerImage,
        startDate: existing.startDate,
        endDate: existing.endDate,
        targetProducts: existing.targetProducts ?? [],
        targetCategories: existing.targetCategories ?? [],
        discountRules: existing.discountRules ?? { type: 'flat_discount', value: 0 },
        priority: existing.priority,
        enabled: false,
      },
    });
    return sendSuccess(res, mapPromotion(created), 'Promotion duplicated', 201);
  } catch (error) {
    next(error);
  }
});

router.delete('/promotions/:id', authenticateUser, requireAdmin, async (req, res, next) => {
  try {
    await (prisma as any).promotion.update({
      where: { id: req.params.id },
      data: { deletedAt: new Date(), enabled: false },
    });
    return sendSuccess(res, null, 'Promotion deleted');
  } catch (error) {
    next(error);
  }
});

// ==========================================
// AI CAROUSEL CAMPAIGNS
// ==========================================
router.get('/ai-carousels', authenticateUser, requireAdmin, async (_req, res, next) => {
  try {
    const rows = await (prisma as any).aiCarouselCampaign.findMany({ orderBy: { createdAt: 'desc' } });
    return sendSuccess(res, rows.map(mapCarousel));
  } catch (error) {
    next(error);
  }
});

router.post('/ai-carousels', authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res, next) => {
  try {
    const { title, status = 'draft', designTheme = 'black-gold', aspectRatio = 'square', cards = [] } = req.body;
    const created = await (prisma as any).aiCarouselCampaign.create({
      data: {
        title: title || 'Untitled Carousel',
        prompt: JSON.stringify({ designTheme }),
        slides: Array.isArray(cards) ? cards : [],
        aspectRatio,
        status: String(status).toUpperCase(),
        isPublished: status === 'published',
        createdBy: req.user?.userId || null,
      },
    });
    return sendSuccess(res, mapCarousel(created), 'Carousel campaign saved', 201);
  } catch (error) {
    next(error);
  }
});

router.delete('/ai-carousels/:id', authenticateUser, requireAdmin, async (req, res, next) => {
  try {
    await (prisma as any).aiCarouselCampaign.delete({ where: { id: req.params.id } });
    return sendSuccess(res, null, 'Carousel campaign deleted');
  } catch (error) {
    next(error);
  }
});

// ==========================================
// AI VIDEO CAMPAIGNS
// ==========================================
router.get('/ai-videos', authenticateUser, requireAdmin, async (_req, res, next) => {
  try {
    const rows = await (prisma as any).aiVideoCampaign.findMany({ orderBy: { createdAt: 'desc' } });
    return sendSuccess(res, rows.map(mapVideo));
  } catch (error) {
    next(error);
  }
});

router.post('/ai-videos', authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res, next) => {
  try {
    const {
      campaignName, title, productId, productName, productPrice, productImageUrl,
      videoType, duration = 15, animationStyle, musicTrack, voiceoverOption,
      subtitlesFont, headline, tagline, cta, videoUrl, status = 'DRAFT',
    } = req.body;

    const created = await (prisma as any).aiVideoCampaign.create({
      data: {
        title: campaignName || title || 'Untitled Video Campaign',
        prompt: JSON.stringify({
          productId, productName, productPrice, productImageUrl,
          videoType, animationStyle, musicTrack, voiceoverOption,
          subtitlesFont, headline, tagline, cta,
        }),
        videoUrl: videoUrl || null,
        thumbnailUrl: productImageUrl || null,
        durationSeconds: Number(duration || 15),
        aspectRatio: String(videoType || '').includes('1:1') ? '1:1' : String(videoType || '').includes('Landscape') ? '16:9' : '9:16',
        status: String(status).toUpperCase(),
        isPublished: status === 'published' || status === 'PUBLISHED',
        createdBy: req.user?.userId || null,
      },
    });
    return sendSuccess(res, mapVideo(created), 'Video campaign saved', 201);
  } catch (error) {
    next(error);
  }
});

router.delete('/ai-videos/:id', authenticateUser, requireAdmin, async (req, res, next) => {
  try {
    await (prisma as any).aiVideoCampaign.delete({ where: { id: req.params.id } });
    return sendSuccess(res, null, 'Video campaign deleted');
  } catch (error) {
    next(error);
  }
});

export default router;
