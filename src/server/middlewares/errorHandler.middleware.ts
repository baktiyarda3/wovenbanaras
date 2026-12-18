import { Request, Response, NextFunction } from 'express';
import { sendError } from '../utils/response';
import { isDbConnectionError } from '../prisma';

export const errorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
  console.error('Unhandled API Error:', err);

  if (isDbConnectionError(err)) {
    return res.status(503).json({
      success: false,
      code: 'DATABASE_UNAVAILABLE',
      error: err.message || 'DATABASE_UNAVAILABLE: MySQL database server is not connected.',
    });
  }

  if (err.name === 'ZodError') {
    return sendError(res, 'Validation Error', 400, err.errors);
  }

  if (err.code === 'P2002') {
    return sendError(res, `Unique constraint failed on field: ${err.meta?.target}`, 409);
  }

  if (err.code === 'P2025') {
    return sendError(res, 'Record not found', 404);
  }

  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';

  if (err.code) {
    return res.status(statusCode).json({
      success: false,
      code: err.code,
      error: message,
    });
  }

  return sendError(res, message, statusCode);
};
