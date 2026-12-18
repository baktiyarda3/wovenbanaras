import { UserProfile } from "../../types";
import { OtpService } from "./otpService";
import { authAPI } from "./apiClient";

export interface AuthSessionUser {
  uid: string;
  id: string;
  email: string;
  displayName: string;
  phoneNumber: string | null;
  providerId?: string;
  role?: "admin" | "customer";
}

type AuthListener = (user: AuthSessionUser | null) => void;

const listeners = new Set<AuthListener>();
let currentAuthUser: AuthSessionUser | null = null;

function notifyAuthListeners(user: AuthSessionUser | null) {
  currentAuthUser = user;
  listeners.forEach((cb) => {
    try {
      cb(user);
    } catch (e) {
      console.error("Auth listener error:", e);
    }
  });
}

declare global {
  interface Window {
    google?: any;
  }
}

function mapUserToProfile(user: any, fallbackRole: "admin" | "customer" = "customer"): UserProfile {
  const displayName =
    user.displayName ||
    user.name ||
    `${user.firstName || ""} ${user.lastName || ""}`.trim() ||
    (user.email ? user.email.split("@")[0] : "Member");

  const isAdmin =
    user.role === "admin" ||
    user.role === "ADMIN" ||
    user.role === "SUPER_ADMIN" ||
    user.role === "MANAGER" ||
    fallbackRole === "admin";

  return {
    uid: user.id || user.uid,
    email: user.email,
    name: displayName,
    displayName,
    phoneNumber: user.phoneNumber || user.phone || undefined,
    role: isAdmin ? "admin" : "customer",
    status: "active",
    isEmailVerified: Boolean(user.isEmailVerified ?? true),
    createdAt: user.createdAt || new Date().toISOString(),
    updatedAt: user.updatedAt || new Date().toISOString(),
  };
}

function toSessionUser(profile: UserProfile, providerId?: string): AuthSessionUser {
  return {
    uid: profile.uid,
    id: profile.uid,
    email: profile.email,
    displayName: profile.displayName || profile.name,
    phoneNumber: profile.phoneNumber || null,
    providerId,
    role: profile.role,
  };
}

function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Browser window unavailable"));
  }
  if (window.google?.accounts?.id) {
    return Promise.resolve();
  }
  return new Promise((resolve, reject) => {
    const existing = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Failed to load Google Identity Services script.")));
      return;
    }
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.async = true;
    script.defer = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Google Identity Services script."));
    document.head.appendChild(script);
  });
}

