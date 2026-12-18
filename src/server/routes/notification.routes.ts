import { Router } from 'express';
import { prisma } from '../prisma';
import { authenticateUser, requireAdmin, AuthenticatedRequest } from '../middlewares/auth.middleware';
import { sendSuccess, sendError } from '../utils/response';

const router = Router();

const DEFAULT_WHATSAPP_SUPPORT = {
  enabled: true,
  phoneNumber: '',
  defaultMessage: 'Namaste Woven Banaras! I would like to inquire about your handwoven Banarasi silk collection.',
  displayName: 'Woven Banaras Concierge',
  welcomeText: 'Welcome to Woven Banaras Atelier. How may we assist your royal drape selection today?',
  buttonText: 'Chat on WhatsApp',
  position: 'bottom-right',
  showOnMobile: true,
  showOnDesktop: true,
  totalClicks: 0,
};

function mapTemplateToFrontend(t: any) {
  const varsObj = typeof t.variables === 'object' && t.variables !== null && !Array.isArray(t.variables) ? t.variables : null;
  const event = varsObj?.event || t.key || 'manual_dispatch';
  const variables = Array.isArray(t.variables)
    ? t.variables
    : Array.isArray(varsObj?.list)
      ? varsObj.list
      : [];
  return {
    id: t.id,
    key: t.key,
    name: t.name,
    channel: String(t.channel || 'EMAIL').toLowerCase(),
    subject: t.subject || '',
    event,
    content: t.body,
    enabled: t.isActive,
    variables,
    createdAt: t.createdAt?.toISOString?.() || new Date().toISOString(),
    updatedAt: t.updatedAt?.toISOString?.() || new Date().toISOString(),
  };
}

function mapPushToFrontend(p: any) {
  const meta = typeof p.targetUsers === 'object' && p.targetUsers !== null && !Array.isArray(p.targetUsers) ? p.targetUsers : {};
  let segmentObj: any = { type: 'all' };
  try {
    if (p.segment && p.segment.startsWith('{')) {
      segmentObj = JSON.parse(p.segment);
    } else if (p.segment) {
      segmentObj = { type: String(p.segment).toLowerCase() };
    }
  } catch {
    segmentObj = { type: String(p.segment || 'all').toLowerCase() };
  }
  return {
    id: p.id,
    title: p.title,
    message: p.body,
    imageUrl: p.imageUrl || undefined,
    actionUrl: p.targetUrl || undefined,
    segment: segmentObj,
    status: String(p.status || 'DRAFT').toLowerCase(),
    stats: {
      sent: p.sentCount || 0,
      delivered: meta.delivered ?? p.sentCount ?? 0,
      opened: meta.opened ?? 0,
      clicked: meta.clicked ?? 0,
      failed: p.failedCount || 0,
    },
    priority: meta.priority || 'normal',
    sound: meta.sound || 'default',
    schedule: meta.schedule || { type: p.scheduledAt ? 'scheduled' : 'immediate', scheduledAt: p.scheduledAt?.toISOString?.() },
    sentBy: meta.sentBy || 'Admin',
    scheduledAt: p.scheduledAt?.toISOString?.(),
    sentAt: p.sentAt?.toISOString?.(),
    createdAt: p.createdAt?.toISOString?.() || new Date().toISOString(),
    updatedAt: p.updatedAt?.toISOString?.() || new Date().toISOString(),
  };
}

function mapScheduledToFrontend(s: any) {
  const payload = typeof s.payload === 'object' && s.payload !== null ? s.payload : {};
  return {
    id: s.id,
    name: s.title,
    notificationId: s.templateKey || payload.notificationId || '',
    channel: String(s.channel || 'PUSH').toLowerCase(),
    scheduledAt: s.scheduledFor?.toISOString?.().slice(0, 16) || '',
    recurring: Boolean(payload.recurring),
    status: String(s.status || 'PENDING').toLowerCase() === 'pending'
      ? 'active'
      : String(s.status || 'active').toLowerCase(),
    segment: s.segment || 'ALL',
    executedAt: s.executedAt?.toISOString?.(),
    createdAt: s.createdAt?.toISOString?.() || new Date().toISOString(),
    updatedAt: s.updatedAt?.toISOString?.() || new Date().toISOString(),
  };
}

