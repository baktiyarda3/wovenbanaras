import { shippingAPI } from "./apiClient";
import { PincodeRule, DeliveryRequest } from "../../types";

function mapPincodeFromApi(p: any): PincodeRule {
  const days = p.deliveryDays != null ? Number(p.deliveryDays) : 3;
  return {
    id: p.id,
    pincode: p.pincode || "",
    city: p.city || "",
    state: p.state || "",
    country: p.country || "India",
    deliveryAvailable: p.deliveryAvailable !== undefined ? Boolean(p.deliveryAvailable) : true,
    codAvailable: p.isCodAvailable !== undefined ? Boolean(p.isCodAvailable) : Boolean(p.codAvailable ?? true),
    expressAvailable: Boolean(p.expressAvailable),
    estimatedDays: p.estimatedDays || `${days}-${days + 2} Business Days`,
    shippingCharge: Number(p.shippingCharge || 0),
    freeShippingAbove: p.freeShippingAbove != null ? Number(p.freeShippingAbove) : 2999,
    priority: Number(p.priority || 1),
    notes: p.notes || "",
    active: p.isActive !== undefined ? Boolean(p.isActive) : Boolean(p.active ?? true),
    createdAt: p.createdAt || new Date().toISOString(),
    updatedAt: p.updatedAt || p.createdAt || new Date().toISOString(),
  };
}

function mapDeliveryRequestFromApi(r: any): DeliveryRequest {
  return {
    id: r.id,
    name: r.name || "",
    email: r.email || "",
    phone: r.phone || "",
    pincode: r.pincode || "",
    productId: r.productId || undefined,
    productName: r.productName || undefined,
    status: String(r.status || "pending").toLowerCase() as DeliveryRequest["status"],
    createdAt: r.createdAt || new Date().toISOString(),
    notes: r.notes || "",
  };
}

function parseDeliveryDays(estimatedDays?: string): number {
  if (!estimatedDays) return 3;
  const match = String(estimatedDays).match(/\d+/);
  return match ? Math.max(1, Number(match[0])) : 3;
}

export const pincodeService = {
  async getPincodes(): Promise<PincodeRule[]> {
    const res = await shippingAPI.getPincodes();
    return Array.isArray(res) ? res.map(mapPincodeFromApi) : [];
  },

  async savePincode(rule: Partial<PincodeRule>): Promise<PincodeRule> {
    const cleanCode = (rule.pincode || "").trim().toUpperCase();
    const saved = await shippingAPI.savePincode({
      pincode: cleanCode,
      city: (rule.city || "").trim(),
      state: (rule.state || "").trim(),
      country: rule.country || "India",
      deliveryAvailable: rule.deliveryAvailable ?? true,
      isCodAvailable: rule.codAvailable ?? true,
      expressAvailable: rule.expressAvailable ?? false,
      deliveryDays: parseDeliveryDays(rule.estimatedDays),
      shippingCharge: Number(rule.shippingCharge) || 0,
      freeShippingAbove: rule.freeShippingAbove != null ? Number(rule.freeShippingAbove) : null,
      priority: Number(rule.priority) || 1,
      notes: rule.notes || "",
      isActive: rule.active ?? true,
    });
    return mapPincodeFromApi(saved);
  },

  async deletePincode(idOrPincode: string): Promise<void> {
    await shippingAPI.deletePincode(idOrPincode);
  },

  async importPincodes(rules: Partial<PincodeRule>[]): Promise<number> {
    const payload = rules
      .filter((r) => Boolean(r.pincode))
      .map((r) => ({
        pincode: String(r.pincode).trim().toUpperCase(),
        city: (r.city || "").trim(),
        state: (r.state || "").trim(),
        country: r.country || "India",
        deliveryAvailable: r.deliveryAvailable ?? true,
        codAvailable: r.codAvailable ?? true,
        expressAvailable: r.expressAvailable ?? false,
        deliveryDays: parseDeliveryDays(r.estimatedDays),
        shippingCharge: Number(r.shippingCharge) || 0,
        freeShippingAbove: r.freeShippingAbove != null ? Number(r.freeShippingAbove) : null,
      }));
    if (payload.length === 0) return 0;
    const res = await shippingAPI.bulkImportPincodes(payload);
    return Number(res?.imported ?? payload.length);
  },

  async lookupPincode(pincode: string): Promise<{
    found: boolean;
    rule?: PincodeRule;
    city?: string;
    state?: string;
    country?: string;
  }> {
    const clean = pincode.trim().toUpperCase();
    if (!clean) return { found: false };

    const res = await shippingAPI.checkPincode(clean).catch(() => null);
    if (!res) return { found: false };

    const mapped = mapPincodeFromApi({
      id: res.id || `pin-${clean}`,
      pincode: res.pincode || clean,
      city: res.city || "",
      state: res.state || "",
      country: res.country || "India",
      deliveryAvailable: res.deliveryAvailable ?? true,
      isCodAvailable: res.codAvailable ?? true,
      expressAvailable: res.expressAvailable ?? false,
      estimatedDays: res.estimatedDays,
      deliveryDays: res.deliveryDays,
      shippingCharge: res.shippingCharge ?? 0,
      freeShippingAbove: res.freeShippingAbove,
      notes: res.notes,
      isActive: true,
    });

    return {
      found: Boolean(res.configured ?? res.deliveryAvailable),
      city: mapped.city || undefined,
      state: mapped.state || undefined,
      country: mapped.country,
      rule: mapped,
    };
  },

  async getDeliveryRequests(): Promise<DeliveryRequest[]> {
    const res = await shippingAPI.getDeliveryRequests();
    return Array.isArray(res) ? res.map(mapDeliveryRequestFromApi) : [];
  },

  async addDeliveryRequest(req: {
    name: string;
    email: string;
    phone: string;
    pincode: string;
    productId?: string;
    productName?: string;
    notes?: string;
  }): Promise<DeliveryRequest> {
    const created = await shippingAPI.submitDeliveryRequest({
      name: req.name.trim(),
      email: req.email.trim(),
      phone: req.phone.trim(),
      pincode: req.pincode.trim().toUpperCase(),
      productId: req.productId,
      productName: req.productName,
      notes: req.notes || "",
    });
    return mapDeliveryRequestFromApi(created);
  },

  async updateDeliveryRequestStatus(id: string, status: "pending" | "reviewed" | "notified"): Promise<void> {
    await shippingAPI.updateDeliveryRequest(id, { status: status.toUpperCase() });
  },

  async deleteDeliveryRequest(id: string): Promise<void> {
    await shippingAPI.deleteDeliveryRequest(id);
  },

  validatePincode(code: string): { isValid: boolean; countryDetected: string } {
    const clean = code.trim().toUpperCase();
    if (/^[1-9][0-9]{5}$/.test(clean)) {
      return { isValid: true, countryDetected: "India" };
    }
    if (/^\d{5}(-\d{4})?$/.test(clean)) {
      return { isValid: true, countryDetected: "USA" };
    }
    if (clean.length >= 3 && clean.length <= 10) {
      return { isValid: true, countryDetected: "International" };
    }
    return { isValid: false, countryDetected: "Unknown" };
  },
};
