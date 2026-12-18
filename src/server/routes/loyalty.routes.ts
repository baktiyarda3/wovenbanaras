import { Router, Request, Response, NextFunction } from 'express';
import crypto from 'crypto';
import { prisma } from '../prisma';
import { sendSuccess, sendError } from '../utils/response';
import { authenticateUser, requireAdmin, AuthenticatedRequest } from '../middlewares/auth.middleware';

const router = Router();

const DEFAULT_LOYALTY_SETTINGS = {
  id: 'config',
  isEnabled: true,
  isReferralEnabled: true,
  pointsPer100Spent: 10,
  minRedeemablePoints: 100,
  maxRedeemablePointsPerOrder: 1000,
  pointExpiryMonths: 12,
  welcomeBonus: 500,
  birthdayBonus: 1000,
  lotteryRewardsEnabled: true,
  earningRules: {
    registration: { isEnabled: true, points: 500 },
    firstPurchase: { isEnabled: true, points: 1000 },
    everyPurchase: { isEnabled: true, points: 10 },
    productReview: { isEnabled: true, points: 100 },
    birthdayReward: { isEnabled: true, points: 1000 },
    referralBonus: { isEnabled: true, points: 1500 },
    promotionalCampaign: { isEnabled: false, points: 0 },
  },
};

const DEFAULT_VIP_LEVELS = [
  {
    name: 'Bronze',
    minSpending: 0,
    pointMultiplier: 1.0,
    discountPercent: 0,
    freeShipping: false,
    perks: ['Earn 1 point per ₹10 spent'],
    badgeColor: '#9A7B56',
    sortOrder: 1,
    isActive: true,
  },
  {
    name: 'Silver',
    minSpending: 10000,
    pointMultiplier: 1.2,
    discountPercent: 2,
    freeShipping: true,
    perks: ['1.2x Point Multiplier', 'Free Shipping on all luxury sarees'],
    badgeColor: '#9CA3AF',
    sortOrder: 2,
    isActive: true,
  },
  {
    name: 'Gold',
    minSpending: 30000,
    pointMultiplier: 1.5,
    discountPercent: 5,
    freeShipping: true,
    perks: ['1.5x Point Multiplier', 'Free Shipping on all orders', 'Early Access to Couture Sales'],
    badgeColor: '#D97706',
    sortOrder: 3,
    isActive: true,
  },
  {
    name: 'Platinum',
    minSpending: 100000,
    pointMultiplier: 2.0,
    discountPercent: 10,
    freeShipping: true,
    perks: ['2x Point Multiplier', 'Personal Weaver Concierge', 'Free Express Delivery'],
    badgeColor: '#111827',
    sortOrder: 4,
    isActive: true,
  },
];

