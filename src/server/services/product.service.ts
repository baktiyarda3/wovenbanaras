import { prisma } from '../prisma';

export class ProductService {
  static async list(query: {
    page?: number;
    limit?: number;
    search?: string;
    categoryId?: string;
    subCategoryId?: string;
    brandId?: string;
    minPrice?: number;
    maxPrice?: number;
    sortBy?: string;
    isFeatured?: boolean;
    isNew?: boolean;
  }) {
    const page = Number(query.page) || 1;
    const limit = Number(query.limit) || 12;
    const skip = (page - 1) * limit;

    const where: any = { isActive: true, deletedAt: null };

    if (query.search) {
      where.OR = [
        { name: { contains: query.search } },
        { description: { contains: query.search } },
        { sku: { contains: query.search } },
      ];
    }

    if (query.categoryId) where.categoryId = query.categoryId;
    if (query.subCategoryId) where.subCategoryId = query.subCategoryId;
    if (query.brandId) where.brandId = query.brandId;
    if (query.isFeatured !== undefined) where.isFeatured = query.isFeatured;
    if (query.isNew !== undefined) where.isNew = query.isNew;

    if (query.minPrice !== undefined || query.maxPrice !== undefined) {
      where.basePrice = {};
      if (query.minPrice !== undefined) where.basePrice.gte = query.minPrice;
      if (query.maxPrice !== undefined) where.basePrice.lte = query.maxPrice;
    }

    let orderBy: any = { createdAt: 'desc' };
    if (query.sortBy === 'price_asc') orderBy = { basePrice: 'asc' };
    if (query.sortBy === 'price_desc') orderBy = { basePrice: 'desc' };
    if (query.sortBy === 'popular') orderBy = { createdAt: 'asc' };

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: {
          category: true,
          subCategory: true,
          brand: true,
          images: true,
          variants: { include: { inventory: true } },
          reviews: { select: { rating: true } },
        },
        skip,
        take: limit,
        orderBy,
      }),
      prisma.product.count({ where }),
    ]);

    return {
      products,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  static async getByIdOrSlug(identifier: string) {
    const product = await prisma.product.findFirst({
      where: {
        OR: [{ id: identifier }, { slug: identifier }],
        isActive: true,
      },
      include: {
        category: true,
        subCategory: true,
        brand: true,
        images: true,
        variants: { include: { inventory: true } },
        reviews: { include: { user: { select: { firstName: true, lastName: true, avatar: true } } } },
      },
    });

    if (!product) {
      throw { statusCode: 404, message: 'Product not found' };
    }

    return product;
  }

  static async getCategories() {
    return prisma.category.findMany({
      where: { isActive: true },
      include: { subCategories: true },
    });
  }

  static async getCollections() {
    return prisma.collection.findMany({
      where: { isActive: true },
      include: { products: { take: 5, include: { images: true } } },
    });
  }
}
