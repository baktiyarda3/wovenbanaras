import { Router, Request, Response, NextFunction } from 'express';
import { prisma } from '../prisma';
import { sendSuccess, sendError } from '../utils/response';
import { authenticateUser, requireAdmin, AuthenticatedRequest } from '../middlewares/auth.middleware';
import { verifyAccessToken, parseCookiesFromReq } from '../utils/jwt';

const router = Router();

function tryExtractUserId(req: Request): string | null {
  try {
    const authHeader = req.headers.authorization;
    const cookies = parseCookiesFromReq(req);
    const token =
      authHeader && authHeader.startsWith('Bearer ')
        ? authHeader.split(' ')[1]
        : cookies.access_token;
    if (!token) return null;
    const decoded = verifyAccessToken(token);
    return decoded?.userId || null;
  } catch {
    return null;
  }
}

async function formatReviewsResponse(productId: string, currentUserId: string | null) {
  const reviews = await (prisma as any).review.findMany({
    where: {
      productId,
      deletedAt: null,
      isApproved: true,
    },
    include: {
      user: {
        select: {
          id: true,
          firstName: true,
          lastName: true,
          avatar: true,
        },
      },
      votes: true,
    },
    orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
  });

  // Batch check verified purchases for reviewers on this product
  const reviewerIds = Array.from(new Set(reviews.map((r) => r.userId)));
  const verifiedOrders = reviewerIds.length
    ? await (prisma as any).order.findMany({
        where: {
          userId: { in: reviewerIds },
          deletedAt: null,
          items: { some: { productId } },
        },
        select: { userId: true },
      })
    : [];
  const verifiedSet = new Set(verifiedOrders.map((o) => o.userId));

  const userVotes: Record<string, 'like' | 'dislike'> = {};
  const formatted = reviews.map((r) => {
    const likes = r.votes.filter((v) => v.voteType === 'LIKE').length;
    const dislikes = r.votes.filter((v) => v.voteType === 'DISLIKE').length;
    if (currentUserId) {
      const uv = r.votes.find((v) => v.userId === currentUserId);
      if (uv) userVotes[r.id] = uv.voteType === 'LIKE' ? 'like' : 'dislike';
    }
    const displayName = r.isAnonymous
      ? 'Verified Patron'
      : `${r.user?.firstName || ''} ${r.user?.lastName || ''}`.trim() || 'Patron';

    return {
      id: r.id,
      productId: r.productId,
      userId: r.userId,
      userName: displayName,
      userAvatar: r.isAnonymous ? null : r.user?.avatar || null,
      rating: r.rating,
      title: r.title || '',
      comment: r.comment || '',
      images: Array.isArray(r.images) ? r.images : [],
      adminReply: r.adminReply || null,
      isApproved: r.isApproved,
      isAnonymous: r.isAnonymous,
      recommend: r.recommend,
      reported: r.reported,
      isPinned: r.isPinned,
      isFeatured: r.isFeatured,
      verifiedPurchase: verifiedSet.has(r.userId),
      isVerifiedPurchase: verifiedSet.has(r.userId),
      helpfulLikes: Math.max(r.helpfulLikes, likes),
      helpfulDislikes: Math.max(r.helpfulDislikes, dislikes),
      createdAt: r.createdAt,
      updatedAt: r.updatedAt,
    };
  });

  const total = formatted.length;
  const breakdown: Record<number, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sum = 0;
  for (const r of formatted) {
    sum += r.rating;
    const star = Math.min(5, Math.max(1, Math.round(r.rating)));
    breakdown[star] = (breakdown[star] || 0) + 1;
  }

  return {
    reviews: formatted,
    userVotes,
    summary: {
      averageRating: total > 0 ? Number((sum / total).toFixed(1)) : 0,
      totalReviews: total,
      breakdown,
    },
  };
}

// GET /api/reviews/admin/all - Admin list all reviews across products
router.get('/admin/all', authenticateUser, requireAdmin, async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const reviews = await (prisma as any).review.findMany({
      where: { deletedAt: null },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true, avatar: true } },
        product: { select: { id: true, name: true, sku: true, images: { take: 1 } } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, reviews, 'All reviews retrieved successfully');
  } catch (error) {
    next(error);
  }
});