export const authService = {
  getCurrentAuthUser(): AuthSessionUser | null {
    return currentAuthUser;
  },

  async loginWithEmail(email: string, password: string): Promise<UserProfile> {
    const sanitizedEmail = email.trim().toLowerCase();

    const res = await fetch("/api/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: sanitizedEmail, password }),
    });
    const resJson = await res.json().catch(() => ({}));

    if (res.ok && resJson.data?.tokens) {
      localStorage.setItem("accessToken", resJson.data.tokens.accessToken);
      localStorage.setItem("refreshToken", resJson.data.tokens.refreshToken);
      const profile = mapUserToProfile(resJson.data.user);
      notifyAuthListeners(toSessionUser(profile, "password"));
      return profile;
    }

    if (res.status !== 503) {
      const adminRes = await fetch("/api/auth/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: sanitizedEmail, password }),
      });
      const adminJson = await adminRes.json().catch(() => ({}));

      if (adminRes.ok && adminJson.data?.tokens) {
        localStorage.setItem("accessToken", adminJson.data.tokens.accessToken);
        localStorage.setItem("refreshToken", adminJson.data.tokens.refreshToken);
        const profile = mapUserToProfile(adminJson.data.admin, "admin");
        notifyAuthListeners(toSessionUser(profile, "password"));
        return profile;
      }

      if (adminRes.status === 503) {
        throw new Error(adminJson.error || "Database is currently unavailable. Please try again later.");
      }
    }

    throw new Error(resJson.error || resJson.message || "Invalid email or password.");
  },

  async registerWithEmail(email: string, password: string, name: string): Promise<UserProfile> {
    const sanitizedEmail = email.trim().toLowerCase();
    const nameParts = name.trim().split(/\s+/);
    const firstName = nameParts[0] || name.trim() || "Patron";
    const lastName = nameParts.slice(1).join(" ") || "-";

    const res = await fetch("/api/auth/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: sanitizedEmail, password, firstName, lastName }),
    });

    const resJson = await res.json().catch(() => ({}));
    if (!res.ok || !resJson.data?.tokens) {
      throw new Error(resJson.error || resJson.message || "Registration failed.");
    }

    localStorage.setItem("accessToken", resJson.data.tokens.accessToken);
    localStorage.setItem("refreshToken", resJson.data.tokens.refreshToken);
    const profile = mapUserToProfile(resJson.data.user);
    notifyAuthListeners(toSessionUser(profile, "password"));
    return profile;
  },

  async getCurrentUserSession(): Promise<UserProfile | null> {
    const token = localStorage.getItem("accessToken");
    if (!token) {
      if (currentAuthUser) notifyAuthListeners(null);
      return null;
    }

    try {
      const res = await fetch("/api/auth/me", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const resJson = await res.json();
        if (resJson.data) {
          const profile = mapUserToProfile(resJson.data);
          currentAuthUser = toSessionUser(profile);
          return profile;
        }
      } else if (res.status === 401 || res.status === 403) {
        localStorage.removeItem("accessToken");
        localStorage.removeItem("refreshToken");
        notifyAuthListeners(null);
      }
    } catch (err) {
      console.warn("Could not retrieve session from /api/auth/me", err);
    }
    return null;
  },

  async loginWithGoogle(): Promise<UserProfile> {
    const providerInfo = await authAPI.providers();
    if (!providerInfo?.googleEnabled || !providerInfo?.googleClientId) {
      const err: any = new Error(
        "Google Sign-In is not configured on this server (missing GOOGLE_CLIENT_ID). Please sign in with Email or contact an administrator."
      );
      err.code = "GOOGLE_AUTH_NOT_CONFIGURED";
      throw err;
    }

    await loadGoogleIdentityScript();

    const credential = await new Promise<string>((resolve, reject) => {
      if (!window.google?.accounts?.id) {
        reject(new Error("Google Identity Services could not initialize."));
        return;
      }

      let settled = false;
      window.google.accounts.id.initialize({
        client_id: providerInfo.googleClientId,
        callback: (response: { credential?: string }) => {
          if (settled) return;
          settled = true;
          if (response?.credential) {
            resolve(response.credential);
          } else {
            reject(new Error("Google Sign-In did not return a valid credential token."));
          }
        },
      });

      window.google.accounts.id.prompt((notification: any) => {
        if (settled) return;
        if (notification?.isNotDisplayed?.() || notification?.isSkippedMoment?.()) {
          settled = true;
          reject(
            new Error(
              "Google One Tap prompt could not be displayed in this browser. Please allow third-party sign-in popups or sign in with email."
            )
          );
        }
      });
    });

    const res = await fetch("/api/auth/google", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ credential }),
    });
    const resJson = await res.json().catch(() => ({}));
    if (!res.ok || !resJson.data?.tokens) {
      throw new Error(resJson.error || resJson.message || "Google authentication failed.");
    }

    localStorage.setItem("accessToken", resJson.data.tokens.accessToken);
    localStorage.setItem("refreshToken", resJson.data.tokens.refreshToken);
    const profile = mapUserToProfile(resJson.data.user);
    notifyAuthListeners(toSessionUser(profile, "google.com"));
    return profile;
  },

  async sendOtpCode(target: string, type: "email" | "phone"): Promise<{ success: boolean; simulatedOtp: string }> {
    if (type === "phone") {
      const result = await OtpService.sendOtp(target);
      return { success: result.success, simulatedOtp: "" };
    }

    const sanitizedTarget = target.trim().toLowerCase();
    const response = await fetch("/api/otp/send-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: sanitizedTarget }),
    });

    const resJson = await response.json().catch(() => ({}));
    if (!response.ok) {
      throw new Error(resJson.error || "Failed to deliver secure verification code.");
    }

    return { success: true, simulatedOtp: "" };
  },

  async verifyOtpCode(
    target: string,
    type: "email" | "phone",
    code: string
  ): Promise<{ valid: boolean; verificationProof?: string }> {
    if (type === "phone") {
      const result = await OtpService.verifyOtp(target, code);
      return { valid: result.success, verificationProof: result.verificationProof };
    }

    const sanitizedTarget = target.trim().toLowerCase();
    const response = await fetch("/api/otp/verify-email", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: sanitizedTarget, code }),
    });

    const resJson = await response.json().catch(() => ({}));
    if (!response.ok || !resJson.success) {
      throw new Error(resJson.error || "Invalid verification code.");
    }

    return {
      valid: true,
      verificationProof: resJson.data?.verificationProof || resJson.verificationProof,
    };
  },

  async loginWithEmailOtp(email: string, verificationProof: string, name?: string): Promise<UserProfile> {
    if (!verificationProof) {
      throw new Error("Missing server OTP verification proof.");
    }
    const sanitizedEmail = email.trim().toLowerCase();
    const data = await authAPI.otpLogin({
      email: sanitizedEmail,
      name,
      verificationProof,
    });
    if (!data?.tokens) {
      throw new Error("OTP login failed to issue session tokens.");
    }
    localStorage.setItem("accessToken", data.tokens.accessToken);
    localStorage.setItem("refreshToken", data.tokens.refreshToken);
    const profile = mapUserToProfile(data.user);
    notifyAuthListeners(toSessionUser(profile, "otp"));
    return profile;
  },

  async loginWithMobileOtp(
    phone: string,
    verificationProof: string,
    extra?: { name?: string; email?: string }
  ): Promise<UserProfile> {
    if (!verificationProof) {
      throw new Error("Missing server OTP verification proof.");
    }
    const sanitizedPhone = phone.trim().replace(/[^0-9+]/g, "");
    const data = await authAPI.otpLogin({
      phone: sanitizedPhone,
      name: extra?.name,
      email: extra?.email,
      verificationProof,
    });
    if (!data?.tokens) {
      throw new Error("Mobile OTP login failed to issue session tokens.");
    }
    localStorage.setItem("accessToken", data.tokens.accessToken);
    localStorage.setItem("refreshToken", data.tokens.refreshToken);
    const profile = mapUserToProfile(data.user);
    notifyAuthListeners(toSessionUser(profile, "phone"));
    return profile;
  },

  async resetPassword(
    email: string,
    options?: { code?: string; verificationProof?: string; newPassword?: string }
  ): Promise<void> {
    if (options?.newPassword && (options?.verificationProof || options?.code)) {
      await authAPI.resetPassword({
        email: email.trim().toLowerCase(),
        code: options.code,
        verificationProof: options.verificationProof,
        newPassword: options.newPassword,
      });
      return;
    }

    const res = await fetch("/api/auth/forgot-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: email.trim().toLowerCase() }),
    });
    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.success) {
      throw new Error(json.error || json.message || "Failed to send password reset code.");
    }
  },

  async sendEmailVerification(): Promise<void> {
    const session = currentAuthUser || (await this.getCurrentUserSession());
    const currentEmail = session?.email;
    if (currentEmail) {
      await this.sendOtpCode(currentEmail, "email");
    }
  },

  async logout(): Promise<void> {
    const refreshToken = localStorage.getItem("refreshToken");
    if (refreshToken) {
      fetch("/api/auth/logout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      }).catch(() => {});
    }
    localStorage.removeItem("accessToken");
    localStorage.removeItem("refreshToken");
    notifyAuthListeners(null);
  },

  subscribeToAuthChanges(callback: AuthListener): () => void {
    listeners.add(callback);
    // Hydrate current token session on initial subscribe
    this.getCurrentUserSession().then((profile) => {
      if (profile) {
        callback(toSessionUser(profile));
      } else {
        callback(null);
      }
    });
    return () => {
      listeners.delete(callback);
    };
  },
};