async function ensureLoyaltyAccount(userId: string) {
  let account = await prisma.loyaltyAccount.findUnique({ where: { userId } });
  if (!account) {
    const cfg = await prisma.storeConfig.findUnique({ where: { key: 'loyalty_settings' } });
    const settings = { ...DEFAULT_LOYALTY_SETTINGS, ...((cfg?.value as any) || {}) };
    const welcomePts = settings.earningRules?.registration?.isEnabled
      ? Number(settings.welcomeBonus || settings.earningRules.registration.points || 500)
      : 0;
    const code = `WB-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;

    account = await prisma.$transaction(async (tx) => {
      const created = await tx.loyaltyAccount.create({
        data: {
          userId,
          availablePoints: welcomePts,
          totalPoints: welcomePts,
          lifetimeSpent: 0,
          vipTier: 'Bronze',
          referralCode: code,
        },
      });
      if (welcomePts > 0) {
        await tx.pointsHistory.create({
          data: {
            userId,
            type: 'BONUS',
            points: welcomePts,
            description: 'Welcome bonus on joining Woven Banaras Loyalty Club',
          },
        });
      }
      return created;
    });
  }
  return account;
}

function formatWalletResponse(acc: any, referralsCount = 0, successfulReferrals = 0) {
  const spent = Number(acc.lifetimeSpent || 0);
  return {
    id: acc.id,
    userId: acc.userId,
    totalPoints: acc.totalPoints,
    availablePoints: acc.availablePoints,
    redeemedPoints: Math.max(0, acc.totalPoints - acc.availablePoints),
    expiredPoints: 0,
    currentPoints: acc.availablePoints,
    lifetimeEarned: acc.totalPoints,
    lifetimeSpent: spent,
    vipTier: acc.vipTier,
    vipLevel: acc.vipTier.toLowerCase(),
    vipProgressSpent: spent,
    referralCode: acc.referralCode,
    referredBy: acc.referredBy,
    totalReferrals: referralsCount,
    successfulReferrals,
    lastScratchAt: acc.lastScratchAt,
    lastSpinAt: acc.lastSpinAt,
    updatedAt: acc.updatedAt?.toISOString?.() || new Date().toISOString(),
  };
}

// GET /api/loyalty/settings
router.get('/settings', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const cfg = await prisma.storeConfig.findUnique({ where: { key: 'loyalty_settings' } });
    return sendSuccess(res, { ...DEFAULT_LOYALTY_SETTINGS, ...((cfg?.value as any) || {}) });
  } catch (error) {
    next(error);
  }
});

// PUT /api/loyalty/settings (Admin)
router.put('/settings', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const existing = await prisma.storeConfig.findUnique({ where: { key: 'loyalty_settings' } });
    const merged = { ...DEFAULT_LOYALTY_SETTINGS, ...((existing?.value as any) || {}), ...(req.body || {}) };
    await prisma.storeConfig.upsert({
      where: { key: 'loyalty_settings' },
      update: { value: merged, category: 'loyalty' },
      create: { key: 'loyalty_settings', category: 'loyalty', value: merged },
    });
    return sendSuccess(res, merged, 'Loyalty settings saved');
  } catch (error) {
    next(error);
  }
});

// GET /api/loyalty/vip-levels
router.get('/vip-levels', async (_req: Request, res: Response, next: NextFunction) => {
  try {
    let levels = await prisma.vipLevel.findMany({ orderBy: { minSpending: 'asc' } });
    if (levels.length === 0) {
      for (const def of DEFAULT_VIP_LEVELS) {
        await prisma.vipLevel.upsert({
          where: { name: def.name },
          update: {},
          create: def,
        });
      }
      levels = await prisma.vipLevel.findMany({ orderBy: { minSpending: 'asc' } });
    }
    const formatted = levels.map((l) => ({
      id: l.id,
      name: l.name,
      minSpending: Number(l.minSpending),
      pointMultiplier: Number(l.pointMultiplier),
      discountPercent: Number(l.discountPercent),
      freeShipping: l.freeShipping,
      earlySaleAccess: Array.isArray(l.perks)
        ? (l.perks as any[]).some((p) => String(p).toLowerCase().includes('early'))
        : false,
      exclusiveBenefits: Array.isArray(l.perks) ? (l.perks as string[]) : [],
      badgeColor: l.badgeColor,
      sortOrder: l.sortOrder,
      isActive: l.isActive,
    }));
    return sendSuccess(res, formatted);
  } catch (error) {
    next(error);
  }
});

// PUT /api/loyalty/vip-levels (Admin bulk or single upsert)
router.put('/vip-levels', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const levels = Array.isArray(req.body?.levels) ? req.body.levels : [req.body];
    const results = [];
    for (let i = 0; i < levels.length; i++) {
      const l = levels[i];
      if (!l?.name) continue;
      const saved = await prisma.vipLevel.upsert({
        where: { name: String(l.name) },
        update: {
          minSpending: Number(l.minSpending ?? 0),
          pointMultiplier: Number(l.pointMultiplier ?? 1),
          discountPercent: Number(l.discountPercent ?? 0),
          freeShipping: Boolean(l.freeShipping),
          perks: l.exclusiveBenefits || l.perks || [],
          badgeColor: l.badgeColor ?? null,
          sortOrder: Number(l.sortOrder ?? i + 1),
          isActive: l.isActive !== undefined ? Boolean(l.isActive) : true,
        },
        create: {
          name: String(l.name),
          minSpending: Number(l.minSpending ?? 0),
          pointMultiplier: Number(l.pointMultiplier ?? 1),
          discountPercent: Number(l.discountPercent ?? 0),
          freeShipping: Boolean(l.freeShipping),
          perks: l.exclusiveBenefits || l.perks || [],
          badgeColor: l.badgeColor ?? null,
          sortOrder: Number(l.sortOrder ?? i + 1),
          isActive: l.isActive !== undefined ? Boolean(l.isActive) : true,
        },
      });
      results.push(saved);
    }
    return sendSuccess(res, results, 'VIP levels updated');
  } catch (error) {
    next(error);
  }
});

// GET /api/loyalty/account - Get authenticated user's loyalty account
router.get('/account', authenticateUser, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const acc = await ensureLoyaltyAccount(userId);
    const [refCount, succCount] = await Promise.all([
      prisma.referral.count({ where: { referrerId: userId } }),
      prisma.referral.count({ where: { referrerId: userId, status: { in: ['COMPLETED', 'REWARDED'] } } }),
    ]);
    return sendSuccess(res, formatWalletResponse(acc, refCount, succCount));
  } catch (error) {
    next(error);
  }
});

// GET /api/loyalty/points-history
router.get('/points-history', authenticateUser, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const targetUserId = req.user!.isAdmin && req.query.userId ? String(req.query.userId) : req.user!.userId;
    const rows = await prisma.pointsHistory.findMany({
      where: { userId: targetUserId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return sendSuccess(
      res,
      rows.map((r) => ({
        id: r.id,
        type: r.type === 'EARNED' || r.type === 'BONUS' || r.type === 'REFERRAL' ? 'earn' : 'redeem',
        rawType: r.type,
        points: Math.abs(r.points),
        description: r.description,
        orderId: r.referenceId,
        createdAt: r.createdAt.toISOString(),
        timestamp: r.createdAt.toISOString(),
      }))
    );
  } catch (error) {
    next(error);
  }
});

// GET /api/loyalty/rewards-history
router.get('/rewards-history', authenticateUser, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const targetUserId = req.user!.isAdmin && req.query.userId ? String(req.query.userId) : req.user!.userId;
    const rows = await prisma.rewardHistory.findMany({
      where: { userId: targetUserId },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return sendSuccess(
      res,
      rows.map((r) => ({
        id: r.id,
        userId: r.userId,
        rewardType: r.rewardType.toLowerCase(),
        title: r.title,
        rewardValue: Number(r.rewardValue),
        discountValue: Number(r.rewardValue),
        pointsCost: r.pointsCost,
        pointsSpent: r.pointsCost,
        code: r.code,
        status: r.status.toLowerCase(),
        expiresAt: r.expiresAt?.toISOString() || null,
        createdAt: r.createdAt.toISOString(),
      }))
    );
  } catch (error) {
    next(error);
  }
});

// GET /api/loyalty/referrals
router.get('/referrals', authenticateUser, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const rows = await prisma.referral.findMany({
      where: { referrerId: req.user!.userId },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(
      res,
      rows.map((r) => ({
        id: r.id,
        referrerId: r.referrerId,
        referredId: r.referredUserId || '',
        referredEmail: r.referredEmail || '',
        codeUsed: '',
        status: r.status.toLowerCase() === 'rewarded' ? 'rewarded' : r.status.toLowerCase() === 'completed' ? 'purchased' : 'registered',
        pointsAwarded: r.pointsAwarded,
        createdAt: r.createdAt.toISOString(),
      }))
    );
  } catch (error) {
    next(error);
  }
});

// POST /api/loyalty/apply-referral
router.post('/apply-referral', authenticateUser, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const code = String(req.body?.code || '').trim().toUpperCase();
    if (!code) return sendError(res, 'Referral code is required', 400);

    const result = await prisma.$transaction(async (tx) => {
      const myAcc = await ensureLoyaltyAccount(userId);
      if (myAcc.referredBy) {
        throw { statusCode: 400, message: 'A referral code has already been applied to your account.' };
      }
      if (myAcc.referralCode === code) {
        throw { statusCode: 400, message: 'You cannot use your own referral code.' };
      }

      const referrerAcc = await tx.loyaltyAccount.findUnique({ where: { referralCode: code } });
      if (!referrerAcc) {
        throw { statusCode: 404, message: 'Invalid referral code.' };
      }

      const user = await tx.user.findUnique({ where: { id: userId }, select: { email: true } });
      const bonus = 500;

      await tx.loyaltyAccount.update({
        where: { userId },
        data: {
          referredBy: referrerAcc.userId,
          availablePoints: { increment: bonus },
          totalPoints: { increment: bonus },
        },
      });

      await tx.pointsHistory.create({
        data: {
          userId,
          type: 'REFERRAL',
          points: bonus,
          description: `Referral welcome bonus applied (${code})`,
          referenceId: referrerAcc.userId,
        },
      });

      const referral = await tx.referral.create({
        data: {
          referrerId: referrerAcc.userId,
          referredUserId: userId,
          referredEmail: user?.email || null,
          status: 'REWARDED',
          pointsAwarded: 1500,
        },
      });

      await tx.loyaltyAccount.update({
        where: { userId: referrerAcc.userId },
        data: {
          availablePoints: { increment: 1500 },
          totalPoints: { increment: 1500 },
        },
      });

      await tx.pointsHistory.create({
        data: {
          userId: referrerAcc.userId,
          type: 'REFERRAL',
          points: 1500,
          description: `Referral reward for inviting ${user?.email || 'a patron'}`,
          referenceId: userId,
        },
      });

      return referral;
    });

    return sendSuccess(res, result, 'Referral code applied successfully');
  } catch (error) {
    next(error);
  }
});

// POST /api/loyalty/redeem - Transactional point redemption into a real Coupon + RewardHistory
router.post('/redeem', authenticateUser, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const points = Math.floor(Number(req.body?.points || 0));
    const rewardType = String(req.body?.rewardType || 'discount_amount');
    const description = String(req.body?.description || 'Redeemed loyalty points');

    if (!Number.isFinite(points) || points <= 0) {
      return sendError(res, 'Valid positive points amount is required', 400);
    }

    const result = await prisma.$transaction(async (tx) => {
      await ensureLoyaltyAccount(userId);

      const deducted = await tx.loyaltyAccount.updateMany({
        where: { userId, availablePoints: { gte: points } },
        data: { availablePoints: { decrement: points } },
      });

      if (deducted.count !== 1) {
        throw { statusCode: 400, message: 'Insufficient loyalty points balance' };
      }

      const code = `RWD-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
      const isFreeShipping = rewardType === 'free_shipping';
      const rupeeValue = isFreeShipping ? 0 : Math.round(points / 2); // 300 pts -> ₹150, 1000 pts -> ₹500
      const expiresAt = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);

      await tx.coupon.create({
        data: {
          code,
          description: `Loyalty reward (${rewardType}) for user`,
          discountType: isFreeShipping ? 'FREE_SHIPPING' : 'FIXED_AMOUNT',
          discountValue: rupeeValue,
          usageLimit: 1,
          startDate: new Date(),
          endDate: expiresAt,
          isActive: true,
        },
      });

      const reward = await tx.rewardHistory.create({
        data: {
          userId,
          rewardType: isFreeShipping ? 'VIP_PERK' : 'COUPON',
          title: description,
          rewardValue: rupeeValue,
          pointsCost: points,
          code,
          status: 'ACTIVE',
          expiresAt,
        },
      });

      await tx.pointsHistory.create({
        data: {
          userId,
          type: 'REDEEMED',
          points: -points,
          description: `${description} (Code: ${code})`,
          referenceId: reward.id,
        },
      });

      return { code, reward };
    });

    return sendSuccess(res, result, 'Points redeemed successfully');
  } catch (error) {
    next(error);
  }
});