// PUT /api/reviews/admin/:id/moderate - Admin moderate review
router.put('/admin/:id/moderate', authenticateUser, requireAdmin, async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { isApproved, isPinned, isFeatured, adminReply, reported } = req.body;
    const updated = await (prisma as any).review.update({
      where: { id: req.params.id },
      data: {
        ...(typeof isApproved === 'boolean' && { isApproved }),
        ...(typeof isPinned === 'boolean' && { isPinned }),
        ...(typeof isFeatured === 'boolean' && { isFeatured }),
        ...(typeof reported === 'boolean' && { reported }),
        ...(adminReply !== undefined && { adminReply: adminReply ? String(adminReply) : null }),
      },
      include: {
        user: { select: { id: true, firstName: true, lastName: true, email: true } },
        product: { select: { id: true, name: true, sku: true } },
      },
    });
    return sendSuccess(res, updated, 'Review moderation saved');
  } catch (error) {
    next(error);
  }
});

// GET /api/reviews/product/:productId & GET /api/reviews/:productId/reviews
const getProductReviews = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { productId } = req.params;
    if (!productId) {
      return sendError(res, 'Product ID is required', 400);
    }

    const product = await (prisma as any).product.findFirst({
      where: { OR: [{ id: productId }, { slug: productId }, { sku: productId }], deletedAt: null },
      select: { id: true },
    });

    const targetId = product?.id || productId;
    const currentUserId = tryExtractUserId(req);
    const payload = await formatReviewsResponse(targetId, currentUserId);

    return sendSuccess(res, payload, 'Reviews retrieved successfully');
  } catch (error) {
    next(error);
  }
};

router.get('/product/:productId', getProductReviews);
router.get('/:productId/reviews', getProductReviews);

// POST /api/reviews & POST /api/reviews/product/:productId (Authenticated user only)
const createProductReview = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user?.userId;
    if (!userId) {
      return sendError(res, 'Authentication required to post a review', 401);
    }

    const rawProductId = req.params.productId || req.body.productId;
    const { rating: rawRating, title, comment, images, isAnonymous, recommend } = req.body;
    const rating = parseInt(rawRating, 10);

    if (isNaN(rating) || rating < 1 || rating > 5) {
      return sendError(res, 'Rating must be an integer between 1 and 5', 400);
    }

    if (!rawProductId) {
      return sendError(res, 'Product ID is required', 400);
    }

    const product = await (prisma as any).product.findFirst({
      where: { OR: [{ id: rawProductId }, { slug: rawProductId }, { sku: rawProductId }], deletedAt: null },
    });
    if (!product) {
      return sendError(res, 'Product not found', 404);
    }

    const matchingOrder = await (prisma as any).order.findFirst({
      where: {
        userId,
        deletedAt: null,
        items: { some: { productId: product.id } },
      },
    });
    const isVerifiedPurchase = !!matchingOrder;

    const existingReview = await (prisma as any).review.findFirst({
      where: {
        userId,
        productId: product.id,
        deletedAt: null,
      },
    });

    let review;
    if (existingReview) {
      review = await (prisma as any).review.update({
        where: { id: existingReview.id },
        data: {
          rating,
          title: title !== undefined ? String(title).substring(0, 150) : existingReview.title,
          comment: comment !== undefined ? String(comment).substring(0, 3000) : existingReview.comment,
          images: Array.isArray(images) ? images : existingReview.images ?? [],
          isAnonymous: typeof isAnonymous === 'boolean' ? isAnonymous : existingReview.isAnonymous,
          recommend: typeof recommend === 'boolean' ? recommend : existingReview.recommend,
          isApproved: true,
        },
        include: {
          user: { select: { id: true, firstName: true, lastName: true, avatar: true } },
        },
      });
    } else {
      review = await (prisma as any).review.create({
        data: {
          userId,
          productId: product.id,
          rating,
          title: title ? String(title).substring(0, 150) : '',
          comment: comment ? String(comment).substring(0, 3000) : '',
          images: Array.isArray(images) ? images : [],
          isAnonymous: Boolean(isAnonymous),
          recommend: recommend !== undefined ? Boolean(recommend) : true,
          isApproved: true,
        },
        include: {
          user: { select: { id: true, firstName: true, lastName: true, avatar: true } },
        },
      });
    }

    return sendSuccess(
      res,
      { ...review, isVerifiedPurchase, verifiedPurchase: isVerifiedPurchase },
      'Review submitted successfully',
      existingReview ? 200 : 201
    );
  } catch (error) {
    next(error);
  }
};

router.post('/product/:productId', authenticateUser, createProductReview);
router.post('/:productId/reviews', authenticateUser, createProductReview);
router.post('/', authenticateUser, createProductReview);

