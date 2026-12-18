import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../prisma';
import { sendSuccess, sendError } from '../utils/response';
import { authenticateUser, AuthenticatedRequest } from '../middlewares/auth.middleware';

const router = Router();

// GET /api/gift-cards - List active gift cards
router.get('/', async (req: Request, res: Response) => {
  try {
    const giftCards = await prisma.giftCard.findMany({
      where: {
        isActive: true,
        deletedAt: null,
      },
      orderBy: { initialBalance: 'asc' },
    });
    return sendSuccess(res, giftCards, 'Gift cards retrieved successfully');
  } catch (error: any) {
    return sendError(res, 'Failed to fetch gift cards', 500, error.message);
  }
});

// GET /api/gift-cards/my - List authenticated user's claimed gift cards
router.get('/my', authenticateUser, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const records = await prisma.customerGiftCard.findMany({
      where: { userId: req.user!.userId, deletedAt: null },
      include: { giftCard: true },
      orderBy: { createdAt: 'desc' },
    });
    const cards = records
      .filter((r) => r.giftCard && !r.giftCard.deletedAt)
      .map((r) => ({
        id: r.giftCard.id,
        claimId: r.id,
        code: r.giftCard.code,
        initialBalance: Number(r.giftCard.initialBalance),
        currentBalance: Number(r.giftCard.currentBalance),
        expiresAt: r.giftCard.expiresAt,
        isActive: r.giftCard.isActive,
        claimedAt: r.createdAt,
      }));
    return sendSuccess(res, cards, 'User gift cards retrieved successfully');
  } catch (error) {
    next(error);
  }
});

// POST /api/gift-cards/claim - Claim a gift card into authenticated user's wallet
router.post('/claim', authenticateUser, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const { code } = req.body;
    if (!code || typeof code !== 'string') {
      return sendError(res, 'Gift card code is required', 400);
    }

    const cleanCode = code.trim().toUpperCase();
    const giftCard = await prisma.giftCard.findUnique({ where: { code: cleanCode } });
    if (!giftCard || !giftCard.isActive || giftCard.deletedAt) {
      return sendError(res, 'Invalid or inactive gift card code', 404);
    }
    if (giftCard.expiresAt && new Date(giftCard.expiresAt) < new Date()) {
      return sendError(res, 'This gift card has expired', 400);
    }
    if (Number(giftCard.currentBalance) <= 0) {
      return sendError(res, 'This gift card has zero remaining balance', 400);
    }

    const existingClaim = await prisma.customerGiftCard.findFirst({
      where: { giftCardId: giftCard.id, deletedAt: null },
    });
    if (existingClaim) {
      if (existingClaim.userId === userId) {
        return sendSuccess(res, giftCard, 'Gift card is already in your wallet');
      }
      return sendError(res, 'This gift card has already been claimed by another account', 400);
    }

    await prisma.customerGiftCard.create({
      data: { giftCardId: giftCard.id, userId },
    });

    return sendSuccess(res, {
      id: giftCard.id,
      code: giftCard.code,
      initialBalance: Number(giftCard.initialBalance),
      currentBalance: Number(giftCard.currentBalance),
      expiresAt: giftCard.expiresAt,
      isActive: giftCard.isActive,
    }, 'Gift card added to your wallet successfully', 201);
  } catch (error) {
    next(error);
  }
});

// POST /api/gift-cards/validate & POST /api/gift-cards/balance
const validateGiftCard = async (req: Request, res: Response) => {
  try {
    const { code } = req.body;
    if (!code || typeof code !== 'string') {
      return sendError(res, 'Gift card code is required', 400);
    }

    const cleanCode = code.trim().toUpperCase();
    const giftCard = await prisma.giftCard.findUnique({
      where: { code: cleanCode },
    });

    if (!giftCard || !giftCard.isActive || giftCard.deletedAt) {
      return sendError(res, 'Invalid or inactive gift card code', 400);
    }

    if (giftCard.expiresAt && new Date(giftCard.expiresAt) < new Date()) {
      return sendError(res, 'This gift card has expired', 400);
    }

    const currentBal = Number(giftCard.currentBalance);
    if (currentBal <= 0) {
      return sendError(res, 'This gift card has no remaining balance', 400);
    }

    return sendSuccess(
      res,
      {
        id: giftCard.id,
        isValid: true,
        code: giftCard.code,
        currentBalance: currentBal,
        initialBalance: Number(giftCard.initialBalance),
        expiresAt: giftCard.expiresAt,
        isActive: giftCard.isActive,
      },
      'Gift card is valid'
    );
  } catch (error: any) {
    return sendError(res, 'Failed to validate gift card', 500, error.message);
  }
};

router.post('/validate', validateGiftCard);
router.post('/balance', validateGiftCard);

export default router;