// POST /api/loyalty/scratch - Server-authoritative scratch card lottery
router.post('/scratch', authenticateUser, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const cost = 150;

    const result = await prisma.$transaction(async (tx) => {
      await ensureLoyaltyAccount(userId);
      const deducted = await tx.loyaltyAccount.updateMany({
        where: { userId, availablePoints: { gte: cost } },
        data: { availablePoints: { decrement: cost }, lastScratchAt: new Date() },
      });

      if (deducted.count !== 1) {
        throw { statusCode: 400, message: 'You need at least 150 points to buy a scratch card.' };
      }

      await tx.pointsHistory.create({
        data: {
          userId,
          type: 'REDEEMED',
          points: -cost,
          description: 'Purchased Banaras Couture Scratch Card Ticket',
        },
      });

      const prizes = [
        { type: 'points' as const, value: 100, label: '100 Loyalty Points' },
        { type: 'points' as const, value: 250, label: '250 Loyalty Points' },
        { type: 'points' as const, value: 500, label: '500 Golden Coins' },
        { type: 'coupon' as const, value: 200, label: '₹200 Saree Discount Voucher' },
        { type: 'coupon' as const, value: 500, label: '₹500 Exclusive Couture Voucher' },
      ];
      const won = prizes[crypto.randomInt(0, prizes.length)];
      let code: string | undefined;

      if (won.type === 'coupon') {
        code = `SCRATCH-${won.value}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
        const expiresAt = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);
        await tx.coupon.create({
          data: {
            code,
            description: won.label,
            discountType: 'FIXED_AMOUNT',
            discountValue: won.value,
            usageLimit: 1,
            startDate: new Date(),
            endDate: expiresAt,
            isActive: true,
          },
        });
        await tx.rewardHistory.create({
          data: {
            userId,
            rewardType: 'SCRATCH_CARD',
            title: won.label,
            rewardValue: won.value,
            pointsCost: cost,
            code,
            status: 'ACTIVE',
            expiresAt,
          },
        });
      } else {
        await tx.loyaltyAccount.update({
          where: { userId },
          data: {
            availablePoints: { increment: won.value },
            totalPoints: { increment: won.value },
          },
        });
        await tx.pointsHistory.create({
          data: {
            userId,
            type: 'BONUS',
            points: won.value,
            description: `Won ${won.label} in Couture Scratch Card!`,
          },
        });
      }

      const updatedWallet = await tx.loyaltyAccount.findUnique({ where: { userId } });
      return {
        prize: { ...won, code },
        availablePoints: updatedWallet?.availablePoints ?? 0,
      };
    });

    return sendSuccess(res, result, 'Scratch card played');
  } catch (error) {
    next(error);
  }
});

// POST /api/loyalty/lucky-draw - Server-authoritative lucky wheel
router.post('/lucky-draw', authenticateUser, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const cost = 100;

    const result = await prisma.$transaction(async (tx) => {
      await ensureLoyaltyAccount(userId);
      const deducted = await tx.loyaltyAccount.updateMany({
        where: { userId, availablePoints: { gte: cost } },
        data: { availablePoints: { decrement: cost }, lastSpinAt: new Date() },
      });

      if (deducted.count !== 1) {
        throw { statusCode: 400, message: 'You need at least 100 points to enter the lucky draw.' };
      }

      await tx.pointsHistory.create({
        data: {
          userId,
          type: 'REDEEMED',
          points: -cost,
          description: 'Entered Banaras Golden Lucky Draw',
        },
      });

      const prizes = [
        { type: 'points' as const, value: 50, label: '50 Bonus Points' },
        { type: 'points' as const, value: 200, label: '200 Loyalty Points' },
        { type: 'points' as const, value: 1000, label: '1000 Golden Coins Grand Prize!' },
        { type: 'coupon' as const, value: 150, label: '₹150 Free Stitching Coupon' },
        { type: 'coupon' as const, value: 300, label: '₹300 Off Saree Coupon' },
        { type: 'coupon' as const, value: 1000, label: '₹1,000 Luxury Couture Coupon' },
      ];
      const prizeIndex = crypto.randomInt(0, prizes.length);
      const won = prizes[prizeIndex];
      let code: string | undefined;

      if (won.type === 'coupon') {
        code = `DRAW-${won.value}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
        const expiresAt = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000);
        await tx.coupon.create({
          data: {
            code,
            description: won.label,
            discountType: 'FIXED_AMOUNT',
            discountValue: won.value,
            usageLimit: 1,
            startDate: new Date(),
            endDate: expiresAt,
            isActive: true,
          },
        });
        await tx.rewardHistory.create({
          data: {
            userId,
            rewardType: 'LUCKY_DRAW',
            title: won.label,
            rewardValue: won.value,
            pointsCost: cost,
            code,
            status: 'ACTIVE',
            expiresAt,
          },
        });
      } else {
        await tx.loyaltyAccount.update({
          where: { userId },
          data: {
            availablePoints: { increment: won.value },
            totalPoints: { increment: won.value },
          },
        });
        await tx.pointsHistory.create({
          data: {
            userId,
            type: 'BONUS',
            points: won.value,
            description: `Won ${won.label} in Golden Lucky Draw!`,
          },
        });
      }

      const updatedWallet = await tx.loyaltyAccount.findUnique({ where: { userId } });
      return {
        prizeIndex,
        totalSegments: prizes.length,
        prize: { ...won, code },
        availablePoints: updatedWallet?.availablePoints ?? 0,
      };
    });

    return sendSuccess(res, result, 'Lucky draw completed');
  } catch (error) {
    next(error);
  }
});

