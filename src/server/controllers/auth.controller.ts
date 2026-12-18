import { Request, Response, NextFunction } from 'express';
import { AuthService } from '../services/auth.service';
import { sendSuccess, sendError } from '../utils/response';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import { setAuthCookies, clearAuthCookies, parseCookiesFromReq } from '../utils/jwt';

export class AuthController {
  static async providers(_req: Request, res: Response, next: NextFunction) {
    try {
      const googleClientId = process.env.GOOGLE_CLIENT_ID?.trim() || null;
      return sendSuccess(res, {
        googleEnabled: Boolean(googleClientId),
        googleClientId,
      });
    } catch (error) {
      next(error);
    }
  }

  static async bootstrapStatus(_req: Request, res: Response, next: NextFunction) {
    try {
      const status = await AuthService.getBootstrapStatus();
      return sendSuccess(res, status);
    } catch (error) {
      next(error);
    }
  }

  static async checkAccount(req: Request, res: Response, next: NextFunction) {
    try {
      const { email, phone } = req.body || {};
      const result = await AuthService.checkAccountExists({ email, phone });
      return sendSuccess(res, result);
    } catch (error) {
      next(error);
    }
  }

  static async register(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await AuthService.register(req.body);
      setAuthCookies(res, result.tokens.accessToken, result.tokens.refreshToken);
      return sendSuccess(res, result, 'User registered successfully', 201);
    } catch (error) {
      next(error);
    }
  }

  static async login(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await AuthService.login({
        ...req.body,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
      setAuthCookies(res, result.tokens.accessToken, result.tokens.refreshToken);
      return sendSuccess(res, result, 'Login successful');
    } catch (error) {
      next(error);
    }
  }

  static async adminLogin(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await AuthService.adminLogin({
        ...req.body,
        ipAddress: req.ip,
      });
      setAuthCookies(res, result.tokens.accessToken, result.tokens.refreshToken);
      return sendSuccess(res, result, 'Admin login successful');
    } catch (error) {
      next(error);
    }
  }

  static async googleAuth(req: Request, res: Response, next: NextFunction) {
    try {
      const { credential, idToken } = req.body;
      const result = await AuthService.googleLogin(
        credential || idToken,
        req.ip,
        req.get('user-agent')
      );
      setAuthCookies(res, result.tokens.accessToken, result.tokens.refreshToken);
      return sendSuccess(res, result, 'Google Sign-In successful');
    } catch (error) {
      next(error);
    }
  }

  static async otpLogin(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await AuthService.otpLogin({
        ...req.body,
        ipAddress: req.ip,
        userAgent: req.get('user-agent'),
      });
      setAuthCookies(res, result.tokens.accessToken, result.tokens.refreshToken);
      return sendSuccess(res, result, 'OTP Login successful');
    } catch (error) {
      next(error);
    }
  }

  static async sendOTP(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await AuthService.sendOTP(req.body);
      return sendSuccess(res, result, 'OTP sent successfully');
    } catch (error) {
      next(error);
    }
  }

  static async verifyOTP(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await AuthService.verifyOTP(req.body);
      if (result.tokens) {
        setAuthCookies(res, result.tokens.accessToken, result.tokens.refreshToken);
      }
      return sendSuccess(res, result, 'OTP verified successfully');
    } catch (error) {
      next(error);
    }
  }

  static async forgotPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await AuthService.forgotPassword(req.body.email);
      return sendSuccess(res, result, 'Password reset request initiated');
    } catch (error) {
      next(error);
    }
  }

  static async resetPassword(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await AuthService.resetPassword(req.body);
      return sendSuccess(res, result, 'Password reset successfully');
    } catch (error) {
      next(error);
    }
  }

  static async me(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) return sendError(res, 'Not authenticated', 401);
      const profile = await AuthService.getProfile(req.user.userId, req.user.isAdmin);
      return sendSuccess(res, profile, 'User profile retrieved');
    } catch (error) {
      next(error);
    }
  }

  static async refreshToken(req: Request, res: Response, next: NextFunction) {
    try {
      const cookies = parseCookiesFromReq(req);
      const refreshToken = req.body.refreshToken || cookies.refresh_token;
      if (!refreshToken) return sendError(res, 'Refresh token required', 400);
      const tokens = await AuthService.refreshToken(refreshToken);
      setAuthCookies(res, tokens.accessToken, tokens.refreshToken);
      return sendSuccess(res, tokens, 'Token refreshed successfully');
    } catch (error) {
      next(error);
    }
  }

  static async logout(req: Request, res: Response, next: NextFunction) {
    try {
      const cookies = parseCookiesFromReq(req);
      const refreshToken = req.body.refreshToken || cookies.refresh_token;
      await AuthService.logout(refreshToken);
      clearAuthCookies(res);
      return sendSuccess(res, null, 'Logged out successfully');
    } catch (error) {
      next(error);
    }
  }

  static async changePassword(req: AuthenticatedRequest, res: Response, next: NextFunction) {
    try {
      if (!req.user) return sendError(res, 'Not authenticated', 401);
      const { currentPassword, newPassword } = req.body || {};
      const result = await AuthService.changePassword(req.user.userId, currentPassword, newPassword);
      return sendSuccess(res, result, result.message);
    } catch (error) {
      next(error);
    }
  }
}
