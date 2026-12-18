import {
  PaymentSession,
  PaymentSessionStatus,
  PaymentRecord,
  PaymentLog,
  Refund,
} from "../../types";
import { handleDBError, OperationType } from "./db";
import { paymentAPI } from "./apiClient";

// Client-side signature verification is insecure and disabled; all verification must go through /api/payments/verify.
export function verifyPaymentSignature(): { valid: boolean; message: string } {
  return {
    valid: false,
    message: "Client-side payment signature verification is disabled. Verify payments via /api/payments/verify.",
  };
}

export async function verifyPaymentWithBackend(payload: {
  orderId: string;
  gateway: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  razorpaySignature?: string;
  paymentIntentId?: string;
  paypalOrderId?: string;
}) {
  return paymentAPI.verify(payload);
}

export async function getConfiguredPaymentMethods() {
  return paymentAPI.getMethods();
}

function mapSessionFromApi(s: any): PaymentSession {
  return {
    id: s.id,
    userId: s.userId,
    orderId: s.orderId || undefined,
    gateway: String(s.gateway || "RAZORPAY").toLowerCase() as any,
    amount: Number(s.amount || 0),
    currency: s.currency || "INR",
    status: String(s.status || "CREATED").toUpperCase() as PaymentSessionStatus,
    failureReason: s.reason || undefined,
    gatewayOrderId: s.gatewayOrderId || undefined,
    metadata: s.metadata || undefined,
    createdAt: s.createdAt || new Date().toISOString(),
    updatedAt: s.updatedAt || s.createdAt || new Date().toISOString(),
  } as PaymentSession;
}

function mapPaymentFromApi(p: any): PaymentRecord {
  return {
    id: p.id,
    orderId: p.orderId,
    userId: p.order?.userId || p.userId || "",
    gateway: String(p.gateway || "COD").toLowerCase() as any,
    amount: Number(p.amount || 0),
    currency: p.currency || "INR",
    status: String(p.status || "PENDING") as any,
    transactionId: p.transactionId || "",
    gatewayResponse: p.gatewayResponse,
    createdAt: p.createdAt || new Date().toISOString(),
  } as PaymentRecord;
}

function mapLogFromApi(l: any): PaymentLog {
  return {
    id: l.id,
    orderId: l.orderId || "",
    userId: l.userId || "",
    gateway: String(l.gateway || "SYSTEM").toLowerCase() as any,
    event: l.event || "PAYMENT_EVENT",
    status: l.status || "INFO",
    amount: l.amount != null ? Number(l.amount) : 0,
    transactionId: l.transactionId || "",
    paymentTime: l.createdAt || new Date().toISOString(),
    payload: l.payload,
  } as PaymentLog;
}

function mapRefundFromApi(r: any): Refund {
  return {
    id: r.id,
    orderId: r.orderId,
    paymentId: r.paymentId || "",
    userId: r.userId || "",
    amount: Number(r.amount || 0),
    reason: r.reason || "",
    status: String(r.status || "PROCESSED") as any,
    method: r.method || "ORIGINAL",
    gatewayRefundId: r.gatewayRefundId || undefined,
    createdAt: r.createdAt || new Date().toISOString(),
  } as Refund;
}

