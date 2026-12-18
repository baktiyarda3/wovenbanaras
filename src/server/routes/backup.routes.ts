import { Router } from 'express';
import { prisma } from '../prisma';
import { requireAdmin, AuthenticatedRequest } from '../middlewares/auth.middleware';
import { sendSuccess, sendError } from '../utils/response';

const router = Router();
router.use(requireAdmin);

const DEFAULT_BACKUP_SETTINGS = {
  autoBackupEnabled: false,
  frequency: 'daily',
  backupTime: '00:00',
  retentionPeriod: 30,
  autoDeleteOldBackups: true,
};

async function fetchCollectionRows(collectionName: string) {
  switch (collectionName) {
    case 'products':
      return prisma.product.findMany({ include: { images: true, variants: { include: { inventory: true } }, category: true } });
    case 'categories':
      return prisma.category.findMany();
    case 'users':
      return prisma.user.findMany({
        select: {
          id: true, email: true, phone: true, firstName: true, lastName: true,
          role: true, isEmailVerified: true, isPhoneVerified: true, isActive: true, createdAt: true, updatedAt: true,
        },
      });
    case 'orders':
      return prisma.order.findMany({ include: { items: true, payments: true, shipments: true } });
    case 'inventory':
      return prisma.inventory.findMany();
    case 'homepage_banners':
    case 'banners':
      return prisma.banner.findMany();
    case 'homepage_sections':
      return prisma.homepageSection.findMany();
    case 'cms_navigation':
      return prisma.navigationItemRecord.findMany();
    case 'cms_policies':
      return prisma.policy.findMany();
    case 'cms_pages':
      return prisma.cMSPage.findMany();
    case 'faqs':
      return prisma.fAQ.findMany();
    case 'blogs':
      return prisma.blog.findMany();
    case 'store_settings':
    case 'store_configs':
      return prisma.storeConfig.findMany();
    case 'shipping_methods':
      return prisma.shippingMethod.findMany();
    case 'shipping_zones':
      return prisma.shippingZone.findMany();
    case 'shipping_rates':
      return prisma.shippingRate.findMany();
    case 'pincode_services':
      return prisma.pincodeService.findMany();
    case 'coupons':
      return prisma.coupon.findMany();
    case 'gift_cards':
      return prisma.giftCard.findMany();
    case 'promotions':
      return prisma.promotion.findMany();
    case 'reviews':
      return prisma.review.findMany();
    case 'media_library':
      return prisma.mediaLibrary.findMany();
    case 'page_seo':
      return prisma.pageSeo.findMany();
    case 'product_seo':
      return prisma.productSeo.findMany();
    case 'category_seo':
      return prisma.categorySeo.findMany();
    case 'redirect_rules':
      return prisma.redirectRule.findMany();
    default:
      return [];
  }
}

const BACKUP_COLLECTION_KEYS = [
  'products', 'categories', 'users', 'orders', 'inventory',
  'homepage_banners', 'homepage_sections', 'cms_navigation',
  'cms_policies', 'cms_pages', 'faqs', 'blogs', 'store_configs',
  'shipping_methods', 'shipping_zones', 'shipping_rates', 'pincode_services',
  'coupons', 'gift_cards', 'promotions', 'reviews', 'media_library',
  'page_seo', 'product_seo', 'category_seo', 'redirect_rules',
];

function mapBackupToFrontend(b: any) {
  return {
    id: b.id,
    name: b.name,
    date: b.createdAt?.toISOString?.() || new Date().toISOString(),
    size: b.sizeBytes || 0,
    createdBy: b.createdBy || 'Admin',
    status: String(b.status || 'COMPLETED').toLowerCase(),
    downloadUrl: `/api/backups/${b.id}/download`,
    type: String(b.type || 'MANUAL').toLowerCase() === 'auto' ? 'auto' : 'manual',
    contents: Object.keys((b.tableCounts as any) || {}),
    stats: (b.tableCounts as any) || {},
  };
}

