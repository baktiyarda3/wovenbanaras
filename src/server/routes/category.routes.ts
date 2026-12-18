import { Router } from 'express';
import { prisma } from '../prisma';
import { sendSuccess, sendError } from '../utils/response';

const router = Router();

// GET /api/categories - List all categories
router.get('/', async (req, res) => {
  try {
    const categories = await prisma.category.findMany({
      include: { subCategories: true },
      orderBy: { name: 'asc' },
    });
    return sendSuccess(res, categories, 'Categories retrieved successfully');
  } catch (error: any) {
    return sendError(res, 'Failed to fetch categories', 500, error.message);
  }
});

// GET /api/categories/slug/:slug - Get category by slug
router.get('/slug/:slug', async (req, res) => {
  try {
    const category = await prisma.category.findFirst({
      where: { slug: req.params.slug, isActive: true },
      include: { subCategories: true, products: { take: 20 } },
    });
    if (!category) {
      return sendError(res, 'Category not found', 404);
    }
    return sendSuccess(res, category, 'Category retrieved successfully');
  } catch (error: any) {
    return sendError(res, 'Failed to fetch category', 500, error.message);
  }
});

// GET /api/categories/:id - Get category by ID
router.get('/:id', async (req, res) => {
  try {
    const category = await prisma.category.findUnique({
      where: { id: req.params.id },
      include: { subCategories: true, products: { take: 20 } },
    });
    if (!category) {
      return sendError(res, 'Category not found', 404);
    }
    return sendSuccess(res, category, 'Category retrieved successfully');
  } catch (error: any) {
    return sendError(res, 'Failed to fetch category', 500, error.message);
  }
});

// POST /api/categories - Create category
router.post('/', async (req, res) => {
  try {
    const { name, slug, description, image, isActive } = req.body;
    const category = await prisma.category.create({
      data: {
        name,
        slug: slug || name.toLowerCase().replace(/\s+/g, '-'),
        description,
        image,
        isActive: isActive ?? true,
      },
    });
    return sendSuccess(res, category, 'Category created successfully', 201);
  } catch (error: any) {
    return sendError(res, 'Failed to create category', 500, error.message);
  }
});

export default router;
