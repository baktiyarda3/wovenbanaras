import { Response, NextFunction } from 'express';
import { OrderService } from '../services/order.service';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { sendSuccess } from '../utils/response';
import { prisma } from '../prisma';

export class OrderController {
  static async getCart(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const cart = await OrderService.getCart(req.user!.userId);
      return sendSuccess(res, cart, 'Cart retrieved successfully');
    } catch (error) {
      next(error);
    }
  }

  static async addToCart(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const item = await OrderService.addToCart(req.user!.userId, req.body);
      return sendSuccess(res, item, 'Item added to cart successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  static async createOrder(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const result = await OrderService.createOrder(req.user!.userId, req.body);
      return sendSuccess(res, result, 'Order placed successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  static async cancelOrder(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const { id } = req.params;
      const { reason } = req.body;
      const result = await OrderService.cancelOrder(req.user!.userId, id, reason);
      return sendSuccess(res, result, 'Order cancelled successfully');
    } catch (error) {
      next(error);
    }
  }

  static async createReturn(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const result = await OrderService.createReturnRequest(req.user!.userId, req.body);
      return sendSuccess(res, result, 'Return request submitted successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  static async createExchange(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const result = await OrderService.createExchangeRequest(req.user!.userId, req.body);
      return sendSuccess(res, result, 'Exchange request submitted successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  static async getUserOrders(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      const orders = await prisma.order.findMany({
        where: { userId: req.user!.userId },
        include: { items: { include: { product: { include: { images: true } } } }, shippingAddress: true, shipments: true, payments: true, returnRequests: true },
        orderBy: { createdAt: 'desc' },
      });
      return sendSuccess(res, orders, 'Orders retrieved successfully');
    } catch (error) {
      next(error);
    }
  }
}
