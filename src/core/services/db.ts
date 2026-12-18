import { productAPI, orderAPI, couponAPI, reviewAPI, cmsAPI, inventoryAPI, adminAPI } from "./apiClient";
import { SareeProduct, Offer, HomepageBanner, StoreAnnouncement, Order, OrderStatus, InventoryItem, InventoryHistory, ActivityLog, ProductReview } from "../../types";
import { fetchWithCache, invalidateCache, TTL_HOMEPAGE, TTL_CATEGORIES, TTL_SETTINGS } from "./cache";

export function sanitizeData<T>(data: T): T {
  if (data === null || data === undefined) return null as any;
  if (Array.isArray(data)) {
    return data.map(item => sanitizeData(item)) as any;
  }
  if (typeof data === "object" && !(data instanceof Date)) {
    const sanitized: any = {};
    for (const [key, value] of Object.entries(data)) {
      if (value !== undefined) {
        sanitized[key] = sanitizeData(value);
      }
    }
    return sanitized;
  }
  return data;
}

export enum OperationType { CREATE = "create", UPDATE = "update", DELETE = "delete", LIST = "list", GET = "get", WRITE = "write" }

export function handleDBError(error: unknown, operationType: OperationType, path: string | null): never {
  const errorMsg = error instanceof Error ? error.message : String(error);
  console.error(`Database Error (${operationType} at ${path}):`, errorMsg);
  throw new Error(`Database Error (${operationType} at ${path}): ${errorMsg}`);
}

export async function getProductsFromDB(limitCount = 20): Promise<{ products: SareeProduct[] }> {
  try {
    const res = await productAPI.list({ limit: limitCount });
    const products = Array.isArray(res) ? res : res.products || [];
    return { products };
  } catch (err) {
    console.warn("getProductsFromDB error:", err);
    return { products: [] };
  }
}

export async function saveProductToDB(product: SareeProduct): Promise<void> {
  invalidateCache("products");
  try {
    await adminAPI.createProduct(product);
  } catch (err) {
    handleDBError(err, OperationType.WRITE, "products");
  }
}

export async function updateOrderInDB(orderId: string, updates: Partial<Order>): Promise<void> {
  try {
    await adminAPI.updateOrderStatus(orderId, updates.status || "Pending", {
      tracking: updates.tracking,
      internalNotes: updates.internalNotes,
    });
  } catch (err) {
    handleDBError(err, OperationType.UPDATE, "orders/" + orderId);
  }
}

export async function saveBannerToDB(banner: HomepageBanner): Promise<void> {
  invalidateCache("homepage_banners");
  try {
    if (banner.id && !banner.id.startsWith("new-")) {
      await cmsAPI.updateBanner(banner.id, banner).catch(async () => {
        await cmsAPI.createBanner(banner);
      });
    } else {
      await cmsAPI.createBanner(banner);
    }
  } catch (err) {
    handleDBError(err, OperationType.WRITE, "homepage_banners/" + banner.id);
  }
}

export async function deleteBannerFromDB(id: string): Promise<void> {
  invalidateCache("homepage_banners");
  try {
    await cmsAPI.deleteBanner(id);
  } catch (err) {
    handleDBError(err, OperationType.DELETE, "homepage_banners/" + id);
  }
}

export async function getBannersFromDB(): Promise<HomepageBanner[]> {
  return fetchWithCache("homepage_banners", async () => {
    const res = await cmsAPI.getBanners().catch(() => []);
    return Array.isArray(res) ? res : [];
  }, [], TTL_HOMEPAGE);
}

export async function updateProductInDB(id: string, updates: Partial<SareeProduct>): Promise<void> {
  invalidateCache("products");
  try {
    await adminAPI.updateProduct(id, updates);
  } catch (err) {
    handleDBError(err, OperationType.UPDATE, "products/" + id);
  }
}

export async function deleteProductFromDB(id: string): Promise<void> {
  invalidateCache("products");
  try {
    await adminAPI.deleteProduct(id);
  } catch (err) {
    handleDBError(err, OperationType.DELETE, "products/" + id);
  }
}

export async function getOffersFromDB(): Promise<Offer[]> {
  return fetchWithCache("coupons", async () => {
    const res = await couponAPI.list().catch(() => []);
    return Array.isArray(res) ? res : [];
  }, [], TTL_SETTINGS);
}

export async function saveOfferToDB(offer: Offer): Promise<void> {
  invalidateCache("coupons");
  try {
    await adminAPI.createCoupon(offer);
  } catch (err) {
    handleDBError(err, OperationType.WRITE, "coupons");
  }
}

export async function deleteOfferFromDB(id: string): Promise<void> {
  invalidateCache("coupons");
  try {
    await adminAPI.deleteCoupon(id);
  } catch (err) {
    handleDBError(err, OperationType.DELETE, "coupons/" + id);
  }
}