// ==========================================
// PUBLIC WHATSAPP SUPPORT WIDGET ENDPOINTS
// ==========================================
router.get('/whatsapp-support', async (_req, res, next) => {
  try {
    const cfg = await (prisma as any).storeConfig.findUnique({ where: { key: 'support_whatsapp' } });
    return sendSuccess(res, cfg ? { ...DEFAULT_WHATSAPP_SUPPORT, ...(cfg.value as any) } : DEFAULT_WHATSAPP_SUPPORT);
  } catch (error) {
    next(error);
  }
});

router.post('/whatsapp-support/track', async (req, res, next) => {
  try {
    const { action = 'click', page = '/' } = req.body || {};
    const cfg = await (prisma as any).storeConfig.findUnique({ where: { key: 'support_whatsapp' } });
    const current = cfg ? { ...DEFAULT_WHATSAPP_SUPPORT, ...(cfg.value as any) } : { ...DEFAULT_WHATSAPP_SUPPORT };
    const updated = {
      ...current,
      totalClicks: (Number(current.totalClicks) || 0) + (action === 'click' ? 1 : 0),
      lastInteractionAt: new Date().toISOString(),
    };
    await (prisma as any).storeConfig.upsert({
      where: { key: 'support_whatsapp' },
      update: { value: updated },
      create: { key: 'support_whatsapp', category: 'support', value: updated },
    });
    await (prisma as any).analytics.create({
      data: {
        metric: `WHATSAPP_${String(action).toUpperCase()}`,
        value: 1,
        date: new Date(),
        metadata: { page },
      },
    });
    return sendSuccess(res, updated);
  } catch (error) {
    next(error);
  }
});

// ==========================================
// ADMIN WHATSAPP SUPPORT & AUTOMATION SETTINGS
// ==========================================
router.put('/whatsapp-support', authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res, next) => {
  try {
    const cfg = await (prisma as any).storeConfig.findUnique({ where: { key: 'support_whatsapp' } });
    const merged = { ...DEFAULT_WHATSAPP_SUPPORT, ...(cfg?.value as any || {}), ...req.body };
    await (prisma as any).storeConfig.upsert({
      where: { key: 'support_whatsapp' },
      update: { value: merged, updatedBy: req.user?.userId },
      create: { key: 'support_whatsapp', category: 'support', value: merged, updatedBy: req.user?.userId },
    });
    return sendSuccess(res, merged, 'WhatsApp support settings updated');
  } catch (error) {
    next(error);
  }
});

router.get('/settings', authenticateUser, requireAdmin, async (_req, res, next) => {
  try {
    const cfg = await (prisma as any).storeConfig.findUnique({ where: { key: 'notification_settings' } });
    return sendSuccess(res, cfg?.value || {
      emailEnabled: true,
      smsEnabled: false,
      pushEnabled: true,
      whatsappEnabled: false,
    });
  } catch (error) {
    next(error);
  }
});

router.put('/settings', authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res, next) => {
  try {
    const cfg = await (prisma as any).storeConfig.findUnique({ where: { key: 'notification_settings' } });
    const merged = { ...(cfg?.value as any || {}), ...req.body };
    await (prisma as any).storeConfig.upsert({
      where: { key: 'notification_settings' },
      update: { value: merged, updatedBy: req.user?.userId },
      create: { key: 'notification_settings', category: 'notifications', value: merged, updatedBy: req.user?.userId },
    });
    return sendSuccess(res, merged, 'Notification settings updated');
  } catch (error) {
    next(error);
  }
});

// ==========================================
// MESSAGE TEMPLATES CRUD
// ==========================================
router.get('/templates', authenticateUser, requireAdmin, async (_req, res, next) => {
  try {
    const rows = await (prisma as any).notificationTemplate.findMany({ orderBy: { updatedAt: 'desc' } });
    return sendSuccess(res, rows.map(mapTemplateToFrontend));
  } catch (error) {
    next(error);
  }
});

