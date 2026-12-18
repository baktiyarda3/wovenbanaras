import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../prisma';
import { sendSuccess, sendError } from '../utils/response';
import { requireAdmin } from '../middlewares/auth.middleware';

const router = Router();

const PUBLIC_CONFIG_KEYS = new Set([
  'store_settings',
  'splash_settings',
  'cms_homepage',
  'cms_navigation',
  'cms_branding',
  'cms_footer',
  'cms_policies',
  'cms_seo',
  'cms_search',
  'cms_settings',
  'cms_checkout_config',
  'cms_product_spec_template',
  'drape_spec_template',
  'customer_support',
  'customer_support_analytics',
  'whatsapp_support',
  'interaction_settings',
  'custom_themes',
  'app_config_theme',
  'auth_settings_public',
  'payment_checkout',
]);

const ADMIN_CONFIG_KEYS = new Set([
  'store_settings',
  'splash_settings',
  'auth_settings',
  'email_otp_settings',
  'cms_homepage',
  'cms_navigation',
  'cms_branding',
  'cms_footer',
  'cms_policies',
  'cms_seo',
  'cms_search',
  'cms_settings',
  'cms_checkout_config',
  'cms_product_spec_template',
  'drape_spec_template',
  'customer_support',
  'customer_support_analytics',
  'whatsapp_support',
  'interaction_settings',
  'shipping_settings',
  'loyalty_settings',
  'search_settings',
  'notification_settings',
  'payment_gateways',
  'payment_checkout',
  'custom_themes',
  'app_config_theme',
  'backup_settings',
]);

function sanitizeAuthPublic(val: any) {
  if (!val || typeof val !== 'object') return {};
  return {
    enableEmailLogin: val.enableEmailLogin ?? true,
    enablePhoneLogin: val.enablePhoneLogin ?? true,
    enableEmailOtp: val.enableEmailOtp ?? false,
    enableSmsOtp: val.enableSmsOtp ?? false,
    mobileOtpEnabled: val.mobileOtpEnabled ?? true,
    enableGoogleLogin: val.enableGoogleLogin ?? false,
    requireVerification: val.requireVerification ?? false,
    allowGuestCheckout: val.allowGuestCheckout ?? true,
  };
}

// GET /api/cms/bootstrap - Single aggregated bootstrap payload for storefront initialization
router.get('/bootstrap', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const [banners, sections, navItems, promotions, configs, settingsRow] = await Promise.all([
      prisma.banner.findMany({ where: { isActive: true, deletedAt: null }, orderBy: { sortOrder: 'asc' } }),
      prisma.homepageSection.findMany({ where: { deletedAt: null }, orderBy: { sortOrder: 'asc' } }),
      prisma.navigationItemRecord.findMany({ orderBy: { sortOrder: 'asc' } }),
      prisma.promotion.findMany({ where: { enabled: true, deletedAt: null }, orderBy: { priority: 'asc' } }),
      prisma.storeConfig.findMany({ where: { key: { in: Array.from(PUBLIC_CONFIG_KEYS) } } }),
      prisma.settings.findFirst({ where: { deletedAt: null } }),
    ]);

    const configMap: Record<string, any> = {};
    for (const c of configs) configMap[c.key] = c.value;

    const authConfig = await prisma.storeConfig.findUnique({ where: { key: 'auth_settings' } });

    return sendSuccess(res, {
      banners,
      homepageSections: sections,
      navigation: {
        desktop: navItems.filter((n) => n.placement === 'desktop'),
        mobile_drawer: navItems.filter((n) => n.placement === 'mobile_drawer'),
        mobile_bottom: navItems.filter((n) => n.placement === 'mobile_bottom'),
      },
      promotions,
      storeSettings: configMap.store_settings || (settingsRow?.settingsJson as any) || {},
      splashSettings: configMap.splash_settings || null,
      branding: configMap.cms_branding || null,
      footer: configMap.cms_footer || null,
      policies: configMap.cms_policies || null,
      checkoutConfig: configMap.cms_checkout_config || null,
      specTemplate: configMap.drape_spec_template || null,
      whatsappSupport: configMap.whatsapp_support || null,
      interactionSettings: configMap.interaction_settings || null,
      customThemes: configMap.custom_themes || null,
      paymentCheckout: configMap.payment_checkout || null,
      authPublicSettings: sanitizeAuthPublic(authConfig?.value),
    });
  } catch (error) {
    next(error);
  }
});