export async function getAnnouncementFromDB(): Promise<StoreAnnouncement> {
  return fetchWithCache("announcements_main", async () => {
    const cfg = await cmsAPI.getConfig("store_settings").catch(() => null);
    if (cfg && cfg.announcement) {
      return cfg.announcement;
    }
    return { id: "main_announcement", text: "Welcome to Woven Banaras", isActive: true };
  }, { id: "main_announcement", text: "Welcome to Woven Banaras", isActive: true }, TTL_HOMEPAGE);
}

export async function saveAnnouncementToDB(announcement: StoreAnnouncement): Promise<void> {
  invalidateCache("announcements_main");
  try {
    await cmsAPI.saveConfig("store_settings", { announcement }, true);
  } catch (err) {
    handleDBError(err, OperationType.WRITE, "announcements/main_announcement");
  }
}

const PRISMA_STATUS_MAP: Record<string, OrderStatus> = {
  PENDING: OrderStatus.PENDING,
  CONFIRMED: OrderStatus.CONFIRMED,
  PROCESSING: OrderStatus.PROCESSING,
  PACKED: OrderStatus.PACKED,
  SHIPPED: OrderStatus.SHIPPED,
  OUT_FOR_DELIVERY: OrderStatus.OUT_FOR_DELIVERY,
  DELIVERED: OrderStatus.DELIVERED,
  CANCELLED: OrderStatus.CANCELLED,
  RETURN_REQUESTED: OrderStatus.RETURN_REQUESTED,
  RETURNED: OrderStatus.RETURNED,
  REFUNDED: OrderStatus.REFUNDED,
  EXCHANGED: OrderStatus.EXCHANGED,
};

export function normalizeOrderFromApi(raw: any): Order {
  if (!raw) throw new Error("Cannot normalize empty order");

  const primaryPayment = Array.isArray(raw.payments) ? raw.payments[0] : raw.payment;
  const rawGateway = String(primaryPayment?.gateway || raw.paymentMethod || "COD").toLowerCase();
  const normalizedGateway = (["cod", "razorpay", "stripe", "paypal", "card", "netbanking", "upi"].includes(rawGateway)
    ? rawGateway
    : "cod") as any;

  const rawPaymentStatus = String(raw.paymentStatus || primaryPayment?.status || "PENDING").toUpperCase();
  let mappedPaymentStatus: Order["paymentStatus"] = "Pending";
  if (rawPaymentStatus === "PAID") mappedPaymentStatus = "Paid";
  else if (rawPaymentStatus === "REFUNDED" || rawPaymentStatus === "PARTIALLY_REFUNDED") mappedPaymentStatus = "Refunded";
  else if (rawPaymentStatus === "FAILED" || rawPaymentStatus === "CANCELLED") mappedPaymentStatus = "Failed";
  else if (normalizedGateway === "cod") mappedPaymentStatus = "COD Pending";

  const rawStatus = String(raw.status || "PENDING").toUpperCase();
  const mappedStatus: OrderStatus =
    PRISMA_STATUS_MAP[rawStatus] ||
    (Object.values(OrderStatus).includes(raw.status) ? raw.status : OrderStatus.PENDING);

  const addr = raw.shippingAddress || {};
  const customerName =
    raw.customerName ||
    addr.fullName ||
    addr.name ||
    (raw.user ? `${raw.user.firstName || ""} ${raw.user.lastName || ""}`.trim() : "") ||
    "Patron";
  const customerEmail = raw.customerEmail || raw.user?.email || "";
  const customerPhone = raw.customerPhone || addr.phone || addr.mobile || raw.user?.phone || "";

  const mappedItems = (Array.isArray(raw.items) ? raw.items : []).map((item: any) => {
    const firstProdImg = item.product?.images?.[0];
    const imgUrl = typeof firstProdImg === "string" ? firstProdImg : firstProdImg?.url || item.productImage || "";
    return {
      productId: item.productId,
      productName: item.productName || item.product?.name || "Saree",
      productImage: imgUrl,
      sku: item.sku || "",
      price: Number(item.price || 0),
      selectedColor: item.variantName || item.selectedColor || "Standard",
      quantity: Number(item.quantity || 1),
      variantId: item.variantId,
    };
  });

  const mappedShippingAddress: any = {
    name: addr.fullName || addr.name || customerName,
    mobile: addr.phone || addr.mobile || customerPhone,
    street: [addr.addressLine1, addr.addressLine2].filter(Boolean).join(", ") || addr.street || "",
    city: addr.city || "",
    state: addr.state || "",
    zipCode: addr.postalCode || addr.zipCode || "",
    country: addr.country || "India",
  };

  return {
    id: raw.id,
    userId: raw.userId,
    customerName,
    customerEmail,
    customerPhone,
    items: mappedItems,
    subtotal: Number(raw.subTotal ?? raw.subtotal ?? 0),
    shippingFee: Number(raw.shippingCost ?? raw.shippingFee ?? 0),
    discount: Number(raw.discountTotal ?? raw.discount ?? 0),
    tax: Number(raw.taxTotal ?? raw.tax ?? 0),
    discountCode: raw.discountCode || undefined,
    total: Number(raw.grandTotal ?? raw.total ?? 0),
    status: mappedStatus,
    paymentStatus: mappedPaymentStatus,
    fulfillmentStatus: raw.fulfillmentStatus || mappedStatus,
    paymentMethod: normalizedGateway,
    shippingMethod: raw.shippingMethod || "Standard Delivery",
    invoiceNumber: raw.orderNumber || raw.invoiceNumber || raw.id,
    shippingAddress: mappedShippingAddress,
    billingAddress: mappedShippingAddress,
    createdAt: raw.createdAt || new Date().toISOString(),
    updatedAt: raw.updatedAt || raw.createdAt || new Date().toISOString(),
    estimatedDelivery: raw.estimatedDelivery || "5-7 business days",
    tracking: raw.shipments?.[0]
      ? {
          courier: raw.shipments[0].courier || "Express Courier",
          trackingNumber: raw.shipments[0].trackingNumber || "",
          trackingUrl: raw.shipments[0].trackingUrl || "",
          estimatedDeliveryDate: raw.shipments[0].estimatedDelivery || undefined,
        }
      : raw.tracking,
    timeline: raw.timeline || [
      {
        status: mappedStatus,
        description: `Order ${raw.orderNumber || raw.id} logged in MySQL database.`,
        timestamp: raw.createdAt || new Date().toISOString(),
      },
    ],
    internalNotes: raw.notes || raw.internalNotes || undefined,
    returnDetails: raw.returnDetails,
  };
}