router.post('/templates', authenticateUser, requireAdmin, async (req, res, next) => {
  try {
    const { id, name, channel = 'email', subject, event = 'manual_dispatch', content = '', enabled = true, variables = [] } = req.body;
    const key = String(req.body.key || `${channel}_${event}_${Date.now()}`).toLowerCase().replace(/[^a-z0-9_]/g, '_');
    const created = await (prisma as any).notificationTemplate.create({
      data: {
        ...(id && !String(id).startsWith('TMP-') ? { id } : {}),
        key,
        name: name || 'Untitled Template',
        channel: String(channel).toUpperCase(),
        subject: subject || null,
        body: content,
        variables: { event, list: Array.isArray(variables) ? variables : [] },
        isActive: Boolean(enabled),
      },
    });
    return sendSuccess(res, mapTemplateToFrontend(created), 'Template saved', 201);
  } catch (error) {
    next(error);
  }
});

router.put('/templates/:id', authenticateUser, requireAdmin, async (req, res, next) => {
  try {
    const { id } = req.params;
    const { name, channel, subject, event, content, enabled, variables } = req.body;
    const existing = await (prisma as any).notificationTemplate.findUnique({ where: { id } });
    if (!existing) {
      // Upsert on save when client passes generated TMP-* id
      const key = String(req.body.key || `${channel || 'email'}_${event || 'manual'}_${Date.now()}`).toLowerCase().replace(/[^a-z0-9_]/g, '_');
      const created = await (prisma as any).notificationTemplate.create({
        data: {
          key,
          name: name || 'Untitled Template',
          channel: String(channel || 'EMAIL').toUpperCase(),
          subject: subject || null,
          body: content || '',
          variables: { event: event || 'manual_dispatch', list: Array.isArray(variables) ? variables : [] },
          isActive: enabled !== undefined ? Boolean(enabled) : true,
        },
      });
      return sendSuccess(res, mapTemplateToFrontend(created), 'Template created');
    }

    const updated = await (prisma as any).notificationTemplate.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(channel !== undefined ? { channel: String(channel).toUpperCase() } : {}),
        ...(subject !== undefined ? { subject } : {}),
        ...(content !== undefined ? { body: content } : {}),
        ...(enabled !== undefined ? { isActive: Boolean(enabled) } : {}),
        ...(event !== undefined || variables !== undefined
          ? {
              variables: {
                event: event || (existing.variables as any)?.event || 'manual_dispatch',
                list: Array.isArray(variables) ? variables : ((existing.variables as any)?.list || []),
              },
            }
          : {}),
      },
    });
    return sendSuccess(res, mapTemplateToFrontend(updated), 'Template updated');
  } catch (error) {
    next(error);
  }
});

router.post('/templates/:id/duplicate', authenticateUser, requireAdmin, async (req, res, next) => {
  try {
    const existing = await (prisma as any).notificationTemplate.findUnique({ where: { id: req.params.id } });
    if (!existing) return sendError(res, 'Template not found', 404);
    const created = await (prisma as any).notificationTemplate.create({
      data: {
        key: `${existing.key}_copy_${Date.now()}`,
        name: `${existing.name} (Copy)`,
        channel: existing.channel,
        subject: existing.subject,
        body: existing.body,
        variables: existing.variables ?? undefined,
        isActive: existing.isActive,
      },
    });
    return sendSuccess(res, mapTemplateToFrontend(created), 'Template duplicated', 201);
  } catch (error) {
    next(error);
  }
});

router.delete('/templates/:id', authenticateUser, requireAdmin, async (req, res, next) => {
  try {
    await (prisma as any).notificationTemplate.delete({ where: { id: req.params.id } });
    return sendSuccess(res, null, 'Template deleted');
  } catch (error) {
    next(error);
  }
});

// ==========================================
// PUSH CAMPAIGNS CRUD & DISPATCH
// ==========================================
router.get('/push-campaigns', authenticateUser, requireAdmin, async (_req, res, next) => {
  try {
    const rows = await (prisma as any).pushNotificationCampaign.findMany({ orderBy: { createdAt: 'desc' } });
    return sendSuccess(res, rows.map(mapPushToFrontend));
  } catch (error) {
    next(error);
  }
});