// Admin: GET /api/loyalty/customers - All loyalty accounts
router.get('/customers', requireAdmin, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const accounts = await prisma.loyaltyAccount.findMany({
      include: {
        user: { select: { id: true, email: true, firstName: true, lastName: true, phone: true } },
      },
      orderBy: { availablePoints: 'desc' },
    });
    return sendSuccess(res, accounts);
  } catch (error) {
    next(error);
  }
});

// Admin: POST /api/loyalty/adjust - Manual admin point adjustment
router.post('/adjust', requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { userId, points, description } = req.body || {};
    const pts = Math.trunc(Number(points));
    if (!userId || !Number.isFinite(pts) || pts === 0) {
      return sendError(res, 'userId and non-zero points are required', 400);
    }

    const updated = await prisma.$transaction(async (tx) => {
      await ensureLoyaltyAccount(userId);
      const acc = await tx.loyaltyAccount.update({
        where: { userId },
        data: {
          availablePoints: { increment: pts },
          ...(pts > 0 ? { totalPoints: { increment: pts } } : {}),
        },
      });
      await tx.pointsHistory.create({
        data: {
          userId,
          type: 'ADJUSTMENT',
          points: pts,
          description: description || `Admin adjustment (${pts > 0 ? '+' : ''}${pts} points)`,
        },
      });
      return acc;
    });

    return sendSuccess(res, formatWalletResponse(updated), 'Points adjusted successfully');
  } catch (error) {
    next(error);
  }
});

// Admin: GET /api/loyalty/report - Real SQL aggregates from MySQL tables
router.get('/report', requireAdmin, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const [earnedAgg, redeemedAgg, activeMembers, rewardsClaimed] = await Promise.all([
      prisma.pointsHistory.aggregate({
        _sum: { points: true },
        where: { points: { gt: 0 } },
      }),
      prisma.pointsHistory.aggregate({
        _sum: { points: true },
        where: { points: { lt: 0 } },
      }),
      prisma.loyaltyAccount.count(),
      prisma.rewardHistory.count(),
    ]);

    return sendSuccess(res, {
      totalPointsIssued: Number(earnedAgg._sum.points || 0),
      totalPointsRedeemed: Math.abs(Number(redeemedAgg._sum.points || 0)),
      activeMembers,
      rewardsClaimed,
    });
  } catch (error) {
    next(error);
  }
});

export default router;
