/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { supportAPI, orderAPI } from "./apiClient";
import { Order } from "../../types";

export interface BusinessHour {
  open: string;
  close: string;
  active: boolean;
}

export interface SupportSettings {
  whatsappNumber: string;
  whatsappGreeting: string;
  whatsappEnabled: boolean;
  callNumber: string;
  callEnabled: boolean;
  supportEmail: string;
  emailEnabled: boolean;
  businessHours: {
    mon: BusinessHour;
    tue: BusinessHour;
    wed: BusinessHour;
    thu: BusinessHour;
    fri: BusinessHour;
    sat: BusinessHour;
    sun: BusinessHour;
  };
  holidays: { id: string; name: string; date: string; active: boolean }[];
}

export interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category: "Orders" | "Shipping" | "Payments" | "Returns" | "Products" | "General";
  displayOrder: number;
}

export interface SupportTicket {
  id: string;
  orderId: string;
  reason: string;
  type: "return" | "exchange" | "ticket";
  status: "pending" | "processing" | "resolved" | "rejected";
  createdAt: string;
  customerEmail?: string;
  customerPhone?: string;
  images?: string[];
  refundStatus?: "Pending" | "Approved" | "Processed" | "Rejected";
  refundAmount?: number;
  refundDate?: string;
}

export interface SupportAnalytics {
  whatsappClicks: number;
  phoneCalls: number;
  emailClicks: number;
  faqViews: number;
  supportRequests: number;
}

const DEFAULT_SUPPORT_SETTINGS: SupportSettings = {
  whatsappNumber: "9876543210",
  whatsappGreeting: "Hello! I am inquiring about my Woven Banaras order.",
  whatsappEnabled: true,
  callNumber: "+91 98765 43210",
  callEnabled: true,
  supportEmail: "support@wovenbanarassarees.com",
  emailEnabled: true,
  businessHours: {
    mon: { open: "09:00", close: "18:00", active: true },
    tue: { open: "09:00", close: "18:00", active: true },
    wed: { open: "09:00", close: "18:00", active: true },
    thu: { open: "09:00", close: "18:00", active: true },
    fri: { open: "09:00", close: "18:00", active: true },
    sat: { open: "10:00", close: "16:00", active: true },
    sun: { open: "10:00", close: "14:00", active: false },
  },
  holidays: [],
};

export const supportService = {
  async getSettings(): Promise<SupportSettings> {
    try {
      const res = await supportAPI.getSettings();
      return { ...DEFAULT_SUPPORT_SETTINGS, ...(res || {}) };
    } catch {
      return DEFAULT_SUPPORT_SETTINGS;
    }
  },

  async saveSettings(settings: SupportSettings): Promise<void> {
    await supportAPI.saveSettings(settings);
  },

  async getFAQs(): Promise<FAQItem[]> {
    try {
      const res = await supportAPI.getFaqs();
      return Array.isArray(res) ? res : [];
    } catch {
      return [];
    }
  },

  async addFAQ(faq: FAQItem): Promise<void> {
    await supportAPI.addFaq(faq);
  },

  async updateFAQ(faq: FAQItem): Promise<void> {
    await supportAPI.updateFaq(faq.id, faq);
  },

  async deleteFAQ(id: string): Promise<void> {
    await supportAPI.deleteFaq(id);
  },

  async saveFAQsOrder(faqs: FAQItem[]): Promise<void> {
    await supportAPI.reorderFaqs(faqs);
  },

  async trackClick(type: keyof SupportAnalytics): Promise<void> {
    await supportAPI.trackAnalytics(type).catch(() => {});
  },

  async getAnalytics(): Promise<SupportAnalytics> {
    try {
      const res = await supportAPI.getAnalytics();
      return {
        whatsappClicks: Number(res?.whatsappClicks || 0),
        phoneCalls: Number(res?.phoneCalls || 0),
        emailClicks: Number(res?.emailClicks || 0),
        faqViews: Number(res?.faqViews || 0),
        supportRequests: Number(res?.supportRequests || 0),
      };
    } catch {
      return { whatsappClicks: 0, phoneCalls: 0, emailClicks: 0, faqViews: 0, supportRequests: 0 };
    }
  },

  async submitTicket(ticket: Omit<SupportTicket, "createdAt" | "status">): Promise<void> {
    await supportAPI.createTicket({
      subject: ticket.reason || "Support Request",
      message: `Order ID: ${ticket.orderId}. Type: ${ticket.type}`,
      category: ticket.type,
    });
  },

  async getTickets(): Promise<SupportTicket[]> {
    try {
      const res = await supportAPI.getTickets();
      return Array.isArray(res) ? res : [];
    } catch {
      return [];
    }
  },

  async updateTicket(ticketId: string, updates: Partial<SupportTicket>): Promise<void> {
    await supportAPI.updateTicket(ticketId, updates);
  },

  async trackOrder(orderIdOrPhone: string): Promise<Order[]> {
    try {
      const idStr = orderIdOrPhone.trim();
      if (!idStr) return [];
      const res = await orderAPI.getUserOrders();
      const orders = Array.isArray(res) ? res : [];
      return orders.filter(
        (o: any) =>
          o.id === idStr ||
          o.orderNumber === idStr ||
          (o.user && o.user.phone && String(o.user.phone).includes(idStr))
      );
    } catch {
      return [];
    }
  },
};
