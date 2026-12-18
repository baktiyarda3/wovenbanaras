import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../prisma';
import { sendSuccess, sendError } from '../utils/response';
import { authenticateUser, requireAdmin, AuthenticatedRequest } from '../middlewares/auth.middleware';

const router = Router();

const isAdminUser = (req: AuthenticatedRequest) =>
  Boolean(req.user?.isAdmin || req.user?.role === 'ADMIN' || ['SUPER_ADMIN', 'ADMIN', 'MANAGER'].includes(req.user?.adminRole || ''));

const DEFAULT_SUPPORT_SETTINGS = {
  whatsappNumber: '9876543210',
  whatsappGreeting: 'Hello! I am inquiring about my Woven Banaras order.',
  whatsappEnabled: true,
  callNumber: '+91 98765 43210',
  callEnabled: true,
  supportEmail: 'support@wovenbanarassarees.com',
  emailEnabled: true,
  businessHours: {
    mon: { open: '09:00', close: '18:00', active: true },
    tue: { open: '09:00', close: '18:00', active: true },
    wed: { open: '09:00', close: '18:00', active: true },
    thu: { open: '09:00', close: '18:00', active: true },
    fri: { open: '09:00', close: '18:00', active: true },
    sat: { open: '10:00', close: '16:00', active: true },
    sun: { open: '10:00', close: '14:00', active: false },
  },
  holidays: [],
};

// GET /api/support/settings
router.get('/settings', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const cfg = await (prisma as any).storeConfig.findUnique({ where: { key: 'customer_support' } });
    return sendSuccess(res, { ...DEFAULT_SUPPORT_SETTINGS, ...((cfg?.value as any) || {}) });
  } catch (error) {
    next(error);
  }
});

// PUT /api/support/settings (Admin)
router.put('/settings', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const existing = await (prisma as any).storeConfig.findUnique({ where: { key: 'customer_support' } });
    const merged = { ...DEFAULT_SUPPORT_SETTINGS, ...((existing?.value as any) || {}), ...(req.body || {}) };
    await (prisma as any).storeConfig.upsert({
      where: { key: 'customer_support' },
      update: { value: merged, category: 'support' },
      create: { key: 'customer_support', category: 'support', value: merged },
    });
    return sendSuccess(res, merged, 'Support settings saved');
  } catch (error) {
    next(error);
  }
});

// POST /api/support/analytics/track & GET /api/support/analytics
router.post('/analytics/track', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const field = String(req.body?.type || '').trim();
    const allowed = new Set(['whatsappClicks', 'phoneCalls', 'emailClicks', 'faqViews', 'supportRequests']);
    if (!allowed.has(field)) return sendSuccess(res, { tracked: false });

    const existing = await (prisma as any).storeConfig.findUnique({ where: { key: 'customer_support_analytics' } });
    const prev = (existing?.value as any) || {
      whatsappClicks: 0,
      phoneCalls: 0,
      emailClicks: 0,
      faqViews: 0,
      supportRequests: 0,
    };
    const nextVal = { ...prev, [field]: Number(prev[field] || 0) + 1 };
    await (prisma as any).storeConfig.upsert({
      where: { key: 'customer_support_analytics' },
      update: { value: nextVal, category: 'support' },
      create: { key: 'customer_support_analytics', category: 'support', value: nextVal },
    });
    return sendSuccess(res, nextVal);
  } catch (error) {
    next(error);
  }
});

router.get('/analytics', requireAdmin, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const cfg = await (prisma as any).storeConfig.findUnique({ where: { key: 'customer_support_analytics' } });
    const val = (cfg?.value as any) || {};
    return sendSuccess(res, {
      whatsappClicks: Number(val.whatsappClicks || 0),
      phoneCalls: Number(val.phoneCalls || 0),
      emailClicks: Number(val.emailClicks || 0),
      faqViews: Number(val.faqViews || 0),
      supportRequests: Number(val.supportRequests || 0),
    });
  } catch (error) {
    next(error);
  }
});

// FAQs CRUD backed by FAQ table
router.get('/faqs', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const faqs = await (prisma as any).fAQ.findMany({
      where: { deletedAt: null, isActive: true },
      orderBy: { sortOrder: 'asc' },
    });
    return sendSuccess(
      res,
      faqs.map((f) => ({
        id: f.id,
        question: f.question,
        answer: f.answer,
        category: (f.category as any) || 'General',
        displayOrder: f.sortOrder,
      }))
    );
  } catch (error) {
    next(error);
  }
});

router.post('/faqs', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { question, answer, category, displayOrder, sortOrder } = req.body || {};
    if (!question || !answer) return sendError(res, 'Question and answer are required', 400);
    const faq = await (prisma as any).fAQ.create({
      data: {
        question: String(question).trim(),
        answer: String(answer).trim(),
        category: category ? String(category) : 'General',
        sortOrder: Number(displayOrder ?? sortOrder ?? 0),
        isActive: true,
      },
    });
    return sendSuccess(
      res,
      { id: faq.id, question: faq.question, answer: faq.answer, category: faq.category, displayOrder: faq.sortOrder },
      'FAQ created',
      201
    );
  } catch (error) {
    next(error);
  }
});