// Config endpoints
router.get('/config/:key', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const key = String(req.params.key || '').trim();
    if (key === 'auth_settings_public') {
      const cfg = await prisma.storeConfig.findUnique({ where: { key: 'auth_settings' } });
      return sendSuccess(res, sanitizeAuthPublic(cfg?.value));
    }
    if (!PUBLIC_CONFIG_KEYS.has(key)) {
      return sendError(res, 'Configuration key requires admin authorization or is invalid', 403);
    }
    const cfg = await prisma.storeConfig.findUnique({ where: { key } });
    return sendSuccess(res, cfg?.value ?? null);
  } catch (error) {
    next(error);
  }
});

router.get('/admin/config/:key', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const key = String(req.params.key || '').trim();
    const cfg = await prisma.storeConfig.findUnique({ where: { key } });
    return sendSuccess(res, cfg?.value ?? null);
  } catch (error) {
    next(error);
  }
});

const handleSaveConfig = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const key = String(req.params.key || '').trim();
    if (!ADMIN_CONFIG_KEYS.has(key)) {
      return sendError(res, `Unsupported configuration key '${key}'`, 400);
    }
    const category = key.split('_')[0] || 'general';
    const existing = await prisma.storeConfig.findUnique({ where: { key } });
    const value = req.body?.value !== undefined ? req.body.value : req.body;
    const merge = req.body?.merge !== false && typeof value === 'object' && !Array.isArray(value) && typeof existing?.value === 'object' && !Array.isArray(existing?.value);
    const nextValue = merge ? { ...(existing!.value as any), ...value } : value;

    const saved = await prisma.storeConfig.upsert({
      where: { key },
      update: { value: nextValue, category },
      create: { key, category, value: nextValue },
    });

    if (key === 'store_settings') {
      const settingsRow = await prisma.settings.findFirst({ where: { deletedAt: null } });
      if (settingsRow) {
        await prisma.settings.update({
          where: { id: settingsRow.id },
          data: { settingsJson: nextValue },
        });
      }
    }

    return sendSuccess(res, saved.value, 'Configuration saved successfully');
  } catch (error) {
    next(error);
  }
};

router.put('/config/:key', requireAdmin, handleSaveConfig);
router.post('/config/:key', requireAdmin, handleSaveConfig);

// Banners CRUD
router.get('/banners', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const includeAll = req.query.all === 'true';
    const banners = await prisma.banner.findMany({
      where: includeAll ? { deletedAt: null } : { isActive: true, deletedAt: null },
      orderBy: { sortOrder: 'asc' },
    });
    return sendSuccess(res, banners, 'Banners retrieved successfully');
  } catch (error) {
    next(error);
  }
});

router.post('/banners', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { title, subtitle, image, imageUrl, mobileImage, linkUrl, ctaLink, position, sortOrder, isActive, active, startDate, endDate } = req.body;
    const banner = await prisma.banner.create({
      data: {
        title: String(title || 'Heritage Spotlight'),
        subtitle: subtitle ?? null,
        image: String(image || imageUrl || ''),
        mobileImage: mobileImage ?? null,
        linkUrl: linkUrl || ctaLink || null,
        position: position || 'HOME_TOP',
        sortOrder: sortOrder != null ? Number(sortOrder) : 0,
        isActive: isActive !== undefined ? Boolean(isActive) : (active !== undefined ? Boolean(active) : true),
        startDate: startDate ? new Date(startDate) : null,
        endDate: endDate ? new Date(endDate) : null,
      },
    });
    return sendSuccess(res, banner, 'Banner created successfully', 201);
  } catch (error) {
    next(error);
  }
});

