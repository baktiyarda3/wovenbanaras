import { Router } from 'express';
import { prisma } from '../prisma';
import { sendSuccess, sendError } from '../utils/response';
import { authenticateUser, requireAdmin, AuthenticatedRequest } from '../middlewares/auth.middleware';

const router = Router();

const SAFE_USER_SELECT = {
  id: true,
  email: true,
  phone: true,
  firstName: true,
  lastName: true,
  avatar: true,
  role: true,
  isEmailVerified: true,
  isPhoneVerified: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
} as const;

const isRequesterAdmin = (req: AuthenticatedRequest) =>
  Boolean(req.user?.isAdmin || req.user?.role === 'ADMIN' || ['SUPER_ADMIN', 'ADMIN', 'MANAGER'].includes(req.user?.adminRole || ''));

// GET /api/users - Get all users (Admin only)
router.get('/', requireAdmin, async (_req, res, next) => {
  try {
    const users = await prisma.user.findMany({
      where: { deletedAt: null },
      select: {
        ...SAFE_USER_SELECT,
        addresses: { where: { deletedAt: null } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, users, 'Users retrieved successfully');
  } catch (error) {
    next(error);
  }
});

// GET /api/users/profile - Get authenticated user's profile
router.get('/profile', authenticateUser, async (req: AuthenticatedRequest, res, next) => {
  try {
    const user = await prisma.user.findFirst({
      where: { id: req.user!.userId, deletedAt: null },
      select: {
        ...SAFE_USER_SELECT,
        addresses: { where: { deletedAt: null }, orderBy: { createdAt: 'desc' } },
      },
    });
    if (!user) return sendError(res, 'User not found', 404);
    return sendSuccess(res, user, 'Profile retrieved successfully');
  } catch (error) {
    next(error);
  }
});

// PUT /api/users/profile - Update authenticated user's profile
router.put('/profile', authenticateUser, async (req: AuthenticatedRequest, res, next) => {
  try {
    const { firstName, lastName, phone, avatar } = req.body;
    const updated = await prisma.user.update({
      where: { id: req.user!.userId },
      data: {
        ...(firstName !== undefined && { firstName: String(firstName).trim() }),
        ...(lastName !== undefined && { lastName: String(lastName).trim() }),
        ...(phone !== undefined && { phone: phone ? String(phone).trim() : null }),
        ...(avatar !== undefined && { avatar }),
      },
      select: SAFE_USER_SELECT,
    });
    return sendSuccess(res, updated, 'Profile updated successfully');
  } catch (error) {
    next(error);
  }
});

// DELETE /api/users/me - Deactivate & soft-delete own customer account
router.delete('/me', authenticateUser, async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.user!.userId;
    await prisma.$transaction(async (tx) => {
      await tx.session.deleteMany({ where: { userId } });
      await tx.user.update({
        where: { id: userId },
        data: {
          isActive: false,
          deletedAt: new Date(),
        },
      });
    });
    return sendSuccess(res, null, 'Account deactivated successfully');
  } catch (error) {
    next(error);
  }
});

// GET /api/users/notifications - Get notifications for current user
router.get('/notifications', authenticateUser, async (req: AuthenticatedRequest, res, next) => {
  try {
    const notifications = await prisma.notification.findMany({
      where: { userId: req.user!.userId, deletedAt: null },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });
    return sendSuccess(res, notifications, 'Notifications retrieved successfully');
  } catch (error) {
    next(error);
  }
});

// PUT /api/users/notifications/read-all - Mark all notifications read
router.put('/notifications/read-all', authenticateUser, async (req: AuthenticatedRequest, res, next) => {
  try {
    await prisma.notification.updateMany({
      where: { userId: req.user!.userId, isRead: false },
      data: { isRead: true },
    });
    return sendSuccess(res, null, 'All notifications marked as read');
  } catch (error) {
    next(error);
  }
});

// PUT /api/users/notifications/:id/read - Mark single notification read
router.put('/notifications/:id/read', authenticateUser, async (req: AuthenticatedRequest, res, next) => {
  try {
    const existing = await prisma.notification.findUnique({ where: { id: req.params.id } });
    if (!existing || existing.userId !== req.user!.userId) {
      return sendError(res, 'Notification not found', 404);
    }
    const updated = await prisma.notification.update({
      where: { id: req.params.id },
      data: { isRead: true },
    });
    return sendSuccess(res, updated, 'Notification marked as read');
  } catch (error) {
    next(error);
  }
});

// DELETE /api/users/notifications/:id - Soft delete notification
router.delete('/notifications/:id', authenticateUser, async (req: AuthenticatedRequest, res, next) => {
  try {
    const existing = await prisma.notification.findUnique({ where: { id: req.params.id } });
    if (!existing || existing.userId !== req.user!.userId) {
      return sendError(res, 'Notification not found', 404);
    }
    await prisma.notification.update({
      where: { id: req.params.id },
      data: { deletedAt: new Date() },
    });
    return sendSuccess(res, null, 'Notification removed');
  } catch (error) {
    next(error);
  }
});

// GET /api/users/addresses - List authenticated user's addresses
router.get('/addresses', authenticateUser, async (req: AuthenticatedRequest, res, next) => {
  try {
    const addresses = await prisma.address.findMany({
      where: { userId: req.user!.userId, deletedAt: null },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
    return sendSuccess(res, addresses, 'Addresses retrieved successfully');
  } catch (error) {
    next(error);
  }
});

// POST /api/users/addresses - Create authenticated user's address
router.post('/addresses', authenticateUser, async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.user!.userId;
    const { fullName, phone, addressLine1, addressLine2, city, state, postalCode, country, isDefault, tag } = req.body;
    if (!fullName || !phone || !addressLine1 || !city || !state || !postalCode) {
      return sendError(res, 'Missing required address fields', 400);
    }

    const address = await prisma.$transaction(async (tx) => {
      if (isDefault) {
        await tx.address.updateMany({ where: { userId }, data: { isDefault: false } });
      }
      return tx.address.create({
        data: {
          userId,
          fullName: String(fullName).trim(),
          phone: String(phone).trim(),
          addressLine1: String(addressLine1).trim(),
          addressLine2: addressLine2 ? String(addressLine2).trim() : null,
          city: String(city).trim(),
          state: String(state).trim(),
          postalCode: String(postalCode).trim(),
          country: country ? String(country).trim() : 'India',
          isDefault: Boolean(isDefault),
          tag: tag ? String(tag).trim() : 'Home',
        },
      });
    });

    return sendSuccess(res, address, 'Address created successfully', 201);
  } catch (error) {
    next(error);
  }
});

// PUT /api/users/addresses/:addressId - Update authenticated user's address
router.put('/addresses/:addressId', authenticateUser, async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.user!.userId;
    const { addressId } = req.params;
    const existing = await prisma.address.findUnique({ where: { id: addressId } });
    if (!existing || existing.userId !== userId || existing.deletedAt) {
      return sendError(res, 'Address not found', 404);
    }

    const { fullName, phone, addressLine1, addressLine2, city, state, postalCode, country, isDefault, tag } = req.body;
    const updated = await prisma.$transaction(async (tx) => {
      if (isDefault) {
        await tx.address.updateMany({ where: { userId }, data: { isDefault: false } });
      }
      return tx.address.update({
        where: { id: addressId },
        data: {
          ...(fullName !== undefined && { fullName: String(fullName).trim() }),
          ...(phone !== undefined && { phone: String(phone).trim() }),
          ...(addressLine1 !== undefined && { addressLine1: String(addressLine1).trim() }),
          ...(addressLine2 !== undefined && { addressLine2: addressLine2 ? String(addressLine2).trim() : null }),
          ...(city !== undefined && { city: String(city).trim() }),
          ...(state !== undefined && { state: String(state).trim() }),
          ...(postalCode !== undefined && { postalCode: String(postalCode).trim() }),
          ...(country !== undefined && { country: String(country).trim() }),
          ...(isDefault !== undefined && { isDefault: Boolean(isDefault) }),
          ...(tag !== undefined && { tag: String(tag).trim() }),
        },
      });
    });

    return sendSuccess(res, updated, 'Address updated successfully');
  } catch (error) {
    next(error);
  }
});

