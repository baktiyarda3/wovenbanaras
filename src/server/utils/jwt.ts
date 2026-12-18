import jwt from 'jsonwebtoken';
import { Response, Request } from 'express';

const JWT_SECRET = process.env.JWT_SECRET || 'woven_banaras_super_secret_jwt_key_2026';
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET || 'woven_banaras_refresh_secret_key_2026';

export interface TokenPayload {
  userId: string;
  email: string;
  role: string;
  isAdmin?: boolean;
  adminRole?: string;
}

export const generateTokens = (payload: TokenPayload) => {
  const accessToken = jwt.sign(payload, JWT_SECRET, { expiresIn: '1d' });
  const refreshToken = jwt.sign(payload, JWT_REFRESH_SECRET, { expiresIn: '7d' });
  return { accessToken, refreshToken };
};

export const verifyAccessToken = (token: string): TokenPayload => {
  return jwt.verify(token, JWT_SECRET) as TokenPayload;
};

export const verifyRefreshToken = (token: string): TokenPayload => {
  return jwt.verify(token, JWT_REFRESH_SECRET) as TokenPayload;
};

export interface VerificationProofPayload {
  channel: 'email' | 'mobile';
  identifier: string;
  purpose: string;
}

export const signVerificationProof = (payload: VerificationProofPayload): string => {
  return jwt.sign({ ...payload, kind: 'otp_verification_proof' }, JWT_SECRET, { expiresIn: '15m' });
};

export const verifyVerificationProof = (token: string): VerificationProofPayload => {
  const decoded = jwt.verify(token, JWT_SECRET) as VerificationProofPayload & { kind?: string };
  if (decoded.kind !== 'otp_verification_proof') {
    throw new Error('Invalid verification proof token');
  }
  return {
    channel: decoded.channel,
    identifier: decoded.identifier,
    purpose: decoded.purpose,
  };
};

export const setAuthCookies = (res: Response, accessToken: string, refreshToken: string) => {
  const isProd = process.env.NODE_ENV === 'production';
  
  res.cookie('auth_token', accessToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    maxAge: 24 * 60 * 60 * 1000, // 24 hours
    path: '/',
  });

  res.cookie('refresh_token', refreshToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    path: '/',
  });
};

export const clearAuthCookies = (res: Response) => {
  res.cookie('auth_token', '', { httpOnly: true, expires: new Date(0), path: '/' });
  res.cookie('refresh_token', '', { httpOnly: true, expires: new Date(0), path: '/' });
};

export const parseCookiesFromReq = (req: Request): Record<string, string> => {
  const list: Record<string, string> = {};
  const rc = req.headers.cookie;

  if (rc) {
    rc.split(';').forEach((cookie) => {
      const parts = cookie.split('=');
      const name = parts.shift()?.trim();
      if (name) {
        list[name] = decodeURIComponent(parts.join('='));
      }
    });
  }

  return list;
};