router.put('/banners/:id', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { title, subtitle, image, imageUrl, mobileImage, linkUrl, ctaLink, position, sortOrder, isActive, active, startDate, endDate } = req.body;
    const banner = await prisma.banner.update({
      where: { id: req.params.id },
      data: {
        ...(title !== undefined && { title: String(title) }),
        ...(subtitle !== undefined && { subtitle }),
        ...((image !== undefined || imageUrl !== undefined) && { image: String(image ?? imageUrl) }),
        ...(mobileImage !== undefined && { mobileImage }),
        ...((linkUrl !== undefined || ctaLink !== undefined) && { linkUrl: linkUrl ?? ctaLink }),
        ...(position !== undefined && { position }),
        ...(sortOrder !== undefined && { sortOrder: Number(sortOrder) }),
        ...((isActive !== undefined || active !== undefined) && { isActive: Boolean(isActive ?? active) }),
        ...(startDate !== undefined && { startDate: startDate ? new Date(startDate) : null }),
        ...(endDate !== undefined && { endDate: endDate ? new Date(endDate) : null }),
      },
    });
    return sendSuccess(res, banner, 'Banner updated successfully');
  } catch (error) {
    next(error);
  }
});

router.delete('/banners/:id', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await prisma.banner.update({
      where: { id: req.params.id },
      data: { deletedAt: new Date(), isActive: false },
    });
    return sendSuccess(res, null, 'Banner deleted successfully');
  } catch (error) {
    next(error);
  }
});

// Homepage Sections CRUD
router.get('/sections', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const sections = await prisma.homepageSection.findMany({
      where: { deletedAt: null },
      orderBy: { sortOrder: 'asc' },
    });
    return sendSuccess(res, sections);
  } catch (error) {
    next(error);
  }
});

router.put('/sections/bulk', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const sections = Array.isArray(req.body?.sections) ? req.body.sections : [];
    const results = [];
    for (let i = 0; i < sections.length; i++) {
      const s = sections[i];
      if (s.id) {
        const updated = await prisma.homepageSection.upsert({
          where: { id: s.id },
          update: {
            title: s.title,
            subtitle: s.subtitle ?? null,
            type: s.type,
            config: s.config ?? {},
            sortOrder: s.sortOrder ?? i + 1,
            isActive: s.enabled !== undefined ? Boolean(s.enabled) : Boolean(s.isActive ?? true),
            deletedAt: null,
          },
          create: {
            id: s.id,
            title: s.title,
            subtitle: s.subtitle ?? null,
            type: s.type,
            config: s.config ?? {},
            sortOrder: s.sortOrder ?? i + 1,
            isActive: s.enabled !== undefined ? Boolean(s.enabled) : Boolean(s.isActive ?? true),
          },
        });
        results.push(updated);
      } else {
        const created = await prisma.homepageSection.create({
          data: {
            title: s.title,
            subtitle: s.subtitle ?? null,
            type: s.type,
            config: s.config ?? {},
            sortOrder: s.sortOrder ?? i + 1,
            isActive: s.enabled !== undefined ? Boolean(s.enabled) : Boolean(s.isActive ?? true),
          },
        });
        results.push(created);
      }
    }
    return sendSuccess(res, results, 'Homepage sections updated successfully');
  } catch (error) {
    next(error);
  }
});

router.post('/sections', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const s = req.body;
    const section = await prisma.homepageSection.create({
      data: {
        title: s.title,
        subtitle: s.subtitle ?? null,
        type: s.type || 'CUSTOM',
        config: s.config ?? {},
        sortOrder: Number(s.sortOrder ?? 0),
        isActive: s.enabled !== undefined ? Boolean(s.enabled) : Boolean(s.isActive ?? true),
      },
    });
    return sendSuccess(res, section, 'Section created successfully', 201);
  } catch (error) {
    next(error);
  }
});