router.post('/push-campaigns', authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res, next) => {
  try {
    const { title, message, body, imageUrl, actionUrl, targetUrl, segment, status, priority, sound, schedule, scheduledAt } = req.body;
    const created = await (prisma as any).pushNotificationCampaign.create({
      data: {
        title: title || 'Untitled Campaign',
        body: message || body || '',
        imageUrl: imageUrl || null,
        targetUrl: actionUrl || targetUrl || null,
        segment: typeof segment === 'object' ? JSON.stringify(segment) : String(segment || 'all'),
        targetUsers: { priority: priority || 'normal', sound: sound || 'default', schedule: schedule || { type: 'immediate' }, sentBy: req.user?.email || 'Admin' },
        status: String(status || 'DRAFT').toUpperCase(),
        scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
      },
    });
    return sendSuccess(res, mapPushToFrontend(created), 'Push campaign created', 201);
  } catch (error) {
    next(error);
  }
});

router.put('/push-campaigns/:id', authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res, next) => {
  try {
    const { id } = req.params;
    const existing = await (prisma as any).pushNotificationCampaign.findUnique({ where: { id } });
    const { title, message, body, imageUrl, actionUrl, targetUrl, segment, status, priority, sound, schedule, scheduledAt } = req.body;

    if (!existing) {
      const created = await (prisma as any).pushNotificationCampaign.create({
        data: {
          title: title || 'Untitled Campaign',
          body: message || body || '',
          imageUrl: imageUrl || null,
          targetUrl: actionUrl || targetUrl || null,
          segment: typeof segment === 'object' ? JSON.stringify(segment) : String(segment || 'all'),
          targetUsers: { priority: priority || 'normal', sound: sound || 'default', schedule: schedule || { type: 'immediate' }, sentBy: req.user?.email || 'Admin' },
          status: String(status || 'DRAFT').toUpperCase(),
          scheduledAt: scheduledAt ? new Date(scheduledAt) : null,
        },
      });
      return sendSuccess(res, mapPushToFrontend(created), 'Push campaign saved');
    }

    const existingMeta = typeof existing.targetUsers === 'object' && existing.targetUsers !== null ? (existing.targetUsers as any) : {};
    const updated = await (prisma as any).pushNotificationCampaign.update({
      where: { id },
      data: {
        ...(title !== undefined ? { title } : {}),
        ...(message !== undefined || body !== undefined ? { body: message ?? body } : {}),
        ...(imageUrl !== undefined ? { imageUrl } : {}),
        ...(actionUrl !== undefined || targetUrl !== undefined ? { targetUrl: actionUrl ?? targetUrl } : {}),
        ...(segment !== undefined ? { segment: typeof segment === 'object' ? JSON.stringify(segment) : String(segment) } : {}),
        ...(status !== undefined ? { status: String(status).toUpperCase() } : {}),
        ...(scheduledAt !== undefined ? { scheduledAt: scheduledAt ? new Date(scheduledAt) : null } : {}),
        targetUsers: {
          ...existingMeta,
          ...(priority !== undefined ? { priority } : {}),
          ...(sound !== undefined ? { sound } : {}),
          ...(schedule !== undefined ? { schedule } : {}),
        },
      },
    });
    return sendSuccess(res, mapPushToFrontend(updated), 'Push campaign updated');
  } catch (error) {
    next(error);
  }
});

router.post('/push-campaigns/:id/duplicate', authenticateUser, requireAdmin, async (req, res, next) => {
  try {
    const existing = await (prisma as any).pushNotificationCampaign.findUnique({ where: { id: req.params.id } });
    if (!existing) return sendError(res, 'Push campaign not found', 404);
    const created = await (prisma as any).pushNotificationCampaign.create({
      data: {
        title: `${existing.title} (Copy)`,
        body: existing.body,
        imageUrl: existing.imageUrl,
        targetUrl: existing.targetUrl,
        segment: existing.segment,
        targetUsers: existing.targetUsers ?? undefined,
        status: 'DRAFT',
      },
    });
    return sendSuccess(res, mapPushToFrontend(created), 'Push campaign duplicated', 201);
  } catch (error) {
    next(error);
  }
});