// PUT /api/reviews/:reviewId - Edit own review (or admin)
router.put('/:reviewId', authenticateUser, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const existing = await (prisma as any).review.findUnique({ where: { id: req.params.reviewId } });
    if (!existing || existing.deletedAt) {
      return sendError(res, 'Review not found', 404);
    }
    if (existing.userId !== req.user!.userId && !req.user!.isAdmin) {
      return sendError(res, 'Not authorized to modify this review', 403);
    }

    const { rating, title, comment, images, isAnonymous, recommend } = req.body;
    const updated = await (prisma as any).review.update({
      where: { id: existing.id },
      data: {
        ...(rating !== undefined && { rating: Math.min(5, Math.max(1, parseInt(rating, 10))) }),
        ...(title !== undefined && { title: String(title).substring(0, 150) }),
        ...(comment !== undefined && { comment: String(comment).substring(0, 3000) }),
        ...(Array.isArray(images) && { images }),
        ...(typeof isAnonymous === 'boolean' && { isAnonymous }),
        ...(typeof recommend === 'boolean' && { recommend }),
      },
    });
    return sendSuccess(res, updated, 'Review updated successfully');
  } catch (error) {
    next(error);
  }
});

// DELETE /api/reviews/:reviewId - Soft delete own review (or admin)
router.delete('/:reviewId', authenticateUser, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const existing = await (prisma as any).review.findUnique({ where: { id: req.params.reviewId } });
    if (!existing || existing.deletedAt) {
      return sendError(res, 'Review not found', 404);
    }
    if (existing.userId !== req.user!.userId && !req.user!.isAdmin) {
      return sendError(res, 'Not authorized to delete this review', 403);
    }

    await (prisma as any).review.update({
      where: { id: existing.id },
      data: { deletedAt: new Date() },
    });
    return sendSuccess(res, null, 'Review deleted successfully');
  } catch (error) {
    next(error);
  }
});

// POST /api/reviews/:reviewId/vote - Toggle helpful like/dislike vote atomically
router.post('/:reviewId/vote', authenticateUser, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const userId = req.user!.userId;
    const { reviewId } = req.params;
    const rawType = String(req.body?.voteType || req.body?.type || '').toUpperCase();
    const voteType = rawType === 'DISLIKE' ? 'DISLIKE' : rawType === 'LIKE' ? 'LIKE' : null;
    if (!voteType) {
      return sendError(res, 'Invalid vote type. Must be LIKE or DISLIKE.', 400);
    }

    const result = await (prisma as any).$transaction(async (tx) => {
      const review = await tx.review.findUnique({ where: { id: reviewId } });
      if (!review || review.deletedAt) {
        throw { statusCode: 404, message: 'Review not found' };
      }

      const existingVote = await tx.reviewVote.findUnique({
        where: { reviewId_userId: { reviewId, userId } },
      });

      let currentVote: 'like' | 'dislike' | null = null;
      if (existingVote) {
        if (existingVote.voteType === voteType) {
          await tx.reviewVote.delete({ where: { id: existingVote.id } });
          currentVote = null;
        } else {
          await tx.reviewVote.update({
            where: { id: existingVote.id },
            data: { voteType },
          });
          currentVote = voteType === 'LIKE' ? 'like' : 'dislike';
        }
      } else {
        await tx.reviewVote.create({
          data: { reviewId, userId, voteType },
        });
        currentVote = voteType === 'LIKE' ? 'like' : 'dislike';
      }

      const [likes, dislikes] = await Promise.all([
        tx.reviewVote.count({ where: { reviewId, voteType: 'LIKE' } }),
        tx.reviewVote.count({ where: { reviewId, voteType: 'DISLIKE' } }),
      ]);

      await tx.review.update({
        where: { id: reviewId },
        data: { helpfulLikes: likes, helpfulDislikes: dislikes },
      });

      return { reviewId, helpfulLikes: likes, helpfulDislikes: dislikes, userVote: currentVote };
    });

    return sendSuccess(res, result, 'Vote recorded');
  } catch (error) {
    next(error);
  }
});

// POST /api/reviews/:reviewId/report - Report abusive review
router.post('/:reviewId/report', authenticateUser, async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  try {
    const existing = await (prisma as any).review.findUnique({ where: { id: req.params.reviewId } });
    if (!existing || existing.deletedAt) {
      return sendError(res, 'Review not found', 404);
    }
    const updated = await (prisma as any).review.update({
      where: { id: existing.id },
      data: { reported: true },
    });
    return sendSuccess(res, updated, 'Review reported for moderation');
  } catch (error) {
    next(error);
  }
});

export default router;