export async function completeOrderBatch(
  order: Order,
  _inventoryUpdates: { productId: string; change: number; reason: string; note: string }[]
): Promise<Order> {
  try {
    const gatewayUpper = String(order.paymentMethod || "COD").toUpperCase();
    const mappedGateway =
      gatewayUpper === "STRIPE" || gatewayUpper === "RAZORPAY" || gatewayUpper === "PAYPAL"
        ? gatewayUpper
        : "COD";

    const result = await orderAPI.create({
      shippingAddress: {
        fullName: (order.shippingAddress as any)?.name || order.customerName || "Customer",
        phone: (order.shippingAddress as any)?.mobile || order.customerPhone || "0000000000",
        addressLine1: order.shippingAddress?.street || "Address",
        city: order.shippingAddress?.city || "City",
        state: order.shippingAddress?.state || "State",
        postalCode: order.shippingAddress?.zipCode || "000000",
        country: order.shippingAddress?.country || "India",
      },
      items: order.items.map((i) => ({
        productId: i.productId,
        variantId: i.variantId,
        sku: i.sku,
        selectedColor: i.selectedColor,
        quantity: i.quantity,
      })),
      couponCode: order.discountCode || undefined,
      giftCardId: order.giftCardId || undefined,
      giftCardCode: order.giftCardCode || undefined,
      shippingMethodName: order.shippingMethod || undefined,
      paymentGateway: mappedGateway,
    });
    return normalizeOrderFromApi(result?.order || result);
  } catch (err) {
    handleDBError(err, OperationType.WRITE, "orders/" + order.id);
  }
}

export async function getOrdersFromDB(): Promise<Order[]> {
  try {
    const res = await adminAPI.getOrders();
    const list = Array.isArray(res) ? res : [];
    return list.map(normalizeOrderFromApi);
  } catch (err) {
    handleDBError(err, OperationType.LIST, "orders");
  }
}

export async function updateOrderStatusInDB(orderId: string, status: Order["status"]): Promise<void> {
  try {
    await adminAPI.updateOrderStatus(orderId, status);
  } catch (err) {
    handleDBError(err, OperationType.UPDATE, "orders/" + orderId);
  }
}

export async function getCustomerOrders(userId: string): Promise<Order[]> {
  try {
    const res = await orderAPI.getUserOrders();
    const list = Array.isArray(res) ? res : [];
    return list.map(normalizeOrderFromApi);
  } catch (err) {
    handleDBError(err, OperationType.LIST, "orders/" + userId);
  }
}