router.post('/push-campaigns/:id/send', authenticateUser, requireAdmin, async (req, res, next) => {
  try {
    const campaign = await (prisma as any).pushNotificationCampaign.findUnique({ where: { id: req.params.id } });
    if (!campaign) return sendError(res, 'Push campaign not found', 404);

    let segObj: any = { type: 'all' };
    try {
      segObj = campaign.segment?.startsWith('{') ? JSON.parse(campaign.segment) : { type: String(campaign.segment || 'all').toLowerCase() };
    } catch {
      segObj = { type: 'all' };
    }

    const userWhere: any = { isActive: true, deletedAt: null };
    if (segObj.type === 'vip') {
      userWhere.role = 'VIP';
    } else if (segObj.type === 'new') {
      userWhere.createdAt = { gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000) };
    } else if (segObj.type === 'city' && segObj.value) {
      userWhere.addresses = { some: { city: { contains: String(segObj.value) } } };
    }

    const targetUsers = await (prisma as any).user.findMany({
      where: userWhere,
      select: { id: true, email: true },
    });

    if (targetUsers.length > 0) {
      await (prisma as any).notification.createMany({
        data: targetUsers.map((u) => ({
          userId: u.id,
          title: campaign.title,
          message: campaign.body,
          type: 'PUSH',
          isRead: false,
        })),
      });
    }

    await (prisma as any).notificationHistory.create({
      data: {
        channel: 'PUSH',
        recipient: segObj.type || 'all',
        title: campaign.title,
        body: campaign.body,
        status: 'SENT',
        metadata: { campaignId: campaign.id, recipientCount: targetUsers.length },
      },
    });

    const existingMeta = typeof campaign.targetUsers === 'object' && campaign.targetUsers !== null ? (campaign.targetUsers as any) : {};
    const updated = await (prisma as any).pushNotificationCampaign.update({
      where: { id: campaign.id },
      data: {
        status: 'SENT',
        sentCount: targetUsers.length,
        sentAt: new Date(),
        targetUsers: {
          ...existingMeta,
          delivered: targetUsers.length,
        },
      },
    });

    return sendSuccess(res, mapPushToFrontend(updated), `Dispatched to ${targetUsers.length} recipients`);
  } catch (error) {
    next(error);
  }
});

router.delete('/push-campaigns/:id', authenticateUser, requireAdmin, async (req, res, next) => {
  try {
    await (prisma as any).pushNotificationCampaign.delete({ where: { id: req.params.id } });
    return sendSuccess(res, null, 'Push campaign deleted');
  } catch (error) {
    next(error);
  }
});

// ==========================================
// SCHEDULED CAMPAIGNS CRUD
// ==========================================
router.get('/scheduled', authenticateUser, requireAdmin, async (_req, res, next) => {
  try {
    const rows = await (prisma as any).scheduledCampaign.findMany({ orderBy: { scheduledFor: 'asc' } });
    return sendSuccess(res, rows.map(mapScheduledToFrontend));
  } catch (error) {
    next(error);
  }
});

router.post('/scheduled', authenticateUser, requireAdmin, async (req, res, next) => {
  try {
    const { name, title, channel = 'PUSH', notificationId, templateKey, scheduledAt, scheduledFor, recurring, status = 'active', segment = 'ALL' } = req.body;
    const dbStatus = status === 'active' ? 'PENDING' : String(status).toUpperCase();
    const created = await (prisma as any).scheduledCampaign.create({
      data: {
        title: name || title || 'Scheduled Campaign',
        channel: String(channel).toUpperCase(),
        templateKey: notificationId || templateKey || null,
        payload: { notificationId, recurring: Boolean(recurring) },
        segment: String(segment),
        scheduledFor: new Date(scheduledAt || scheduledFor || Date.now() + 86400000),
        status: dbStatus,
      },
    });
    return sendSuccess(res, mapScheduledToFrontend(created), 'Scheduled campaign created', 201);
  } catch (error) {
    next(error);
  }
});

