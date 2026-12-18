import { loyaltyAPI, userAPI } from "./apiClient";
import {
  LoyaltySettings,
  CustomerPoints,
  PointsHistoryItem,
  RewardHistory,
  Referral,
  VipLevel,
  CustomerNotification,
} from "../../types";

const SETTINGS_ID = "config";

const DEFAULT_SETTINGS: LoyaltySettings = {
  id: SETTINGS_ID,
  isEnabled: true,
  isReferralEnabled: true,
  pointsPer100Spent: 10,
  minRedeemablePoints: 100,
  maxRedeemablePointsPerOrder: 1000,
  pointExpiryMonths: 12,
  welcomeBonus: 500,
  birthdayBonus: 1000,
  earningRules: {
    registration: { isEnabled: true, points: 500 },
    firstPurchase: { isEnabled: true, points: 1000 },
    everyPurchase: { isEnabled: true, points: 10 },
    productReview: { isEnabled: true, points: 100 },
    birthdayReward: { isEnabled: true, points: 1000 },
    referralBonus: { isEnabled: true, points: 1500 },
    promotionalCampaign: { isEnabled: false, points: 0 },
  },
};

export const loyaltyService = {
  // 1. Loyalty Settings
  async getLoyaltySettings(): Promise<LoyaltySettings> {
    try {
      const res = await loyaltyAPI.getSettings();
      return { ...DEFAULT_SETTINGS, ...(res || {}) };
    } catch {
      return DEFAULT_SETTINGS;
    }
  },

  async saveLoyaltySettings(settings: LoyaltySettings): Promise<void> {
    await loyaltyAPI.saveSettings(settings);
  },

  // 2. VIP Levels
  async getVipLevels(): Promise<VipLevel[]> {
    try {
      const res = await loyaltyAPI.getVipLevels();
      return Array.isArray(res) ? res : [];
    } catch {
      return [];
    }
  },

  async saveVipLevels(levels: VipLevel[]): Promise<void> {
    await loyaltyAPI.saveVipLevels(levels);
  },

  async saveVipLevel(level: VipLevel): Promise<void> {
    await loyaltyAPI.saveVipLevels([level]);
  },

  // 3. Customer Points & Wallet
  async getCustomerPoints(_userId?: string): Promise<CustomerPoints | null> {
    try {
      const res = await loyaltyAPI.getAccount();
      return res as CustomerPoints;
    } catch {
      return null;
    }
  },

  async getPointsHistory(userId?: string): Promise<PointsHistoryItem[]> {
    try {
      const res = await loyaltyAPI.getPointsHistory(userId);
      return Array.isArray(res) ? res : [];
    } catch {
      return [];
    }
  },

  async addPoints(
    userId: string,
    points: number,
    _type: PointsHistoryItem["type"],
    description: string,
    _orderId?: string
  ): Promise<void> {
    await loyaltyAPI.adjustPoints({ userId, points, description });
  },

  async redeemPoints(
    _userId: string,
    points: number,
    description: string,
    rewardType: string = "discount_amount"
  ): Promise<string> {
    const res = await loyaltyAPI.redeem({ points, rewardType, description });
    return res?.code || res?.reward?.code || "";
  },

  async playScratchCard(): Promise<{ prize: { type: "points" | "coupon"; value: number; label: string; code?: string }; availablePoints: number }> {
    return loyaltyAPI.scratch();
  },

  async playLuckyDraw(): Promise<{
    prizeIndex: number;
    totalSegments: number;
    prize: { type: "points" | "coupon"; value: number; label: string; code?: string };
    availablePoints: number;
  }> {
    return loyaltyAPI.luckyDraw();
  },

  async getAllCustomerAccounts(): Promise<any[]> {
    try {
      const res = await loyaltyAPI.getCustomers();
      return Array.isArray(res) ? res : [];
    } catch {
      return [];
    }
  },

  async getLoyaltyReport(): Promise<{
    totalPointsIssued: number;
    totalPointsRedeemed: number;
    activeMembers: number;
    rewardsClaimed: number;
  }> {
    try {
      const res = await loyaltyAPI.getReport();
      return {
        totalPointsIssued: Number(res?.totalPointsIssued || 0),
        totalPointsRedeemed: Number(res?.totalPointsRedeemed || 0),
        activeMembers: Number(res?.activeMembers || 0),
        rewardsClaimed: Number(res?.rewardsClaimed || 0),
      };
    } catch {
      return {
        totalPointsIssued: 0,
        totalPointsRedeemed: 0,
        activeMembers: 0,
        rewardsClaimed: 0,
      };
    }
  },

  async useRewardVoucher(_arg1: string, _arg2?: string): Promise<void> {
    // Vouchers are validated & marked used inside POST /api/orders
  },

  async handleOrderSuccess(_userId: string, _orderId: string, _totalAmount: number): Promise<void> {
    // Points are awarded server-side in MySQL when order is confirmed/paid
  },

  async getRewardHistory(userId?: string): Promise<RewardHistory[]> {
    try {
      const res = await loyaltyAPI.getRewardsHistory(userId);
      return Array.isArray(res) ? res : [];
    } catch {
      return [];
    }
  },

  async getReferrals(_userId?: string): Promise<Referral[]> {
    try {
      const res = await loyaltyAPI.getReferrals();
      return Array.isArray(res) ? res : [];
    } catch {
      return [];
    }
  },

  async applyReferralCode(_userId: string, _email: string, code: string): Promise<void> {
    await loyaltyAPI.applyReferral(code);
  },

  async addPointsHistoryItem(userId: string, item: any): Promise<void> {
    await loyaltyAPI.adjustPoints({
      userId,
      points: Number(item?.points || 0),
      description: item?.description || "Loyalty adjustment",
    });
  },

  async getUserNotifications(_userId?: string): Promise<CustomerNotification[]> {
    try {
      const res = await userAPI.getNotifications();
      return Array.isArray(res) ? res : [];
    } catch {
      return [];
    }
  },

  async markNotificationAsRead(_userId: string, notificationId: string): Promise<void> {
    try {
      await userAPI.markNotificationRead(notificationId);
    } catch {
      // ignore non-critical error
    }
  },
};
