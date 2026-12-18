import { Request, Response, NextFunction } from 'express';
import { ProductService } from '../services/product.service';
import { sendSuccess } from '../utils/response';

export class ProductController {
  static async list(req: Request, res: Response, next: NextFunction) {
    try {
      const search = (req.query.search || req.query.q) as string | undefined;
      const result = await ProductService.list({ ...req.query, search } as any);
      return sendSuccess(res, result.products, 'Products retrieved successfully', 200, result.meta);
    } catch (error) {
      next(error);
    }
  }

  static async getDetails(req: Request, res: Response, next: NextFunction) {
    try {
      const product = await ProductService.getByIdOrSlug(req.params.identifier);
      return sendSuccess(res, product, 'Product details retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  static async getCategories(req: Request, res: Response, next: NextFunction) {
    try {
      const categories = await ProductService.getCategories();
      return sendSuccess(res, categories, 'Categories retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  static async getCollections(req: Request, res: Response, next: NextFunction) {
    try {
      const collections = await ProductService.getCollections();
      return sendSuccess(res, collections, 'Collections retrieved successfully');
    } catch (error) {
      next(error);
    }
  }
}