router.get('/settings', async (_req, res, next) => {
  try {
    const cfg = await prisma.storeConfig.findUnique({ where: { key: 'backup_settings' } });
    return sendSuccess(res, cfg?.value || DEFAULT_BACKUP_SETTINGS);
  } catch (error) {
    next(error);
  }
});

router.put('/settings', async (req: AuthenticatedRequest, res, next) => {
  try {
    const cfg = await prisma.storeConfig.findUnique({ where: { key: 'backup_settings' } });
    const merged = { ...DEFAULT_BACKUP_SETTINGS, ...(cfg?.value as any || {}), ...req.body };
    await prisma.storeConfig.upsert({
      where: { key: 'backup_settings' },
      update: { value: merged, updatedBy: req.user?.userId },
      create: { key: 'backup_settings', category: 'system', value: merged, updatedBy: req.user?.userId },
    });
    return sendSuccess(res, merged, 'Backup settings saved');
  } catch (error) {
    next(error);
  }
});

router.get('/logs', async (req, res, next) => {
  try {
    const type = String(req.query.type || '').toUpperCase();
    const actionFilter = type === 'RESTORE' ? { in: ['RESTORE', 'IMPORT'] } : type === 'BACKUP' ? { in: ['CREATE', 'EXPORT', 'DELETE'] } : undefined;
    const logs = await prisma.backupLog.findMany({
      where: actionFilter ? { action: actionFilter } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return sendSuccess(res, logs.map(l => ({
      id: l.id,
      operation: l.action === 'RESTORE' || l.action === 'IMPORT' ? 'restore' : 'backup',
      status: String(l.status || 'SUCCESS').toLowerCase() === 'success' ? 'completed' : String(l.status).toLowerCase(),
      message: l.message || l.action,
      details: l.performedBy ? `Performed by ${l.performedBy}` : undefined,
      timestamp: l.createdAt.toISOString(),
    })));
  } catch (error) {
    next(error);
  }
});

router.get('/collection/:name', async (req, res, next) => {
  try {
    const rows = await fetchCollectionRows(req.params.name);
    return sendSuccess(res, rows);
  } catch (error) {
    next(error);
  }
});

router.get('/', async (_req, res, next) => {
  try {
    const backups = await prisma.backupRecord.findMany({
      select: {
        id: true, name: true, type: true, status: true, sizeBytes: true,
        tableCounts: true, createdBy: true, notes: true, createdAt: true, updatedAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, backups.map(mapBackupToFrontend));
  } catch (error) {
    next(error);
  }
});

async function createSnapshotBackup(adminId: string, name?: string, type = 'MANUAL') {
  const backupName = name || `Full Backup - ${new Date().toLocaleString()}`;
  const snapshot: Record<string, any[]> = {};
  const tableCounts: Record<string, number> = {};

  for (const col of BACKUP_COLLECTION_KEYS) {
    const rows = await fetchCollectionRows(col);
    snapshot[col] = rows;
    tableCounts[col] = rows.length;
  }

  const serialized = JSON.stringify(snapshot);
  const sizeBytes = Buffer.byteLength(serialized, 'utf8');

  const record = await prisma.backupRecord.create({
    data: {
      name: backupName,
      type: type.toUpperCase(),
      status: 'COMPLETED',
      sizeBytes,
      tableCounts,
      snapshotData: snapshot,
      createdBy: adminId,
    },
  });

  await prisma.backupLog.create({
    data: {
      backupId: record.id,
      action: 'CREATE',
      status: 'SUCCESS',
      message: `Completed MySQL snapshot backup: ${backupName} (${(sizeBytes / 1024).toFixed(1)} KB)`,
      performedBy: adminId,
    },
  });

  return record;
}

router.post('/create', async (req: AuthenticatedRequest, res, next) => {
  try {
    const adminId = req.user?.email || req.user?.userId || 'Admin';
    const record = await createSnapshotBackup(adminId, req.body?.name, req.body?.type || 'MANUAL');
    return sendSuccess(res, mapBackupToFrontend(record), 'Backup created successfully', 201);
  } catch (error: any) {
    await prisma.backupLog.create({
      data: {
        action: 'CREATE',
        status: 'FAILED',
        message: error.message || 'Backup failed',
        performedBy: req.user?.email || req.user?.userId || 'Admin',
      },
    }).catch(() => {});
    next(error);
  }
});

router.get('/:id/download', async (req: AuthenticatedRequest, res, next) => {
  try {
    const record = await prisma.backupRecord.findUnique({ where: { id: req.params.id } });
    if (!record) return sendError(res, 'Backup not found', 404);

    await prisma.backupLog.create({
      data: {
        backupId: record.id,
        action: 'EXPORT',
        status: 'SUCCESS',
        message: `Downloaded snapshot ${record.name}`,
        performedBy: req.user?.email || req.user?.userId || 'Admin',
      },
    }).catch(() => {});

    return sendSuccess(res, {
      id: record.id,
      name: record.name,
      createdAt: record.createdAt,
      tableCounts: record.tableCounts,
      snapshotData: record.snapshotData || {},
    });
  } catch (error) {
    next(error);
  }
});

async function restoreSnapshotData(snapshot: Record<string, any[]>, collections?: string[]) {
  const keysToRestore = collections && collections.length > 0 ? collections : Object.keys(snapshot);

  await prisma.$transaction(async (tx) => {
    if (keysToRestore.includes('store_configs') || keysToRestore.includes('store_settings')) {
      const rows = snapshot.store_configs || snapshot.store_settings || [];
      for (const row of rows) {
        if (!row.key) continue;
        await tx.storeConfig.upsert({
          where: { key: row.key },
          update: { category: row.category || 'general', value: row.value ?? {} },
          create: { key: row.key, category: row.category || 'general', value: row.value ?? {} },
        });
      }
    }

    if (keysToRestore.includes('categories') && Array.isArray(snapshot.categories)) {
      for (const c of snapshot.categories) {
        if (!c.id || !c.slug) continue;
        await tx.category.upsert({
          where: { id: c.id },
          update: { name: c.name, slug: c.slug, description: c.description, image: c.image, isActive: c.isActive ?? true, sortOrder: c.sortOrder ?? 0 },
          create: { id: c.id, name: c.name, slug: c.slug, description: c.description, image: c.image, isActive: c.isActive ?? true, sortOrder: c.sortOrder ?? 0 },
        });
      }
    }

    if (keysToRestore.includes('homepage_banners') && Array.isArray(snapshot.homepage_banners)) {
      for (const b of snapshot.homepage_banners) {
        if (!b.id) continue;
        await tx.banner.upsert({
          where: { id: b.id },
          update: { title: b.title || '', subtitle: b.subtitle, imageUrl: b.imageUrl || '', link: b.link, isActive: b.isActive ?? true, sortOrder: b.sortOrder ?? 0 },
          create: { id: b.id, title: b.title || '', subtitle: b.subtitle, imageUrl: b.imageUrl || '', link: b.link, position: b.position || 'HOME_TOP', isActive: b.isActive ?? true, sortOrder: b.sortOrder ?? 0 },
        });
      }
    }

    if (keysToRestore.includes('cms_policies') && Array.isArray(snapshot.cms_policies)) {
      for (const p of snapshot.cms_policies) {
        if (!p.slug) continue;
        await tx.policy.upsert({
          where: { slug: p.slug },
          update: { title: p.title, content: p.content },
          create: { title: p.title, slug: p.slug, content: p.content },
        });
      }
    }

    if (keysToRestore.includes('faqs') && Array.isArray(snapshot.faqs)) {
      for (const f of snapshot.faqs) {
        if (!f.id) continue;
        await tx.fAQ.upsert({
          where: { id: f.id },
          update: { question: f.question, answer: f.answer, category: f.category, isActive: f.isActive ?? true },
          create: { id: f.id, question: f.question, answer: f.answer, category: f.category, isActive: f.isActive ?? true },
        });
      }
    }

    if (keysToRestore.includes('coupons') && Array.isArray(snapshot.coupons)) {
      for (const cp of snapshot.coupons) {
        if (!cp.code) continue;
        await tx.coupon.upsert({
          where: { code: cp.code },
          update: { description: cp.description, discountValue: cp.discountValue, isActive: cp.isActive ?? true },
          create: {
            code: cp.code,
            description: cp.description,
            discountType: cp.discountType || 'PERCENTAGE',
            discountValue: cp.discountValue ?? 10,
            startDate: cp.startDate ? new Date(cp.startDate) : new Date(),
            endDate: cp.endDate ? new Date(cp.endDate) : new Date(Date.now() + 30 * 86400000),
            isActive: cp.isActive ?? true,
          },
        });
      }
    }
  });
}

router.post('/:id/restore', async (req: AuthenticatedRequest, res, next) => {
  const adminId = req.user?.email || req.user?.userId || 'Admin';
  try {
    const record = await prisma.backupRecord.findUnique({ where: { id: req.params.id } });
    if (!record || !record.snapshotData) {
      return sendError(res, 'Backup snapshot not found', 404);
    }

    // Create pre-restore safety snapshot
    await createSnapshotBackup(adminId, `Auto-Snapshot before restoring ${record.name}`, 'AUTO');

    const granular = Array.isArray(req.body?.granular)
      ? req.body.granular
      : Array.isArray(req.body?.tables)
        ? req.body.tables
        : undefined;
    await restoreSnapshotData(record.snapshotData as Record<string, any[]>, granular);

    await prisma.backupLog.create({
      data: {
        backupId: record.id,
        action: 'RESTORE',
        status: 'SUCCESS',
        message: `Restored backup: ${record.name}`,
        performedBy: adminId,
      },
    });

    return sendSuccess(res, { restoredId: record.id }, 'Backup restored successfully');
  } catch (error: any) {
    await prisma.backupLog.create({
      data: {
        backupId: req.params.id,
        action: 'RESTORE',
        status: 'FAILED',
        message: error.message || 'Restore failed',
        performedBy: adminId,
      },
    }).catch(() => {});
    next(error);
  }
});

router.post('/import', async (req: AuthenticatedRequest, res, next) => {
  const adminId = req.user?.email || req.user?.userId || 'Admin';
  try {
    const snapshotData = req.body?.snapshotData || req.body?.data;
    const fileName = req.body?.fileName || req.body?.name || 'imported-backup.json';
    if (!snapshotData || typeof snapshotData !== 'object') {
      return sendError(res, 'Valid snapshotData object required', 400);
    }

    await createSnapshotBackup(adminId, `Auto-Snapshot before importing ${fileName}`, 'AUTO');
    await restoreSnapshotData(snapshotData);

    await prisma.backupLog.create({
      data: {
        action: 'IMPORT',
        status: 'SUCCESS',
        message: `Imported data from ${fileName}`,
        performedBy: adminId,
      },
    });

    return sendSuccess(res, null, 'Data imported successfully');
  } catch (error: any) {
    await prisma.backupLog.create({
      data: {
        action: 'IMPORT',
        status: 'FAILED',
        message: error.message || 'Import failed',
        performedBy: adminId,
      },
    }).catch(() => {});
    next(error);
  }
});

router.delete('/:id', async (req: AuthenticatedRequest, res, next) => {
  try {
    const existing = await prisma.backupRecord.findUnique({ where: { id: req.params.id } });
    if (!existing) return sendError(res, 'Backup not found', 404);
    await prisma.backupRecord.delete({ where: { id: req.params.id } });
    await prisma.backupLog.create({
      data: {
        action: 'DELETE',
        status: 'SUCCESS',
        message: `Deleted backup: ${existing.name}`,
        performedBy: req.user?.email || req.user?.userId || 'Admin',
      },
    }).catch(() => {});
    return sendSuccess(res, null, 'Backup deleted');
  } catch (error) {
    next(error);
  }
});

export default router;
