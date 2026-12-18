import { Router } from 'express';
import { ProductController } from '../controllers/product.controller';

const router = Router();

router.get('/', ProductController.list);
router.get('/search', ProductController.list);
router.get('/categories', ProductController.getCategories);
router.get('/collections', ProductController.getCollections);
router.get('/slug/:slug', (req, res, next) => {
  (req.params as Record<string, string>).identifier = req.params.slug;
  return ProductController.getDetails(req, res, next);
});
router.get('/:identifier', ProductController.getDetails);

export default router;
