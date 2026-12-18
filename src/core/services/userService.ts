import { userAPI, adminAPI, authAPI } from "./apiClient";
import { UserProfile } from "../../types";

export const userService = {
  async checkIfAdminExists(): Promise<boolean> {
    try {
      const status = await authAPI.bootstrapStatus();
      return Boolean(status?.hasAdmin);
    } catch {
      return true;
    }
  },

  async checkEmailExists(email: string): Promise<boolean> {
    if (!email) return false;
    try {
      const res = await authAPI.checkAccount({ email: email.trim().toLowerCase() });
      return Boolean(res?.exists);
    } catch {
      return false;
    }
  },

  async checkPhoneExists(phone: string): Promise<boolean> {
    if (!phone) return false;
    try {
      const res = await authAPI.checkAccount({ phone: phone.trim() });
      return Boolean(res?.exists);
    } catch {
      return false;
    }
  },

  async getUserProfile(_uid: string): Promise<UserProfile | null> {
    try {
      const profile = await userAPI.getProfile();
      return profile || null;
    } catch {
      return null;
    }
  },

  async saveUserProfile(profile: UserProfile): Promise<UserProfile> {
    const token = localStorage.getItem("accessToken");
    if (!token) return profile;
    const updated = await userAPI.updateProfile({
      firstName: profile.name?.split(" ")[0] || profile.displayName?.split(" ")[0],
      lastName: profile.name?.split(" ").slice(1).join(" ") || "",
      phone: profile.phoneNumber,
    });
    return { ...profile, ...(updated || {}) };
  },

  async updateUserFields(_uid: string, fields: Partial<UserProfile>): Promise<void> {
    const token = localStorage.getItem("accessToken");
    if (!token) return;
    const fullName = fields.displayName || fields.name;
    await userAPI.updateProfile({
      ...(fullName
        ? {
            firstName: fullName.trim().split(" ")[0],
            lastName: fullName.trim().split(" ").slice(1).join(" "),
          }
        : {}),
      ...(fields.phoneNumber !== undefined ? { phone: fields.phoneNumber } : {}),
    });
  },

  async getAllCustomers(): Promise<UserProfile[]> {
    try {
      const res = await adminAPI.getCustomers();
      if (!Array.isArray(res)) return [];
      return res.map((u: any) => {
        const displayName =
          u.displayName ||
          u.name ||
          `${u.firstName || ""} ${u.lastName || ""}`.trim() ||
          (u.email ? u.email.split("@")[0] : "Patron");
        const roleLower = String(u.role || "customer").toLowerCase();
        return {
          ...u,
          uid: u.uid || u.id,
          name: displayName,
          displayName,
          phoneNumber: u.phoneNumber || u.phone || undefined,
          photoUrl: u.photoUrl || u.avatar || undefined,
          role: roleLower === "admin" || roleLower === "super_admin" || roleLower === "manager" ? "admin" : "customer",
          status: u.status || (u.isActive === false ? "suspended" : "active"),
          isEmailVerified: Boolean(u.isEmailVerified ?? true),
          createdAt: u.createdAt || new Date().toISOString(),
          updatedAt: u.updatedAt || new Date().toISOString(),
        } as UserProfile;
      });
    } catch {
      return [];
    }
  },
};