router.put('/scheduled/:id', authenticateUser, requireAdmin, async (req, res, next) => {
  try {
    const { id } = req.params;
    const existing = await (prisma as any).scheduledCampaign.findUnique({ where: { id } });
    const { name, title, channel, notificationId, templateKey, scheduledAt, scheduledFor, recurring, status, segment } = req.body;
    const dbStatus = status === 'active' ? 'PENDING' : status ? String(status).toUpperCase() : undefined;

    if (!existing) {
      const created = await (prisma as any).scheduledCampaign.create({
        data: {
          title: name || title || 'Scheduled Campaign',
          channel: String(channel || 'PUSH').toUpperCase(),
          templateKey: notificationId || templateKey || null,
          payload: { notificationId, recurring: Boolean(recurring) },
          segment: String(segment || 'ALL'),
          scheduledFor: new Date(scheduledAt || scheduledFor || Date.now() + 86400000),
          status: dbStatus || 'PENDING',
        },
      });
      return sendSuccess(res, mapScheduledToFrontend(created), 'Scheduled campaign saved');
    }

    const updated = await (prisma as any).scheduledCampaign.update({
      where: { id },
      data: {
        ...(name !== undefined || title !== undefined ? { title: name ?? title } : {}),
        ...(channel !== undefined ? { channel: String(channel).toUpperCase() } : {}),
        ...(notificationId !== undefined || templateKey !== undefined ? { templateKey: notificationId ?? templateKey } : {}),
        ...(scheduledAt !== undefined || scheduledFor !== undefined ? { scheduledFor: new Date(scheduledAt || scheduledFor) } : {}),
        ...(dbStatus !== undefined ? { status: dbStatus } : {}),
        ...(segment !== undefined ? { segment: String(segment) } : {}),
        ...(recurring !== undefined || notificationId !== undefined
          ? { payload: { ...(existing.payload as any || {}), ...(recurring !== undefined ? { recurring: Boolean(recurring) } : {}), ...(notificationId !== undefined ? { notificationId } : {}) } }
          : {}),
      },
    });
    return sendSuccess(res, mapScheduledToFrontend(updated), 'Scheduled campaign updated');
  } catch (error) {
    next(error);
  }
});

router.delete('/scheduled/:id', authenticateUser, requireAdmin, async (req, res, next) => {
  try {
    await (prisma as any).scheduledCampaign.delete({ where: { id: req.params.id } });
    return sendSuccess(res, null, 'Scheduled campaign deleted');
  } catch (error) {
    next(error);
  }
});

// ==========================================
// NOTIFICATION HISTORY & WHATSAPP CONSOLE
// ==========================================
router.get('/history', authenticateUser, requireAdmin, async (req, res, next) => {
  try {
    const channel = req.query.channel ? String(req.query.channel).toUpperCase() : undefined;
    const rows = await (prisma as any).notificationHistory.findMany({
      where: channel ? { channel } : undefined,
      orderBy: { createdAt: 'desc' },
      take: 200,
    });
    return sendSuccess(res, rows);
  } catch (error) {
    next(error);
  }
});

router.get('/whatsapp-config', authenticateUser, requireAdmin, async (_req, res, next) => {
  try {
    const [cfg, templates, historyRows] = await Promise.all([
      (prisma as any).storeConfig.findUnique({ where: { key: 'whatsapp_config' } }),
      (prisma as any).whatsAppTemplate.findMany({ where: { deletedAt: null }, orderBy: { createdAt: 'asc' } }),
      (prisma as any).notificationHistory.findMany({ where: { channel: 'WHATSAPP' }, orderBy: { createdAt: 'desc' }, take: 100 }),
    ]);

    return sendSuccess(res, {
      config: cfg?.value || null,
      templates,
      history: historyRows,
    });
  } catch (error) {
    next(error);
  }
});

