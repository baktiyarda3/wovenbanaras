/**
 * MySQL + Prisma REST API Client Service for Woven Banaras
 * Encapsulates all backend REST API calls (browser -> Express API -> Prisma ORM -> MySQL)
 */

export async function apiFetch<T = any>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = localStorage.getItem("accessToken");
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(options.headers as Record<string, string> || {}),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const response = await fetch(endpoint, {
    ...options,
    headers,
  });

  const text = await response.text();
  let json: any = null;
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { success: false, error: text };
  }

  if (!response.ok) {
    const err: any = new Error(json.error || json.message || `API request failed with status ${response.status}`);
    if (json.code) err.code = json.code;
    err.status = response.status;
    throw err;
  }

  return json.data !== undefined ? json.data : json;
}

// 1. PRODUCTS & CATALOG
export const productAPI = {
  list: (params?: Record<string, any>) => {
    const query = params ? new URLSearchParams(params).toString() : "";
    return apiFetch(`/api/products${query ? `?${query}` : ""}`);
  },
  getByIdOrSlug: (idOrSlug: string) => apiFetch(`/api/products/${idOrSlug}`),
  getCategories: () => apiFetch("/api/categories"),
  getCollections: () => apiFetch("/api/products/collections"),
};

// 2. ORDERS & CHECKOUT
export const orderAPI = {
  create: (data: {
    addressId?: string;
    shippingAddress?: {
      fullName: string;
      phone: string;
      addressLine1: string;
      addressLine2?: string;
      city: string;
      state: string;
      postalCode: string;
      country?: string;
      tag?: string;
    };
    items?: Array<{
      productId: string;
      variantId?: string;
      sku?: string;
      selectedColor?: string;
      quantity: number;
    }>;
    couponCode?: string;
    giftCardCode?: string;
    giftCardId?: string;
    shippingMethodId?: string;
    shippingMethodName?: string;
    idempotencyKey?: string;
    paymentGateway: string;
    notes?: string;
  }) => apiFetch("/api/orders", { method: "POST", body: JSON.stringify(data) }),
  getUserOrders: () => apiFetch("/api/orders"),
  cancel: (orderId: string, reason?: string) =>
    apiFetch(`/api/orders/${orderId}/cancel`, { method: "POST", body: JSON.stringify({ reason }) }),
  createReturn: (data: { orderId: string; reason: string; comments?: string; items: any[]; refundAmount?: number }) =>
    apiFetch("/api/orders/returns", { method: "POST", body: JSON.stringify(data) }),
  createExchange: (data: { orderId: string; reason: string; requestedVariantId: string }) =>
    apiFetch("/api/orders/exchanges", { method: "POST", body: JSON.stringify(data) }),
};

