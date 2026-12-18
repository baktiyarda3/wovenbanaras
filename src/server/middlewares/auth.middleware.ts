import { Request, Response, NextFunction } from 'express';
import { verifyAccessToken, parseCookiesFromReq, TokenPayload } from '../utils/jwt';
import { sendError } from '../utils/response';

export interface AuthenticatedRequest extends Request {
  user?: TokenPayload;
}

export const authenticateUser = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  let token: string | undefined;

  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    token = authHeader.split(' ')[1];
  } else {
    const cookies = parseCookiesFromReq(req);
    token = cookies.auth_token;
  }

  if (!token) {
    return sendError(res, 'Authentication token missing or malformed', 401);
  }

  try {
    const payload = verifyAccessToken(token);
    req.user = payload;
    next();
  } catch (error) {
    return sendError(res, 'Invalid or expired token', 401);
  }
};

export const requireAdmin = (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
  authenticateUser(req, res, () => {
    if (!req.user || (!req.user.isAdmin && !['SUPER_ADMIN', 'ADMIN', 'MANAGER'].includes(req.user.adminRole || ''))) {
      return sendError(res, 'Access denied: Admin privileges required', 403);
    }
    next();
  });
};

export const requireRole = (roles: string[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    authenticateUser(req, res, () => {
      if (!req.user || (!roles.includes(req.user.role) && !roles.includes(req.user.adminRole || ''))) {
        return sendError(res, 'Access denied: Insufficient permissions', 403);
      }
      next();
    });
  };
};