router.put('/whatsapp-config', authenticateUser, requireAdmin, async (req: AuthenticatedRequest, res, next) => {
  try {
    const { globalSettings, apiConfig } = req.body;
    const existing = await (prisma as any).storeConfig.findUnique({ where: { key: 'whatsapp_config' } });
    const merged = { ...(existing?.value as any || {}), ...(globalSettings ? { globalSettings } : {}), ...(apiConfig ? { apiConfig } : {}) };
    await (prisma as any).storeConfig.upsert({
      where: { key: 'whatsapp_config' },
      update: { value: merged, updatedBy: req.user?.userId },
      create: { key: 'whatsapp_config', category: 'notifications', value: merged, updatedBy: req.user?.userId },
    });
    return sendSuccess(res, merged, 'WhatsApp configuration saved');
  } catch (error) {
    next(error);
  }
});

router.put('/whatsapp-templates', authenticateUser, requireAdmin, async (req, res, next) => {
  try {
    const { templates } = req.body;
    if (!Array.isArray(templates)) return sendError(res, 'templates array required', 400);
    const saved = [];
    for (const t of templates) {
      const templateName = String(t.templateName || t.id || t.name);
      const record = await (prisma as any).whatsAppTemplate.upsert({
        where: { templateName },
        update: {
          headerText: t.name || t.headerText || null,
          bodyText: t.body || t.bodyText || '',
          footerText: JSON.stringify({ category: t.category || 'transactional', enabled: t.enabled !== false }),
        },
        create: {
          templateName,
          languageCode: t.languageCode || 'en',
          headerText: t.name || t.headerText || null,
          bodyText: t.body || t.bodyText || '',
          footerText: JSON.stringify({ category: t.category || 'transactional', enabled: t.enabled !== false }),
        },
      });
      saved.push(record);
    }
    return sendSuccess(res, saved, 'WhatsApp templates updated');
  } catch (error) {
    next(error);
  }
});

router.post('/whatsapp-send', authenticateUser, requireAdmin, async (req, res, next) => {
  try {
    const { recipients = [], templateName, title, messageText, status = 'SENT' } = req.body;
    const cfgDoc = await (prisma as any).storeConfig.findUnique({ where: { key: 'whatsapp_config' } });
    const cfg = (cfgDoc?.value as any) || {};
    const apiConfig = cfg.apiConfig || {};
    const globalSettings = cfg.globalSettings || {};

    const results = [];
    for (const r of recipients) {
      const phone = String(r.phone || '').replace(/[^\d+]/g, '');
      let dispatchStatus = status;
      let errorMessage: string | null = null;

      if (status !== 'PENDING' && apiConfig.isConnected && !globalSettings.testMode && apiConfig.accessToken && apiConfig.phoneNumberId) {
        try {
          const waRes = await fetch(`https://graph.facebook.com/v19.0/${apiConfig.phoneNumberId}/messages`, {
            method: 'POST',
            headers: {
              'Authorization': `Bearer ${apiConfig.accessToken}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              messaging_product: 'whatsapp',
              to: phone.replace(/^\+/, ''),
              type: 'text',
              text: { body: r.messageText || messageText },
            }),
          });
          if (!waRes.ok) {
            const errTxt = await waRes.text();
            dispatchStatus = 'FAILED';
            errorMessage = errTxt;
          } else {
            dispatchStatus = 'DELIVERED';
          }
        } catch (err: any) {
          dispatchStatus = 'FAILED';
          errorMessage = err.message || 'Meta Cloud API request failed';
        }
      }

      const row = await (prisma as any).notificationHistory.create({
        data: {
          userId: r.userId || null,
          channel: 'WHATSAPP',
          recipient: r.phone || '',
          title: templateName || title || 'WhatsApp Message',
          body: r.messageText || messageText || '',
          status: String(dispatchStatus).toUpperCase(),
          errorMessage,
          metadata: { customerName: r.customerName || 'Customer' },
        },
      });
      results.push(row);
    }

    return sendSuccess(res, results, 'WhatsApp dispatch recorded');
  } catch (error) {
    next(error);
  }
});

export default router;