// DELETE /api/users/addresses/:addressId - Soft delete authenticated user's address
router.delete('/addresses/:addressId', authenticateUser, async (req: AuthenticatedRequest, res, next) => {
  try {
    const userId = req.user!.userId;
    const { addressId } = req.params;
    const existing = await prisma.address.findUnique({ where: { id: addressId } });
    if (!existing || existing.userId !== userId || existing.deletedAt) {
      return sendError(res, 'Address not found', 404);
    }
    await prisma.address.update({
      where: { id: addressId },
      data: { deletedAt: new Date(), isDefault: false },
    });
    return sendSuccess(res, null, 'Address deleted successfully');
  } catch (error) {
    next(error);
  }
});

// PUT /api/users/:id/status - Admin toggle user active/blocked status
router.put('/:id/status', requireAdmin, async (req: AuthenticatedRequest, res, next) => {
  try {
    const { isActive, status } = req.body;
    const nextActive = typeof isActive === 'boolean' ? isActive : status !== 'blocked' && status !== 'suspended';
    const updated = await prisma.user.update({
      where: { id: req.params.id },
      data: { isActive: nextActive },
      select: SAFE_USER_SELECT,
    });
    if (!nextActive) {
      await prisma.session.deleteMany({ where: { userId: req.params.id } });
    }
    return sendSuccess(res, updated, `Customer account ${nextActive ? 'activated' : 'blocked'} successfully`);
  } catch (error) {
    next(error);
  }
});