router.put('/sections/:id', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const s = req.body;
    const section = await prisma.homepageSection.update({
      where: { id: req.params.id },
      data: {
        ...(s.title !== undefined && { title: s.title }),
        ...(s.subtitle !== undefined && { subtitle: s.subtitle }),
        ...(s.type !== undefined && { type: s.type }),
        ...(s.config !== undefined && { config: s.config }),
        ...(s.sortOrder !== undefined && { sortOrder: Number(s.sortOrder) }),
        ...((s.isActive !== undefined || s.enabled !== undefined) && { isActive: Boolean(s.enabled ?? s.isActive) }),
      },
    });
    return sendSuccess(res, section, 'Section updated successfully');
  } catch (error) {
    next(error);
  }
});

router.delete('/sections/:id', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await prisma.homepageSection.update({
      where: { id: req.params.id },
      data: { deletedAt: new Date(), isActive: false },
    });
    return sendSuccess(res, null, 'Section deleted');
  } catch (error) {
    next(error);
  }
});

// Navigation Manager CRUD (by placement: desktop | mobile_drawer | mobile_bottom)
router.get('/navigation', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const placement = req.query.placement ? String(req.query.placement) : undefined;
    const items = await prisma.navigationItemRecord.findMany({
      where: placement ? { placement } : {},
      orderBy: { sortOrder: 'asc' },
    });
    if (placement) {
      return sendSuccess(res, items);
    }
    return sendSuccess(res, {
      desktop: items.filter((i) => i.placement === 'desktop'),
      mobile_drawer: items.filter((i) => i.placement === 'mobile_drawer'),
      mobile_bottom: items.filter((i) => i.placement === 'mobile_bottom'),
    });
  } catch (error) {
    next(error);
  }
});

router.put('/navigation/:placement', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const placement = String(req.params.placement);
    const items = Array.isArray(req.body?.items) ? req.body.items : [];

    const saved = await prisma.$transaction(async (tx) => {
      await tx.navigationItemRecord.deleteMany({ where: { placement } });
      const created = [];
      for (let i = 0; i < items.length; i++) {
        const item = items[i];
        const rec = await tx.navigationItemRecord.create({
          data: {
            id: item.id || undefined,
            placement,
            title: String(item.title || 'Link'),
            slug: String(item.slug || '/'),
            icon: item.icon ?? null,
            iconLibrary: item.iconLibrary ?? null,
            type: item.type || 'link',
            parentId: item.parentId ?? null,
            sortOrder: item.order ?? item.sortOrder ?? i + 1,
            badge: item.badge ?? null,
            visibility: item.visibility || 'all',
            enabled: item.enabled !== undefined ? Boolean(item.enabled) : true,
            roles: item.roles ?? null,
            openInNewTab: Boolean(item.openInNewTab),
          },
        });
        created.push(rec);
      }
      return created;
    });

    return sendSuccess(res, saved, 'Navigation updated successfully');
  } catch (error) {
    next(error);
  }
});

// Newsletter & Footer Analytics
router.post('/newsletter', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email || !email.includes('@')) {
      return sendError(res, 'Valid email address is required', 400);
    }
    const sub = await prisma.newsletterSubscriber.upsert({
      where: { email },
      update: { isActive: true },
      create: { email, source: req.body?.source || 'footer', isActive: true },
    });
    return sendSuccess(res, sub, 'Subscribed to Woven Banaras journal successfully', 201);
  } catch (error) {
    next(error);
  }
});

router.get('/newsletter', requireAdmin, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const subscribers = await prisma.newsletterSubscriber.findMany({
      orderBy: { subscribedAt: 'desc' },
    });
    return sendSuccess(res, subscribers);
  } catch (error) {
    next(error);
  }
});

