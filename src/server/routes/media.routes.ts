import { Router } from 'express';
import uploadRoutes from './upload.routes';
import { prisma } from '../prisma';
import { sendSuccess, sendError } from '../utils/response';

const router = Router();

// Mount upload routes under /api/media
router.use('/', uploadRoutes);

// GET /api/media/library - Get media library items
router.get('/library', async (req, res) => {
  try {
    const items = await prisma.mediaLibrary.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return sendSuccess(res, items, 'Media library retrieved successfully');
  } catch (error: any) {
    return sendError(res, 'Failed to fetch media library', 500, error.message);
  }
});

export default router;