// 2b. PAYMENTS & AUTH
export const paymentAPI = {
  getMethods: () => apiFetch("/api/payments/methods"),
  createOrder: (orderId: string, gateway: string) =>
    apiFetch("/api/payments/create-order", { method: "POST", body: JSON.stringify({ orderId, gateway }) }),
  verify: (data: {
    orderId: string;
    gateway: string;
    razorpayOrderId?: string;
    razorpayPaymentId?: string;
    razorpaySignature?: string;
    paymentIntentId?: string;
    paypalOrderId?: string;
  }) => apiFetch("/api/payments/verify", { method: "POST", body: JSON.stringify(data) }),
  getSettings: (admin = false) => apiFetch(`/api/payments/settings${admin ? "?admin=true" : ""}`),
  updateSettings: (data: any) => apiFetch("/api/payments/settings", { method: "PUT", body: JSON.stringify(data) }),
  list: () => apiFetch("/api/payments"),
  getSessions: () => apiFetch("/api/payments/sessions"),
  createSession: (data: any) => apiFetch("/api/payments/sessions", { method: "POST", body: JSON.stringify(data) }),
  updateSession: (id: string, data: any) =>
    apiFetch(`/api/payments/sessions/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  getLogs: () => apiFetch("/api/payments/logs"),
  createLog: (data: any) => apiFetch("/api/payments/logs", { method: "POST", body: JSON.stringify(data) }),
  getRefunds: () => apiFetch("/api/payments/refunds"),
  createRefund: (data: any) => apiFetch("/api/payments/refunds", { method: "POST", body: JSON.stringify(data) }),
  updateRefundStatus: (id: string, status: string) =>
    apiFetch(`/api/payments/refunds/${id}`, { method: "PUT", body: JSON.stringify({ status }) }),
};

export const authAPI = {
  providers: () => apiFetch("/api/auth/providers"),
  bootstrapStatus: () => apiFetch("/api/auth/bootstrap-status"),
  checkAccount: (data: { email?: string; phone?: string }) =>
    apiFetch("/api/auth/check-account", { method: "POST", body: JSON.stringify(data) }),
  otpLogin: (data: { email?: string; phone?: string; name?: string; verificationProof: string }) =>
    apiFetch("/api/auth/otp-login", { method: "POST", body: JSON.stringify(data) }),
  resetPassword: (data: { email?: string; code?: string; verificationProof?: string; token?: string; newPassword: string }) =>
    apiFetch("/api/auth/reset-password", { method: "POST", body: JSON.stringify(data) }),
  changePassword: (data: { currentPassword?: string; newPassword: string }) =>
    apiFetch("/api/auth/change-password", { method: "POST", body: JSON.stringify(data) }),
  getLogs: () => apiFetch("/api/auth/logs"),
};

// 3. CART
export const cartAPI = {
  get: () => apiFetch("/api/cart"),
  addItem: (
    productId: string,
    variantId: string = "",
    quantity: number = 1,
    extra?: { selectedColor?: string; selectedColorHex?: string; isSavedForLater?: boolean }
  ) =>
    apiFetch("/api/cart/items", {
      method: "POST",
      body: JSON.stringify({ productId, ...(variantId ? { variantId } : {}), quantity, ...(extra || {}) }),
    }),
  updateItem: (itemId: string, quantity?: number, isSavedForLater?: boolean) =>
    apiFetch(`/api/cart/items/${itemId}`, {
      method: "PUT",
      body: JSON.stringify({ ...(quantity !== undefined ? { quantity } : {}), ...(isSavedForLater !== undefined ? { isSavedForLater } : {}) }),
    }),
  saveForLater: (payload: { itemId?: string; productId?: string; selectedColor?: string }) =>
    apiFetch("/api/cart/save-for-later", { method: "POST", body: JSON.stringify(payload) }),
  moveToCart: (payload: { itemId?: string; productId?: string }) =>
    apiFetch("/api/cart/move-to-cart", { method: "POST", body: JSON.stringify(payload) }),
  sync: (items: any[], savedForLater: any[] = []) =>
    apiFetch("/api/cart/sync", { method: "POST", body: JSON.stringify({ items, savedForLater }) }),
  removeItem: (itemId: string) => apiFetch(`/api/cart/items/${itemId}`, { method: "DELETE" }),
  clear: (all = false) => apiFetch(`/api/cart${all ? "?all=true" : ""}`, { method: "DELETE" }),
};

// 4. WISHLIST
export const wishlistAPI = {
  get: () => apiFetch("/api/wishlist"),
  addItem: (productId: string, variantId?: string) =>
    apiFetch("/api/wishlist/items", { method: "POST", body: JSON.stringify({ productId, variantId }) }),
  removeItem: (productId: string) => apiFetch(`/api/wishlist/items/${productId}`, { method: "DELETE" }),
  clear: () => apiFetch("/api/wishlist", { method: "DELETE" }),
};

// 5. CMS & HOMEPAGE
export const cmsAPI = {
  bootstrap: () => apiFetch("/api/cms/bootstrap"),
  getConfig: (key: string) => apiFetch(`/api/cms/config/${encodeURIComponent(key)}`),
  getAdminConfig: (key: string) => apiFetch(`/api/cms/admin/config/${encodeURIComponent(key)}`),
  saveConfig: (key: string, value: any, merge: boolean = true) =>
    apiFetch(`/api/cms/config/${encodeURIComponent(key)}`, {
      method: "PUT",
      body: JSON.stringify({ value, merge }),
    }),
  getBanners: (all = false) => apiFetch(`/api/cms/banners${all ? "?all=true" : ""}`),
  createBanner: (data: any) => apiFetch("/api/cms/banners", { method: "POST", body: JSON.stringify(data) }),
  updateBanner: (id: string, data: any) => apiFetch(`/api/cms/banners/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteBanner: (id: string) => apiFetch(`/api/cms/banners/${id}`, { method: "DELETE" }),
  getHero: () => apiFetch("/api/cms/banners"),
  getHomepageSections: () => apiFetch("/api/cms/sections"),
  bulkSaveSections: (sections: any[]) =>
    apiFetch("/api/cms/sections/bulk", { method: "PUT", body: JSON.stringify({ sections }) }),
  createSection: (data: any) => apiFetch("/api/cms/sections", { method: "POST", body: JSON.stringify(data) }),
  updateSection: (id: string, data: any) => apiFetch(`/api/cms/sections/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteSection: (id: string) => apiFetch(`/api/cms/sections/${id}`, { method: "DELETE" }),
  getNavigation: (placement?: string) =>
    apiFetch(`/api/cms/navigation${placement ? `?placement=${encodeURIComponent(placement)}` : ""}`),
  saveNavigation: (placement: string, items: any[]) =>
    apiFetch(`/api/cms/navigation/${encodeURIComponent(placement)}`, {
      method: "PUT",
      body: JSON.stringify({ items }),
    }),
  subscribeNewsletter: (email: string, source = "footer") =>
    apiFetch("/api/cms/newsletter", { method: "POST", body: JSON.stringify({ email, source }) }),
  getNewsletterSubscribers: () => apiFetch("/api/cms/newsletter"),
  deleteNewsletterSubscriber: (id: string) => apiFetch(`/api/cms/newsletter/${id}`, { method: "DELETE" }),
  trackFooterClick: (data: { label: string; href: string; section?: string; userId?: string }) =>
    apiFetch("/api/cms/footer-click", { method: "POST", body: JSON.stringify(data) }),
  getFooterAnalytics: () => apiFetch("/api/cms/footer-clicks/analytics"),
  getPages: () => apiFetch("/api/cms/pages"),
  getPageBySlug: (slug: string) => apiFetch(`/api/cms/pages/${slug}`),
  savePage: (data: any) => apiFetch("/api/cms/pages", { method: "POST", body: JSON.stringify(data) }),
  getBlogs: () => apiFetch("/api/cms/blogs"),
  getFaqs: () => apiFetch("/api/cms/faqs"),
  getPolicies: () => apiFetch("/api/cms/policies"),
  savePolicy: (type: string, data: { title?: string; content: string }) =>
    apiFetch(`/api/cms/policies/${encodeURIComponent(type)}`, { method: "PUT", body: JSON.stringify(data) }),
};

// 6. SHIPPING & PINCODES
export const shippingAPI = {
  getSettings: () => apiFetch("/api/shipping/settings"),
  saveSettings: (data: any) => apiFetch("/api/shipping/settings", { method: "PUT", body: JSON.stringify(data) }),
  getMethods: (all = false) => apiFetch(`/api/shipping/methods${all ? "?all=true" : ""}`),
  createMethod: (data: any) => apiFetch("/api/shipping/methods", { method: "POST", body: JSON.stringify(data) }),
  updateMethod: (id: string, data: any) => apiFetch(`/api/shipping/methods/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteMethod: (id: string) => apiFetch(`/api/shipping/methods/${id}`, { method: "DELETE" }),
  getZones: (all = false) => apiFetch(`/api/shipping/zones${all ? "?all=true" : ""}`),
  createZone: (data: any) => apiFetch("/api/shipping/zones", { method: "POST", body: JSON.stringify(data) }),
  updateZone: (id: string, data: any) => apiFetch(`/api/shipping/zones/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteZone: (id: string) => apiFetch(`/api/shipping/zones/${id}`, { method: "DELETE" }),
  getRates: (all = false) => apiFetch(`/api/shipping/rates${all ? "?all=true" : ""}`),
  createRate: (data: any) => apiFetch("/api/shipping/rates", { method: "POST", body: JSON.stringify(data) }),
  updateRate: (id: string, data: any) => apiFetch(`/api/shipping/rates/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteRate: (id: string) => apiFetch(`/api/shipping/rates/${id}`, { method: "DELETE" }),
  getPincodes: (search?: string) =>
    apiFetch(`/api/shipping/pincodes${search ? `?search=${encodeURIComponent(search)}` : ""}`),
  checkPincode: (pincode: string) => apiFetch(`/api/shipping/pincodes/check/${encodeURIComponent(pincode)}`),
  savePincode: (data: any) => apiFetch("/api/shipping/pincodes", { method: "POST", body: JSON.stringify(data) }),
  bulkImportPincodes: (pincodes: any[]) =>
    apiFetch("/api/shipping/pincodes/bulk", { method: "POST", body: JSON.stringify({ pincodes }) }),
  deletePincode: (pincode: string) => apiFetch(`/api/shipping/pincodes/${encodeURIComponent(pincode)}`, { method: "DELETE" }),
  calculate: (data: { subtotal: number; pincode?: string; methodId?: string; state?: string; country?: string }) =>
    apiFetch("/api/shipping/calculate", { method: "POST", body: JSON.stringify(data) }),
  getDeliveryRequests: () => apiFetch("/api/shipping/delivery-requests"),
  submitDeliveryRequest: (data: any) =>
    apiFetch("/api/shipping/delivery-requests", { method: "POST", body: JSON.stringify(data) }),
  updateDeliveryRequest: (id: string, data: { status?: string; notes?: string }) =>
    apiFetch(`/api/shipping/delivery-requests/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteDeliveryRequest: (id: string) => apiFetch(`/api/shipping/delivery-requests/${id}`, { method: "DELETE" }),
};

// 7. INVENTORY
export const inventoryAPI = {
  list: () => apiFetch("/api/inventory"),
  getHistory: (params?: { variantId?: string; inventoryId?: string }) => {
    const query = params ? new URLSearchParams(params as any).toString() : "";
    return apiFetch(`/api/inventory/history${query ? `?${query}` : ""}`);
  },
  update: (variantId: string, data: { quantity: number; action?: string; notes?: string; warehouseLocation?: string; lowStockAlert?: number }) =>
    apiFetch(`/api/inventory/${variantId}`, { method: "PUT", body: JSON.stringify(data) }),
};

// 8. REVIEWS
export const reviewAPI = {
  getByProduct: (productId: string) => apiFetch(`/api/reviews/product/${productId}`),
  create: (data: { productId: string; rating: number; title?: string; comment?: string; images?: any; isAnonymous?: boolean; recommend?: boolean }) =>
    apiFetch("/api/reviews", { method: "POST", body: JSON.stringify(data) }),
  vote: (reviewId: string, voteType: "LIKE" | "DISLIKE") =>
    apiFetch(`/api/reviews/${reviewId}/vote`, { method: "POST", body: JSON.stringify({ voteType }) }),
  report: (reviewId: string) =>
    apiFetch(`/api/reviews/${reviewId}/report`, { method: "POST" }),
  delete: (reviewId: string) =>
    apiFetch(`/api/reviews/${reviewId}`, { method: "DELETE" }),
  getAdminAll: () => apiFetch("/api/reviews/admin/all"),
  moderate: (
    id: string,
    payload: string | { isApproved?: boolean; isPinned?: boolean; isFeatured?: boolean; reported?: boolean; adminReply?: string | null }
  ) =>
    apiFetch(`/api/reviews/admin/${id}/moderate`, {
      method: "PUT",
      body: JSON.stringify(typeof payload === "string" ? { status: payload, isApproved: payload === "approved" } : payload),
    }),
};

// 9. COUPONS & GIFT CARDS
export const couponAPI = {
  list: () => apiFetch("/api/coupons"),
  validate: (code: string, amount: number) => apiFetch(`/api/coupons/validate?code=${encodeURIComponent(code)}&amount=${amount}`),
};

export const giftCardAPI = {
  list: () => apiFetch("/api/gift-cards"),
  getMy: () => apiFetch("/api/gift-cards/my"),
  claim: (code: string) => apiFetch("/api/gift-cards/claim", { method: "POST", body: JSON.stringify({ code }) }),
  validate: (code: string) => apiFetch("/api/gift-cards/validate", { method: "POST", body: JSON.stringify({ code }) }),
};

// 10. SUPPORT & PINCODE
export const supportAPI = {
  getSettings: () => apiFetch("/api/support/settings"),
  saveSettings: (data: any) => apiFetch("/api/support/settings", { method: "PUT", body: JSON.stringify(data) }),
  trackAnalytics: (type: string) => apiFetch("/api/support/analytics/track", { method: "POST", body: JSON.stringify({ type }) }),
  getAnalytics: () => apiFetch("/api/support/analytics"),
  getFaqs: () => apiFetch("/api/support/faqs"),
  addFaq: (data: any) => apiFetch("/api/support/faqs", { method: "POST", body: JSON.stringify(data) }),
  updateFaq: (id: string, data: any) => apiFetch(`/api/support/faqs/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteFaq: (id: string) => apiFetch(`/api/support/faqs/${id}`, { method: "DELETE" }),
  reorderFaqs: (faqs: any[]) => apiFetch("/api/support/faqs/reorder", { method: "PUT", body: JSON.stringify({ faqs }) }),
  getTickets: () => apiFetch("/api/support/tickets"),
  createTicket: (data: { subject: string; message: string; category?: string; priority?: string }) =>
    apiFetch("/api/support/tickets", { method: "POST", body: JSON.stringify(data) }),
  updateTicket: (id: string, data: any) => apiFetch(`/api/support/tickets/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  checkPincode: (pincode: string) => apiFetch(`/api/support/pincode/${pincode}`),
};

// 11. USER PROFILE, NOTIFICATIONS & ADDRESSES
export const userAPI = {
  getProfile: () => apiFetch("/api/users/profile"),
  updateProfile: (data: any) => apiFetch("/api/users/profile", { method: "PUT", body: JSON.stringify(data) }),
  deleteAccount: () => apiFetch("/api/users/me", { method: "DELETE" }),
  getNotifications: () => apiFetch("/api/users/notifications"),
  markNotificationRead: (id: string) => apiFetch(`/api/users/notifications/${id}/read`, { method: "PUT" }),
  markAllNotificationsRead: () => apiFetch("/api/users/notifications/read-all", { method: "PUT" }),
  deleteNotification: (id: string) => apiFetch(`/api/users/notifications/${id}`, { method: "DELETE" }),
  getAddresses: () => apiFetch("/api/users/addresses"),
  addAddress: (data: any) => apiFetch("/api/users/addresses", { method: "POST", body: JSON.stringify(data) }),
  updateAddress: (id: string, data: any) => apiFetch(`/api/users/addresses/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteAddress: (id: string) => apiFetch(`/api/users/addresses/${id}`, { method: "DELETE" }),
  updateUserStatus: (id: string, status: string) =>
    apiFetch(`/api/users/${id}/status`, {
      method: "PUT",
      body: JSON.stringify({ status, isActive: status !== "suspended" && status !== "blocked" }),
    }),
};

// 12. LOYALTY & REWARDS
export const loyaltyAPI = {
  getSettings: () => apiFetch("/api/loyalty/settings"),
  saveSettings: (data: any) => apiFetch("/api/loyalty/settings", { method: "PUT", body: JSON.stringify(data) }),
  getVipLevels: () => apiFetch("/api/loyalty/vip-levels"),
  saveVipLevels: (levels: any[]) => apiFetch("/api/loyalty/vip-levels", { method: "PUT", body: JSON.stringify({ levels }) }),
  getAccount: () => apiFetch("/api/loyalty/account"),
  getPointsHistory: (userId?: string) =>
    apiFetch(`/api/loyalty/points-history${userId ? `?userId=${encodeURIComponent(userId)}` : ""}`),
  getRewardsHistory: (userId?: string) =>
    apiFetch(`/api/loyalty/rewards-history${userId ? `?userId=${encodeURIComponent(userId)}` : ""}`),
  getReferrals: () => apiFetch("/api/loyalty/referrals"),
  applyReferral: (code: string) => apiFetch("/api/loyalty/apply-referral", { method: "POST", body: JSON.stringify({ code }) }),
  redeem: (data: { points: number; rewardType?: string; description?: string }) =>
    apiFetch("/api/loyalty/redeem", { method: "POST", body: JSON.stringify(data) }),
  scratch: () => apiFetch("/api/loyalty/scratch", { method: "POST" }),
  luckyDraw: () => apiFetch("/api/loyalty/lucky-draw", { method: "POST" }),
  getCustomers: () => apiFetch("/api/loyalty/customers"),
  adjustPoints: (data: { userId: string; points: number; description?: string }) =>
    apiFetch("/api/loyalty/adjust", { method: "POST", body: JSON.stringify(data) }),
  getReport: () => apiFetch("/api/loyalty/report"),
};

// 13. INTERACTIONS (COMPARE & RECENTLY VIEWED)
export const interactionAPI = {
  getSettings: () => apiFetch("/api/interactions/settings"),
  saveSettings: (data: any) => apiFetch("/api/interactions/settings", { method: "PUT", body: JSON.stringify(data) }),
  getCompare: () => apiFetch("/api/interactions/compare"),
  addCompare: (productId: string) =>
    apiFetch("/api/interactions/compare", { method: "POST", body: JSON.stringify({ productId }) }),
  syncCompare: (productIds: string[]) =>
    apiFetch("/api/interactions/compare/sync", { method: "POST", body: JSON.stringify({ productIds }) }),
  removeCompare: (productId: string) => apiFetch(`/api/interactions/compare/${productId}`, { method: "DELETE" }),
  clearCompare: () => apiFetch("/api/interactions/compare", { method: "DELETE" }),
  getRecentlyViewed: () => apiFetch("/api/interactions/recently-viewed"),
  addRecentlyViewed: (productId: string) =>
    apiFetch("/api/interactions/recently-viewed", { method: "POST", body: JSON.stringify({ productId }) }),
  syncRecentlyViewed: (items: Array<{ productId: string; viewedAt?: string }>) =>
    apiFetch("/api/interactions/recently-viewed/sync", { method: "POST", body: JSON.stringify({ items }) }),
  clearRecentlyViewed: () => apiFetch("/api/interactions/recently-viewed", { method: "DELETE" }),
  trackAnalytics: (type: "wishlist" | "compare" | "view", productId: string) =>
    apiFetch("/api/interactions/analytics", { method: "POST", body: JSON.stringify({ type, productId }) }),
};

// 14. SEARCH ENGINE & SYNONYMS
export const searchAPI = {
  getSettings: () => apiFetch("/api/search/settings"),
  saveSettings: (data: any) => apiFetch("/api/search/settings", { method: "PUT", body: JSON.stringify(data) }),
  getTrending: () => apiFetch("/api/search/trending"),
  saveTrending: (data: any) => apiFetch("/api/search/trending", { method: "POST", body: JSON.stringify(data) }),
  deleteTrending: (id: string) => apiFetch(`/api/search/trending/${id}`, { method: "DELETE" }),
  getPopular: () => apiFetch("/api/search/popular"),
  getSynonyms: () => apiFetch("/api/search/synonyms"),
  saveSynonym: (data: any) => apiFetch("/api/search/synonyms", { method: "POST", body: JSON.stringify(data) }),
  deleteSynonym: (id: string) => apiFetch(`/api/search/synonyms/${id}`, { method: "DELETE" }),
  getHistory: () => apiFetch("/api/search/history"),
  addHistory: (keyword: string) => apiFetch("/api/search/history", { method: "POST", body: JSON.stringify({ keyword }) }),
  clearHistory: () => apiFetch("/api/search/history", { method: "DELETE" }),
  trackAnalytics: (keyword: string, resultsCount = 0) =>
    apiFetch("/api/search/analytics", { method: "POST", body: JSON.stringify({ keyword, resultsCount }) }),
  getAnalytics: () => apiFetch("/api/search/analytics"),
  query: (q: string) => apiFetch(`/api/search/query?q=${encodeURIComponent(q)}`),
};

// 15. SEO ENGINE
export const seoAPI = {
  getGlobal: () => apiFetch("/api/seo/global"),
  saveGlobal: (data: any) => apiFetch("/api/seo/global", { method: "PUT", body: JSON.stringify(data) }),
  resolve: (path: string) => apiFetch(`/api/seo/resolve?path=${encodeURIComponent(path)}`),
  resolveByEntity: (params: { pageId?: string; productId?: string; categoryId?: string }) => {
    const qs = new URLSearchParams();
    if (params.pageId) qs.set("pageId", params.pageId);
    if (params.productId) qs.set("productId", params.productId);
    if (params.categoryId) qs.set("categoryId", params.categoryId);
    return apiFetch(`/api/seo/resolve?${qs.toString()}`);
  },
  getPages: () => apiFetch("/api/seo/pages"),
  savePage: (pageKey: string, data: any) =>
    apiFetch(`/api/seo/pages/${encodeURIComponent(pageKey)}`, { method: "PUT", body: JSON.stringify(data) }),
  deletePage: (pageKey: string) => apiFetch(`/api/seo/pages/${encodeURIComponent(pageKey)}`, { method: "DELETE" }),
  getProducts: () => apiFetch("/api/seo/products"),
  saveProduct: (productId: string, data: any) =>
    apiFetch(`/api/seo/products/${encodeURIComponent(productId)}`, { method: "PUT", body: JSON.stringify(data) }),
  getCategories: () => apiFetch("/api/seo/categories"),
  saveCategory: (categoryId: string, data: any) =>
    apiFetch(`/api/seo/categories/${encodeURIComponent(categoryId)}`, { method: "PUT", body: JSON.stringify(data) }),
  getRedirects: () => apiFetch("/api/seo/redirects"),
  createRedirect: (data: any) => apiFetch("/api/seo/redirects", { method: "POST", body: JSON.stringify(data) }),
  deleteRedirect: (id: string) => apiFetch(`/api/seo/redirects/${id}`, { method: "DELETE" }),
};

// 16. NOTIFICATIONS & WHATSAPP
export const notificationAPI = {
  getWhatsappSupport: () => apiFetch("/api/notifications/whatsapp-support"),
  trackWhatsappSupport: (data?: any) =>
    apiFetch("/api/notifications/whatsapp-support/track", { method: "POST", body: JSON.stringify(data || {}) }),
  saveWhatsappSupport: (data: any) =>
    apiFetch("/api/notifications/whatsapp-support", { method: "PUT", body: JSON.stringify(data) }),
  getSettings: () => apiFetch("/api/notifications/settings"),
  saveSettings: (data: any) => apiFetch("/api/notifications/settings", { method: "PUT", body: JSON.stringify(data) }),
  getTemplates: () => apiFetch("/api/notifications/templates"),
  createTemplate: (data: any) => apiFetch("/api/notifications/templates", { method: "POST", body: JSON.stringify(data) }),
  updateTemplate: (id: string, data: any) =>
    apiFetch(`/api/notifications/templates/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  duplicateTemplate: (id: string) => apiFetch(`/api/notifications/templates/${id}/duplicate`, { method: "POST" }),
  deleteTemplate: (id: string) => apiFetch(`/api/notifications/templates/${id}`, { method: "DELETE" }),
  getPushCampaigns: () => apiFetch("/api/notifications/push-campaigns"),
  createPushCampaign: (data: any) =>
    apiFetch("/api/notifications/push-campaigns", { method: "POST", body: JSON.stringify(data) }),
  updatePushCampaign: (id: string, data: any) =>
    apiFetch(`/api/notifications/push-campaigns/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  duplicatePushCampaign: (id: string) => apiFetch(`/api/notifications/push-campaigns/${id}/duplicate`, { method: "POST" }),
  sendPushCampaign: (id: string) => apiFetch(`/api/notifications/push-campaigns/${id}/send`, { method: "POST" }),
  deletePushCampaign: (id: string) => apiFetch(`/api/notifications/push-campaigns/${id}`, { method: "DELETE" }),
  getScheduled: () => apiFetch("/api/notifications/scheduled"),
  createScheduled: (data: any) => apiFetch("/api/notifications/scheduled", { method: "POST", body: JSON.stringify(data) }),
  updateScheduled: (id: string, data: any) =>
    apiFetch(`/api/notifications/scheduled/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteScheduled: (id: string) => apiFetch(`/api/notifications/scheduled/${id}`, { method: "DELETE" }),
  getHistory: () => apiFetch("/api/notifications/history"),
  getWhatsappConfig: () => apiFetch("/api/notifications/whatsapp-config"),
  saveWhatsappConfig: (data: any) =>
    apiFetch("/api/notifications/whatsapp-config", { method: "PUT", body: JSON.stringify(data) }),
  saveWhatsappTemplates: (templates: any[]) =>
    apiFetch("/api/notifications/whatsapp-templates", { method: "PUT", body: JSON.stringify({ templates }) }),
  sendWhatsapp: (data: any) => apiFetch("/api/notifications/whatsapp-send", { method: "POST", body: JSON.stringify(data) }),
};

// 17. BACKUP & RESTORE
export const backupAPI = {
  getSettings: () => apiFetch("/api/backups/settings"),
  saveSettings: (data: any) => apiFetch("/api/backups/settings", { method: "PUT", body: JSON.stringify(data) }),
  getLogs: () => apiFetch("/api/backups/logs"),
  getCollectionData: (name: string) => apiFetch(`/api/backups/collection/${encodeURIComponent(name)}`),
  list: () => apiFetch("/api/backups"),
  create: (data: { name?: string; type?: string; notes?: string }) =>
    apiFetch("/api/backups/create", { method: "POST", body: JSON.stringify(data) }),
  download: (id: string) => apiFetch(`/api/backups/${id}/download`),
  restore: (id: string, tables?: string[]) =>
    apiFetch(`/api/backups/${id}/restore`, { method: "POST", body: JSON.stringify({ tables }) }),
  importBackup: (data: { name?: string; data: Record<string, any[]> }) =>
    apiFetch("/api/backups/import", { method: "POST", body: JSON.stringify(data) }),
  delete: (id: string) => apiFetch(`/api/backups/${id}`, { method: "DELETE" }),
};

// 18. MARKETING (PROMOTIONS & AI STUDIO)
export const marketingAPI = {
  getPromotions: (all = false) => apiFetch(`/api/marketing/promotions${all ? "?all=true" : ""}`),
  createPromotion: (data: any) => apiFetch("/api/marketing/promotions", { method: "POST", body: JSON.stringify(data) }),
  updatePromotion: (id: string, data: any) =>
    apiFetch(`/api/marketing/promotions/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  duplicatePromotion: (id: string) => apiFetch(`/api/marketing/promotions/${id}/duplicate`, { method: "POST" }),
  deletePromotion: (id: string) => apiFetch(`/api/marketing/promotions/${id}`, { method: "DELETE" }),
  getAiCarousels: () => apiFetch("/api/marketing/ai-carousels"),
  createAiCarousel: (data: any) => apiFetch("/api/marketing/ai-carousels", { method: "POST", body: JSON.stringify(data) }),
  deleteAiCarousel: (id: string) => apiFetch(`/api/marketing/ai-carousels/${id}`, { method: "DELETE" }),
  getAiVideos: () => apiFetch("/api/marketing/ai-videos"),
  createAiVideo: (data: any) => apiFetch("/api/marketing/ai-videos", { method: "POST", body: JSON.stringify(data) }),
  deleteAiVideo: (id: string) => apiFetch(`/api/marketing/ai-videos/${id}`, { method: "DELETE" }),
};

// 19. REPORTS & DIAGNOSTICS
export const reportAPI = {
  getOverview: () => apiFetch("/api/reports/overview"),
  getDiagnostics: () => apiFetch("/api/reports/diagnostics"),
};

// 20. ADMIN CORE
export const adminAPI = {
  getStats: () => apiFetch("/api/admin/dashboard/stats"),
  getProducts: () => apiFetch("/api/admin/products"),
  createProduct: (data: any) => apiFetch("/api/admin/products", { method: "POST", body: JSON.stringify(data) }),
  updateProduct: (id: string, data: any) => apiFetch(`/api/admin/products/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteProduct: (id: string) => apiFetch(`/api/admin/products/${id}`, { method: "DELETE" }),
  getCategories: () => apiFetch("/api/admin/categories"),
  createCategory: (data: any) => apiFetch("/api/admin/categories", { method: "POST", body: JSON.stringify(data) }),
  updateCategory: (id: string, data: any) => apiFetch(`/api/admin/categories/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteCategory: (id: string) => apiFetch(`/api/admin/categories/${id}`, { method: "DELETE" }),
  getOrders: () => apiFetch("/api/admin/orders"),
  updateOrderStatus: (id: string, status: string, extra?: { tracking?: any; internalNotes?: string }) =>
    apiFetch(`/api/admin/orders/${id}/status`, { method: "PUT", body: JSON.stringify({ status, ...extra }) }),
  getCustomers: () => apiFetch("/api/admin/customers"),
  getCoupons: () => apiFetch("/api/admin/coupons"),
  createCoupon: (data: any) => apiFetch("/api/admin/coupons", { method: "POST", body: JSON.stringify(data) }),
  updateCoupon: (id: string, data: any) => apiFetch(`/api/admin/coupons/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteCoupon: (id: string) => apiFetch(`/api/admin/coupons/${id}`, { method: "DELETE" }),
  getGiftCards: () => apiFetch("/api/admin/gift-cards"),
  createGiftCard: (data: any) => apiFetch("/api/admin/gift-cards", { method: "POST", body: JSON.stringify(data) }),
  updateGiftCard: (id: string, data: any) => apiFetch(`/api/admin/gift-cards/${id}`, { method: "PUT", body: JSON.stringify(data) }),
  deleteGiftCard: (id: string) => apiFetch(`/api/admin/gift-cards/${id}`, { method: "DELETE" }),
  getReviews: () => apiFetch("/api/admin/reviews"),
  updateReviewStatus: (id: string, isApproved: boolean) =>
    apiFetch(`/api/admin/reviews/${id}`, { method: "PUT", body: JSON.stringify({ isApproved }) }),
  deleteReview: (id: string) => apiFetch(`/api/admin/reviews/${id}`, { method: "DELETE" }),
  getReturns: () => apiFetch("/api/admin/returns"),
  updateReturn: (id: string, status: string, adminNotes?: string) =>
    apiFetch(`/api/admin/returns/${id}`, { method: "PUT", body: JSON.stringify({ status, adminNotes }) }),
  getExchanges: () => apiFetch("/api/admin/exchanges"),
  updateExchange: (id: string, status: string, adminNotes?: string) =>
    apiFetch(`/api/admin/exchanges/${id}`, { method: "PUT", body: JSON.stringify({ status, adminNotes }) }),
  getTickets: () => apiFetch("/api/admin/tickets"),
  replyTicket: (id: string, message: string) =>
    apiFetch(`/api/admin/tickets/${id}/reply`, { method: "POST", body: JSON.stringify({ message }) }),
  updateTicketStatus: (id: string, status: string) =>
    apiFetch(`/api/admin/tickets/${id}/status`, { method: "PUT", body: JSON.stringify({ status }) }),
  getActivity: () => apiFetch("/api/admin/activity"),
  logActivity: (data: any) => apiFetch("/api/admin/activity", { method: "POST", body: JSON.stringify(data) }),
  getSettings: () => apiFetch("/api/admin/settings"),
  updateSettings: (data: any) => apiFetch("/api/admin/settings", { method: "PUT", body: JSON.stringify(data) }),
};