router.delete('/newsletter/:id', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await prisma.newsletterSubscriber.delete({ where: { id: req.params.id } });
    return sendSuccess(res, null, 'Subscriber removed');
  } catch (error) {
    next(error);
  }
});

router.post('/footer-click', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { label, href, section, userId } = req.body || {};
    if (!label || !href) return sendError(res, 'label and href are required', 400);
    const ev = await prisma.footerClickEvent.create({
      data: { label: String(label), href: String(href), section: section || null, userId: userId || null },
    });
    return sendSuccess(res, ev, 'Click recorded', 201);
  } catch (error) {
    next(error);
  }
});

router.get('/footer-clicks/analytics', requireAdmin, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const events = await prisma.footerClickEvent.findMany({
      orderBy: { createdAt: 'desc' },
      take: 500,
    });
    const counts: Record<string, number> = {};
    for (const ev of events) {
      const k = ev.label || 'Other';
      counts[k] = (counts[k] || 0) + 1;
    }
    const topLinks = Object.entries(counts)
      .map(([label, count]) => ({ label, count }))
      .sort((a, b) => b.count - a.count);
    return sendSuccess(res, { totalClicks: events.length, topLinks });
  } catch (error) {
    next(error);
  }
});

// CMS Pages, Blogs, FAQs, Policies
router.get('/pages', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const pages = await prisma.cMSPage.findMany({ where: { deletedAt: null }, orderBy: { createdAt: 'desc' } });
    return sendSuccess(res, pages);
  } catch (error) {
    next(error);
  }
});

router.get('/pages/:slug', async (req: Request, res: Response) => {
  try {
    const page = await prisma.cMSPage.findUnique({ where: { slug: req.params.slug } });
    if (!page) return sendError(res, 'CMS page not found', 404);
    return sendSuccess(res, page, 'CMS page retrieved successfully');
  } catch (error: any) {
    return sendError(res, 'Failed to fetch CMS page', 500, error.message);
  }
});

router.post('/pages', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { title, slug, type, content, metaTitle, metaDesc, isActive } = req.body;
    const cleanSlug = String(slug || title).toLowerCase().trim().replace(/[^a-z0-9-]+/g, '-');
    const page = await prisma.cMSPage.upsert({
      where: { slug: cleanSlug },
      update: { title, type: type || 'CUSTOM', content: content || '', metaTitle, metaDesc, isActive: isActive ?? true, deletedAt: null },
      create: { title, slug: cleanSlug, type: type || 'CUSTOM', content: content || '', metaTitle, metaDesc, isActive: isActive ?? true },
    });
    return sendSuccess(res, page, 'CMS page saved', 201);
  } catch (error) {
    next(error);
  }
});

router.get('/policies', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const policies = await prisma.policy.findMany({ where: { deletedAt: null } });
    return sendSuccess(res, policies);
  } catch (error) {
    next(error);
  }
});

router.put('/policies/:type', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const type = String(req.params.type).toUpperCase();
    const { title, content } = req.body;
    const policy = await prisma.policy.upsert({
      where: { type },
      update: { title: title || type, content: content || '', deletedAt: null },
      create: { type, title: title || type, content: content || '' },
    });
    return sendSuccess(res, policy, 'Policy saved');
  } catch (error) {
    next(error);
  }
});

router.get('/faqs', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const faqs = await prisma.fAQ.findMany({ where: { deletedAt: null }, orderBy: { sortOrder: 'asc' } });
    return sendSuccess(res, faqs);
  } catch (error) {
    next(error);
  }
});

router.get('/blogs', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const blogs = await prisma.blog.findMany({ where: { deletedAt: null }, orderBy: { createdAt: 'desc' } });
    return sendSuccess(res, blogs);
  } catch (error) {
    next(error);
  }
});

export default router;
