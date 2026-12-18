import { Router } from 'express';
import { AuthController } from '../controllers/auth.controller';
import { registerSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema, otpLoginSchema } from '../validations';
import { sendError, sendSuccess } from '../utils/response';
import { authenticateUser, requireAdmin } from '../middlewares/auth.middleware';
import { prisma } from '../prisma';

const router = Router();

// GET /api/auth/providers & /api/auth/bootstrap-status & POST /api/auth/check-account
router.get('/providers', AuthController.providers);
router.get('/bootstrap-status', AuthController.bootstrapStatus);
router.post('/check-account', AuthController.checkAccount);

// POST /api/auth/register
router.post('/register', async (req, res, next) => {
  try {
    const validated = registerSchema.parse(req.body);
    req.body = validated;
    await AuthController.register(req, res, next);
  } catch (e: any) {
    return sendError(res, 'Validation Error', 400, e.errors || e.message);
  }
});

// POST /api/auth/login
router.post('/login', async (req, res, next) => {
  try {
    const validated = loginSchema.parse(req.body);
    req.body = validated;
    await AuthController.login(req, res, next);
  } catch (e: any) {
    return sendError(res, 'Validation Error', 400, e.errors || e.message);
  }
});

// POST /api/auth/google
router.post('/google', AuthController.googleAuth);

// POST /api/auth/otp-login
router.post('/otp-login', async (req, res, next) => {
  try {
    const validated = otpLoginSchema.parse(req.body);
    req.body = validated;
    await AuthController.otpLogin(req, res, next);
  } catch (e: any) {
    return sendError(res, 'Validation Error', 400, e.errors || e.message);
  }
});

// POST /api/auth/send-otp
router.post('/send-otp', AuthController.sendOTP);

// POST /api/auth/verify-otp
router.post('/verify-otp', AuthController.verifyOTP);

// POST /api/auth/forgot-password
router.post('/forgot-password', async (req, res, next) => {
  try {
    const validated = forgotPasswordSchema.parse(req.body);
    req.body = validated;
    await AuthController.forgotPassword(req, res, next);
  } catch (e: any) {
    return sendError(res, 'Validation Error', 400, e.errors || e.message);
  }
});

// POST /api/auth/reset-password
router.post('/reset-password', async (req, res, next) => {
  try {
    const validated = resetPasswordSchema.parse(req.body);
    req.body = validated;
    await AuthController.resetPassword(req, res, next);
  } catch (e: any) {
    return sendError(res, 'Validation Error', 400, e.errors || e.message);
  }
});

// POST /api/auth/change-password
router.post('/change-password', authenticateUser as any, AuthController.changePassword as any);

// POST /api/auth/admin/login
router.post('/admin/login', async (req, res, next) => {
  try {
    const validated = loginSchema.parse(req.body);
    req.body = validated;
    await AuthController.adminLogin(req, res, next);
  } catch (e: any) {
    return sendError(res, 'Validation Error', 400, e.errors || e.message);
  }
});

// GET /api/auth/logs (Admin auth activity logs)
router.get('/logs', requireAdmin, async (_req, res, next) => {
  try {
    const logs = await prisma.activityLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return sendSuccess(res, logs, 'Auth logs retrieved successfully');
  } catch (error) {
    next(error);
  }
});

// GET /api/auth/me & GET /api/auth/session
router.get('/me', authenticateUser as any, AuthController.me as any);
router.get('/session', authenticateUser as any, AuthController.me as any);

// POST /api/auth/refresh
router.post('/refresh', AuthController.refreshToken);

// POST /api/auth/logout
router.post('/logout', AuthController.logout);

export default router;