router.put('/faqs/reorder', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const items: Array<{ id: string; displayOrder?: number }> = Array.isArray(req.body?.faqs) ? req.body.faqs : [];
    for (let i = 0; i < items.length; i++) {
      if (!items[i]?.id) continue;
      await (prisma as any).fAQ.update({
        where: { id: items[i].id },
        data: { sortOrder: items[i].displayOrder ?? i + 1 },
      });
    }
    return sendSuccess(res, { reordered: items.length }, 'FAQs reordered');
  } catch (error) {
    next(error);
  }
});

router.put('/faqs/:id', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { question, answer, category, displayOrder, sortOrder, isActive } = req.body || {};
    const faq = await (prisma as any).fAQ.update({
      where: { id: req.params.id },
      data: {
        ...(question !== undefined && { question: String(question).trim() }),
        ...(answer !== undefined && { answer: String(answer).trim() }),
        ...(category !== undefined && { category: String(category) }),
        ...((displayOrder !== undefined || sortOrder !== undefined) && {
          sortOrder: Number(displayOrder ?? sortOrder),
        }),
        ...(isActive !== undefined && { isActive: Boolean(isActive) }),
      },
    });
    return sendSuccess(
      res,
      { id: faq.id, question: faq.question, answer: faq.answer, category: faq.category, displayOrder: faq.sortOrder },
      'FAQ updated'
    );
  } catch (error) {
    next(error);
  }
});

router.delete('/faqs/:id', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    await (prisma as any).fAQ.update({
      where: { id: req.params.id },
      data: { deletedAt: new Date(), isActive: false },
    });
    return sendSuccess(res, null, 'FAQ deleted');
  } catch (error) {
    next(error);
  }
});

// GET /api/support/tickets - Get support tickets (own tickets for customer, all/filtered for admin)
router.get('/tickets', authenticateUser, async (req: AuthenticatedRequest, res, next) => {
  try {
    const requestedUserId = req.query.userId as string | undefined;
    const admin = isAdminUser(req);
    const whereClause = admin
      ? requestedUserId
        ? { userId: requestedUserId }
        : {}
      : { userId: req.user!.userId };

    const tickets = await (prisma as any).supportTicket.findMany({
      where: whereClause,
      include: { user: { select: { email: true, phone: true, firstName: true, lastName: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, tickets, 'Support tickets retrieved successfully');
  } catch (error) {
    next(error);
  }
});

// POST /api/support/tickets - Create support ticket for authenticated user
router.post('/tickets', authenticateUser, async (req: AuthenticatedRequest, res, next) => {
  try {
    const { ticketNo, subject, category, priority, message } = req.body;
    if (!subject || !message) {
      return sendError(res, 'Subject and message are required', 400);
    }

    const ticket = await (prisma as any).supportTicket.create({
      data: {
        userId: req.user!.userId,
        ticketNo: ticketNo || `TICK-${Date.now()}`,
        subject: String(subject).trim(),
        category: category || 'GENERAL',
        priority: priority || 'MEDIUM',
        message: String(message).trim(),
        status: 'OPEN',
      },
    });
    return sendSuccess(res, ticket, 'Support ticket created successfully', 201);
  } catch (error) {
    next(error);
  }
});

// PUT /api/support/tickets/:id (Admin)
router.put('/tickets/:id', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { status, priority, reply } = req.body || {};
    const statusMap: Record<string, string> = {
      pending: 'OPEN',
      processing: 'IN_PROGRESS',
      resolved: 'RESOLVED',
      rejected: 'CLOSED',
      OPEN: 'OPEN',
      IN_PROGRESS: 'IN_PROGRESS',
      RESOLVED: 'RESOLVED',
      CLOSED: 'CLOSED',
    };
    const updated = await (prisma as any).supportTicket.update({
      where: { id: req.params.id },
      data: {
        ...(status ? { status: (statusMap[String(status)] || String(status).toUpperCase()) as any } : {}),
        ...(priority ? { priority: String(priority).toUpperCase() } : {}),
      },
    });
    if (reply) {
      await (prisma as any).ticketReply.create({
        data: { ticketId: req.params.id, message: String(reply), isAdmin: true },
      });
    }
    return sendSuccess(res, updated, 'Support ticket updated');
  } catch (error) {
    next(error);
  }
});

// GET /api/support/pincode/:pincode - Check delivery serviceability in MySQL
router.get('/pincode/:pincode', async (req, res, next) => {
  try {
    const pincode = String(req.params.pincode || '').trim();
    if (!pincode) {
      return sendError(res, 'Pincode is required', 400);
    }
    const record = await (prisma as any).pincodeService.findUnique({
      where: { pincode },
    });
    if (!record) {
      return sendSuccess(res, {
        pincode,
        isServiceable: true,
        codAvailable: true,
        estimatedDays: '5-7 Business Days',
        configured: false,
      });
    }
    return sendSuccess(res, {
      ...record,
      configured: true,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
