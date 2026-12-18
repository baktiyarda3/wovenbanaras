import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../prisma';
import { sendSuccess, sendError } from '../utils/response';
import { verifyAccessToken, parseCookiesFromReq } from '../utils/jwt';

const router = Router();

function extractAuthenticatedUserId(req: Request): string | null {
  let token: string | undefined;
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  } else {
    token = parseCookiesFromReq(req).auth_token;
  }
  if (!token) return null;
  try {
    const payload = verifyAccessToken(token);
    return payload?.userId || null;
  } catch {
    return null;
  }
}

// GET /api/coupons - List active public coupons
router.get('/', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const coupons = await prisma.coupon.findMany({
      where: {
        isActive: true,
        deletedAt: null,
      },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, coupons, 'Active coupons retrieved successfully');
  } catch (error) {
    next(error);
  }
});

// Shared coupon validation handler (supports GET & POST)
const handleValidateCoupon = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const code = (req.body?.code || req.query?.code) as string | undefined;
    const rawAmount = req.body?.cartAmount ?? req.body?.subtotal ?? req.query?.amount ?? req.query?.cartAmount ?? '0';
    const cartAmount = parseFloat(String(rawAmount));

    if (!code || typeof code !== 'string') {
      return sendError(res, 'Coupon code is required', 400);
    }

    const cleanCode = code.trim().toUpperCase();
    const coupon = await prisma.coupon.findUnique({
      where: { code: cleanCode },
    });

    if (!coupon || !coupon.isActive || coupon.deletedAt) {
      return sendError(res, 'Invalid or inactive coupon code', 400);
    }

    const now = new Date();
    if (coupon.startDate && new Date(coupon.startDate) > now) {
      return sendError(res, 'This coupon is not yet active', 400);
    }

    if (coupon.endDate && new Date(coupon.endDate) < now) {
      return sendError(res, 'This coupon code has expired', 400);
    }

    if (coupon.usageLimit !== null && coupon.usedCount !== undefined && coupon.usedCount >= coupon.usageLimit) {
      return sendError(res, "This coupon's usage limit has been reached", 400);
    }

    const minAmount = coupon.minOrderAmount ? Number(coupon.minOrderAmount) : 0;
    if (minAmount > 0 && cartAmount < minAmount) {
      return sendError(res, `Minimum order amount for this coupon is ₹${minAmount.toLocaleString()}`, 400);
    }

    // Per-user check using strictly verified JWT userId
    const userId = extractAuthenticatedUserId(req);
    if (userId) {
      const userUsages = await prisma.couponUsage.count({
        where: {
          couponId: coupon.id,
          userId,
        },
      });
      if (coupon.usageLimit && userUsages >= coupon.usageLimit) {
        return sendError(res, 'You have already reached the limit for this coupon code', 400);
      }
    }

    // Server-side discount calculation
    let discountAmount = 0;
    const discountVal = Number(coupon.discountValue);

    if (coupon.discountType === 'PERCENTAGE') {
      discountAmount = (cartAmount * discountVal) / 100;
      if (coupon.maxDiscount) {
        discountAmount = Math.min(discountAmount, Number(coupon.maxDiscount));
      }
    } else if (coupon.discountType === 'FIXED_AMOUNT') {
      discountAmount = Math.min(cartAmount, discountVal);
    }

    discountAmount = Math.round(discountAmount * 100) / 100;

    return sendSuccess(
      res,
      {
        isValid: true,
        coupon,
        discountAmount,
        code: coupon.code,
        discountType: coupon.discountType,
        discountValue: discountVal,
      },
      'Coupon applied successfully'
    );
  } catch (error) {
    next(error);
  }
};

router.get('/validate', handleValidateCoupon);
router.post('/validate', handleValidateCoupon);

export default router;