export const paymentService = {
  // 1. Payment Sessions
  async createPaymentSession(
    sessionData: Omit<PaymentSession, "createdAt" | "updatedAt">
  ): Promise<PaymentSession> {
    try {
      const created = await paymentAPI.createSession({
        orderId: sessionData.orderId || null,
        gateway: sessionData.gateway || "RAZORPAY",
        amount: sessionData.amount,
        currency: sessionData.currency || "INR",
        status: sessionData.status || "CREATED",
        reason: (sessionData as any).failureReason || null,
        gatewayOrderId: (sessionData as any).gatewayOrderId || null,
        metadata: (sessionData as any).metadata || null,
      });
      return mapSessionFromApi(created);
    } catch (err) {
      handleDBError(err, OperationType.WRITE, "payment_sessions");
    }
  },

  async updatePaymentSessionStatus(
    sessionId: string,
    status: PaymentSessionStatus,
    _orderId?: string | null,
    failureReason?: string
  ): Promise<void> {
    try {
      await paymentAPI.updateSession(sessionId, {
        status,
        ...(failureReason ? { reason: failureReason } : {}),
      });
    } catch (err) {
      handleDBError(err, OperationType.UPDATE, `payment_sessions/${sessionId}`);
    }
  },

  async listPaymentSessions(_limitCount: number = 100): Promise<PaymentSession[]> {
    try {
      const res = await paymentAPI.getSessions();
      return (Array.isArray(res) ? res : []).map(mapSessionFromApi);
    } catch (err) {
      handleDBError(err, OperationType.LIST, "payment_sessions");
    }
  },

  // Fetch + lightweight polling subscription backed by MySQL REST API
  subscribePaymentSessions(callback: (sessions: PaymentSession[]) => void): () => void {
    let active = true;
    const load = async () => {
      if (!active || !localStorage.getItem("accessToken")) return;
      try {
        const res = await paymentAPI.getSessions();
        if (active && Array.isArray(res)) {
          callback(res.map(mapSessionFromApi));
        }
      } catch {
        // Admin-only endpoint: non-admin sessions safely skip
      }
    };
    load();
    const timer = setInterval(load, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  },

  // 2. Payments (Records)
  async listPayments(_limitCount: number = 100): Promise<PaymentRecord[]> {
    try {
      const res = await paymentAPI.list();
      return (Array.isArray(res) ? res : []).map(mapPaymentFromApi);
    } catch (err) {
      handleDBError(err, OperationType.LIST, "payments");
    }
  },

  subscribePayments(callback: (payments: PaymentRecord[]) => void): () => void {
    let active = true;
    const load = async () => {
      if (!active || !localStorage.getItem("accessToken")) return;
      try {
        const res = await paymentAPI.list();
        if (active && Array.isArray(res)) {
          callback(res.map(mapPaymentFromApi));
        }
      } catch {
        // Admin-only endpoint
      }
    };
    load();
    const timer = setInterval(load, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  },

  // 3. Payment Logs
  async recordPaymentLog(logData: Omit<PaymentLog, "id"> & { id?: string }): Promise<PaymentLog> {
    try {
      const created = await paymentAPI.createLog({
        orderId: (logData as any).orderId || null,
        gateway: logData.gateway || "SYSTEM",
        event: (logData as any).event || "PAYMENT_EVENT",
        status: logData.status || "INFO",
        amount: logData.amount ?? null,
        transactionId: (logData as any).transactionId || null,
        payload: (logData as any).payload ?? logData,
      });
      return mapLogFromApi(created);
    } catch (err) {
      handleDBError(err, OperationType.WRITE, "payment_logs");
    }
  },

  async listPaymentLogs(_limitCount: number = 100): Promise<PaymentLog[]> {
    try {
      const res = await paymentAPI.getLogs();
      return (Array.isArray(res) ? res : []).map(mapLogFromApi);
    } catch (err) {
      handleDBError(err, OperationType.LIST, "payment_logs");
    }
  },

  // 4. Refunds
  async createRefund(refundData: Omit<Refund, "createdAt">): Promise<Refund> {
    try {
      const created = await paymentAPI.createRefund({
        orderId: refundData.orderId,
        paymentId: (refundData as any).paymentId || null,
        userId: (refundData as any).userId || null,
        amount: refundData.amount,
        reason: refundData.reason || null,
        status: refundData.status || "PROCESSED",
        method: (refundData as any).method || "ORIGINAL",
        gatewayRefundId: (refundData as any).gatewayRefundId || null,
      });
      return mapRefundFromApi(created);
    } catch (err) {
      handleDBError(err, OperationType.WRITE, "refunds");
    }
  },

  async listRefunds(_limitCount: number = 100): Promise<Refund[]> {
    try {
      const res = await paymentAPI.getRefunds();
      return (Array.isArray(res) ? res : []).map(mapRefundFromApi);
    } catch (err) {
      handleDBError(err, OperationType.LIST, "refunds");
    }
  },
};
