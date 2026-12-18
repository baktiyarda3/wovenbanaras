import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { prisma } from '../prisma';
import { generateTokens, verifyVerificationProof } from '../utils/jwt';
import { EmailService } from './email.service';

export class AuthService {
  static async getBootstrapStatus() {
    const adminCount = await prisma.admin.count();
    return { hasAdmin: adminCount > 0 };
  }

  static async checkAccountExists(data: { email?: string; phone?: string }) {
    if (data.email) {
      const emailNormalized = data.email.toLowerCase().trim();
      const [user, admin] = await Promise.all([
        prisma.user.findUnique({ where: { email: emailNormalized }, select: { id: true } }),
        prisma.admin.findUnique({ where: { email: emailNormalized }, select: { id: true } }),
      ]);
      return { exists: Boolean(user || admin) };
    }
    if (data.phone) {
      const sanitizedPhone = data.phone.trim().replace(/\s+/g, '');
      const user = await prisma.user.findFirst({
        where: { phone: sanitizedPhone },
        select: { id: true },
      });
      return { exists: Boolean(user) };
    }
    return { exists: false };
  }

  static async register(data: { email: string; password: string; firstName: string; lastName: string; phone?: string }) {
    const emailNormalized = data.email.toLowerCase().trim();
    const existing = await prisma.user.findUnique({ where: { email: emailNormalized } });
    if (existing) {
      throw { statusCode: 400, message: 'An account with this email address already exists.' };
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const user = await prisma.user.create({
      data: {
        email: emailNormalized,
        passwordHash,
        firstName: data.firstName,
        lastName: data.lastName,
        phone: data.phone ? data.phone.trim().replace(/\s+/g, '') : undefined,
      },
    });

    await prisma.cart.create({ data: { userId: user.id } }).catch(() => {});
    await prisma.wishlist.create({ data: { userId: user.id } }).catch(() => {});

    const tokens = generateTokens({ userId: user.id, email: user.email, role: user.role });

    await this.sendOTP({ email: user.email, purpose: 'REGISTER' }).catch(() => {});

    return {
      user: {
        id: user.id,
        uid: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone || undefined,
        name: `${user.firstName} ${user.lastName}`.trim(),
        displayName: `${user.firstName} ${user.lastName}`.trim(),
        role: (user.role as any) === 'ADMIN' ? 'admin' : 'customer',
      },
      tokens,
    };
  }

  static async login(data: { email: string; password: string; ipAddress?: string; userAgent?: string }) {
    const emailNormalized = data.email.toLowerCase().trim();
    const user = await prisma.user.findUnique({ where: { email: emailNormalized } });
    if (!user || !user.passwordHash) {
      throw { statusCode: 401, message: 'Invalid email or password.' };
    }

    const isValid = await bcrypt.compare(data.password, user.passwordHash);
    if (!isValid) {
      throw { statusCode: 401, message: 'Invalid email or password.' };
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const tokens = generateTokens({ userId: user.id, email: user.email, role: user.role });

    await prisma.session.create({
      data: {
        userId: user.id,
        token: tokens.refreshToken,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    }).catch(() => {});

    return {
      user: {
        id: user.id,
        uid: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone || undefined,
        name: `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email.split('@')[0],
        displayName: `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email.split('@')[0],
        role: (user.role as any) === 'ADMIN' ? 'admin' : 'customer',
      },
      tokens,
    };
  }

  static async adminLogin(data: { email: string; password: string; ipAddress?: string }) {
    const emailNormalized = data.email.toLowerCase().trim();
    const admin = await prisma.admin.findUnique({ where: { email: emailNormalized }, include: { role: true } });

    if (!admin || !admin.isActive) {
      throw { statusCode: 401, message: 'Invalid admin credentials or account disabled.' };
    }

    const isValid = await bcrypt.compare(data.password, admin.passwordHash);
    if (!isValid) {
      throw { statusCode: 401, message: 'Invalid admin credentials.' };
    }

    await prisma.admin.update({
      where: { id: admin.id },
      data: { lastLoginAt: new Date() },
    });

    const tokens = generateTokens({
      userId: admin.id,
      email: admin.email,
      role: 'ADMIN',
      isAdmin: true,
      adminRole: admin.role.name,
    });

    return {
      admin: {
        id: admin.id,
        uid: admin.id,
        email: admin.email,
        firstName: admin.firstName,
        lastName: admin.lastName,
        name: `${admin.firstName} ${admin.lastName}`,
        displayName: `${admin.firstName} ${admin.lastName}`,
        role: 'admin',
        adminRole: admin.role.name,
      },
      tokens,
    };
  }

  static async googleLogin(credential: string, ipAddress?: string, userAgent?: string) {
    if (!credential) {
      throw { statusCode: 400, message: 'Google credential / ID token is required' };
    }

    const expectedClientId = process.env.GOOGLE_CLIENT_ID?.trim();
    let googleData: any;
    try {
      const googleRes = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`);
      if (googleRes.ok) {
        googleData = await googleRes.json();
        if (expectedClientId && googleData.aud !== expectedClientId) {
          throw new Error('Google token audience mismatch');
        }
        if (googleData.email_verified === false || googleData.email_verified === 'false') {
          throw new Error('Google email is not verified');
        }
      } else {
        const userinfoRes = await fetch('https://www.googleapis.com/oauth2/v3/userinfo', {
          headers: { Authorization: `Bearer ${credential}` },
        });
        if (!userinfoRes.ok) {
          throw new Error('Google token validation failed');
        }
        googleData = await userinfoRes.json();
        if (googleData.email_verified === false) {
          throw new Error('Google email is not verified');
        }
      }
    } catch (err: any) {
      throw { statusCode: 401, message: 'Failed to verify Google Identity credentials: ' + err.message };
    }

    const email = googleData.email?.toLowerCase().trim();
    if (!email) {
      throw { statusCode: 400, message: 'Google account email is missing or unverified' };
    }

    let user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      const firstName = googleData.given_name || googleData.name?.split(' ')[0] || 'User';
      const lastName = googleData.family_name || googleData.name?.split(' ').slice(1).join(' ') || '';

      user = await prisma.user.create({
        data: {
          email,
          passwordHash: null,
          firstName,
          lastName,
          avatar: googleData.picture || null,
          isEmailVerified: true,
        },
      });

      await prisma.cart.create({ data: { userId: user.id } }).catch(() => {});
      await prisma.wishlist.create({ data: { userId: user.id } }).catch(() => {});
    }

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date(), isEmailVerified: true },
    });

    const tokens = generateTokens({ userId: user.id, email: user.email, role: user.role });

    await prisma.session.create({
      data: {
        userId: user.id,
        token: tokens.refreshToken,
        ipAddress,
        userAgent,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    }).catch(() => {});

    return {
      user: {
        id: user.id,
        uid: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone || undefined,
        name: `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email.split('@')[0],
        displayName: `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email.split('@')[0],
        role: (user.role as any) === 'ADMIN' ? 'admin' : 'customer',
      },
      tokens,
    };
  }

  static async otpLogin(data: { email?: string; phone?: string; name?: string; verificationProof: string; ipAddress?: string; userAgent?: string }) {
    let proof;
    try {
      proof = verifyVerificationProof(data.verificationProof);
    } catch {
      throw { statusCode: 401, message: 'Invalid or expired OTP verification proof. Please verify OTP again.' };
    }

    let user = null;
    if (proof.channel === 'email') {
      const normalizedEmail = (data.email || proof.identifier).toLowerCase().trim();
      if (normalizedEmail !== proof.identifier.toLowerCase().trim()) {
        throw { statusCode: 403, message: 'Verification proof does not match the requested email.' };
      }

      user = await prisma.user.findUnique({ where: { email: normalizedEmail } });
      if (!user) {
        const parts = (data.name || normalizedEmail.split('@')[0] || 'Customer').trim().split(/\s+/);
        const firstName = parts[0] || 'Customer';
        const lastName = parts.slice(1).join(' ');
        user = await prisma.user.create({
          data: {
            email: normalizedEmail,
            passwordHash: null,
            firstName,
            lastName,
            isEmailVerified: true,
          },
        });
        await prisma.cart.create({ data: { userId: user.id } }).catch(() => {});
        await prisma.wishlist.create({ data: { userId: user.id } }).catch(() => {});
      } else {
        await prisma.user.update({
          where: { id: user.id },
          data: { lastLoginAt: new Date(), isEmailVerified: true },
        });
      }
    } else if (proof.channel === 'mobile') {
      const sanitizedPhone = (data.phone || proof.identifier).trim().replace(/\s+/g, '');
      const normalizedProofPhone = proof.identifier.trim().replace(/\s+/g, '');
      if (sanitizedPhone.replace(/\D/g, '') !== normalizedProofPhone.replace(/\D/g, '')) {
        throw { statusCode: 403, message: 'Verification proof does not match the requested mobile number.' };
      }

      user = await prisma.user.findFirst({ where: { phone: sanitizedPhone } });
      if (!user && data.email) {
        user = await prisma.user.findUnique({ where: { email: data.email.toLowerCase().trim() } });
      }
      if (!user) {
        const digits = sanitizedPhone.replace(/\D/g, '');
        const fallbackEmail = data.email?.toLowerCase().trim() || `mobile_${digits}@phone.wovenbanaras.local`;
        const parts = (data.name || 'Customer').trim().split(/\s+/);
        user = await prisma.user.create({
          data: {
            email: fallbackEmail,
            phone: sanitizedPhone,
            passwordHash: null,
            firstName: parts[0] || 'Customer',
            lastName: parts.slice(1).join(' '),
            isPhoneVerified: true,
          },
        });
        await prisma.cart.create({ data: { userId: user.id } }).catch(() => {});
        await prisma.wishlist.create({ data: { userId: user.id } }).catch(() => {});
      } else {
        await prisma.user.update({
          where: { id: user.id },
          data: {
            lastLoginAt: new Date(),
            isPhoneVerified: true,
            ...(user.phone ? {} : { phone: sanitizedPhone }),
          },
        });
      }
    } else {
      throw { statusCode: 400, message: 'Unsupported verification channel' };
    }

    const tokens = generateTokens({ userId: user.id, email: user.email, role: user.role });
    await prisma.session.create({
      data: {
        userId: user.id,
        token: tokens.refreshToken,
        ipAddress: data.ipAddress,
        userAgent: data.userAgent,
        expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
      },
    }).catch(() => {});

    return {
      user: {
        id: user.id,
        uid: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone || undefined,
        name: `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email.split('@')[0],
        displayName: `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email.split('@')[0],
        role: (user.role as any) === 'ADMIN' ? 'admin' : 'customer',
      },
      tokens,
    };
  }

  static async sendOTP(data: { email: string; purpose?: string }) {
    const email = data.email.toLowerCase().trim();
    const purpose = data.purpose || 'LOGIN';

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      if (purpose === 'PASSWORD_RESET') {
        return { message: 'If an account exists with this email, an OTP has been sent.' };
      }
      throw { statusCode: 404, message: 'User with this email was not found' };
    }

    const recentOTP = await prisma.oTP.findFirst({
      where: {
        userId: user.id,
        purpose,
        createdAt: { gte: new Date(Date.now() - 60 * 1000) },
      },
    });

    if (recentOTP) {
      throw { statusCode: 429, message: 'Please wait 60 seconds before requesting another OTP.' };
    }

    await prisma.oTP.updateMany({
      where: { userId: user.id, purpose, isUsed: false },
      data: { isUsed: true },
    });

    const code = crypto.randomInt(100000, 1000000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await prisma.oTP.create({
      data: {
        userId: user.id,
        code,
        purpose,
        expiresAt,
        isUsed: false,
      },
    });

    await EmailService.sendOTP(email, code, purpose);

    return { message: 'OTP sent successfully to email' };
  }

  static async verifyOTP(data: { email: string; code: string; purpose?: string }) {
    const email = data.email.toLowerCase().trim();
    const purpose = data.purpose || 'LOGIN';

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      throw { statusCode: 400, message: 'Invalid email or OTP code' };
    }

    const otpRecord = await prisma.oTP.findFirst({
      where: {
        userId: user.id,
        code: data.code.trim(),
        purpose,
        isUsed: false,
        expiresAt: { gt: new Date() },
      },
    });

    if (!otpRecord) {
      throw { statusCode: 400, message: 'Invalid or expired OTP code' };
    }

    await prisma.oTP.update({
      where: { id: otpRecord.id },
      data: { isUsed: true },
    });

    const tokens = generateTokens({ userId: user.id, email: user.email, role: user.role });

    return {
      verified: true,
      message: 'OTP verified successfully',
      user: {
        id: user.id,
        uid: user.id,
        email: user.email,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone || undefined,
        name: `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email.split('@')[0],
        displayName: `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email.split('@')[0],
        role: (user.role as any) === 'ADMIN' ? 'admin' : 'customer',
      },
      tokens,
    };
  }

  static async forgotPassword(email: string) {
    return this.sendOTP({ email, purpose: 'PASSWORD_RESET' });
  }

  static async resetPassword(data: { email?: string; code?: string; verificationProof?: string; token?: string; newPassword: string }) {
    if (!data.email && !data.verificationProof) {
      throw { statusCode: 400, message: 'Email and OTP code or verification proof are required to reset password.' };
    }

    let resolvedEmail = data.email?.toLowerCase().trim() || '';

    if (data.verificationProof) {
      let proof;
      try {
        proof = verifyVerificationProof(data.verificationProof);
      } catch {
        throw { statusCode: 401, message: 'Invalid or expired verification proof. Please verify OTP again.' };
      }

      if (proof.channel === 'email') {
        if (resolvedEmail && resolvedEmail !== proof.identifier.toLowerCase().trim()) {
          throw { statusCode: 403, message: 'Verification proof does not match the requested email.' };
        }
        resolvedEmail = proof.identifier.toLowerCase().trim();
      } else if (proof.channel === 'mobile') {
        const sanitizedPhone = proof.identifier.trim().replace(/\s+/g, '');
        const mobileUser = await prisma.user.findFirst({ where: { phone: sanitizedPhone } });
        if (!mobileUser) {
          throw { statusCode: 404, message: 'No user account found for verified phone number.' };
        }
        resolvedEmail = mobileUser.email;
      }

      const user = await prisma.user.findUnique({ where: { email: resolvedEmail } });
      if (!user) {
        throw { statusCode: 404, message: 'User account not found.' };
      }

      const passwordHash = await bcrypt.hash(data.newPassword, 10);
      await prisma.user.update({
        where: { id: user.id },
        data: { passwordHash },
      });

      return { message: 'Password reset successfully. You can now log in with your new password.' };
    }

    if (!resolvedEmail || !data.code) {
      throw { statusCode: 400, message: 'Email and OTP code are required to reset password.' };
    }

    const user = await prisma.user.findUnique({ where: { email: resolvedEmail } });
    if (!user) {
      throw { statusCode: 400, message: 'Invalid request or expired OTP' };
    }

    const otpRecord = await prisma.oTP.findFirst({
      where: {
        userId: user.id,
        code: data.code.trim(),
        purpose: 'PASSWORD_RESET',
        isUsed: false,
        expiresAt: { gt: new Date() },
      },
    });

    if (!otpRecord) {
      throw { statusCode: 400, message: 'Invalid or expired OTP code for password reset' };
    }

    await prisma.oTP.update({
      where: { id: otpRecord.id },
      data: { isUsed: true },
    });

    const passwordHash = await bcrypt.hash(data.newPassword, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: { passwordHash },
    });

    return { message: 'Password reset successfully. You can now log in with your new password.' };
  }

  static async getProfile(userId: string, isAdmin?: boolean) {
    if (isAdmin) {
      const admin = await prisma.admin.findUnique({ where: { id: userId }, include: { role: true } });
      if (!admin) throw { statusCode: 404, message: 'Admin profile not found' };
      return {
        uid: admin.id,
        id: admin.id,
        email: admin.email,
        name: `${admin.firstName} ${admin.lastName}`,
        displayName: `${admin.firstName} ${admin.lastName}`,
        role: 'admin',
        adminRole: admin.role.name,
        status: admin.isActive ? 'active' : 'inactive',
        createdAt: admin.createdAt,
        updatedAt: admin.updatedAt,
      };
    }

    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw { statusCode: 404, message: 'User profile not found' };
    return {
      uid: user.id,
      id: user.id,
      email: user.email,
      name: `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email.split('@')[0],
      displayName: `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.email.split('@')[0],
      role: (user.role as any) === 'ADMIN' ? 'admin' : 'customer',
      status: 'active',
      phoneNumber: user.phone || undefined,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }

  static async refreshToken(refreshToken: string) {
    const session = await prisma.session.findUnique({ where: { token: refreshToken }, include: { user: true } });
    if (!session || session.expiresAt < new Date()) {
      throw { statusCode: 403, message: 'Invalid or expired refresh token' };
    }

    const user = session.user;
    const tokens = generateTokens({ userId: user.id, email: user.email, role: user.role });

    await prisma.session.update({
      where: { id: session.id },
      data: { token: tokens.refreshToken },
    });

    return tokens;
  }

  static async logout(refreshToken?: string) {
    if (refreshToken) {
      await prisma.session.deleteMany({ where: { token: refreshToken } }).catch(() => {});
    }
    return { message: 'Logged out successfully' };
  }

  static async changePassword(userId: string, currentPassword: string | undefined, newPassword: string) {
    if (!newPassword || newPassword.length < 6) {
      throw { statusCode: 400, message: 'New password must be at least 6 characters long.' };
    }
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) {
      throw { statusCode: 404, message: 'User account not found.' };
    }
    if (user.passwordHash) {
      if (!currentPassword) {
        throw { statusCode: 400, message: 'Current password is required.' };
      }
      const valid = await bcrypt.compare(currentPassword, user.passwordHash);
      if (!valid) {
        throw { statusCode: 401, message: 'Current password is incorrect.' };
      }
    }
    const passwordHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({
      where: { id: userId },
      data: { passwordHash },
    });
    return { message: 'Password updated successfully' };
  }
}