export async function getInventoryFromDB(): Promise<InventoryItem[]> {
  try {
    const res = await inventoryAPI.list().catch(() => []);
    if (!Array.isArray(res)) return [];
    return res.map((inv: any) => {
      const prod = inv.variant?.product;
      const qty = Number(inv.quantity ?? inv.currentStock ?? 0);
      const reserved = Number(inv.reservedStock ?? 0);
      const avail = Math.max(0, qty - reserved);
      const lowLimit = Number(inv.lowStockAlert ?? inv.lowStockLimit ?? 5);
      const computedStatus =
        avail <= 0 ? "OUT_OF_STOCK" : avail <= lowLimit ? "LOW_STOCK" : "IN_STOCK";
      const firstImg = prod?.images?.[0];
      return {
        id: inv.id,
        productId: prod?.id || inv.productId || inv.variantId,
        variantId: inv.variantId,
        sku: inv.variant?.sku || prod?.sku || "",
        currentStock: qty,
        reservedStock: reserved,
        availableStock: avail,
        lowStockLimit: lowLimit,
        warehouseLocation: inv.warehouseLocation || "Varanasi Atelier",
        status: inv.status || (computedStatus as any),
        lastUpdated: inv.updatedAt || new Date().toISOString(),
        updatedBy: "Admin",
        productName: prod?.name || inv.productName || "Saree",
        productImage: typeof firstImg === "string" ? firstImg : firstImg?.url || "",
        category: prod?.category?.name || inv.category || "General",
      } as InventoryItem;
    });
  } catch (err) {
    handleDBError(err, OperationType.LIST, "inventory");
    return [];
  }
}

export async function createInventoryItem(item: InventoryItem): Promise<void> {
  try {
    await inventoryAPI.update(item.productId, {
      quantity: item.currentStock || 0,
      action: "STOCK_IN",
      lowStockAlert: item.lowStockLimit || 5,
      warehouseLocation: item.warehouseLocation,
    });
  } catch (err) {
    handleDBError(err, OperationType.WRITE, "inventory");
  }
}

export async function updateInventoryStock(productId: string, quantityChange: number, action: string, _updatedBy: string, note?: string): Promise<void> {
  try {
    await inventoryAPI.update(productId, {
      quantity: quantityChange,
      action,
      notes: note,
    });
  } catch (err) {
    handleDBError(err, OperationType.WRITE, `inventory/${productId}`);
  }
}

export async function logActivity(log: Omit<ActivityLog, "id" | "timestamp">): Promise<void> {
  try {
    await adminAPI.logActivity(log).catch(() => {});
  } catch (err) {
    console.error("Failed to log activity:", err);
  }
}

export async function getInventoryHistoryFromDB(productId?: string): Promise<InventoryHistory[]> {
  try {
    const res = await inventoryAPI.getHistory(productId ? { variantId: productId } : undefined).catch(() => []);
    if (!Array.isArray(res)) return [];
    return res.map((h: any) => ({
      id: h.id,
      productId: h.inventory?.variant?.productId || h.inventory?.variantId || h.productId || "",
      action: h.action || "ADJUSTMENT",
      quantity: Number(h.changeQty ?? h.quantity ?? 0),
      previousStock: Number(h.previousStock ?? 0),
      newStock: Number(h.newStock ?? h.inventory?.quantity ?? 0),
      updatedBy: h.updatedBy || "Admin",
      note: h.notes || h.note || "",
      timestamp: h.createdAt || h.timestamp || new Date().toISOString(),
    })) as InventoryHistory[];
  } catch (err) {
    handleDBError(err, OperationType.LIST, "inventory_history");
    return [];
  }
}

export async function saveReviewToDB(review: ProductReview): Promise<void> {
  try {
    await reviewAPI.create({
      productId: review.productId,
      rating: review.rating,
      title: review.title,
      comment: review.comment,
      images: review.images,
    });
  } catch (err) {
    handleDBError(err, OperationType.WRITE, `products/${review.productId}/reviews`);
  }
}

export async function getReviewsFromDB(productId: string): Promise<ProductReview[]> {
  try {
    const res = await reviewAPI.getByProduct(productId).catch(() => []);
    return Array.isArray(res) ? res : [];
  } catch (err) {
    handleDBError(err, OperationType.LIST, `products/${productId}/reviews`);
    return [];
  }
}

export async function getCategoriesFromDB(): Promise<any[]> {
  return fetchWithCache("product_categories", async () => {
    const res = await productAPI.getCategories().catch(() => []);
    return Array.isArray(res) ? res : [];
  }, [], TTL_CATEGORIES);
}

export async function approveReviewInDB(productId: string, reviewId: string): Promise<void> {
  try {
    await adminAPI.updateReviewStatus(reviewId, true);
  } catch (err) {
    handleDBError(err, OperationType.UPDATE, `products/${productId}/reviews/${reviewId}`);
  }
}
