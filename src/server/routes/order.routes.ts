import { Router } from 'express';
import { OrderController } from '../controllers/order.controller';
import { authenticateUser } from '../middlewares/auth.middleware';
import { cartItemSchema, orderSchema } from '../validations';
import { sendError } from '../utils/response';

const router = Router();

router.use(authenticateUser);

router.get('/cart', OrderController.getCart);
router.post('/cart', async (req, res, next) => {
  try {
    const validated = cartItemSchema.parse(req.body);
    req.body = validated;
    await OrderController.addToCart(req, res, next);
  } catch (e: any) {
    return sendError(res, 'Validation Error', 400, e.errors || e.message);
  }
});

router.post('/', async (req, res, next) => {
  try {
    const validated = orderSchema.parse(req.body);
    req.body = validated;
    await OrderController.createOrder(req, res, next);
  } catch (e: any) {
    return sendError(res, 'Validation Error', 400, e.errors || e.message);
  }
});

router.get('/', OrderController.getUserOrders);
router.post('/:id/cancel', OrderController.cancelOrder);
router.post('/returns', OrderController.createReturn);
router.post('/exchanges', OrderController.createExchange);

export default router;