// GET /api/users/:id - Get user profile by ID (Self or Admin only)
router.get('/:id', authenticateUser, async (req: AuthenticatedRequest, res, next) => {
  try {
    if (req.params.id !== req.user!.userId && !isRequesterAdmin(req)) {
      return sendError(res, 'Access denied', 403);
    }

    const user = await prisma.user.findUnique({
      where: { id: req.params.id },
      select: {
        ...SAFE_USER_SELECT,
        addresses: { where: { deletedAt: null } },
        orders: { orderBy: { createdAt: 'desc' } },
      },
    });
    if (!user) return sendError(res, 'User not found', 404);
    return sendSuccess(res, user, 'User retrieved successfully');
  } catch (error) {
    next(error);
  }
});

// PUT /api/users/:id - Update user profile (Self or Admin only; role change Admin-only)
router.put('/:id', authenticateUser, async (req: AuthenticatedRequest, res, next) => {
  try {
    const isAdmin = isRequesterAdmin(req);
    if (req.params.id !== req.user!.userId && !isAdmin) {
      return sendError(res, 'Access denied', 403);
    }

    const { firstName, lastName, phone, role, isActive } = req.body;
    if (role !== undefined && !isAdmin) {
      return sendError(res, 'Only administrators may update user roles', 403);
    }

    const updated = await prisma.user.update({
      where: { id: req.params.id },
      data: {
        ...(firstName !== undefined && { firstName }),
        ...(lastName !== undefined && { lastName }),
        ...(phone !== undefined && { phone }),
        ...(isAdmin && role !== undefined && { role }),
        ...(isAdmin && typeof isActive === 'boolean' && { isActive }),
      },
      select: SAFE_USER_SELECT,
    });
    return sendSuccess(res, updated, 'User updated successfully');
  } catch (error) {
    next(error);
  }
});

export default router;
