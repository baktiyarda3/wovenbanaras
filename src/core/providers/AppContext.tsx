/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect } from "react";
import {
  SareeProduct,
  ProductCategory,
  UserProfile,
  CartItem,
  Order,
  OrderStatus,
  AppNotification,
  Offer,
  HomepageBanner,
  CMSBanner,
  StoreAnnouncement,
  AppRoute,
  CMSHomepage,
  CMSNavigation,
  CMSFooter,
  CMSBranding,
  CMSPolicies,
  CMSSeo,
  CMSSettings,
  CMSSearch,
  CMSCheckoutConfig,
  ProductSpecTemplate,
  DrapeSpecTemplate,
  InventoryItem,
  InventoryHistory,
  InventoryStatus,
  InventoryDashboardStats,
  Address,
  StoreSettingsGeneral,
  StoreSettingsBranding,
  StoreSettingsLocalization,
  StoreSettingsStatus,
  StoreSettingsSocial,
  StoreSettingsEmail,
  LoyaltySettings,
  StoreSettingsNotifications,
  StoreSettingsSecurity,
  StoreSettingsHomepage,
  StoreSettingsNavigation,
  StoreSettingsFooter,
  StoreSettingsSEO,
  StoreSettingsAnalytics,
  StoreSettingsIntegrations,
  StoreSettingsTaxes,
  StoreSettingsMedia,
  DEFAULT_STORE_SETTINGS_GENERAL,
  DEFAULT_STORE_SETTINGS_BRANDING,
  DEFAULT_STORE_SETTINGS_LOCALIZATION,
  DEFAULT_STORE_SETTINGS_STATUS,
  DEFAULT_STORE_SETTINGS_SOCIAL,
  DEFAULT_STORE_SETTINGS_EMAIL,
  DEFAULT_STORE_SETTINGS_NOTIFICATIONS,
  DEFAULT_STORE_SETTINGS_SECURITY,
  DEFAULT_STORE_SETTINGS_HOMEPAGE,
  DEFAULT_STORE_SETTINGS_NAVIGATION,
  DEFAULT_STORE_SETTINGS_FOOTER,
  DEFAULT_STORE_SETTINGS_SEO,
  DEFAULT_STORE_SETTINGS_ANALYTICS,
  DEFAULT_STORE_SETTINGS_INTEGRATIONS,
  DEFAULT_STORE_SETTINGS_TAXES,
  DEFAULT_STORE_SETTINGS_MEDIA,
  PaymentGatewaySettings,
  PaymentCheckoutSettings,
  PaymentTransaction,
  PaymentSession,
  PaymentSessionStatus,
  PaymentRecord,
  PaymentLog,
  Refund,
  DEFAULT_PAYMENT_CHECKOUT_SETTINGS,
  DEFAULT_GATEWAYS,
  WishlistSettings,
  CompareSettings,
  RecentlyViewedSettings,
  Coupon,
  GiftCard,
  CustomerGiftCard,
  Promotion,
  NotificationTemplate,
  NotificationHistory,
  NotificationSettings,
  PushNotification,
  ScheduledCampaign,
  AutomationSettings,
  SplashSettings,
  StoreSettingsFeatures,
  DEFAULT_STORE_SETTINGS_FEATURES,
  AuthSettings,
  NavigationItem
} from "../../types";
import {
  getProductsFromDB,
  getOffersFromDB,
  getBannersFromDB,
  getAnnouncementFromDB,
  getOrdersFromDB,
  completeOrderBatch,
  updateOrderStatusInDB,
  updateOrderInDB,
  saveProductToDB,
  deleteProductFromDB,
  saveBannerToDB,
  deleteBannerFromDB,
  saveOfferToDB,
  saveAnnouncementToDB,
  getCustomerOrders,
  getInventoryFromDB,
  getInventoryHistoryFromDB,
  createInventoryItem,
  updateInventoryStock as updateInventoryStockDB,
  logActivity,
  getCategoriesFromDB,
  normalizeOrderFromApi,
  handleDBError,
  OperationType
} from "../services/db";
import {
  orderAPI,
  paymentAPI,
  adminAPI,
  cmsAPI,
  couponAPI,
  productAPI,
  wishlistAPI,
  interactionAPI,
  loyaltyAPI,
  marketingAPI,
  notificationAPI,
  cartAPI,
  userAPI
} from "../services/apiClient";
import { authService } from "../services/authService";
import { userService } from "../services/userService";
import { loyaltyService } from "../services/loyaltyService";
import { sessionManager } from "../services/sessionManager";
import { 
  cmsService, 
  DEFAULT_HOMEPAGE, 
  DEFAULT_NAVIGATION, 
  DEFAULT_FOOTER, 
  DEFAULT_BRANDING, 
  DEFAULT_POLICIES, 
  DEFAULT_SEO, 
  DEFAULT_SETTINGS,
  DEFAULT_CHECKOUT_CONFIG,
  DEFAULT_PRODUCT_SPEC_TEMPLATE
} from "../services/cmsService";
import {
  DEFAULT_DESKTOP_HEADER_NAVIGATION,
  DEFAULT_MOBILE_DRAWER_NAVIGATION,
  DEFAULT_MOBILE_BOTTOM_NAVIGATION
} from "../services/navigationDefaults";
import { paymentService } from "../services/paymentService";

// PATHNAME ROUTING MAPS
const getRouteFromPath = (path: string): AppRoute => {
  const normalized = path.replace(/\/$/, "");
  if (normalized === "" || normalized === "/") return "home";
  if (normalized === "/admin") return "admin-dashboard";
  if (normalized === "/admin/dashboard") return "admin-dashboard";
  if (normalized === "/admin/login") return "admin-login";
  if (normalized === "/admin/products") return "admin-products";
  if (normalized === "/admin/orders") return "admin-orders";
  if (normalized === "/admin/banners") return "admin-banners";
  if (normalized.startsWith("/admin/cms")) return "admin-cms";
  if (normalized === "/admin/customers") return "admin-customers";
  if (normalized === "/admin/inventory") return "admin-inventory";
  if (normalized === "/admin/analytics") return "admin-analytics";
  if (normalized === "/admin/offers") return "admin-offers";
  if (normalized === "/admin/coupons") return "admin-coupons";
  if (normalized === "/admin/gift-cards") return "admin-gift-cards";
  if (normalized === "/admin/promotions") return "admin-promotions";
  if (normalized === "/admin/marketing") return "admin-marketing";
  if (normalized === "/admin/settings") return "admin-settings";
  if (normalized === "/admin/delivery") return "admin-delivery";
  if (normalized === "/admin/notifications") return "admin-notifications";
  if (normalized === "/admin/backup-restore") return "admin-backup-restore";
  if (normalized === "/admin/support") return "admin-support";
  
  if (normalized === "/install") return "install";
  if (normalized === "/login") return "login";
  if (normalized === "/register") return "register";
  if (normalized === "/forgot-password") return "forgot-password";
  if (normalized === "/categories") return "categories";
  if (normalized === "/product-details") return "product-details";
  if (normalized === "/wishlist") return "wishlist";
  if (normalized === "/cart") return "cart";
  if (normalized === "/checkout") return "checkout";
  if (normalized === "/orders") return "orders";
  if (normalized === "/search") return "search";
  if (normalized === "/notifications") return "notifications";
  if (normalized === "/profile") return "profile";
  if (normalized === "/settings") return "settings";
  if (normalized === "/support") return "support";
  
  return "home";
};

const getPathFromRoute = (route: AppRoute): string => {
  switch (route) {
    case "home": return "/";
    case "admin-login": return "/admin/login";
    case "admin-dashboard": return "/admin/dashboard";
    case "admin-products": return "/admin/products";
    case "admin-orders": return "/admin/orders";
    case "admin-banners": return "/admin/banners";
    case "admin-cms": return "/admin/cms";
    case "admin-customers": return "/admin/customers";
    case "admin-inventory": return "/admin/inventory";
    case "admin-analytics": return "/admin/analytics";
    case "admin-offers": return "/admin/offers";
    case "admin-coupons": return "/admin/coupons";
    case "admin-gift-cards": return "/admin/gift-cards";
    case "admin-promotions": return "/admin/promotions";
    case "admin-marketing": return "/admin/marketing";
    case "admin-settings": return "/admin/settings";
    case "admin-delivery": return "/admin/delivery";
    case "admin-notifications": return "/admin/notifications";
    case "admin-backup-restore": return "/admin/backup-restore";
    case "admin-support": return "/admin/support";
    
    case "install": return "/install";
    case "login": return "/login";
    case "register": return "/register";
    case "forgot-password": return "/forgot-password";
    case "categories": return "/categories";
    case "product-details": return "/product-details";
    case "wishlist": return "/wishlist";
    case "cart": return "/cart";
    case "checkout": return "/checkout";
    case "orders": return "/orders";
    case "search": return "/search";
    case "notifications": return "/notifications";
    case "profile": return "/profile";
    case "settings": return "/settings";
    case "support": return "/support";
    default: return "/";
  }
};

interface AppContextProps {
  // Theme Management System
  activeThemeName: string;
  previewThemeName: string | null;
  customThemes: Theme[];
  currentThemeConfig: Theme;
  previewTheme: (themeName: string) => void;
  clearThemePreview: () => void;
  applyTheme: (themeName: string) => Promise<void>;
  saveCustomTheme: (theme: Theme) => Promise<void>;
  deleteCustomTheme: (themeId: string) => Promise<void>;

  currentRoute: AppRoute;
  navigateTo: (route: AppRoute, data?: any, pathOverride?: string) => void;
  selectedProduct: SareeProduct | null;
  products: SareeProduct[];
  offers: Offer[];
  announcement: StoreAnnouncement;
  orders: Order[];
  cart: CartItem[];
  saveForLater: CartItem[];
  wishlist: SareeProduct[];
  compareList: SareeProduct[];
  recentlyViewed: SareeProduct[];
  user: UserProfile | null;
  setUser: (user: UserProfile | null) => void;
  notifications: AppNotification[];
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  debouncedSearchQuery: string;
  loadMoreProducts: () => Promise<void>;
  hasMoreProducts: boolean;
  loadMoreOrders: () => Promise<void>;
  hasMoreOrders: boolean;
  selectedFilter: string; // fabric or weave
  setSelectedFilter: (filter: string) => void;
  addUserAddress: (address: Omit<Address, "id">) => Promise<void>;
  updateUserAddress: (addressId: string, address: Partial<Address>) => Promise<void>;
  deleteUserAddress: (addressId: string) => Promise<void>;
  setDefaultUserAddress: (addressId: string) => Promise<void>;
  
  categories: ProductCategory[];
  saveCategory: (category: ProductCategory) => Promise<void>;
  deleteCategory: (id: string) => Promise<void>;
  
  logout: () => void;
  updateProfileAddress: (address: UserProfile["address"]) => void;
  
  // Cart Actions
  addToCart: (product: SareeProduct, color: { name: string; hex: string }, qty?: number) => void;
  removeFromCart: (productId: string, colorName: string) => void;
  updateCartQty: (productId: string, colorName: string, qty: number) => void;
  clearCart: () => void;
  removeSelectedFromCart: (items: { productId: string; colorName: string }[]) => void;
  
  // Save For Later Actions
  moveToSaveForLater: (productId: string, colorName: string) => void;
  moveFromSaveForLaterToCart: (productId: string, colorName: string) => void;
  removeFromSaveForLater: (productId: string, colorName: string) => void;
  
  // Wishlist Actions
  toggleWishlist: (product: SareeProduct) => void;
  isInWishlist: (productId: string) => boolean;
  moveToCart: (product: SareeProduct, color?: { name: string; hex: string }) => void;
  buyNow: (product: SareeProduct, color?: { name: string; hex: string }) => void;
  clearWishlist: () => void;
  removeSelectedFromWishlist: (productIds: string[]) => void;
  toggleCompare: (product: SareeProduct) => void;
  isInCompare: (productId: string) => boolean;
  clearCompare: () => void;
  trackRecentlyViewed: (productId: string) => void;
  clearRecentlyViewed: () => void;
  interactionSettings: {
    wishlist: WishlistSettings;
    compare: CompareSettings;
    recentlyViewed: RecentlyViewedSettings;
  };
  
  // Payment Sessions & Records
  paymentSessions: PaymentSession[];
  payments: PaymentRecord[];
  createPaymentSession: (sessionData: Omit<PaymentSession, "createdAt" | "updatedAt">) => Promise<PaymentSession>;
  failPaymentSession: (sessionId: string, reason: string) => Promise<void>;
  abandonPaymentSession: (sessionId: string) => Promise<void>;
  initiateOnlineOrder: (...args: any[]) => Promise<any>;
  verifyAndProcessOnlinePayment: (
    orderId: string,
    gateway: string,
    transactionId: string,
    signatureToken: string,
    extra?: { razorpayOrderId?: string; paymentIntentId?: string; paypalOrderId?: string }
  ) => Promise<Order>;
  placeCODOrder: (...args: any[]) => Promise<Order>;
  
  // Orders Actions
  placeOrder: (...args: any[]) => Promise<Order>;
  verifyAndCompleteOnlinePayment: (pendingOrder: Order, transactionId: string, signatureToken?: string) => Promise<Order>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  updateOrder: (orderId: string, updates: Partial<Order>) => Promise<void>;
  cancelOrder: (orderId: string, reason?: string) => Promise<void>;
  requestReturn: (...args: any[]) => Promise<void>;
  
  // Banner Actions
  banners: HomepageBanner[];
  saveBanner: (banner: HomepageBanner) => Promise<void>;
  deleteBanner: (id: string) => Promise<void>;
  
  // Notification Actions
  addNotification: (title: string, message: string, type: AppNotification["type"], toastOnly?: boolean) => void;
  markNotificationAsRead: (id: string) => void;
  clearNotifications: () => void;
  
  // Dynamic Admin Actions
  saveProduct: (product: SareeProduct) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  saveOffer: (offer: Offer) => Promise<void>;
  saveAnnouncement: (announcement: StoreAnnouncement) => Promise<void>;
  refreshAllData: () => Promise<void>;

  // Marketing Actions
  coupons: Coupon[];
  giftCards: GiftCard[];
  promotions: Promotion[];
  saveCoupon: (coupon: Coupon) => Promise<void>;
  deleteCoupon: (id: string) => Promise<void>;
  duplicateCoupon: (id: string) => Promise<void>;
  saveGiftCard: (giftCard: GiftCard) => Promise<void>;
  deleteGiftCard: (id: string) => Promise<void>;
  savePromotion: (promotion: Promotion) => Promise<void>;
  deletePromotion: (id: string) => Promise<void>;
  duplicatePromotion: (id: string) => Promise<void>;
  
  // Gift Card Redemption
  customerGiftCards: CustomerGiftCard[];
  redeemGiftCard: (code: string) => Promise<void>;
  applyGiftCard: (giftCardId: string, amount: number) => void;
  selectedGiftCard: CustomerGiftCard | null;
  
  // Automation Actions
  notificationTemplates: NotificationTemplate[];
  pushNotifications: PushNotification[];
  scheduledCampaigns: ScheduledCampaign[];
  notificationHistory: NotificationHistory[];
  notificationSettings: NotificationSettings | null;
  savePushNotification: (notification: PushNotification) => Promise<void>;
  deletePushNotification: (id: string) => Promise<void>;
  duplicatePushNotification: (id: string) => Promise<void>;
  sendPushNotification: (id: string) => Promise<void>;
  saveNotificationTemplate: (template: NotificationTemplate) => Promise<void>;
  deleteNotificationTemplate: (id: string) => Promise<void>;
  duplicateNotificationTemplate: (id: string) => Promise<void>;
  saveScheduledCampaign: (campaign: ScheduledCampaign) => Promise<void>;
  deleteScheduledCampaign: (id: string) => Promise<void>;
  saveNotificationSettings: (settings: NotificationSettings) => Promise<void>;
  emailTemplates?: any;
  smsTemplates?: any;
  whatsappTemplates?: any;
  automationHistory?: any;
  automationSettings?: any;
  saveTemplate?: any;
  deleteTemplate?: any;
  duplicateTemplate?: any;
  saveAutomationSettings?: any;
  
  // Inventory Actions
  inventory: InventoryItem[];
  inventoryHistory: InventoryHistory[];
  updateInventoryStock: (productId: string, quantityChange: number, action: string, note?: string) => Promise<void>;
  bulkUpdateStock: (updates: { productId: string; quantityChange: number; action: string }[]) => Promise<void>;
  
  addToRecentlyViewed: (productId: string) => void;
  isLoading: boolean;
  globalError: string | null;

  // CMS States
  cmsHomepage: CMSHomepage;
  cmsNavigation: CMSNavigation;
  desktopHeaderNavigation: NavigationItem[];
  mobileDrawerNavigation: NavigationItem[];
  mobileBottomNavigation: NavigationItem[];
  cmsFooter: CMSFooter;
  cmsBranding: CMSBranding;
  cmsPolicies: CMSPolicies;
  cmsSeo: CMSSeo;
  cmsSettings: CMSSettings;
  splashSettings: SplashSettings;

  // CMS Actions
  updateCMSHomepage: (data: Partial<CMSHomepage>, options?: { silent?: boolean }) => Promise<void>;
  updateCMSNavigation: (data: Partial<CMSNavigation>, options?: { silent?: boolean }) => Promise<void>;
  updateDesktopHeaderNavigation: (items: NavigationItem[]) => Promise<void>;
  updateMobileDrawerNavigation: (items: NavigationItem[]) => Promise<void>;
  updateMobileBottomNavigation: (items: NavigationItem[]) => Promise<void>;
  updateCMSFooter: (data: Partial<CMSFooter>, options?: { silent?: boolean }) => Promise<void>;
  resetCMSFooter?: () => Promise<void>;
  updateCMSBranding: (data: Partial<CMSBranding>, options?: { silent?: boolean }) => Promise<void>;
  updateCMSPolicies: (data: Partial<CMSPolicies>, options?: { silent?: boolean }) => Promise<void>;
  updateCMSSeo: (data: Partial<CMSSeo>, options?: { silent?: boolean }) => Promise<void>;
  updateCMSSettings: (data: Partial<CMSSettings>, options?: { silent?: boolean }) => Promise<void>;
  updateSplashSettings: (data: Partial<SplashSettings>, options?: { silent?: boolean }) => Promise<void>;
  resetSplashSettings: () => Promise<void>;
  cmsSearch: CMSSearch;
  updateCMSSearch: (data: Partial<CMSSearch>, options?: { silent?: boolean }) => Promise<void>;
  cmsCheckoutConfig: CMSCheckoutConfig;
  updateCMSCheckoutConfig: (data: Partial<CMSCheckoutConfig>, options?: { silent?: boolean }) => Promise<void>;
  drapeSpecTemplate: DrapeSpecTemplate;
  updateDrapeSpecTemplate: (data: DrapeSpecTemplate) => Promise<void>;
  isSearchOverlayOpen: boolean;
  setIsSearchOverlayOpen: (open: boolean) => void;
  searchHistory: string[];
  clearSearchHistory: () => void;
  addToSearchHistory: (query: string) => void;
  isCompareModalOpen: boolean;
  setIsCompareModalOpen: (open: boolean) => void;
  // Store Settings States
  storeSettingsGeneral: StoreSettingsGeneral;
  storeSettingsFeatures: StoreSettingsFeatures;
  storeSettingsBranding: StoreSettingsBranding;
  storeSettingsLocalization: StoreSettingsLocalization;
  storeSettingsStatus: StoreSettingsStatus;
  storeSettingsSocial: StoreSettingsSocial;
  storeSettingsEmail: StoreSettingsEmail;
  storeSettingsNotifications: StoreSettingsNotifications;
  storeSettingsSecurity: StoreSettingsSecurity;
  storeSettingsHomepage: StoreSettingsHomepage;
  storeSettingsNavigation: StoreSettingsNavigation;
  storeSettingsFooter: StoreSettingsFooter;
  storeSettingsSEO: StoreSettingsSEO;
  storeSettingsAnalytics: StoreSettingsAnalytics;
  storeSettingsIntegrations: StoreSettingsIntegrations;
  storeSettingsTaxes: StoreSettingsTaxes;
  storeSettingsMedia: StoreSettingsMedia;
  isReviewsEnabled: boolean;
  authSettings: AuthSettings;

  // Store Settings Actions
  updateStoreSettingsSection: (section: string, data: any, options?: { silent?: boolean }) => Promise<void>;
  loadStoreSettings: () => Promise<any>;
  updateStoreSettingsGeneral: (data: Partial<StoreSettingsGeneral>, options?: { silent?: boolean }) => Promise<void>;
  updateStoreSettingsFeatures: (data: Partial<StoreSettingsFeatures>, options?: { silent?: boolean }) => Promise<void>;
  updateStoreSettingsBranding: (data: Partial<StoreSettingsBranding>, options?: { silent?: boolean }) => Promise<void>;
  updateStoreSettingsLocalization: (data: Partial<StoreSettingsLocalization>, options?: { silent?: boolean }) => Promise<void>;
  updateReviewsEnabled: (enabled: boolean) => Promise<void>;
  updateStoreSettingsStatus: (data: Partial<StoreSettingsStatus>, options?: { silent?: boolean }) => Promise<void>;
  updateStoreSettingsSocial: (data: Partial<StoreSettingsSocial>, options?: { silent?: boolean }) => Promise<void>;
  updateStoreSettingsEmail: (data: Partial<StoreSettingsEmail>, options?: { silent?: boolean }) => Promise<void>;
  updateStoreSettingsNotifications: (data: Partial<StoreSettingsNotifications>, options?: { silent?: boolean }) => Promise<void>;
  updateStoreSettingsSecurity: (data: Partial<StoreSettingsSecurity>, options?: { silent?: boolean }) => Promise<void>;
  updateStoreSettingsHomepage: (data: Partial<StoreSettingsHomepage>, options?: { silent?: boolean }) => Promise<void>;
  updateStoreSettingsNavigation: (data: Partial<StoreSettingsNavigation>, options?: { silent?: boolean }) => Promise<void>;
  updateStoreSettingsFooter: (data: Partial<StoreSettingsFooter>, options?: { silent?: boolean }) => Promise<void>;
  updateStoreSettingsSEO: (data: Partial<StoreSettingsSEO>, options?: { silent?: boolean }) => Promise<void>;
  updateStoreSettingsAnalytics: (data: Partial<StoreSettingsAnalytics>, options?: { silent?: boolean }) => Promise<void>;
  updateStoreSettingsIntegrations: (data: Partial<StoreSettingsIntegrations>, options?: { silent?: boolean }) => Promise<void>;
  updateStoreSettingsTaxes: (data: Partial<StoreSettingsTaxes>, options?: { silent?: boolean }) => Promise<void>;
  updateStoreSettingsMedia: (data: Partial<StoreSettingsMedia>, options?: { silent?: boolean }) => Promise<void>;
  updateAuthSettings: (data: Partial<AuthSettings>) => Promise<void>;

  // Payment Gateways & Checkout Settings
  paymentGateways: PaymentGatewaySettings[];
  paymentCheckoutSettings: PaymentCheckoutSettings;
  paymentLogs: PaymentLog[];
  refunds: Refund[];
  updatePaymentGateway: (gatewayId: string, data: Partial<PaymentGatewaySettings>) => Promise<void>;
  updatePaymentCheckoutSettings: (data: Partial<PaymentCheckoutSettings>) => Promise<void>;
  createPaymentTransaction: (tx: Omit<PaymentTransaction, "id" | "createdAt">) => Promise<PaymentTransaction>;
  createPaymentLog: (log: Omit<PaymentLog, "id">) => Promise<PaymentLog>;
  createRefund: (ref: Omit<Refund, "id" | "createdAt">) => Promise<Refund>;
  updateRefundStatus: (refundId: string, status: "pending" | "completed" | "failed") => Promise<void>;
  loyaltySettings: LoyaltySettings | null;
}

import { giftCardService } from "../services/giftCardService";
import { fetchWithCache, invalidateCache, TTL_HOMEPAGE, TTL_CATEGORIES, TTL_SETTINGS } from "../services/cache";
import { interactionService } from "../services/interactionService";
import { Theme, DEFAULT_THEMES, generateThemeStyles } from "../services/themeService";

const DEFAULT_SPLASH_SETTINGS: SplashSettings = {
  enabled: false,
  isDefault: true,
  logoUrl: "",
  backgroundColor: "#111111",
  loadingText: "Synchronizing Cloud Vault",
  loadingAnimation: "slide",
  imageUrl: "",
  updatedAt: new Date().toISOString()
};

const mapCategoryFromApi = (c: any): ProductCategory => ({
  id: c.id,
  name: c.name,
  slug: c.slug,
  description: c.description || "",
  imageUrl: c.imageUrl || c.image || "",
  displayOrder: Number(c.displayOrder ?? c.sortOrder ?? 0),
  enabled: c.enabled !== undefined ? Boolean(c.enabled) : Boolean(c.isActive ?? true),
  createdAt: c.createdAt || new Date().toISOString(),
});

const mapAddressFromApi = (a: any): Address => ({
  id: a.id,
  name: a.name || a.fullName || "",
  mobile: a.mobile || a.phone || "",
  pincode: a.pincode || a.postalCode || "",
  houseNumber: a.houseNumber || "",
  street: a.street || a.addressLine1 || "",
  landmark: a.landmark || a.addressLine2 || "",
  area: a.area || "",
  city: a.city || "",
  state: a.state || "",
  country: a.country || "India",
  type: ((a.type || a.tag || "Home") as "Home" | "Office" | "Other"),
  isDefault: Boolean(a.isDefault),
});

const mapCartItemFromApi = (item: any) => ({
  id: item.id,
  productId: item.productId,
  variantId: item.variantId,
  selectedColor:
    typeof item.selectedColor === "object" && item.selectedColor
      ? item.selectedColor
      : {
          name: item.selectedColor || item.variant?.name || "Standard",
          hex: item.selectedColorHex || "#000000",
        },
  quantity: Number(item.quantity || 1),
  addedAt: item.createdAt || new Date().toISOString(),
});

const AppContext = createContext<AppContextProps | undefined>(undefined);

import { backupService } from "../services/backupService";

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Theme Management States
  const [activeThemeName, setActiveThemeName] = useState<string>("Woven Banaras Default");
  const [previewThemeName, setPreviewThemeName] = useState<string | null>(null);
  const [customThemes, setCustomThemes] = useState<Theme[]>([]);

  // Derived current active/preview theme config
  const currentThemeConfig = (() => {
    const targetName = previewThemeName || activeThemeName;
    const foundDefault = DEFAULT_THEMES.find(t => t.name.toLowerCase() === targetName.toLowerCase());
    if (foundDefault) return foundDefault;
    const foundCustom = customThemes.find(t => t.name.toLowerCase() === targetName.toLowerCase());
    if (foundCustom) return foundCustom;
    return DEFAULT_THEMES[0];
  })();

  // Inject dynamic CSS styles to Head based on the active theme config
  useEffect(() => {
    let styleTag = document.getElementById("dynamic-theme-style") as HTMLStyleElement;
    if (!styleTag) {
      styleTag = document.createElement("style");
      styleTag.id = "dynamic-theme-style";
      document.head.appendChild(styleTag);
    }
    styleTag.textContent = generateThemeStyles(currentThemeConfig);
  }, [currentThemeConfig]);

  const previewTheme = (themeName: string) => {
    setPreviewThemeName(themeName);
  };

  const clearThemePreview = () => {
    setPreviewThemeName(null);
  };

  const applyTheme = async (themeName: string) => {
    try {
      await cmsAPI.saveConfig("app_config_theme", { activeTheme: themeName }, true);
      invalidateCache("app_config_theme");
      setActiveThemeName(themeName);
      setPreviewThemeName(null);
    } catch (err) {
      console.error("Failed to apply theme:", err);
    }
  };

  const saveCustomTheme = async (theme: Theme) => {
    try {
      const themeToSave = { ...theme, isCustom: true };
      const updatedThemes = [themeToSave, ...customThemes.filter(t => t.id !== theme.id)];
      await cmsAPI.saveConfig("custom_themes", updatedThemes, false);
      invalidateCache("custom_themes");
      setCustomThemes(updatedThemes);
    } catch (err) {
      console.error("Failed to save custom theme:", err);
    }
  };

  const deleteCustomTheme = async (themeId: string) => {
    try {
      const targetTheme = customThemes.find(t => t.id === themeId);
      const updatedThemes = customThemes.filter(t => t.id !== themeId);
      await cmsAPI.saveConfig("custom_themes", updatedThemes, false);
      invalidateCache("custom_themes");
      setCustomThemes(updatedThemes);
      if (targetTheme) {
        if (previewThemeName === targetTheme.name) {
          setPreviewThemeName(null);
        }
        if (activeThemeName === targetTheme.name) {
          await applyTheme(DEFAULT_THEMES[0].name);
        }
      }
    } catch (err) {
      console.error("Failed to delete custom theme:", err);
    }
  };

  const [currentRoute, setCurrentRoute] = useState<AppRoute>(() => {
    return getRouteFromPath(window.location.pathname);
  });
  const [selectedProduct, setSelectedProduct] = useState<SareeProduct | null>(null);
  const [products, setProducts] = useState<SareeProduct[]>([]);
  const [productsPage, setProductsPage] = useState<number>(1);
  const [hasMoreProducts, setHasMoreProducts] = useState(true);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [banners, setBanners] = useState<HomepageBanner[]>([]);
  const [announcement, setAnnouncement] = useState<StoreAnnouncement>({ id: "ann-global", text: "COMPLIMENTARY EXPRESS DISPATCH WORLDWIDE", isActive: true });
  const [orders, setOrders] = useState<Order[]>([]);
  const [interactionSettings, setInteractionSettings] = useState<{
    wishlist: WishlistSettings;
    compare: CompareSettings;
    recentlyViewed: RecentlyViewedSettings;
  }>({
    wishlist: { isEnabled: true, maxItems: 100 },
    compare: { isEnabled: true, maxItems: 4 },
    recentlyViewed: { isEnabled: true, maxItems: 20 }
  });
  const [hasMoreOrders, setHasMoreOrders] = useState(false);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [cartRaw, setCartRaw] = useState<{ id: string; productId: string; variantId?: string; selectedColor: { name: string; hex: string }; quantity: number; addedAt: string }[]>([]);
  const [localCart, setLocalCart] = useState<{ productId: string; selectedColor: { name: string; hex: string }; quantity: number; addedAt: string }[]>(() => {
    try {
      const saved = localStorage.getItem("wovenbanaras_cart");
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed.map((x: any) => ({
          productId: x.product?.id || x.productId,
          selectedColor: x.selectedColor,
          quantity: x.quantity,
          addedAt: x.addedAt || new Date().toISOString()
        }));
      }
      return [];
    } catch {
      return [];
    }
  });
  const [saveForLater, setSaveForLater] = useState<CartItem[]>([]);
  const [saveForLaterRaw, setSaveForLaterRaw] = useState<{ id: string; productId: string; selectedColor: { name: string; hex: string }; quantity: number; addedAt: string }[]>([]);
  const [localSaveForLater, setLocalSaveForLater] = useState<{ productId: string; selectedColor: { name: string; hex: string }; quantity: number; addedAt: string }[]>(() => {
    try {
      const saved = localStorage.getItem("wovenbanaras_saveForLater");
      if (saved) {
        const parsed = JSON.parse(saved);
        return parsed.map((x: any) => ({
          productId: x.product?.id || x.productId,
          selectedColor: x.selectedColor,
          quantity: x.quantity,
          addedAt: x.addedAt || new Date().toISOString()
        }));
      }
      return [];
    } catch {
      return [];
    }
  });
  const [wishlist, setWishlist] = useState<SareeProduct[]>([]);
  const [wishlistRaw, setWishlistRaw] = useState<{ id: string; productId: string; addedAt: string; selectedColor?: any }[]>([]);
  const [compareList, setCompareList] = useState<SareeProduct[]>([]);
  const [compareListRaw, setCompareListRaw] = useState<{ id?: string; productId: string; addedAt: string }[]>([]);
  const [recentlyViewed, setRecentlyViewed] = useState<SareeProduct[]>([]);
  const [recentlyViewedRaw, setRecentlyViewedRaw] = useState<{ id?: string; productId: string; viewedAt: string }[]>([]);
  const [categories, setCategories] = useState<ProductCategory[]>([]);
  const [user, setUser] = useState<UserProfile | null>(() => {
    return sessionManager.getSavedSession();
  });
  
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const lastNotificationRef = React.useRef<{ title: string; message: string; time: number }>({ title: "", message: "", time: 0 });
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedFilter, setSelectedFilter] = useState("All");
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [inventoryHistory, setInventoryHistory] = useState<InventoryHistory[]>([]);
  
  // Payment Sessions and Payments state
  const [paymentSessions, setPaymentSessions] = useState<PaymentSession[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);

  useEffect(() => {
    const unsubSessions = paymentService.subscribePaymentSessions((sessions) => {
      setPaymentSessions(sessions);
    });
    const unsubPayments = paymentService.subscribePayments((payList) => {
      setPayments(payList);
    });
    return () => {
      unsubSessions();
      unsubPayments();
    };
  }, []);
  
  // Marketing State
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [giftCards, setGiftCards] = useState<GiftCard[]>([]);
  const [customerGiftCards, setCustomerGiftCards] = useState<CustomerGiftCard[]>([]);
  const [selectedGiftCard, setSelectedGiftCard] = useState<CustomerGiftCard | null>(null);
  const [promotions, setPromotions] = useState<Promotion[]>([]);
  
  // Automation State
  const [notificationTemplates, setNotificationTemplates] = useState<NotificationTemplate[]>([]);
  const [pushNotifications, setPushNotifications] = useState<PushNotification[]>([]);
  const [scheduledCampaigns, setScheduledCampaigns] = useState<ScheduledCampaign[]>([]);
  const [notificationHistory, setNotificationHistory] = useState<NotificationHistory[]>([]);
  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings | null>(null);

  // Backward Compatibility (Derived States)
  const emailTemplates = notificationTemplates.filter(t => t.channel === "email");
  const smsTemplates = notificationTemplates.filter(t => t.channel === "sms");
  const whatsappTemplates = notificationTemplates.filter(t => t.channel === "whatsapp");
  const automationHistory = notificationHistory;
  const automationSettings = notificationSettings;

  const [isLoading, setIsLoading] = useState(true);
  const appStartTime = React.useRef(Date.now());
  const [globalError, setGlobalError] = useState<string | null>(null);
  const [debouncedSearch, setDebouncedSearch] = useState("");

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 400);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  // CMS State hooks
  const [cmsHomepage, setCmsHomepage] = useState<CMSHomepage>(DEFAULT_HOMEPAGE);
  
  const [splashSettings, _setSplashSettings] = useState<SplashSettings>(() => {
    try {
      const saved = typeof window !== "undefined" ? localStorage.getItem("cached_splash_settings") : null;
      return saved ? JSON.parse(saved) : DEFAULT_SPLASH_SETTINGS;
    } catch {
      return DEFAULT_SPLASH_SETTINGS;
    }
  });

  const setSplashSettings = (val: React.SetStateAction<SplashSettings>) => {
    _setSplashSettings(prev => {
      const next = typeof val === "function" ? (val as Function)(prev) : val;
      try {
        localStorage.setItem("cached_splash_settings", JSON.stringify(next));
      } catch (e) {}
      return next;
    });
  };

  const [cmsNavigation, setCmsNavigation] = useState<CMSNavigation>(() => {
    try {
      const saved = localStorage.getItem("wovenbanaras_cms_navigation");
      return saved ? JSON.parse(saved) : DEFAULT_NAVIGATION;
    } catch {
      return DEFAULT_NAVIGATION;
    }
  });
  const [desktopHeaderNavigation, setDesktopHeaderNavigation] = useState<NavigationItem[]>([]);
  const [mobileDrawerNavigation, setMobileDrawerNavigation] = useState<NavigationItem[]>([]);
  const [mobileBottomNavigation, setMobileBottomNavigation] = useState<NavigationItem[]>([]);
  const [cmsFooter, setCmsFooter] = useState<CMSFooter>(DEFAULT_FOOTER);
  const [cmsBranding, setCmsBranding] = useState<CMSBranding>(DEFAULT_BRANDING);
  const [cmsPolicies, setCmsPolicies] = useState<CMSPolicies>(DEFAULT_POLICIES);
  const [cmsSeo, setCmsSeo] = useState<CMSSeo>(DEFAULT_SEO);
  const [cmsSettings, setCmsSettings] = useState<CMSSettings>(DEFAULT_SETTINGS);
  const [cmsSearch, setCmsSearch] = useState<CMSSearch>({ id: "search", title: "Search", slug: "search", status: "published", version: 1, createdAt: "", updatedAt: "", trendingSearches: ["Banarasi", "Kanjeevaram"], popularKeywords: ["Silk", "Handloom"], searchSuggestions: ["Banarasi", "Kanjeevaram"], bannerTitle: "PRODUCT SEARCH", bannerSubtitle: "FIND YOUR STYLE" } as any);
  const [cmsCheckoutConfig, setCmsCheckoutConfig] = useState<CMSCheckoutConfig>(DEFAULT_CHECKOUT_CONFIG);
  const [cmsProductSpecTemplate, setCmsProductSpecTemplate] = useState<ProductSpecTemplate>(DEFAULT_PRODUCT_SPEC_TEMPLATE);
  const [drapeSpecTemplate, setDrapeSpecTemplate] = useState<DrapeSpecTemplate>(() => {
    try {
      const saved = localStorage.getItem("wovenbanaras_drape_spec_template");
      return saved ? JSON.parse(saved) : { fields: [] };
    } catch {
      return { fields: [] };
    }
  });

  // Store Settings State hooks
  const [storeSettingsGeneral, setStoreSettingsGeneral] = useState<StoreSettingsGeneral>(DEFAULT_STORE_SETTINGS_GENERAL);
  const [storeSettingsFeatures, setStoreSettingsFeatures] = useState<StoreSettingsFeatures>(DEFAULT_STORE_SETTINGS_FEATURES);
  const [isReviewsEnabled, setIsReviewsEnabled] = useState<boolean>(true);
  const [storeSettingsBranding, setStoreSettingsBranding] = useState<StoreSettingsBranding>(DEFAULT_STORE_SETTINGS_BRANDING);
  const [storeSettingsLocalization, setStoreSettingsLocalization] = useState<StoreSettingsLocalization>(DEFAULT_STORE_SETTINGS_LOCALIZATION);
  const [storeSettingsStatus, setStoreSettingsStatus] = useState<StoreSettingsStatus>(DEFAULT_STORE_SETTINGS_STATUS);
  const [storeSettingsSocial, setStoreSettingsSocial] = useState<StoreSettingsSocial>(DEFAULT_STORE_SETTINGS_SOCIAL);
  const [storeSettingsEmail, setStoreSettingsEmail] = useState<StoreSettingsEmail>(DEFAULT_STORE_SETTINGS_EMAIL);
  const [storeSettingsNotifications, setStoreSettingsNotifications] = useState<StoreSettingsNotifications>(DEFAULT_STORE_SETTINGS_NOTIFICATIONS);
  const [storeSettingsSecurity, setStoreSettingsSecurity] = useState<StoreSettingsSecurity>(DEFAULT_STORE_SETTINGS_SECURITY);
  const [storeSettingsHomepage, setStoreSettingsHomepage] = useState<StoreSettingsHomepage>(DEFAULT_STORE_SETTINGS_HOMEPAGE);
  const [storeSettingsNavigation, setStoreSettingsNavigation] = useState<StoreSettingsNavigation>(DEFAULT_STORE_SETTINGS_NAVIGATION);
  const [storeSettingsFooter, setStoreSettingsFooter] = useState<StoreSettingsFooter>(DEFAULT_STORE_SETTINGS_FOOTER);
  const [storeSettingsSEO, setStoreSettingsSEO] = useState<StoreSettingsSEO>(DEFAULT_STORE_SETTINGS_SEO);
  const [storeSettingsAnalytics, setStoreSettingsAnalytics] = useState<StoreSettingsAnalytics>(DEFAULT_STORE_SETTINGS_ANALYTICS);
  const [storeSettingsIntegrations, setStoreSettingsIntegrations] = useState<StoreSettingsIntegrations>(DEFAULT_STORE_SETTINGS_INTEGRATIONS);
  const [storeSettingsTaxes, setStoreSettingsTaxes] = useState<StoreSettingsTaxes>(DEFAULT_STORE_SETTINGS_TAXES);
  const [storeSettingsMedia, setStoreSettingsMedia] = useState<StoreSettingsMedia>(DEFAULT_STORE_SETTINGS_MEDIA);
  const [authSettings, setAuthSettings] = useState<AuthSettings>({
    googleLogin: true,
    emailOtp: true,
    mobileOtp: true,
    emailPassword: true,
    guestCheckout: true
  });

  // Payment states
  const [paymentGateways, setPaymentGateways] = useState<PaymentGatewaySettings[]>([]);
  const [paymentCheckoutSettings, setPaymentCheckoutSettings] = useState<PaymentCheckoutSettings>(DEFAULT_PAYMENT_CHECKOUT_SETTINGS);
  const [paymentLogs, setPaymentLogs] = useState<PaymentLog[]>([]);
  const [refunds, setRefunds] = useState<Refund[]>([]);
  const [loyaltySettings, setLoyaltySettings] = useState<LoyaltySettings | null>(null);
  const [isSearchOverlayOpen, setIsSearchOverlayOpen] = useState(false);
  const [isCompareModalOpen, setIsCompareModalOpen] = useState(false);
  const [searchHistory, setSearchHistory] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("wovenbanaras_search_history");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const addToSearchHistory = (query: string) => {
    if (!query.trim()) return;
    setSearchHistory(prev => {
      const filtered = prev.filter(q => q.toLowerCase() !== query.toLowerCase());
      const updated = [query, ...filtered].slice(0, 10);
      localStorage.setItem("wovenbanaras_search_history", JSON.stringify(updated));
      return updated;
    });
  };

  const clearSearchHistory = () => {
    setSearchHistory([]);
    localStorage.removeItem("wovenbanaras_search_history");
  };

  // CACHED & OPTIMIZED MYSQL API DATA INITIALIZATION
  useEffect(() => {
    const initializeDataAndListeners = async () => {
      setIsLoading(true);
      try {
        // Load Splash Settings immediately with cache
        fetchWithCache<SplashSettings>("splash_settings_config", async () => {
          const data = await cmsAPI.getConfig("splash_settings").catch(() => null);
          return data ? { ...DEFAULT_SPLASH_SETTINGS, ...data } : DEFAULT_SPLASH_SETTINGS;
        }, DEFAULT_SPLASH_SETTINGS, TTL_SETTINGS).then(setSplashSettings).catch(() => setSplashSettings(DEFAULT_SPLASH_SETTINGS));

        // App Config / Active Theme & Custom Themes
        fetchWithCache<string>("app_config_theme", async () => {
          const data = await cmsAPI.getConfig("app_config_theme").catch(() => null);
          return data?.activeTheme ? data.activeTheme : "Woven Banaras Default";
        }, "Woven Banaras Default", TTL_SETTINGS).then(setActiveThemeName).catch(() => {});

        fetchWithCache<Theme[]>("custom_themes", async () => {
          const data = await cmsAPI.getConfig("custom_themes").catch(() => null);
          return Array.isArray(data) ? data : [];
        }, [], TTL_SETTINGS).then(setCustomThemes).catch(() => {});

        // Navigation Collections
        fetchWithCache<any>("cms_navigation_all", async () => {
          return await cmsAPI.getNavigation().catch(() => null);
        }, null, TTL_SETTINGS).then((navData) => {
          const mapNav = (list: any[], fallback: NavigationItem[]) =>
            Array.isArray(list) && list.length > 0
              ? list.map((n: any, idx: number) => ({ ...n, order: n.sortOrder ?? n.order ?? idx + 1 })).sort((a: any, b: any) => (a.order || 0) - (b.order || 0))
              : fallback;
          setDesktopHeaderNavigation(mapNav(navData?.desktop, DEFAULT_DESKTOP_HEADER_NAVIGATION));
          setMobileDrawerNavigation(mapNav(navData?.mobile_drawer, DEFAULT_MOBILE_DRAWER_NAVIGATION));
          setMobileBottomNavigation(mapNav(navData?.mobile_bottom, DEFAULT_MOBILE_BOTTOM_NAVIGATION));
        }).catch(() => {
          setDesktopHeaderNavigation(DEFAULT_DESKTOP_HEADER_NAVIGATION);
          setMobileDrawerNavigation(DEFAULT_MOBILE_DRAWER_NAVIGATION);
          setMobileBottomNavigation(DEFAULT_MOBILE_BOTTOM_NAVIGATION);
        });

        // CMS Docs (Homepage, Navigation, Footer, Branding, Policies, SEO, Settings, Checkout Config, Templates)
        cmsService.getHomepageConfig().then(setCmsHomepage);
        cmsService.getNavigationConfig().then(setCmsNavigation);
        cmsService.getFooterConfig().then(setCmsFooter);
        cmsService.getBrandingConfig().then(setCmsBranding);
        cmsService.getPoliciesConfig().then(setCmsPolicies);
        cmsService.getSEOConfig().then(setCmsSeo);
        cmsService.getSettingsConfig().then(setCmsSettings);
        cmsService.getCheckoutConfig().then(setCmsCheckoutConfig);
        cmsService.getProductSpecTemplateConfig().then(setCmsProductSpecTemplate);
        cmsService.getDrapeSpecTemplate().then(setDrapeSpecTemplate);

        // Loyalty Settings
        const defaultLoyalty: LoyaltySettings = {
          id: "config",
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
            promotionalCampaign: { isEnabled: false, points: 0 }
          }
        };
        fetchWithCache<LoyaltySettings>("loyalty_settings_config", async () => {
          const data = await loyaltyAPI.getSettings().catch(() => null);
          return data ? { ...defaultLoyalty, ...data } : defaultLoyalty;
        }, defaultLoyalty, TTL_SETTINGS).then(setLoyaltySettings).catch(() => setLoyaltySettings(defaultLoyalty));

        // Auth Settings (Public-safe projection for storefront)
        const defaultAuth: AuthSettings = {
          googleLogin: true, emailOtp: true, mobileOtp: true, emailPassword: true, guestCheckout: true
        };
        fetchWithCache<AuthSettings>("settings_authentication", async () => {
          const data = await cmsAPI.getConfig("auth_settings_public").catch(() => null);
          return data ? {
            ...defaultAuth,
            googleLogin: data.enableGoogleLogin ?? data.googleLogin ?? true,
            emailOtp: data.enableEmailOtp ?? data.emailOtp ?? true,
            mobileOtp: data.mobileOtpEnabled ?? data.enableSmsOtp ?? data.mobileOtp ?? true,
            emailPassword: data.enableEmailLogin ?? data.emailPassword ?? true,
            guestCheckout: data.allowGuestCheckout ?? data.guestCheckout ?? true,
            ...data
          } : defaultAuth;
        }, defaultAuth, TTL_SETTINGS).then(setAuthSettings).catch(() => setAuthSettings(defaultAuth));

        // Load unified store settings from MySQL
        loadStoreSettings().catch((err) => {
          console.error("Failed to execute loadStoreSettings:", err);
        });

        // Fetch remaining storefront data
        Promise.all([
          fetchWithCache("wishlist_settings_config", async () => {
            return await interactionAPI.getSettings().catch(() => null);
          }, null, TTL_SETTINGS).then(data => {
            if (data) {
              setInteractionSettings({
                wishlist: data.wishlist || { isEnabled: true, maxItems: 100 },
                compare: data.compare || { isEnabled: true, maxItems: 4 },
                recentlyViewed: data.recentlyViewed || { isEnabled: true, maxItems: 20 }
              });
            }
          }),
          fetchWithCache("payment_gateways_checkout", async () => {
            const res = await paymentAPI.getSettings(false).catch(() => null);
            if (!res) {
              return { gateways: DEFAULT_GATEWAYS, checkout: DEFAULT_PAYMENT_CHECKOUT_SETTINGS };
            }
            const gatewaysList: PaymentGatewaySettings[] = Array.isArray(res.gatewaysList) && res.gatewaysList.length > 0
              ? res.gatewaysList
              : DEFAULT_GATEWAYS.map(gw => {
                  const gwObj = res.gateways?.[gw.id];
                  return gwObj ? { ...gw, ...gwObj } : gw;
                });
            gatewaysList.sort((a, b) => (a.sortOrder || 0) - (b.sortOrder || 0));
            return {
              gateways: gatewaysList,
              checkout: { ...DEFAULT_PAYMENT_CHECKOUT_SETTINGS, ...(res.checkout || {}) }
            };
          }, { gateways: DEFAULT_GATEWAYS, checkout: DEFAULT_PAYMENT_CHECKOUT_SETTINGS }, TTL_SETTINGS).then(res => {
            setPaymentGateways(res.gateways);
            setPaymentCheckoutSettings(res.checkout);
          }),
          fetchWithCache("products_initial_page", async () => {
            const res = await getProductsFromDB(20);
            return res.products || [];
          }, [], TTL_HOMEPAGE).then(fetchedProducts => {
            if (fetchedProducts.length > 0) setProducts(fetchedProducts);
            setProductsPage(1);
            setHasMoreProducts(fetchedProducts.length === 20);
          }),
          getAnnouncementFromDB().then(a => { if (a) setAnnouncement(a); }),
          fetchWithCache("coupons_all", async () => {
            const list = await couponAPI.list().catch(() => []);
            return Array.isArray(list) ? list : [];
          }, [], TTL_SETTINGS).then(list => { setCoupons(list); setOffers(list as any); }),
          fetchWithCache("product_categories_all", async () => {
            const list = await productAPI.getCategories().catch(() => []);
            return (Array.isArray(list) ? list : []).map(mapCategoryFromApi).sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
          }, [], TTL_CATEGORIES).then(setCategories),
          getBannersFromDB().then(setBanners)
        ]).catch(() => {});

        setIsLoading(false);

        let requiresInstallRedirect = false;
        try {
          const installRes = await fetch("/api/install/status");
          if (installRes.ok) {
            const installStatus = await installRes.json();
            if (!installStatus.isInstalled || !installStatus.databaseUrlSet) {
              requiresInstallRedirect = true;
            }
          }
        } catch {
          // Proceed normally if status endpoint check is unreachable
        }

        // Handle splash or automatic /install redirect without redirect loops
        const startingPath = window.location.pathname;
        if (requiresInstallRedirect && startingPath !== "/install") {
          setCurrentRoute("install");
          window.history.replaceState(null, "", "/install");
        } else if (startingPath !== "/" && startingPath !== "" && startingPath !== "/splash") {
          const targetRoute = getRouteFromPath(startingPath);
          setCurrentRoute(targetRoute);
        } else {
          setCurrentRoute("splash");
          const elapsed = Date.now() - appStartTime.current;
          const remainingTime = Math.max(0, 2000 - elapsed);
          setTimeout(() => {
            setCurrentRoute("home");
            window.history.pushState(null, "", "/");
          }, remainingTime);
        }
      } catch (err) {
        console.error("Initialization error:", err);
        setIsLoading(false);
        const startingPath = window.location.pathname;
        const targetRoute = getRouteFromPath(startingPath);
        setCurrentRoute(targetRoute);
      }
    };

    initializeDataAndListeners();

    // Sync browser back/forward buttons
    const handlePopState = () => {
      const route = getRouteFromPath(window.location.pathname);
      setCurrentRoute(route);
    };
    window.addEventListener("popstate", handlePopState);

    return () => {
      window.removeEventListener("popstate", handlePopState);
    };
  }, []);

  // Admin-Only API Data Sync
  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    if (!user || user.role !== "admin" || !token) {
      setPaymentLogs([]);
      setRefunds([]);
      setInventoryHistory([]);
      return;
    }

    if (storeSettingsFeatures.isGiftCardsEnabled) {
      adminAPI.getGiftCards().then(list => {
        setGiftCards(Array.isArray(list) ? list : []);
      }).catch((err) => handleDBError(err, OperationType.LIST, "giftCards"));
    }

    const loadAdminData = async () => {
      try {
        const [
          logs,
          refs,
          invHistory,
          invItems,
          promoList,
          templates,
          pushList,
          scheduledList,
          notifHistory,
          notifSettingsData,
          fullAuthSettings,
          adminPaymentSettings
        ] = await Promise.all([
          paymentAPI.getLogs().catch(() => []),
          paymentAPI.getRefunds().catch(() => []),
          getInventoryHistoryFromDB(),
          getInventoryFromDB(),
          marketingAPI.getPromotions(false).catch(() => []),
          notificationAPI.getTemplates().catch(() => []),
          notificationAPI.getPushCampaigns().catch(() => []),
          notificationAPI.getScheduled().catch(() => []),
          notificationAPI.getHistory().catch(() => []),
          notificationAPI.getSettings().catch(() => null),
          cmsAPI.getAdminConfig("auth_settings").catch(() => null),
          paymentAPI.getSettings(true).catch(() => null)
        ]);

        const sortedLogs: PaymentLog[] = (Array.isArray(logs) ? logs : []).sort(
          (a: any, b: any) => new Date(b.createdAt || b.paymentTime || "").getTime() - new Date(a.createdAt || a.paymentTime || "").getTime()
        );
        setPaymentLogs(sortedLogs);

        const sortedRefs: Refund[] = (Array.isArray(refs) ? refs : []).sort(
          (a: any, b: any) => new Date(b.createdAt || "").getTime() - new Date(a.createdAt || "").getTime()
        );
        setRefunds(sortedRefs);

        setInventoryHistory(Array.isArray(invHistory) ? invHistory : []);
        setInventory(Array.isArray(invItems) ? invItems : []);
        setPromotions(Array.isArray(promoList) ? promoList : []);
        setNotificationTemplates(Array.isArray(templates) ? templates : []);
        setPushNotifications(Array.isArray(pushList) ? pushList : []);
        setScheduledCampaigns(Array.isArray(scheduledList) ? scheduledList : []);
        setNotificationHistory(Array.isArray(notifHistory) ? notifHistory : []);

        if (fullAuthSettings) {
          setAuthSettings(prev => ({ ...prev, ...fullAuthSettings }));
        }

        if (adminPaymentSettings) {
          if (Array.isArray(adminPaymentSettings.gatewaysList) && adminPaymentSettings.gatewaysList.length > 0) {
            setPaymentGateways(adminPaymentSettings.gatewaysList);
          }
          if (adminPaymentSettings.checkout) {
            setPaymentCheckoutSettings(prev => ({ ...prev, ...adminPaymentSettings.checkout }));
          }
        }

        if (notifSettingsData) {
          setNotificationSettings(notifSettingsData as NotificationSettings);
        } else {
          const defaultSettings: NotificationSettings = {
            id: "global",
            fcmEnabled: false,
            instantSending: true,
            retryFailed: true,
            maxRetries: 3,
            delayMinutes: 0,
            globalEnabled: true,
            emailEnabled: true,
            smsEnabled: true,
            whatsappEnabled: true,
            pushEnabled: false,
            updatedAt: new Date().toISOString()
          };
          notificationAPI.saveSettings(defaultSettings).catch(() => {});
          setNotificationSettings(defaultSettings);
        }
      } catch (err) {
        console.error("Error loading admin data:", err);
      }
    };

    loadAdminData();
  }, [user, storeSettingsFeatures.isGiftCardsEnabled]);

  // Real-time Orders Sync (backed strictly by Express + Prisma + MySQL)
  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    if (!user || !token) {
      setOrders([]);
      return;
    }

    let cancelled = false;
    const loadOrdersData = async () => {
      try {
        const rawOrders = user.role === "admin"
          ? await adminAPI.getOrders()
          : await orderAPI.getUserOrders();
        if (!cancelled) {
          const ords = (Array.isArray(rawOrders) ? rawOrders : []).map(normalizeOrderFromApi);
          setOrders(ords);
          setHasMoreOrders(false);
        }
      } catch (err) {
        console.error("Error loading orders from MySQL API:", err);
        if (!cancelled) {
          setOrders([]);
        }
      }
    };

    loadOrdersData();
    return () => {
      cancelled = true;
    };
  }, [user]);

  // Subscribe to backend-verified auth changes
  useEffect(() => {
    const unsub = authService.subscribeToAuthChanges(async (authUser) => {
      const token = localStorage.getItem("accessToken");
      if (authUser && token) {
        try {
          const profile = await authService.getCurrentUserSession();
          if (profile) {
            setUser(profile);
            sessionManager.saveSession(profile);
            interactionService.syncGuestData(profile.uid).catch(e => {
              console.warn("Failed to sync guest interaction data:", e);
            });
          } else {
            setUser(null);
            sessionManager.clearSession();
          }
        } catch (e) {
          console.error("Failed to load user profile on auth change:", e);
        }
      } else {
        setUser(null);
        sessionManager.clearSession();
      }
    });
    return () => unsub();
  }, []);

  // Auto-Backup Scheduler
  useEffect(() => {
    if (!user || user.role !== "admin") return;

    const checkAutoBackup = async () => {
      try {
        const settings = await backupService.getSettings();
        if (!settings || !settings.autoBackupEnabled) return;

        const backups = await backupService.getBackups();
        const completedAuto = backups.filter(b => b.type === 'auto' && b.status === 'completed');
        const lastAuto = completedAuto[0];

        const now = new Date();
        const [hours, minutes] = (settings.backupTime || "00:00").split(":").map(Number);
        const scheduledToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hours, minutes);

        let isDue = false;
        if (!lastAuto) {
          isDue = true;
        } else {
          const lastDate = new Date(lastAuto.date);
          const diffDays = (now.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24);

          if (settings.frequency === 'daily' && diffDays >= 1 && now >= scheduledToday) isDue = true;
          if (settings.frequency === 'weekly' && diffDays >= 7 && now >= scheduledToday) isDue = true;
          if (settings.frequency === 'monthly' && diffDays >= 28 && now >= scheduledToday) isDue = true;
        }

        if (isDue) {
          await backupService.createBackup(user.uid, `Auto Backup - ${settings.frequency.toUpperCase()}`);
          addNotification("System", "Scheduled auto-backup completed", "system");
        }
      } catch (err) {
        console.error("Auto-backup check failed:", err);
      }
    };

    // Check on load
    checkAutoBackup();

    // Re-check every hour
    const interval = setInterval(checkAutoBackup, 60 * 60 * 1000);
    return () => clearInterval(interval);
  }, [user]);

  // Real-time Sync for Interaction Lists (Wishlist, Compare, Recently Viewed)
  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    if (!user || !token) {
      // Load from LocalStorage for guests
      try {
        const w = localStorage.getItem("wovenbanaras_wishlist");
        if (w) setWishlistRaw(JSON.parse(w));
        else setWishlistRaw([]);
        
        const c = localStorage.getItem("wovenbanaras_compare");
        if (c) setCompareListRaw(JSON.parse(c));
        else setCompareListRaw([]);
        
        const r = localStorage.getItem("wovenbanaras_recently_viewed");
        if (r) setRecentlyViewedRaw(JSON.parse(r));
        else setRecentlyViewedRaw([]);
      } catch (e) {}
      return;
    }

    const loadUserInteractions = async () => {
      try {
        const [wishRes, compRes, viewedRes] = await Promise.all([
          wishlistAPI.get().catch(() => null),
          interactionAPI.getCompare().catch(() => []),
          interactionAPI.getRecentlyViewed().catch(() => [])
        ]);

        const wishItems = Array.isArray(wishRes?.items) ? wishRes.items : [];
        setWishlistRaw(wishItems.map((item: any) => ({
          id: item.id,
          productId: item.productId,
          addedAt: item.createdAt || new Date().toISOString()
        })));
        setCompareListRaw(Array.isArray(compRes) ? compRes : []);
        setRecentlyViewedRaw(Array.isArray(viewedRes) ? viewedRes : []);
      } catch (err) {
        console.error("Error loading user interactions:", err);
      }
    };
    
    loadUserInteractions();
  }, [user]);

  // Reactive Mappers for Interactions
  useEffect(() => {
    // Map wishlist
    const wishlistSeen = new Set<string>();
    const mappedWishlist = wishlistRaw
      .map(item => {
        const prod = products.find(p => p.id === item.productId);
        if (!prod || prod.isDisabled) return null;
        return { ...prod, addedAt: item.addedAt, selectedColor: item.selectedColor || prod.colors?.[0] };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => new Date(b.addedAt || 0).getTime() - new Date(a.addedAt || 0).getTime())
      .filter(item => {
        if (wishlistSeen.has(item.id)) return false;
        wishlistSeen.add(item.id);
        return true;
      });
    setWishlist(mappedWishlist);

    // Map compare list
    const compareSeen = new Set<string>();
    const mappedCompare = compareListRaw
      .map(item => {
        const prod = products.find(p => p.id === item.productId);
        if (!prod || prod.isDisabled) return null;
        return { ...prod, addedAt: item.addedAt };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => new Date(b.addedAt || 0).getTime() - new Date(a.addedAt || 0).getTime())
      .filter(item => {
        if (compareSeen.has(item.id)) return false;
        compareSeen.add(item.id);
        return true;
      });
    setCompareList(mappedCompare);

    // Map recently viewed
    const viewedSeen = new Set<string>();
    const mappedViewed = recentlyViewedRaw
      .map(item => {
        const prod = products.find(p => p.id === item.productId);
        if (!prod || prod.isDisabled) return null;
        return { ...prod, viewedAt: item.viewedAt };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => new Date(b.viewedAt || 0).getTime() - new Date(a.viewedAt || 0).getTime())
      .filter(item => {
        if (viewedSeen.has(item.id)) return false;
        viewedSeen.add(item.id);
        return true;
      });
    setRecentlyViewed(mappedViewed);

  }, [wishlistRaw, compareListRaw, recentlyViewedRaw, products]);

  // Cart and Save For Later Sync (MySQL via Express API)
  useEffect(() => {
    const token = localStorage.getItem("accessToken");
    if (!user || !token) {
      setCartRaw([]);
      setSaveForLaterRaw([]);
      return;
    }

    const loadCartAndSaveForLater = async () => {
      try {
        let cartDoc: any = null;
        if (localCart.length > 0 || localSaveForLater.length > 0) {
          cartDoc = await cartAPI.sync(
            localCart.map(item => ({
              productId: item.productId,
              selectedColor: item.selectedColor?.name || "Standard",
              selectedColorHex: item.selectedColor?.hex || "#000000",
              quantity: item.quantity,
            })),
            localSaveForLater.map(item => ({
              productId: item.productId,
              selectedColor: item.selectedColor?.name || "Standard",
              selectedColorHex: item.selectedColor?.hex || "#000000",
              quantity: item.quantity,
            }))
          ).catch(() => null);

          setLocalCart([]);
          setLocalSaveForLater([]);
          localStorage.removeItem("wovenbanaras_cart");
          localStorage.removeItem("wovenbanaras_saveForLater");
        }

        if (!cartDoc) {
          cartDoc = await cartAPI.get().catch(() => null);
        }

        const allItems = Array.isArray(cartDoc?.items) ? cartDoc.items : [];
        setCartRaw(allItems.filter((i: any) => !i.isSavedForLater).map(mapCartItemFromApi));
        setSaveForLaterRaw(allItems.filter((i: any) => Boolean(i.isSavedForLater)).map(mapCartItemFromApi));
      } catch (err) {
        console.error("Error loading cart/saveForLater:", err);
      }
    };
    
    loadCartAndSaveForLater();
  }, [user]);

  // Reactive Mapper for Cart
  useEffect(() => {
    const hasSession = Boolean(user && localStorage.getItem("accessToken"));
    const rawItemsToMap = hasSession ? cartRaw : localCart;

    const mapped = rawItemsToMap
      .map((item: any) => {
        const prod = products.find(p => p.id === item.productId);
        if (!prod || prod.isDisabled) {
          return null;
        }

        let finalQty = item.quantity;
        if (prod.stock <= 0) {
          finalQty = 0;
        } else if (item.quantity > prod.stock) {
          finalQty = prod.stock;
        }

        if (finalQty !== item.quantity) {
          if (hasSession && item.id) {
            cartAPI.updateItem(item.id, finalQty).catch(() => {});
          } else if (!hasSession) {
            const updated = localCart.map(x => {
              if (x.productId === item.productId && x.selectedColor.name === item.selectedColor.name) {
                return { ...x, quantity: finalQty };
              }
              return x;
            });
            setLocalCart(updated);
            localStorage.setItem("wovenbanaras_cart", JSON.stringify(updated));
          }
        }

        return {
          product: prod,
          variantId: item.variantId,
          selectedColor: item.selectedColor,
          quantity: finalQty,
          addedAt: item.addedAt
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => new Date(b.addedAt || 0).getTime() - new Date(a.addedAt || 0).getTime());

    setCart(mapped);
  }, [cartRaw, localCart, products, user]);

  // Reactive Mapper for Save For Later
  useEffect(() => {
    const hasSession = Boolean(user && localStorage.getItem("accessToken"));
    const rawItemsToMap = hasSession ? saveForLaterRaw : localSaveForLater;

    const mapped = rawItemsToMap
      .map((item: any) => {
        const prod = products.find(p => p.id === item.productId);
        if (!prod || prod.isDisabled) {
          return null;
        }

        let finalQty = item.quantity;
        if (prod.stock <= 0) {
          finalQty = 0;
        } else if (item.quantity > prod.stock) {
          finalQty = prod.stock;
        }

        if (finalQty !== item.quantity) {
          if (hasSession && item.id) {
            cartAPI.updateItem(item.id, finalQty).catch(() => {});
          } else if (!hasSession) {
            const updated = localSaveForLater.map(x => {
              if (x.productId === item.productId && x.selectedColor.name === item.selectedColor.name) {
                return { ...x, quantity: finalQty };
              }
              return x;
            });
            setLocalSaveForLater(updated);
            localStorage.setItem("wovenbanaras_saveForLater", JSON.stringify(updated));
          }
        }

        return {
          product: prod,
          variantId: item.variantId,
          selectedColor: item.selectedColor,
          quantity: finalQty,
          addedAt: item.addedAt
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .sort((a, b) => new Date(b.addedAt || 0).getTime() - new Date(a.addedAt || 0).getTime());

    setSaveForLater(mapped);
  }, [saveForLaterRaw, localSaveForLater, products, user]);

  useEffect(() => {
    if (isLoading) return;
    const requiredProductIds = new Set<string>();
    
    [...cartRaw, ...localCart].forEach(item => requiredProductIds.add(item.productId));
    [...saveForLaterRaw, ...localSaveForLater].forEach(item => requiredProductIds.add(item.productId));
    wishlistRaw.forEach(item => requiredProductIds.add(item.productId));
    compareListRaw.forEach(item => requiredProductIds.add(item.productId));
    recentlyViewedRaw.forEach(item => requiredProductIds.add(item.productId));
    
    const missingIds = Array.from(requiredProductIds).filter(id => id && !products.some(p => p.id === id));
    
    if (missingIds.length > 0) {
      const fetchMissing = async () => {
        const fetched = await Promise.all(
          missingIds.map(id => productAPI.getByIdOrSlug(id).catch(() => null))
        );
        const newProducts = fetched.filter(Boolean) as SareeProduct[];
        if (newProducts.length > 0) {
          setProducts(prev => {
            const merged = [...prev];
            let changed = false;
            newProducts.forEach(np => {
              if (!merged.some(p => p.id === np.id)) {
                merged.push(np);
                changed = true;
              }
            });
            return changed ? merged : prev;
          });
        }
      };
      fetchMissing();
    }
  }, [cartRaw, localCart, saveForLaterRaw, localSaveForLater, wishlistRaw, compareListRaw, recentlyViewedRaw, products, isLoading]);

  // Sync route safety protection
  useEffect(() => {
    const isUnderAdminPath = currentRoute.startsWith("admin-");
    const isLoginPage = currentRoute === "admin-login";
    
    if (isUnderAdminPath && !isLoginPage && !isLoading) {
      const isAdminUser = user && user.role === "admin";
      if (!isAdminUser) {
        setCurrentRoute("admin-login");
        window.history.pushState(null, "", "/admin/login");
      }
    }
  }, [currentRoute, user]);

  const loadMoreProducts = async () => {
    if (!hasMoreProducts) return;
    try {
      const nextPage = productsPage + 1;
      const res = await productAPI.list({ page: nextPage, limit: 20 });
      const nextBatch: SareeProduct[] = Array.isArray(res) ? res : res?.products || [];
      if (nextBatch.length > 0) {
        setProducts(prev => {
          const seen = new Set(prev.map(p => p.id));
          return [...prev, ...nextBatch.filter(p => !seen.has(p.id))];
        });
        setProductsPage(nextPage);
      }
      setHasMoreProducts(nextBatch.length === 20);
    } catch (e) {
      console.error("Error loading more products:", e);
    }
  };

  const loadMoreOrders = async () => {
    if (!hasMoreOrders || !user) return;
    try {
      const rawOrders = user.role === "admin"
        ? await adminAPI.getOrders()
        : await orderAPI.getUserOrders();
      const normalized = (Array.isArray(rawOrders) ? rawOrders : []).map(normalizeOrderFromApi);
      setOrders(normalized);
      setHasMoreOrders(false);
    } catch (e) {
      console.error("Error loading more orders:", e);
    }
  };
  const refreshAllData = async () => {
    try {
      const prodsResult = await getProductsFromDB();
      const offs = await getOffersFromDB();
      const bans = await getBannersFromDB();
      const ann = await getAnnouncementFromDB();
      
      const home = await cmsService.getHomepageConfig();
      const nav = await cmsService.getNavigationConfig();
      const foot = await cmsService.getFooterConfig();
      const brand = await cmsService.getBrandingConfig();
      const pol = await cmsService.getPoliciesConfig();
      const seo = await cmsService.getSEOConfig();
      const sett = await cmsService.getSettingsConfig();
      const check = await cmsService.getCheckoutConfig();
      const search = await cmsService.getSearchConfig();
      
      const cats = await getCategoriesFromDB();

      let ords: Order[] = [];
      if (user && localStorage.getItem("accessToken")) {
        if (user.role === "admin") {
          ords = await getOrdersFromDB();
        } else {
          ords = await getCustomerOrders(user.uid);
        }
      }
      
      setProducts(prodsResult.products);
      setOffers(offs);
      setBanners(bans);
      setAnnouncement(ann);
      setOrders(ords);
      setCmsHomepage(home);
      setCmsNavigation(nav);
      setCmsFooter(foot);
      setCmsBranding(brand);
      setCmsPolicies(pol);
      setCmsSeo(seo);
      setCmsSettings(sett);
      setCmsCheckoutConfig(check);
      setCmsSearch(search);
      setCategories((Array.isArray(cats) ? cats : []).map(mapCategoryFromApi));
    } catch (e) {
      console.error("Failed to refresh all data:", e);
    }
  };

  const navigateTo = React.useCallback((route: AppRoute, data?: any, pathOverride?: string) => {
    if (route === "product-details" && data) {
      setSelectedProduct(data);
    }
    setCurrentRoute(route);
    // Clear notifications on route change
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    const path = pathOverride || getPathFromRoute(route);
    window.history.pushState(null, "", path);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const logout = async () => {
    try {
      await authService.logout();
      setUser(null);
      sessionManager.clearSession();
      setCart([]);
      setWishlist([]);
      localStorage.removeItem("wovenbanaras_cart");
      localStorage.removeItem("wovenbanaras_wishlist");
      addNotification("Session Signed Out", "Your secure browsing workspace has been cleared.", "system");
      navigateTo("home");
    } catch (e) {
      console.error("Logout failed:", e);
    }
  };

  const updateProfileAddress = async (address: UserProfile["address"]) => {
    if (user && address) {
      const updatedUser = { ...user, address };
      setUser(updatedUser);
      sessionManager.saveSession(updatedUser);
      try {
        await userAPI.addAddress({
          fullName: user.displayName || user.name || "Patron",
          phone: user.phoneNumber || user.phone || "0000000000",
          addressLine1: address.street || "Address",
          city: address.city,
          state: address.state,
          postalCode: address.zipCode,
          country: address.country || "India",
          isDefault: true,
          tag: "Home",
        });
        addNotification("Address Verified", "Your primary express shipping coordinates have been saved to MySQL.", "system");
      } catch (e) {
        console.error("Failed to save address to DB:", e);
      }
    }
  };

  const addUserAddress = async (newAddr: Omit<Address, "id">) => {
    if (user && localStorage.getItem("accessToken")) {
      try {
        const created = await userAPI.addAddress({
          fullName: newAddr.name,
          phone: newAddr.mobile,
          addressLine1: [newAddr.houseNumber, newAddr.street, newAddr.area].filter(Boolean).join(", ") || newAddr.street || "Address",
          addressLine2: newAddr.landmark || undefined,
          city: newAddr.city,
          state: newAddr.state,
          postalCode: newAddr.pincode,
          country: newAddr.country || "India",
          isDefault: (user.addresses?.length || 0) === 0 ? true : newAddr.isDefault,
          tag: newAddr.type || "Home",
        });
        const mapped = mapAddressFromApi({ ...newAddr, ...created });
        const existingAddresses = (user.addresses || []).map(a =>
          mapped.isDefault ? { ...a, isDefault: false } : a
        );
        const updatedUser = { ...user, addresses: [...existingAddresses, mapped] };
        setUser(updatedUser);
        sessionManager.saveSession(updatedUser);
      } catch (e) {
        console.error("Failed to save user address:", e);
        throw e;
      }
    }
    addNotification("Address Saved", `Address '${newAddr.name}' added successfully.`, "system");
  };

  const updateUserAddress = async (addressId: string, updatedFields: Partial<Address>) => {
    if (user && localStorage.getItem("accessToken")) {
      try {
        await userAPI.updateAddress(addressId, {
          ...(updatedFields.name !== undefined && { fullName: updatedFields.name }),
          ...(updatedFields.mobile !== undefined && { phone: updatedFields.mobile }),
          ...(updatedFields.street !== undefined || updatedFields.houseNumber !== undefined || updatedFields.area !== undefined
            ? {
                addressLine1:
                  [updatedFields.houseNumber, updatedFields.street, updatedFields.area].filter(Boolean).join(", ") ||
                  updatedFields.street,
              }
            : {}),
          ...(updatedFields.landmark !== undefined && { addressLine2: updatedFields.landmark }),
          ...(updatedFields.city !== undefined && { city: updatedFields.city }),
          ...(updatedFields.state !== undefined && { state: updatedFields.state }),
          ...(updatedFields.pincode !== undefined && { postalCode: updatedFields.pincode }),
          ...(updatedFields.country !== undefined && { country: updatedFields.country }),
          ...(updatedFields.isDefault !== undefined && { isDefault: updatedFields.isDefault }),
          ...(updatedFields.type !== undefined && { tag: updatedFields.type }),
        });
        const existingAddresses = user.addresses || [];
        let updatedAddresses = existingAddresses.map(a =>
          a.id === addressId ? { ...a, ...updatedFields } : a
        );
        if (updatedFields.isDefault) {
          updatedAddresses = updatedAddresses.map(a =>
            a.id !== addressId ? { ...a, isDefault: false } : a
          );
        }
        const updatedUser = { ...user, addresses: updatedAddresses };
        setUser(updatedUser);
        sessionManager.saveSession(updatedUser);
      } catch (e) {
        console.error("Failed to update user address:", e);
        throw e;
      }
    }
    addNotification("Address Updated", "Shipping address updated successfully.", "system");
  };

  const deleteUserAddress = async (addressId: string) => {
    if (user && localStorage.getItem("accessToken")) {
      try {
        await userAPI.deleteAddress(addressId);
        const existingAddresses = user.addresses || [];
        const addressToDelete = existingAddresses.find(a => a.id === addressId);
        const updatedAddresses = existingAddresses.filter(a => a.id !== addressId);
        if (addressToDelete?.isDefault && updatedAddresses.length > 0) {
          updatedAddresses[0].isDefault = true;
        }
        const updatedUser = { ...user, addresses: updatedAddresses };
        setUser(updatedUser);
        sessionManager.saveSession(updatedUser);
      } catch (e) {
        console.error("Failed to delete user address:", e);
        throw e;
      }
    }
    addNotification("Address Deleted", "Shipping address removed.", "system");
  };

  const setDefaultUserAddress = async (addressId: string) => {
    if (user && localStorage.getItem("accessToken")) {
      try {
        await userAPI.updateAddress(addressId, { isDefault: true });
        const existingAddresses = user.addresses || [];
        const updatedAddresses = existingAddresses.map(a => ({
          ...a,
          isDefault: a.id === addressId
        }));
        const updatedUser = { ...user, addresses: updatedAddresses };
        setUser(updatedUser);
        sessionManager.saveSession(updatedUser);
      } catch (e) {
        console.error("Failed to set default address:", e);
        throw e;
      }
    }
    addNotification("Default Updated", "Primary shipping address set successfully.", "system");
  };

  // Cart actions
  const addToCart = async (product: SareeProduct, color: { name: string; hex: string }, qty: number = 1) => {
    if (product.stock <= 0 || product.isDisabled) {
      addNotification("Selection Unavailable", `${product.name} is currently out of stock or hidden.`, "cart", true);
      return;
    }
    const finalQty = Math.min(qty, product.stock);
    const hasSession = Boolean(user && localStorage.getItem("accessToken"));

    if (!hasSession) {
      const existingIdx = localCart.findIndex(item => item.productId === product.id && item.selectedColor.name === color.name);
      const updated = [...localCart];
      if (existingIdx > -1) {
        const currentQty = updated[existingIdx].quantity;
        updated[existingIdx].quantity = Math.min(currentQty + finalQty, product.stock);
      } else {
        updated.push({ productId: product.id, selectedColor: color, quantity: finalQty, addedAt: new Date().toISOString() });
      }
      setLocalCart(updated);
      localStorage.setItem("wovenbanaras_cart", JSON.stringify(updated));
    } else {
      const existingIdx = cartRaw.findIndex(item => item.productId === product.id && item.selectedColor.name === color.name);
      const created = await cartAPI.addItem(product.id, "", finalQty, {
        selectedColor: color.name,
        selectedColorHex: color.hex,
        isSavedForLater: false,
      });

      const mapped = mapCartItemFromApi({
        ...created,
        productId: product.id,
        selectedColor: color,
        quantity: created?.quantity ?? (existingIdx > -1 ? Math.min(cartRaw[existingIdx].quantity + finalQty, product.stock) : finalQty),
      });

      const updatedRaw = [...cartRaw];
      if (existingIdx > -1) {
        updatedRaw[existingIdx] = mapped;
      } else {
        updatedRaw.push(mapped);
      }
      setCartRaw(updatedRaw);
    }
    addNotification("✓ Added to Bag", `${product.name} added successfully.`, "cart", true);
  };

  const removeFromCart = async (productId: string, colorName: string) => {
    const hasSession = Boolean(user && localStorage.getItem("accessToken"));
    if (!hasSession) {
      const updated = localCart.filter(item => !(item.productId === productId && item.selectedColor.name === colorName));
      setLocalCart(updated);
      localStorage.setItem("wovenbanaras_cart", JSON.stringify(updated));
    } else {
      const target = cartRaw.find(item => item.productId === productId && item.selectedColor.name === colorName);
      if (target?.id) {
        await cartAPI.removeItem(target.id);
      }
      setCartRaw(prev => prev.filter(item => !(item.productId === productId && item.selectedColor.name === colorName)));
    }
    addNotification("Selection Removed", "Item removed from your basket.", "cart");
  };

  const updateCartQty = async (productId: string, colorName: string, qty: number) => {
    if (qty <= 0) {
      await removeFromCart(productId, colorName);
      return;
    }
    const prod = products.find(p => p.id === productId);
    const maxStock = prod ? prod.stock : 99;
    const finalQty = Math.min(qty, maxStock);
    const hasSession = Boolean(user && localStorage.getItem("accessToken"));

    if (!hasSession) {
      const updated = localCart.map(item => {
        if (item.productId === productId && item.selectedColor.name === colorName) {
          return { ...item, quantity: finalQty };
        }
        return item;
      });
      setLocalCart(updated);
      localStorage.setItem("wovenbanaras_cart", JSON.stringify(updated));
    } else {
      const target = cartRaw.find(item => item.productId === productId && item.selectedColor.name === colorName);
      if (target?.id) {
        await cartAPI.updateItem(target.id, finalQty);
        setCartRaw(prev => prev.map(item => item.id === target.id ? { ...item, quantity: finalQty } : item));
      }
    }
  };

  const redeemGiftCard = async (code: string) => {
    if (!user) {
      addNotification("Authentication Required", "Please sign in to redeem gift cards.", "system");
      return;
    }
    try {
      const redeemedCard = await giftCardService.redeemGiftCard(user.uid, code);
      addNotification("Gift Card Redeemed", `Successfully redeemed ₹${redeemedCard.originalAmount} to your account.`, "system");
    } catch (err: any) {
      addNotification("Redemption Failed", err.message, "system");
      throw err;
    }
  };

  const applyGiftCard = (giftCardId: string, amount: number) => {
    const card = customerGiftCards.find(c => c.id === giftCardId);
    if (card) {
      setSelectedGiftCard(card);
      addNotification("Gift Card Applied", `₹${amount} will be deducted from your total.`, "order", true);
    } else {
      setSelectedGiftCard(null);
    }
  };

  const clearCart = async () => {
    const hasSession = Boolean(user && localStorage.getItem("accessToken"));
    if (!hasSession) {
      setLocalCart([]);
      localStorage.removeItem("wovenbanaras_cart");
    } else {
      await cartAPI.clear(false);
      setCartRaw([]);
    }
    addNotification("Cart Cleared", "Your shopping cart has been cleared.", "cart");
  };

  const removeSelectedFromCart = async (items: { productId: string; colorName: string }[]) => {
    const hasSession = Boolean(user && localStorage.getItem("accessToken"));
    if (!hasSession) {
      const updated = localCart.filter(item => !items.some(x => x.productId === item.productId && x.colorName === item.selectedColor.name));
      setLocalCart(updated);
      localStorage.setItem("wovenbanaras_cart", JSON.stringify(updated));
    } else {
      const matching = cartRaw.filter(item =>
        items.some(x => x.productId === item.productId && x.colorName === item.selectedColor.name)
      );
      await Promise.all(matching.map(item => cartAPI.removeItem(item.id)));
      const removedIds = new Set(matching.map(m => m.id));
      setCartRaw(prev => prev.filter(item => !removedIds.has(item.id)));
    }
    addNotification("Selections Removed", "Selected items removed from your basket.", "cart");
  };

  // Save for later actions
  const moveToSaveForLater = async (productId: string, colorName: string) => {
    const itemInCart = cart.find(item => item.product.id === productId && item.selectedColor.name === colorName);
    if (!itemInCart) return;
    const hasSession = Boolean(user && localStorage.getItem("accessToken"));

    if (!hasSession) {
      const updatedCart = localCart.filter(item => !(item.productId === productId && item.selectedColor.name === colorName));
      setLocalCart(updatedCart);
      localStorage.setItem("wovenbanaras_cart", JSON.stringify(updatedCart));

      const existingIdx = localSaveForLater.findIndex(item => item.productId === productId && item.selectedColor.name === colorName);
      const updatedSaved = [...localSaveForLater];
      if (existingIdx > -1) {
        updatedSaved[existingIdx].quantity = Math.min(updatedSaved[existingIdx].quantity + itemInCart.quantity, itemInCart.product.stock);
      } else {
        updatedSaved.push({
          productId,
          selectedColor: itemInCart.selectedColor,
          quantity: itemInCart.quantity,
          addedAt: new Date().toISOString()
        });
      }
      setLocalSaveForLater(updatedSaved);
      localStorage.setItem("wovenbanaras_saveForLater", JSON.stringify(updatedSaved));
    } else {
      const rawCartItem = cartRaw.find(i => i.productId === productId && i.selectedColor.name === colorName);
      const updated = await cartAPI.saveForLater({
        itemId: rawCartItem?.id,
        productId,
        selectedColor: colorName,
      });

      setCartRaw(prev => prev.filter(item => !(item.productId === productId && item.selectedColor.name === colorName)));
      const mappedSaved = mapCartItemFromApi({
        ...updated,
        productId,
        selectedColor: itemInCart.selectedColor,
        quantity: itemInCart.quantity,
      });
      setSaveForLaterRaw(prev => [mappedSaved, ...prev.filter(i => i.id !== mappedSaved.id)]);
    }
    addNotification("Saved Selection", `${itemInCart.product.name} saved for later.`, "cart");
  };

  const moveFromSaveForLaterToCart = async (productId: string, colorName: string) => {
    const itemInSaved = saveForLater.find(item => item.product.id === productId && item.selectedColor.name === colorName);
    if (!itemInSaved) return;

    if (itemInSaved.product.stock <= 0 || itemInSaved.product.isDisabled) {
      addNotification("Selection Unavailable", `${itemInSaved.product.name} is currently out of stock.`, "cart");
      return;
    }
    const hasSession = Boolean(user && localStorage.getItem("accessToken"));

    if (!hasSession) {
      const updatedSaved = localSaveForLater.filter(item => !(item.productId === productId && item.selectedColor.name === colorName));
      setLocalSaveForLater(updatedSaved);
      localStorage.setItem("wovenbanaras_saveForLater", JSON.stringify(updatedSaved));

      const existingIdx = localCart.findIndex(item => item.productId === productId && item.selectedColor.name === colorName);
      const updatedCart = [...localCart];
      const moveQty = Math.min(itemInSaved.quantity, itemInSaved.product.stock);
      if (existingIdx > -1) {
        updatedCart[existingIdx].quantity = Math.min(updatedCart[existingIdx].quantity + moveQty, itemInSaved.product.stock);
      } else {
        updatedCart.push({
          productId,
          selectedColor: itemInSaved.selectedColor,
          quantity: moveQty,
          addedAt: new Date().toISOString()
        });
      }
      setLocalCart(updatedCart);
      localStorage.setItem("wovenbanaras_cart", JSON.stringify(updatedCart));
    } else {
      const rawSavedItem = saveForLaterRaw.find(i => i.productId === productId && i.selectedColor.name === colorName);
      const updated = await cartAPI.moveToCart({
        itemId: rawSavedItem?.id,
        productId,
      });

      setSaveForLaterRaw(prev => prev.filter(item => !(item.productId === productId && item.selectedColor.name === colorName)));
      const mappedCart = mapCartItemFromApi({
        ...updated,
        productId,
        selectedColor: itemInSaved.selectedColor,
        quantity: Math.min(itemInSaved.quantity, itemInSaved.product.stock),
      });
      setCartRaw(prev => [mappedCart, ...prev.filter(i => i.id !== mappedCart.id)]);
    }
    addNotification("Bespoke Selection Added", `${itemInSaved.product.name} moved back to your cart.`, "cart");
  };

  const removeFromSaveForLater = async (productId: string, colorName: string) => {
    const hasSession = Boolean(user && localStorage.getItem("accessToken"));
    if (!hasSession) {
      const updated = localSaveForLater.filter(item => !(item.productId === productId && item.selectedColor.name === colorName));
      setLocalSaveForLater(updated);
      localStorage.setItem("wovenbanaras_saveForLater", JSON.stringify(updated));
    } else {
      const target = saveForLaterRaw.find(item => item.productId === productId && item.selectedColor.name === colorName);
      if (target?.id) {
        await cartAPI.removeItem(target.id);
      }
      setSaveForLaterRaw(prev => prev.filter(item => !(item.productId === productId && item.selectedColor.name === colorName)));
    }
    addNotification("Selection Removed", "Saved item removed from your list.", "cart");
  };

  // Wishlist actions
  // Interaction Actions
  const toggleWishlist = async (product: SareeProduct) => {
    try {
      const added = await interactionService.toggleWishlistItem(product.id, user?.uid);
      if (added) {
        addNotification("Wishlist Updated", "Added magnificent drape to your curated wishlist.", "wishlist", true);
        if (user) {
          const newItem = {
            id: Math.random().toString(), // temporary id, will be fixed on next reload, fine for display
            productId: product.id,
            addedAt: new Date().toISOString()
          };
          setWishlistRaw(prev => [...prev, newItem]);
        }
      } else {
        addNotification("Wishlist Updated", "Removed drape from your curated wishlist.", "wishlist", true);
        if (user) {
          setWishlistRaw(prev => prev.filter(item => item.productId !== product.id));
        }
      }
      
      // Update local state for guest
      if (!user) {
        setWishlistRaw(JSON.parse(localStorage.getItem("wovenbanaras_wishlist") || "[]"));
      }
    } catch (e: any) {
      addNotification("Error", e.message, "wishlist", true);
    }
  };

  const isInWishlist = (productId: string) => wishlist.some(item => item.id === productId);

  const toggleCompare = async (product: SareeProduct) => {
    try {
      const added = await interactionService.toggleCompareItem(product.id, user?.uid);
      if (added) {
        addNotification("Compare Updated", "Added to your comparison list.", "wishlist");
        setIsCompareModalOpen(true);
        if (user) {
          const newItem = {
            id: Math.random().toString(),
            productId: product.id,
            addedAt: new Date().toISOString()
          };
          setCompareListRaw(prev => [...prev, newItem]);
        }
      } else {
        addNotification("Compare Updated", "Removed from your comparison list.", "wishlist");
        if (user) {
          setCompareListRaw(prev => prev.filter(item => item.productId !== product.id));
        }
      }
      
      if (!user) setCompareListRaw(JSON.parse(localStorage.getItem("wovenbanaras_compare") || "[]"));
    } catch (e: any) {
      addNotification("Error", e.message, "wishlist");
    }
  };

  const isInCompare = (productId: string) => compareList.some(item => item.id === productId);

  const addToRecentlyViewed = React.useCallback(async (productId: string) => {
    try {
      await interactionService.addRecentlyViewed(productId, user?.uid);
      if (user) {
        setRecentlyViewedRaw(prev => {
          const filtered = prev.filter(item => item.productId !== productId);
          return [{ id: Math.random().toString(), productId, viewedAt: new Date().toISOString() }, ...filtered].slice(0, interactionSettings.recentlyViewed.maxItems);
        });
      } else {
        setRecentlyViewedRaw(JSON.parse(localStorage.getItem("wovenbanaras_recently_viewed") || "[]"));
      }
    } catch (e) {}
  }, [user, interactionSettings.recentlyViewed.maxItems]);

  const trackRecentlyViewed = addToRecentlyViewed;

  const clearRecentlyViewed = async () => {
    await interactionService.clearRecentlyViewed(user?.uid);
    setRecentlyViewedRaw([]);
    addNotification("History Cleared", "Recently viewed history cleared.", "system");
  };
  
  const clearCompare = async () => {
    if (!user || !localStorage.getItem("accessToken")) {
      localStorage.removeItem("wovenbanaras_compare");
      setCompareListRaw([]);
    } else {
      await interactionAPI.clearCompare();
      setCompareListRaw([]);
    }
    addNotification("Compare Cleared", "Comparison list cleared.", "wishlist");
  };

  const moveToCart = (product: SareeProduct, color?: { name: string; hex: string }) => {
    // Check stock status / disabled
    if (product.stock <= 0 || product.isDisabled) {
      addNotification("Item Unavailable", "This exquisite Saree is currently unavailable or out of stock.", "wishlist");
      return;
    }
    const selectedColor = color || product.selectedColor || product.colors?.[0] || { name: "Default", hex: "#000000" };
    addToCart(product, selectedColor, 1);
  };

  const buyNow = (product: SareeProduct, color?: { name: string; hex: string }) => {
    // Move to cart
    if (product.stock <= 0 || product.isDisabled) {
      addNotification("Item Unavailable", "This exquisite Saree is currently unavailable or out of stock.", "wishlist");
      return;
    }
    const selectedColor = color || product.selectedColor || product.colors?.[0] || { name: "Default", hex: "#000000" };
    
    addToCart(product, selectedColor, 1);
    
    // Navigate instantly to checkout!
    navigateTo("checkout");
  };

  const clearWishlist = async () => {
    await interactionService.clearWishlist(user?.uid);
    setWishlistRaw([]);
    addNotification("Wishlist Cleared", "Curated wishlist has been emptied.", "wishlist");
  };

  const removeSelectedFromWishlist = async (productIds: string[]) => {
    if (productIds.length === 0) return;
    
    if (!user || !localStorage.getItem("accessToken")) {
      let w = JSON.parse(localStorage.getItem("wovenbanaras_wishlist") || "[]");
      w = w.filter((i: any) => !productIds.includes(i.productId));
      localStorage.setItem("wovenbanaras_wishlist", JSON.stringify(w));
      setWishlistRaw(w);
    } else {
      await Promise.all(productIds.map(pid => wishlistAPI.removeItem(pid)));
      setWishlistRaw(prev => prev.filter(i => !productIds.includes(i.productId)));
    }
    addNotification("Items Removed", "Selected items were removed from your curated wishlist.", "wishlist");
  };

  // Payment Sessions & Order Fulfillment Actions (Real Backend APIs + MySQL Transactions)
  const createPaymentSession = async (
    sessionData: Omit<PaymentSession, "createdAt" | "updatedAt">
  ): Promise<PaymentSession> => {
    const activeUserId = user?.uid || sessionData.userId;
    const sanitizedSessionData = {
      ...sessionData,
      userId: activeUserId,
    };
    const session = await paymentService.createPaymentSession(sanitizedSessionData);
    setPaymentSessions(prev => [session, ...prev.filter(s => s.id !== session.id)]);
    return session;
  };

  const failPaymentSession = async (sessionId: string, reason: string): Promise<void> => {
    await paymentService.updatePaymentSessionStatus(sessionId, "FAILED", null, reason).catch(() => {});
  };

  const abandonPaymentSession = async (sessionId: string): Promise<void> => {
    await paymentService.updatePaymentSessionStatus(sessionId, "ABANDONED").catch(() => {});
  };

  const buildOrderShippingAddress = (shippingAddress: any) => ({
    fullName: shippingAddress?.fullName || shippingAddress?.name || user?.displayName || user?.name || "Customer",
    phone: shippingAddress?.phone || shippingAddress?.mobile || user?.phoneNumber || "0000000000",
    addressLine1:
      shippingAddress?.addressLine1 ||
      shippingAddress?.street ||
      [shippingAddress?.houseNumber, shippingAddress?.street, shippingAddress?.area].filter(Boolean).join(", ") ||
      "Address",
    addressLine2: shippingAddress?.addressLine2 || shippingAddress?.landmark || undefined,
    city: shippingAddress?.city || "",
    state: shippingAddress?.state || "",
    postalCode: shippingAddress?.postalCode || shippingAddress?.zipCode || shippingAddress?.pincode || "",
    country: shippingAddress?.country || "India",
    tag: shippingAddress?.type || "Checkout",
  });

  const buildOrderItemsInput = () =>
    cart.map(item => ({
      productId: item.product.id,
      variantId: (item as any).variantId || undefined,
      sku: item.product.sku,
      selectedColor: item.selectedColor?.name || "Standard",
      quantity: item.quantity,
    }));

  const initiateOnlineOrder = async (
    shippingAddress: any,
    gateway: string,
    codeApplied?: string,
    shippingMethodName?: string,
    idempotencyKey?: string,
    shippingMethodId?: string
  ) => {
    if (!user) throw new Error("Authentication required to complete checkout.");
    if (cart.length === 0) throw new Error("Your shopping cart is empty.");

    const normalizedGateway = String(gateway || "RAZORPAY").toUpperCase();
    const backendGateway =
      normalizedGateway === "STRIPE"
        ? "STRIPE"
        : normalizedGateway === "PAYPAL"
        ? "PAYPAL"
        : "RAZORPAY";

    const response = await orderAPI.create({
      shippingAddress: buildOrderShippingAddress(shippingAddress),
      items: buildOrderItemsInput(),
      couponCode: codeApplied || undefined,
      giftCardId: selectedGiftCard?.id || undefined,
      giftCardCode: selectedGiftCard?.code || undefined,
      shippingMethodId: shippingMethodId && shippingMethodId !== "standard" && shippingMethodId !== "express" ? shippingMethodId : undefined,
      shippingMethodName: shippingMethodName || undefined,
      idempotencyKey: idempotencyKey || undefined,
      paymentGateway: backendGateway,
    });

    const normalizedOrder = normalizeOrderFromApi(response.order);
    return {
      ...response,
      order: normalizedOrder,
    };
  };

  const verifyAndProcessOnlinePayment = async (
    orderId: string,
    gateway: string,
    transactionId: string,
    signatureToken: string,
    extra?: { razorpayOrderId?: string; paymentIntentId?: string; paypalOrderId?: string }
  ): Promise<Order> => {
    if (!user) throw new Error("Authentication required to complete checkout.");

    const upperGateway = String(gateway || "RAZORPAY").toUpperCase();
    const verifyRes = await paymentAPI.verify({
      orderId,
      gateway: upperGateway,
      razorpayOrderId: extra?.razorpayOrderId,
      razorpayPaymentId: upperGateway === "RAZORPAY" ? transactionId : undefined,
      razorpaySignature: upperGateway === "RAZORPAY" ? signatureToken : undefined,
      paymentIntentId: extra?.paymentIntentId || (upperGateway === "STRIPE" ? transactionId : undefined),
      paypalOrderId: extra?.paypalOrderId || (upperGateway === "PAYPAL" ? transactionId : undefined),
    });

    const verifiedOrder = normalizeOrderFromApi(verifyRes.order);
    setOrders(prev => [verifiedOrder, ...prev.filter(o => o.id !== verifiedOrder.id)]);
    setSelectedGiftCard(null);
    await clearCart();
    return verifiedOrder;
  };

  const placeCODOrder = async (
    shippingAddress: any,
    codeApplied?: string,
    _shippingFee: number = 0,
    shippingMethodName: string = "Standard Delivery",
    _estDeliveryDate?: string,
    idempotencyKey?: string,
    shippingMethodId?: string
  ): Promise<Order> => {
    if (!user) throw new Error("Authentication required to place order.");
    if (cart.length === 0) throw new Error("Your shopping cart is empty.");

    const response = await orderAPI.create({
      shippingAddress: buildOrderShippingAddress(shippingAddress),
      items: buildOrderItemsInput(),
      couponCode: codeApplied || undefined,
      giftCardId: selectedGiftCard?.id || undefined,
      giftCardCode: selectedGiftCard?.code || undefined,
      shippingMethodId: shippingMethodId && shippingMethodId !== "standard" && shippingMethodId !== "express" ? shippingMethodId : undefined,
      shippingMethodName,
      idempotencyKey: idempotencyKey || undefined,
      paymentGateway: "COD",
    });

    const createdOrder = normalizeOrderFromApi(response.order);
    setOrders(prev => [createdOrder, ...prev.filter(o => o.id !== createdOrder.id)]);
    setSelectedGiftCard(null);
    await clearCart();
    return createdOrder;
  };

  // Legacy placeOrder wrapper for backward compatibility
  const placeOrder = async (
    shippingAddress: any,
    paymentMethod: string,
    codeApplied?: string,
    shippingFee: number = 0,
    shippingMethodName: string = "Standard Delivery",
    estimatedDeliveryDate: string = "",
    idempotencyKey?: string
  ): Promise<Order> => {
    if (paymentMethod === "cod") {
      return placeCODOrder(shippingAddress, codeApplied, shippingFee, shippingMethodName, estimatedDeliveryDate, idempotencyKey);
    }
    throw new Error("Online payments must initiate a server order and verify payment via /api/payments/verify.");
  };

  const updateOrderStatus = async (orderId: string, status: OrderStatus) => {
    await updateOrderStatusInDB(orderId, status);
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, status } : o));

    if (user) {
      await logActivity({
        adminId: user.uid,
        adminName: user.displayName || user.name,
        action: "ORDER_STATUS_UPDATE",
        details: `Updated order ${orderId} status to ${status}`,
        targetId: orderId,
        targetType: "order"
      });
    }

    addNotification("Shipment Status Altered", `Order ${orderId} is now set to [${status}].`, "order");
  };

  const updateOrder = async (orderId: string, updates: Partial<Order>) => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;

    const newTimelineEntry = {
      status: updates.status || order.status,
      description: `Order status updated to ${updates.status || order.status}`,
      timestamp: new Date().toISOString()
    };
    const updatedTimeline = [...(order.timeline || []), newTimelineEntry];
    const fullUpdates = { ...updates, timeline: updatedTimeline };

    await updateOrderInDB(orderId, fullUpdates);
    setOrders(prev => prev.map(o => o.id === orderId ? { ...o, ...fullUpdates } : o));

    if (updates.status) {
      await sendOrderNotification(orderId, updates.status, order.userId);
    }
  };

  const verifyAndCompleteOnlinePayment = async (pendingOrder: Order, transactionId: string, signatureToken?: string): Promise<Order> => {
    return verifyAndProcessOnlinePayment(
      pendingOrder.id,
      String(pendingOrder.paymentMethod || "RAZORPAY"),
      transactionId,
      signatureToken || ""
    );
  };

  const sendOrderNotification = async (orderId: string, status: OrderStatus, _userId: string) => {
    let title = "";
    let message = "";

    switch (status) {
      case OrderStatus.CONFIRMED:
        title = "Order Confirmed";
        message = `Your Woven Banaras Order #${orderId.slice(0, 8)} has been confirmed and is being prepared with care.`;
        break;
      case OrderStatus.SHIPPED:
        title = "Order Dispatched";
        message = `Order #${orderId.slice(0, 8)} is on its way via Luxury Express. Track your shipment live.`;
        break;
      case OrderStatus.DELIVERED:
        title = "Order Delivered";
        message = `Exquisite choice! Your order #${orderId.slice(0, 8)} has been delivered. We hope it brings you joy.`;
        break;
      case OrderStatus.CANCELLED:
        title = "Order Cancelled";
        message = `Order #${orderId.slice(0, 8)} has been cancelled. Any refund due will be processed shortly.`;
        break;
      case OrderStatus.REFUNDED:
        title = "Refund Processed";
        message = `Refund for Order #${orderId.slice(0, 8)} has been successfully initiated to your original payment mode.`;
        break;
      default:
        title = "Order Update";
        message = `The status of your order #${orderId.slice(0, 8)} has been updated to ${status}.`;
    }

    addNotification(title, message, "order");
  };

  const cancelOrder = async (orderId: string, reason?: string) => {
    const order = orders.find(o => o.id === orderId);
    const cancelledRaw = await orderAPI.cancel(orderId, reason);
    const cancelledOrder = normalizeOrderFromApi(cancelledRaw);

    const timelineEntry = {
      status: "Cancelled",
      description: reason || "Order cancelled by customer.",
      timestamp: new Date().toISOString()
    };

    const updatedTimeline = [...(order?.timeline || cancelledOrder.timeline || []), timelineEntry];

    setOrders(prev => prev.map(o => o.id === orderId ? {
      ...cancelledOrder,
      status: OrderStatus.CANCELLED,
      timeline: updatedTimeline
    } : o));

    addNotification("Order Cancelled", `Order ${cancelledOrder.invoiceNumber || orderId} has been successfully cancelled.`, "order");
  };

  const requestReturn = async (
    orderId: string,
    retDetails: {
      reason: string;
      notes?: string;
      image?: string;
      type: "refund" | "exchange";
      refundMethod: "Original Payment Mode" | "Atelier Credit Wallet";
    }
  ) => {
    const order = orders.find(o => o.id === orderId);
    if (!order) return;
    if (!user) throw new Error("Must be logged in to request a return.");

    await orderAPI.createReturn({
      orderId,
      reason: retDetails.reason,
      comments: retDetails.notes,
      items: order.items,
    });

    const returnStatus = OrderStatus.RETURN_REQUESTED;
    const timelineEntry = {
      status: retDetails.type === "refund" ? "Return Requested" : "Exchange Requested",
      description: `Reason: ${retDetails.reason}. Notes: ${retDetails.notes || "None"}`,
      timestamp: new Date().toISOString()
    };

    const updatedTimeline = [...(order.timeline || []), timelineEntry];
    const returnDetailsObj = {
      ...retDetails,
      status: "Pending" as const,
      createdAt: new Date().toISOString()
    };

    setOrders(prev => prev.map(o => o.id === orderId ? {
      ...o,
      status: returnStatus,
      returnDetails: returnDetailsObj,
      timeline: updatedTimeline
    } : o));

    addNotification("Return Registered", `Your return/exchange request for ${orderId} is registered.`, "order");
  };

  // Notifications helper
  const addNotification = React.useCallback((title: string, message: string, type: AppNotification["type"], toastOnly?: boolean) => {
    // Deduplication check: ignore if same title and message added within last 1500ms
    const now = Date.now();
    if (
      lastNotificationRef.current.title === title &&
      lastNotificationRef.current.message === message &&
      now - lastNotificationRef.current.time < 1500
    ) {
      return;
    }
    lastNotificationRef.current = { title, message, time: now };

    const titleLower = title.toLowerCase();
    const msgLower = message.toLowerCase();
    
    let isToastOnly = toastOnly || false;
    
    // Auto-detect and classify transient notifications
    if (
      type === "cart" ||
      type === "wishlist" ||
      titleLower.includes("cart") ||
      titleLower.includes("wishlist") ||
      titleLower.includes("basket") ||
      titleLower.includes("coupon") ||
      titleLower.includes("promo") ||
      titleLower.includes("voucher") ||
      titleLower.includes("quantity") ||
      titleLower.includes("qty") ||
      titleLower.includes("added to") ||
      titleLower.includes("removed") ||
      msgLower.includes("cart") ||
      msgLower.includes("wishlist") ||
      msgLower.includes("basket") ||
      msgLower.includes("quantity") ||
      msgLower.includes("qty") ||
      msgLower.includes("coupon") ||
      msgLower.includes("voucher") ||
      msgLower.includes("discount code")
    ) {
      // Retain actual persistent order/shipping/billing events
      const isRealOrderEvent = 
        titleLower.includes("order placed") || 
        titleLower.includes("order confirmed") || 
        titleLower.includes("shipped") || 
        titleLower.includes("delivered") || 
        titleLower.includes("cancelled") || 
        titleLower.includes("refund") || 
        titleLower.includes("payment success");
        
      if (!isRealOrderEvent) {
        isToastOnly = true;
      }
    }

    const notif: AppNotification = {
      id: `notif-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      title,
      message,
      type,
      read: false,
      createdAt: new Date().toISOString(),
      toastOnly: isToastOnly
    };
    setNotifications(prev => [notif, ...prev]);
  }, []);

  const markNotificationAsRead = (id: string) => {
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, read: true } : n));
  };

  const clearNotifications = () => {
    setNotifications([]);
  };

  // Admin dynamic updates
  const saveProduct = async (product: SareeProduct) => {
    try {
      const isNew = !products.find(p => p.id === product.id);
      await saveProductToDB(product);
      await refreshAllData();
      
      if (user) {
        await logActivity({
          adminId: user.uid,
          adminName: user.displayName || user.name,
          action: isNew ? "PRODUCT_CREATE" : "PRODUCT_UPDATE",
          details: `${isNew ? "Created" : "Updated"} product: ${product.name} (SKU: ${product.sku})`,
          targetId: product.id,
          targetType: "product"
        });
      }

      addNotification("Catalog Updated", `${product.name} saved successfully inside our Cloud vault.`, "system");
    } catch (err: any) {
      addNotification("Catalog Update Failed", err.message || "Failed to update catalog.", "system");
      throw err;
    }
  };

  const deleteProduct = async (id: string) => {
    try {
      const product = products.find(p => p.id === id);
      await deleteProductFromDB(id);
      await refreshAllData();
      
      if (user && product) {
        await logActivity({
          adminId: user.uid,
          adminName: user.displayName || user.name,
          action: "PRODUCT_DELETE",
          details: `Deleted product: ${product.name} (SKU: ${product.sku})`,
          targetId: id,
          targetType: "product"
        });
      }

      addNotification("Saree Discontinued", `The discontinued design SKU has been archived.`, "system");
    } catch (err: any) {
      addNotification("Discontinuity Failed", err.message || "Failed to discontinue Saree.", "system");
      throw err;
    }
  };

  const saveBanner = async (banner: HomepageBanner) => {
    try {
      await saveBannerToDB(banner);
      addNotification("Banner Updated", `Banner "${banner.title}" has been successfully published.`, "system");
    } catch (err: any) {
      addNotification("Save Failed", err.message || "Failed to save banner.", "system");
      throw err;
    }
  };

  const saveCategory = async (category: ProductCategory) => {
    try {
      const exists = categories.some(c => c.id === category.id);
      const payload = {
        name: category.name,
        slug: category.slug,
        description: category.description || "",
        image: category.imageUrl || "",
        sortOrder: category.displayOrder ?? 0,
        isActive: category.enabled ?? true,
      };
      const saved = exists
        ? await adminAPI.updateCategory(category.id, payload)
        : await adminAPI.createCategory(payload);
      const mapped = mapCategoryFromApi(saved);
      setCategories(prev => {
        const next = exists ? prev.map(c => (c.id === category.id ? mapped : c)) : [...prev, mapped];
        return next.sort((a, b) => (a.displayOrder || 0) - (b.displayOrder || 0));
      });
      invalidateCache("product_categories_all");
      addNotification("Category Saved", `Category "${category.name}" has been successfully updated.`, "system");
    } catch (err: any) {
      addNotification("Save Failed", err.message || "Failed to save category.", "system");
      handleDBError(err, OperationType.WRITE, `admin/categories/${category.id}`);
    }
  };

  const deleteCategory = async (id: string) => {
    const previousCategories = [...categories];
    setCategories(prev => prev.filter(c => c.id !== id));

    try {
      await adminAPI.deleteCategory(id);
      invalidateCache("product_categories_all");
      addNotification("Category Removed", "The category has been permanently deleted.", "system");
    } catch (err: any) {
      setCategories(previousCategories);
      addNotification("Delete Failed", err.message || "Failed to delete category.", "system");
      handleDBError(err, OperationType.DELETE, `admin/categories/${id}`);
    }
  };

  const deleteBanner = async (id: string) => {
    try {
      await deleteBannerFromDB(id);
      addNotification("Banner Removed", "The banner has been permanently deleted.", "system");
    } catch (err: any) {
      addNotification("Delete Failed", err.message, "system");
      throw err;
    }
  };

  const saveOffer = async (offer: Offer) => {
    try {
      await saveOfferToDB(offer);
      await refreshAllData();
      addNotification("Promotional Rules Injected", `Privilege code ${offer.code} established live.`, "system");
    } catch (err: any) {
      addNotification("Promo Injection Failed", err.message || "Failed to inject promotional rules.", "system");
      throw err;
    }
  };

  const saveAnnouncement = async (ann: StoreAnnouncement) => {
    try {
      await saveAnnouncementToDB(ann);
      setAnnouncement(ann);
      addNotification("Announcements Broadcasted", `Marquee ticker text updated live across website headers.`, "system");
    } catch (err: any) {
      addNotification("Broadcast Failed", err.message || "Failed to broadcast announcements.", "system");
      throw err;
    }
  };

  // Marketing CRUD Actions
  const saveCoupon = async (coupon: Coupon) => {
    try {
      const isNew = !coupons.find(c => c.id === coupon.id);
      const payload: any = {
        code: coupon.code,
        description: coupon.description || coupon.name || "",
        discountType: coupon.discountType || (coupon as any).type || "PERCENTAGE",
        discountValue: Number(coupon.discountValue ?? (coupon as any).value ?? 0),
        minOrderAmount: coupon.minOrderAmount != null ? Number(coupon.minOrderAmount) : undefined,
        maxDiscount: (coupon as any).maxDiscountAmount ?? coupon.maxDiscount ?? undefined,
        usageLimit: coupon.usageLimit != null ? Number(coupon.usageLimit) : undefined,
        startDate: coupon.startDate || (coupon as any).validFrom,
        endDate: coupon.endDate || (coupon as any).validUntil || coupon.expiryDate,
        isActive: (coupon as any).isActive ?? (coupon as any).enabled ?? true,
      };

      const saved = isNew
        ? await adminAPI.createCoupon(payload)
        : await adminAPI.updateCoupon(coupon.id, payload);

      const merged = { ...coupon, ...saved, id: saved.id || coupon.id };
      setCoupons(prev => isNew ? [merged, ...prev] : prev.map(c => (c.id === coupon.id ? merged : c)));
      setOffers(prev => (isNew ? [merged as any, ...prev] : prev.map(o => (o.id === coupon.id ? (merged as any) : o))));
      invalidateCache("coupons_all");

      if (user) {
        await logActivity({
          adminId: user.uid,
          adminName: user.displayName || user.name,
          action: isNew ? "COUPON_CREATE" : "COUPON_UPDATE",
          details: `${isNew ? "Created" : "Updated"} coupon: ${coupon.code}`,
          targetId: merged.id,
          targetType: "coupon"
        });
      }
      addNotification("Coupon Saved", `Coupon ${coupon.code} successfully updated in vault.`, "system");
    } catch (err: any) {
      addNotification("Save Failed", err.message || "Failed to save coupon.", "system");
      throw err;
    }
  };

  const deleteCoupon = async (id: string) => {
    try {
      await adminAPI.deleteCoupon(id);
      setCoupons(prev => prev.filter(c => c.id !== id));
      setOffers(prev => prev.filter(o => o.id !== id));
      invalidateCache("coupons_all");
      if (user) {
        await logActivity({
          adminId: user.uid,
          adminName: user.displayName || user.name,
          action: "COUPON_DELETE",
          details: `Deleted coupon: ${id}`,
          targetId: id,
          targetType: "coupon"
        });
      }
      addNotification("Success", "Deleted successfully.", "system");
    } catch (err: any) {
      addNotification("Delete Failed", err.message || "Failed to delete coupon.", "system");
      throw err;
    }
  };

  const duplicateCoupon = async (id: string) => {
    try {
      const coupon = coupons.find(c => c.id === id);
      if (!coupon) throw new Error("Coupon not found");
      
      const newCoupon: Coupon = {
        ...coupon,
        id: `CPN-${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
        code: `${coupon.code}-COPY`,
        name: `${coupon.name} (Copy)`,
        usageCount: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      await saveCoupon(newCoupon);
    } catch (err: any) {
      addNotification("Duplication Failed", err.message || "Failed to duplicate coupon.", "system");
      throw err;
    }
  };

  const saveGiftCard = async (giftCard: GiftCard) => {
    try {
      const isNew = !giftCards.find(g => g.id === giftCard.id);
      const payload = {
        code: giftCard.code,
        initialBalance: giftCard.initialBalance ?? (giftCard as any).amount ?? 0,
        currentBalance: giftCard.currentBalance ?? giftCard.initialBalance ?? (giftCard as any).balance ?? 0,
        expiresAt: giftCard.expiresAt || (giftCard as any).expiryDate || null,
        isActive: (giftCard as any).isActive ?? (giftCard.status ? giftCard.status === "active" : true),
      };

      const saved = isNew
        ? await adminAPI.createGiftCard(payload)
        : await adminAPI.updateGiftCard(giftCard.id, payload);
      const merged = { ...giftCard, ...saved, id: saved.id || giftCard.id };
      setGiftCards(prev => isNew ? [merged, ...prev] : prev.map(g => (g.id === giftCard.id ? merged : g)));

      if (user) {
        await logActivity({
          adminId: user.uid,
          adminName: user.displayName || user.name,
          action: isNew ? "GIFTCARD_CREATE" : "GIFTCARD_UPDATE",
          details: `${isNew ? "Issued" : "Updated"} gift card: ${giftCard.code}`,
          targetId: merged.id,
          targetType: "giftcard"
        });
      }
      addNotification("Success", `Gift card ${giftCard.code} saved successfully.`, "system");
    } catch (err: any) {
      addNotification("Error", err.message || "Unable to save Gift Card.", "system");
      throw err;
    }
  };

  const deleteGiftCard = async (id: string) => {
    try {
      const giftCard = giftCards.find(g => g.id === id);
      await adminAPI.deleteGiftCard(id);
      setGiftCards(prev => prev.filter(g => g.id !== id));
      if (user && giftCard) {
        await logActivity({
          adminId: user.uid,
          adminName: user.displayName || user.name,
          action: "GIFTCARD_DELETE",
          details: `Deleted gift card: ${giftCard.code}`,
          targetId: id,
          targetType: "giftcard"
        });
      }
      addNotification("Success", "Gift Card deleted successfully.", "system");
    } catch (err: any) {
      addNotification("Error", err.message || "Unable to delete Gift Card.", "system");
      throw err;
    }
  };

  const savePromotion = async (promotion: Promotion) => {
    try {
      const isNew = !promotions.find(p => p.id === promotion.id);
      const saved = isNew
        ? await marketingAPI.createPromotion(promotion)
        : await marketingAPI.updatePromotion(promotion.id, promotion);
      setPromotions(prev => isNew ? [saved, ...prev] : prev.map(p => (p.id === promotion.id ? saved : p)));

      if (user) {
        await logActivity({
          adminId: user.uid,
          adminName: user.displayName || user.name,
          action: isNew ? "PROMOTION_CREATE" : "PROMOTION_UPDATE",
          details: `${isNew ? "Created" : "Updated"} promotion: ${promotion.campaignName}`,
          targetId: saved.id || promotion.id,
          targetType: "promotion"
        });
      }
      addNotification("Promotion Saved", `Promotion campaign "${promotion.campaignName}" is now live.`, "system");
    } catch (err: any) {
      addNotification("Save Failed", err.message || "Failed to save promotion.", "system");
      throw err;
    }
  };

  const deletePromotion = async (id: string) => {
    try {
      await marketingAPI.deletePromotion(id);
      setPromotions(prev => prev.filter(p => p.id !== id));
      if (user) {
        await logActivity({
          adminId: user.uid,
          adminName: user.displayName || user.name,
          action: "PROMOTION_DELETE",
          details: `Deleted promotion: ${id}`,
          targetId: id,
          targetType: "promotion"
        });
      }
      addNotification("Success", "Deleted successfully.", "system");
    } catch (err: any) {
      addNotification("Delete Failed", err.message || "Failed to delete promotion.", "system");
      throw err;
    }
  };

  const duplicatePromotion = async (id: string) => {
    try {
      const promotion = promotions.find(p => p.id === id);
      if (!promotion) throw new Error("Promotion not found");
      
      const newPromotion: Promotion = {
        ...promotion,
        id: `PRM-${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
        campaignName: `${promotion.campaignName} (Copy)`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      await savePromotion(newPromotion);
    } catch (err: any) {
      addNotification("Duplication Failed", err.message || "Failed to duplicate promotion.", "system");
      throw err;
    }
  };

  const saveNotificationTemplate = async (template: NotificationTemplate) => {
    try {
      const isNew = !notificationTemplates.find(t => t.id === template.id);
      const saved = isNew
        ? await notificationAPI.createTemplate(template)
        : await notificationAPI.updateTemplate(template.id, template);
      setNotificationTemplates(prev => isNew ? [saved, ...prev] : prev.map(t => (t.id === template.id ? saved : t)));

      if (user) {
        await logActivity({
          adminId: user.uid,
          adminName: user.displayName || user.name,
          action: "TEMPLATE_SAVE",
          details: `Saved ${template.channel} template: ${template.name}`,
          targetId: saved.id || template.id,
          targetType: "notification_template"
        });
      }
      addNotification("Template Saved", "Template successfully updated.", "system");
    } catch (err: any) {
      addNotification("Save Failed", err.message || "Failed to save template.", "system");
      throw err;
    }
  };

  const deleteNotificationTemplate = async (id: string) => {
    try {
      await notificationAPI.deleteTemplate(id);
      setNotificationTemplates(prev => prev.filter(t => t.id !== id));
      if (user) {
        await logActivity({
          adminId: user.uid,
          adminName: user.displayName || user.name,
          action: "TEMPLATE_DELETE",
          details: `Deleted template: ${id}`,
          targetId: id,
          targetType: "notification_template"
        });
      }
      addNotification("Template Removed", "The template has been permanently deleted.", "system");
    } catch (err: any) {
      addNotification("Delete Failed", err.message || "Failed to delete template.", "system");
      throw err;
    }
  };

  const duplicateNotificationTemplate = async (id: string) => {
    try {
      const template = notificationTemplates.find(t => t.id === id);
      if (!template) throw new Error("Template not found");
      
      const newTemplate: NotificationTemplate = {
        ...template,
        id: `TMP-${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
        name: `${template.name} (Copy)`,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      await saveNotificationTemplate(newTemplate);
    } catch (err: any) {
      addNotification("Duplication Failed", err.message || "Failed to duplicate template.", "system");
      throw err;
    }
  };

  const savePushNotification = async (notification: PushNotification) => {
    try {
      const isNew = !pushNotifications.find(p => p.id === notification.id);
      const saved = isNew
        ? await notificationAPI.createPushCampaign(notification)
        : await notificationAPI.updatePushCampaign(notification.id, notification);
      setPushNotifications(prev => isNew ? [saved, ...prev] : prev.map(p => (p.id === notification.id ? saved : p)));

      if (user) {
        await logActivity({
          adminId: user.uid,
          adminName: user.displayName || user.name,
          action: "PUSH_SAVE",
          details: `Saved push notification: ${notification.title}`,
          targetId: saved.id || notification.id,
          targetType: "push_notification"
        });
      }
      addNotification("Push Saved", "Notification campaign successfully saved.", "system");
    } catch (err: any) {
      addNotification("Save Failed", err.message || "Failed to save push notification.", "system");
      throw err;
    }
  };

  const deletePushNotification = async (id: string) => {
    try {
      await notificationAPI.deletePushCampaign(id);
      setPushNotifications(prev => prev.filter(p => p.id !== id));
      if (user) {
        await logActivity({
          adminId: user.uid,
          adminName: user.displayName || user.name,
          action: "PUSH_DELETE",
          details: `Deleted push notification: ${id}`,
          targetId: id,
          targetType: "push_notification"
        });
      }
      addNotification("Success", "Deleted successfully.", "system");
    } catch (err: any) {
      addNotification("Delete Failed", err.message || "Failed to delete push notification.", "system");
      throw err;
    }
  };

  const duplicatePushNotification = async (id: string) => {
    try {
      const push = pushNotifications.find(p => p.id === id);
      if (!push) throw new Error("Push notification not found");
      
      const newPush: PushNotification = {
        ...push,
        id: `PUSH-${Math.random().toString(36).substring(2, 9).toUpperCase()}`,
        title: `${push.title} (Copy)`,
        status: "draft",
        stats: { sent: 0, delivered: 0, opened: 0, clicked: 0, failed: 0 },
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      await savePushNotification(newPush);
    } catch (err: any) {
      addNotification("Duplication Failed", err.message || "Failed to duplicate push.", "system");
      throw err;
    }
  };

  const sendPushNotification = async (id: string) => {
    try {
      const res = await notificationAPI.sendPushCampaign(id);
      const [campaigns, hist] = await Promise.all([
        notificationAPI.getPushCampaigns().catch(() => null),
        notificationAPI.getHistory().catch(() => null),
      ]);
      if (Array.isArray(campaigns)) setPushNotifications(campaigns);
      if (Array.isArray(hist)) setNotificationHistory(hist);
      addNotification("Push Dispatched", `Campaign has been sent to ${res?.recipientCount ?? 0} recipient(s).`, "system");
    } catch (err: any) {
      console.error("Error in sendPushNotification:", err);
      addNotification("Dispatch Failed", err.message || "Failed to initiate push dispatch.", "system");
      throw err;
    }
  };

  const saveScheduledCampaign = async (campaign: ScheduledCampaign) => {
    try {
      const isNew = !scheduledCampaigns.find(c => c.id === campaign.id);
      const saved = isNew
        ? await notificationAPI.createScheduled(campaign)
        : await notificationAPI.updateScheduled(campaign.id, campaign);
      setScheduledCampaigns(prev => isNew ? [saved, ...prev] : prev.map(c => (c.id === campaign.id ? saved : c)));
      addNotification("Campaign Scheduled", "Scheduled campaign updated successfully.", "system");
    } catch (err: any) {
      addNotification("Schedule Failed", err.message || "Failed to save scheduled campaign.", "system");
      throw err;
    }
  };

  const deleteScheduledCampaign = async (id: string) => {
    try {
      await notificationAPI.deleteScheduled(id);
      setScheduledCampaigns(prev => prev.filter(c => c.id !== id));
      if (user) {
        await logActivity({
          adminId: user.uid,
          adminName: user.displayName || user.name,
          action: "CAMPAIGN_CANCEL",
          details: `Cancelled scheduled campaign: ${id}`,
          targetId: id,
          targetType: "scheduled_campaign"
        });
      }
      addNotification("Success", "Deleted successfully.", "system");
    } catch (err: any) {
      addNotification("Delete Failed", err.message || "Failed to delete scheduled campaign.", "system");
      throw err;
    }
  };

  const saveNotificationSettings = async (settings: NotificationSettings) => {
    try {
      const saved = await notificationAPI.saveSettings(settings);
      setNotificationSettings(saved || settings);
      addNotification("Settings Updated", "Notification settings updated.", "system");
    } catch (err: any) {
      addNotification("Save Failed", err.message || "Failed to save settings.", "system");
      throw err;
    }
  };

  const saveTemplate = saveNotificationTemplate;
  const deleteTemplate = (id: string) => deleteNotificationTemplate(id);
  const duplicateTemplate = (id: string) => duplicateNotificationTemplate(id);
  const saveAutomationSettings = (settings: any) => saveNotificationSettings(settings as any);

  const updateInventoryStock = async (productId: string, quantityChange: number, action: string, note?: string) => {
    if (!user || user.role !== "admin") return;
    try {
      await updateInventoryStockDB(productId, quantityChange, action, user.email, note);
      const [invList, histList] = await Promise.all([
        getInventoryFromDB().catch(() => null),
        getInventoryHistoryFromDB().catch(() => null),
      ]);
      if (Array.isArray(invList)) setInventory(invList);
      if (Array.isArray(histList)) setInventoryHistory(histList);
      addNotification("Stock Updated", "Inventory levels and history have been successfully synchronized.", "system");
    } catch (e) {
      console.error("Stock update failed:", e);
      throw e;
    }
  };

  const bulkUpdateStock = async (updates: { productId: string; quantityChange: number; action: string }[]) => {
    if (!user || user.role !== "admin") return;
    try {
      for (const upd of updates) {
        await updateInventoryStockDB(upd.productId, upd.quantityChange, upd.action, user.email);
      }
      const [invList, histList] = await Promise.all([
        getInventoryFromDB().catch(() => null),
        getInventoryHistoryFromDB().catch(() => null),
      ]);
      if (Array.isArray(invList)) setInventory(invList);
      if (Array.isArray(histList)) setInventoryHistory(histList);
      addNotification("Bulk Stock Update", `Successfully updated ${updates.length} items.`, "system");
    } catch (e) {
      console.error("Bulk stock update failed:", e);
      throw e;
    }
  };

  // CMS update functions
  const updateCMSHomepage = async (data: Partial<CMSHomepage>, options?: { silent?: boolean }) => {
    try {
      const updated = await cmsService.updateCMSDoc<CMSHomepage>("cms_homepage", "active", data);
      setCmsHomepage(updated);
      
      if (user) {
        await logActivity({
          adminId: user.uid,
          adminName: user.displayName || user.name,
          action: "CMS_HOMEPAGE_UPDATE",
          details: `Updated CMS Homepage configuration`,
          targetType: "cms"
        });
      }

      if (!options?.silent) {
        addNotification("Homepage Dynamic Update", "Homepage layout and visual banners have been synchronized live.", "system");
      }
    } catch (err: any) {
      if (!options?.silent) {
        addNotification("Homepage CMS Update Failed", err.message || "Failed to save homepage CMS.", "system");
      }
      throw err;
    }
  };

  const updateCMSNavigation = async (data: Partial<CMSNavigation>, options?: { silent?: boolean }) => {
    try {
      const updated = await cmsService.updateCMSDoc<CMSNavigation>("cms_navigation", "active", data);
      setCmsNavigation(updated);
      if (!options?.silent) {
        addNotification("Navigation Layout Altered", "Menu links and header branding updated live.", "system");
      }
    } catch (err: any) {
      if (!options?.silent) {
        addNotification("Navigation CMS Update Failed", err.message || "Failed to save navigation CMS.", "system");
      }
      throw err;
    }
  };

  const updateDesktopHeaderNavigation = async (items: NavigationItem[]) => {
    try {
      const saved = await cmsAPI.saveNavigation("desktop", items);
      setDesktopHeaderNavigation(Array.isArray(saved) ? saved : items);
      invalidateCache("cms_navigation_all");
      addNotification("Header Navigation Updated", "Desktop header links synchronized successfully.", "system");
    } catch (err: any) {
      addNotification("Header Navigation Update Failed", err.message || "Failed to save header links.", "system");
      throw err;
    }
  };

  const updateMobileDrawerNavigation = async (items: NavigationItem[]) => {
    try {
      const saved = await cmsAPI.saveNavigation("mobile_drawer", items);
      setMobileDrawerNavigation(Array.isArray(saved) ? saved : items);
      invalidateCache("cms_navigation_all");
      addNotification("Drawer Navigation Updated", "Mobile drawer links synchronized successfully.", "system");
    } catch (err: any) {
      addNotification("Drawer Navigation Update Failed", err.message || "Failed to save drawer links.", "system");
      throw err;
    }
  };

  const updateMobileBottomNavigation = async (items: NavigationItem[]) => {
    try {
      const saved = await cmsAPI.saveNavigation("mobile_bottom", items);
      setMobileBottomNavigation(Array.isArray(saved) ? saved : items);
      invalidateCache("cms_navigation_all");
      addNotification("Bottom Navigation Updated", "Mobile bottom links synchronized successfully.", "system");
    } catch (err: any) {
      addNotification("Bottom Navigation Update Failed", err.message || "Failed to save bottom links.", "system");
      throw err;
    }
  };

  const updateCMSFooter = async (data: Partial<CMSFooter>, options?: { silent?: boolean }) => {
    try {
      const updated = await cmsService.updateCMSFooter(data);
      setCmsFooter(prev => ({ ...prev, ...updated }));
      if (!options?.silent) {
        addNotification("Footer CMS Saved", "Footer content and settings updated in real time.", "system");
      }
    } catch (err: any) {
      if (!options?.silent) {
        addNotification("Footer CMS Update Failed", err.message || "Failed to save footer CMS.", "system");
      }
      throw err;
    }
  };

  const resetCMSFooter = async () => {
    try {
      await updateCMSFooter(DEFAULT_FOOTER, { silent: true });
      addNotification("Footer Reset", "Footer has been reset to default values.", "system");
    } catch (err: any) {
      addNotification("Footer Reset Failed", err.message || "Failed to reset footer.", "system");
      throw err;
    }
  };

  const updateCMSBranding = async (data: Partial<CMSBranding>, options?: { silent?: boolean }) => {
    try {
      const updated = await cmsService.updateCMSDoc<CMSBranding>("cms_branding", "active", data);
      setCmsBranding(updated);
      if (!options?.silent) {
        addNotification("Brand Assets Synchronized", "Logo, favicon, and splash screen synchronized.", "system");
      }
    } catch (err: any) {
      if (!options?.silent) {
        addNotification("Branding CMS Update Failed", err.message || "Failed to save branding CMS.", "system");
      }
      throw err;
    }
  };

  const updateCMSPolicies = async (data: Partial<CMSPolicies>, options?: { silent?: boolean }) => {
    try {
      const updated = await cmsService.updateCMSDoc<CMSPolicies>("cms_policies", "active", data);
      setCmsPolicies(updated);
      if (!options?.silent) {
        addNotification("Store Policies Modified", "Story drapes and customer service policies refreshed.", "system");
      }
    } catch (err: any) {
      if (!options?.silent) {
        addNotification("Policies CMS Update Failed", err.message || "Failed to save policies CMS.", "system");
      }
      throw err;
    }
  };

  const updateCMSSeo = async (data: Partial<CMSSeo>, options?: { silent?: boolean }) => {
    try {
      const updated = await cmsService.updateCMSDoc<CMSSeo>("cms_seo", "active", data);
      setCmsSeo(updated);
      if (!options?.silent) {
        addNotification("SEO Meta Injected", "Site titles and search crawler metadata updated successfully.", "system");
      }
    } catch (err: any) {
      if (!options?.silent) {
        addNotification("SEO CMS Update Failed", err.message || "Failed to save SEO CMS.", "system");
      }
      throw err;
    }
  };

  const updateCMSSettings = async (data: Partial<CMSSettings>, options?: { silent?: boolean }) => {
    try {
      const updated = await cmsService.updateCMSDoc<CMSSettings>("cms_settings", "active", data);
      setCmsSettings(updated);
      if (!options?.silent) {
        addNotification("Visual Theme Reconfigured", "Accent colors and display typography adjusted.", "system");
      }
    } catch (err: any) {
      if (!options?.silent) {
        addNotification("Settings CMS Update Failed", err.message || "Failed to save settings CMS.", "system");
      }
      throw err;
    }
  };

  
  const updateCMSSearch = async (data: Partial<CMSSearch>, options?: { silent?: boolean }) => {
    try {
      const updated = await cmsService.updateCMSDoc<CMSSearch>("cms_search", "active", data);
      setCmsSearch(updated);
      if (!options?.silent) {
        addNotification("Search Engine Configured", "Trending searches and keywords synchronized.", "system");
      }
    } catch (err: any) {
      if (!options?.silent) {
        addNotification("Search CMS Update Failed", err.message || "Failed to save search CMS.", "system");
      }
      throw err;
    }
  };

  const updateCMSCheckoutConfig = async (data: Partial<CMSCheckoutConfig>, options?: { silent?: boolean }) => {
    try {
      const updated = await cmsService.updateCMSDoc<CMSCheckoutConfig>("cms_checkout_config", "active", data);
      setCmsCheckoutConfig(updated);
      if (!options?.silent) {
        addNotification("Checkout Config Updated", "Delivery parameters and payment configurations have been updated.", "system");
      }
    } catch (err: any) {
      if (!options?.silent) {
        addNotification("Checkout Config Update Failed", err.message || "Failed to save checkout configurations.", "system");
      }
      throw err;
    }
  };

  const updateDrapeSpecTemplate = async (data: DrapeSpecTemplate) => {
    try {
      await cmsService.saveDrapeSpecTemplate(data);
      addNotification("Template Saved", "Drape specifications template updated.", "system");
    } catch (err: any) {
      console.error(err);
      addNotification("Save Failed", "Failed to save template.", "system");
      throw err;
    }
  };

  const updateSplashSettings = async (data: Partial<SplashSettings>, options?: { silent?: boolean }) => {
    try {
      const payload = {
        ...splashSettings,
        ...data,
        updatedAt: new Date().toISOString()
      };
      const saved = await cmsAPI.saveConfig("splash_settings", payload, true);
      setSplashSettings({ ...DEFAULT_SPLASH_SETTINGS, ...(saved || payload) });
      invalidateCache("splash_settings_config");
      if (!options?.silent) {
        addNotification("Splash Settings Updated", "Splash screen custom settings saved.", "system");
      }
    } catch (err: any) {
      if (!options?.silent) {
        addNotification("Splash Settings Update Failed", err.message || "Failed to save splash settings.", "system");
      }
      throw err;
    }
  };

  const resetSplashSettings = async () => {
    try {
      const resetPayload = { ...DEFAULT_SPLASH_SETTINGS, updatedAt: new Date().toISOString() };
      await cmsAPI.saveConfig("splash_settings", resetPayload, false);
      setSplashSettings(resetPayload);
      invalidateCache("splash_settings_config");
      addNotification("Splash Reset", "Restored original built-in default splash screen settings.", "system");
    } catch (err: any) {
      addNotification("Splash Reset Failed", err.message || "Failed to reset splash settings.", "system");
      throw err;
    }
  };

  const loadStoreSettings = async () => {
    try {
      const data = await fetchWithCache("store_settings_main", async () => {
        const remote = await cmsAPI.getConfig("store_settings").catch(() => null);
        return remote && typeof remote === "object" ? remote : {};
      }, {}, TTL_SETTINGS);

      if (data) {
        if (data.general) setStoreSettingsGeneral(prev => ({ ...prev, ...data.general }));
        if (data.features) {
          setStoreSettingsFeatures(prev => ({ ...prev, ...data.features }));
          if (typeof data.features.isReviewsEnabled === "boolean") setIsReviewsEnabled(data.features.isReviewsEnabled);
        }
        if (data.branding) setStoreSettingsBranding(prev => ({ ...prev, ...data.branding }));
        if (data.localization) setStoreSettingsLocalization(prev => ({ ...prev, ...data.localization }));
        if (data.status) setStoreSettingsStatus(prev => ({ ...prev, ...data.status }));
        if (data.social) setStoreSettingsSocial(prev => ({ ...prev, ...data.social }));
        if (data.email) setStoreSettingsEmail(prev => ({ ...prev, ...data.email }));
        if (data.notifications) setStoreSettingsNotifications(prev => ({ ...prev, ...data.notifications }));
        if (data.security) setStoreSettingsSecurity(prev => ({ ...prev, ...data.security }));
        if (data.homepage) setStoreSettingsHomepage(prev => ({ ...prev, ...data.homepage }));
        if (data.navigation) setStoreSettingsNavigation(prev => ({ ...prev, ...data.navigation }));
        if (data.footer) setStoreSettingsFooter(prev => ({ ...prev, ...data.footer }));
        if (data.seo) setStoreSettingsSEO(prev => ({ ...prev, ...data.seo }));
        if (data.analytics) setStoreSettingsAnalytics(prev => ({ ...prev, ...data.analytics }));
        if (data.integrations) setStoreSettingsIntegrations(prev => ({ ...prev, ...data.integrations }));
        if (data.taxes) setStoreSettingsTaxes(prev => ({ ...prev, ...data.taxes }));
        if (data.media) setStoreSettingsMedia(prev => ({ ...prev, ...data.media }));
      }
      return data;
    } catch (err) {
      console.error("Error loading store settings:", err);
    }
  };

  const updateStoreSettingsSection = async (section: string, data: any, options?: { silent?: boolean }) => {
    try {
      await cmsAPI.saveConfig("store_settings", { [section]: data }, true);

      invalidateCache("store_settings");
      invalidateCache("store_settings_main");
      await loadStoreSettings();

      if (!options?.silent) {
        addNotification("Store Settings Saved", `${section.toUpperCase()} configuration saved.`, "system");
      }
    } catch (err: any) {
      console.error(`Store settings save failed for ${section}:`, err);
      if (!options?.silent) {
        addNotification("Save Settings Failed", err.message || `Failed to commit ${section} settings.`, "system");
      }
      handleDBError(err, OperationType.WRITE, `cms/config/store_settings/${section}`);
      throw err;
    }
  };

  const updateStoreSettingsGeneral = async (data: Partial<StoreSettingsGeneral>, options?: { silent?: boolean }) => updateStoreSettingsSection("general", data, options);

  const updateStoreSettingsFeatures = async (data: Partial<StoreSettingsFeatures>, options?: { silent?: boolean }) => {
    const mergedFeatures = { ...storeSettingsFeatures, ...data };
    await updateStoreSettingsSection("features", mergedFeatures, options);
    if (typeof data.isReviewsEnabled === "boolean") {
      setIsReviewsEnabled(data.isReviewsEnabled);
    }
  };

  const updateReviewsEnabled = async (enabled: boolean) => {
    try {
      await updateStoreSettingsFeatures({ isReviewsEnabled: enabled }, { silent: true });
      setIsReviewsEnabled(enabled);
      addNotification("Reviews System Updated", `Product Reviews have been successfully ${enabled ? "enabled" : "disabled"}.`, "system");
    } catch (err: any) {
      addNotification("Save Failed", err.message || "Failed to update review settings.", "system");
      throw err;
    }
  };

  const updateStoreSettingsBranding = async (data: Partial<StoreSettingsBranding>, options?: { silent?: boolean }) => updateStoreSettingsSection("branding", data, options);
  const updateStoreSettingsLocalization = async (data: Partial<StoreSettingsLocalization>, options?: { silent?: boolean }) => updateStoreSettingsSection("localization", data, options);
  const updateStoreSettingsStatus = async (data: Partial<StoreSettingsStatus>, options?: { silent?: boolean }) => updateStoreSettingsSection("status", data, options);
  const updateStoreSettingsSocial = async (data: Partial<StoreSettingsSocial>, options?: { silent?: boolean }) => updateStoreSettingsSection("social", data, options);
  const updateStoreSettingsEmail = async (data: Partial<StoreSettingsEmail>, options?: { silent?: boolean }) => updateStoreSettingsSection("email", data, options);
  const updateStoreSettingsNotifications = async (data: Partial<StoreSettingsNotifications>, options?: { silent?: boolean }) => updateStoreSettingsSection("notifications", data, options);
  const updateStoreSettingsSecurity = async (data: Partial<StoreSettingsSecurity>, options?: { silent?: boolean }) => updateStoreSettingsSection("security", data, options);
  const updateStoreSettingsHomepage = async (data: Partial<StoreSettingsHomepage>, options?: { silent?: boolean }) => updateStoreSettingsSection("homepage", data, options);
  const updateStoreSettingsNavigation = async (data: Partial<StoreSettingsNavigation>, options?: { silent?: boolean }) => updateStoreSettingsSection("navigation", data, options);
  const updateStoreSettingsFooter = async (data: Partial<StoreSettingsFooter>, options?: { silent?: boolean }) => updateStoreSettingsSection("footer", data, options);
  const updateStoreSettingsSEO = async (data: Partial<StoreSettingsSEO>, options?: { silent?: boolean }) => updateStoreSettingsSection("seo", data, options);
  const updateStoreSettingsAnalytics = async (data: Partial<StoreSettingsAnalytics>, options?: { silent?: boolean }) => updateStoreSettingsSection("analytics", data, options);
  const updateStoreSettingsIntegrations = async (data: Partial<StoreSettingsIntegrations>, options?: { silent?: boolean }) => updateStoreSettingsSection("integrations", data, options);
  const updateStoreSettingsTaxes = async (data: Partial<StoreSettingsTaxes>, options?: { silent?: boolean }) => updateStoreSettingsSection("taxes", data, options);
  const updateStoreSettingsMedia = async (data: Partial<StoreSettingsMedia>, options?: { silent?: boolean }) => updateStoreSettingsSection("media", data, options);

  const updateAuthSettings = async (data: Partial<AuthSettings>) => {
    try {
      const merged = { ...authSettings, ...data };
      const saved = await cmsAPI.saveConfig("auth_settings", merged, true);
      setAuthSettings(saved || merged);
      invalidateCache("settings_authentication");
      addNotification("Auth Settings Saved", "Dynamic authentication features updated successfully.", "system");
    } catch (err: any) {
      addNotification("Auth Settings Save Failed", err.message || "Failed to save authentication settings.", "system");
      throw err;
    }
  };

  const updatePaymentGateway = async (gatewayId: string, data: Partial<PaymentGatewaySettings>) => {
    try {
      const existingList = paymentGateways.length > 0 ? paymentGateways : DEFAULT_GATEWAYS;
      const found = existingList.some(g => g.id === gatewayId);
      const updatedList = found
        ? existingList.map(g => (g.id === gatewayId ? { ...g, ...data } : g))
        : [...existingList, { id: gatewayId, ...data } as PaymentGatewaySettings];

      const gatewaysMap: Record<string, any> = {};
      updatedList.forEach(gw => {
        gatewaysMap[gw.id] = gw;
      });

      await paymentAPI.updateSettings({ gateways: gatewaysMap, gatewaysList: updatedList });
      setPaymentGateways(updatedList);
      invalidateCache("payment_gateways_checkout");
      addNotification("Payment Gateway Saved", `${gatewayId.toUpperCase()} settings saved.`, "system");
    } catch (err: any) {
      addNotification("Gateway Save Failed", err.message || `Failed to save ${gatewayId} settings.`, "system");
      throw err;
    }
  };

  const updatePaymentCheckoutSettings = async (data: Partial<PaymentCheckoutSettings>) => {
    try {
      const merged = { ...paymentCheckoutSettings, ...data };
      await paymentAPI.updateSettings({ checkout: merged });
      setPaymentCheckoutSettings(merged);
      invalidateCache("payment_gateways_checkout");
      addNotification("Payment Checkout Config Saved", "Checkout parameters saved.", "system");
    } catch (err: any) {
      addNotification("Checkout Config Save Failed", err.message || "Failed to save payment checkout config.", "system");
      throw err;
    }
  };

  const createPaymentTransaction = async (tx: Omit<PaymentTransaction, "id" | "createdAt">): Promise<PaymentTransaction> => {
    try {
      const saved = await paymentAPI.createLog({
        orderId: (tx as any).orderId,
        gateway: (tx as any).gateway || "SYSTEM",
        event: "PAYMENT_TRANSACTION",
        status: (tx as any).status || "SUCCESS",
        amount: (tx as any).amount,
        transactionId: (tx as any).transactionId || (tx as any).gatewayTransactionId,
        payload: tx,
      });
      return {
        ...tx,
        id: saved.id,
        createdAt: saved.createdAt || new Date().toISOString(),
      };
    } catch (err: any) {
      console.error("Error creating payment transaction in DB:", err);
      throw err;
    }
  };

  const createPaymentLog = async (log: Omit<PaymentLog, "id">): Promise<PaymentLog> => {
    try {
      const saved = await paymentAPI.createLog({
        orderId: (log as any).orderId,
        gateway: (log as any).gateway || "SYSTEM",
        event: (log as any).event || (log as any).action || "PAYMENT_EVENT",
        status: (log as any).status || "INFO",
        amount: (log as any).amount,
        transactionId: (log as any).transactionId,
        payload: (log as any).payload || log,
      });
      const result: PaymentLog = {
        ...log,
        id: saved.id,
      };
      setPaymentLogs(prev => [result, ...prev]);
      return result;
    } catch (err: any) {
      console.error("Error creating payment log in DB:", err);
      throw err;
    }
  };

  const createRefund = async (ref: Omit<Refund, "id" | "createdAt">): Promise<Refund> => {
    try {
      const saved = await paymentAPI.createRefund({
        orderId: ref.orderId,
        paymentId: (ref as any).paymentId,
        userId: (ref as any).userId,
        amount: ref.amount,
        reason: ref.reason,
        status: (ref.status || "PENDING").toUpperCase(),
        method: (ref as any).method || "ORIGINAL",
      });
      const mapped: Refund = {
        ...ref,
        id: saved.id,
        status: (String(saved.status || ref.status || "pending").toLowerCase()) as any,
        createdAt: saved.createdAt || new Date().toISOString(),
      };
      setRefunds(prev => [mapped, ...prev]);
      addNotification("Refund Registered", `Refund of ID ${mapped.id} created for order ${ref.orderId}.`, "system");
      return mapped;
    } catch (err: any) {
      console.error("Error creating refund in DB:", err);
      throw err;
    }
  };

  const updateRefundStatus = async (refundId: string, status: "pending" | "completed" | "failed") => {
    try {
      await paymentAPI.updateRefundStatus(refundId, status.toUpperCase());
      setRefunds(prev => prev.map(r => (r.id === refundId ? { ...r, status } : r)));
      addNotification("Refund Status Altered", `Refund ${refundId} marked as [${status.toUpperCase()}].`, "system");
    } catch (err: any) {
      console.error("Error updating refund status:", err);
      throw err;
    }
  };
  
  return (
    <AppContext.Provider
      value={{
        globalError: null,
        activeThemeName,
        previewThemeName,
        customThemes,
        currentThemeConfig,
        previewTheme,
        clearThemePreview,
        applyTheme,
        saveCustomTheme,
        deleteCustomTheme,

        currentRoute,
        navigateTo,
        selectedProduct,
        products,
        offers,
        banners,
        announcement,
        orders,
        cart,
        saveForLater,
        wishlist,
        user,
        setUser,
        notifications,
        searchQuery,
        setSearchQuery,
        selectedFilter,
        setSelectedFilter,
        logout,
        updateProfileAddress,
        addUserAddress,
        updateUserAddress,
        deleteUserAddress,
        setDefaultUserAddress,
        addToCart,
        removeFromCart,
        updateCartQty,
        clearCart,
        removeSelectedFromCart,
        moveToSaveForLater,
        moveFromSaveForLaterToCart,
        removeFromSaveForLater,
        toggleWishlist,
        isInWishlist,
        moveToCart,
        buyNow,
        clearWishlist,
        removeSelectedFromWishlist,
        compareList,
        recentlyViewed,
        toggleCompare,
        isInCompare,
        clearCompare,
        trackRecentlyViewed,
        clearRecentlyViewed,
        interactionSettings,
        placeOrder,
        verifyAndCompleteOnlinePayment,
        updateOrderStatus,
        updateOrder,
        cancelOrder,
        requestReturn,
        addNotification,
        markNotificationAsRead,
        clearNotifications,
        saveProduct,
        deleteProduct,
        saveBanner,
        deleteBanner,
        saveOffer,
        saveAnnouncement,
        refreshAllData,

        // Marketing
        coupons,
        giftCards,
        promotions,
        saveCoupon,
        deleteCoupon,
        duplicateCoupon,
        saveGiftCard,
        deleteGiftCard,
        customerGiftCards,
        redeemGiftCard,
        applyGiftCard,
        selectedGiftCard,
        savePromotion,
        deletePromotion,
        duplicatePromotion,

        // Automation & Push
        notificationTemplates,
        pushNotifications,
        scheduledCampaigns,
        notificationHistory,
        notificationSettings,
        savePushNotification,
        deletePushNotification,
        duplicatePushNotification,
        sendPushNotification,
        saveNotificationTemplate,
        deleteNotificationTemplate,
        duplicateNotificationTemplate,
        saveScheduledCampaign,
        deleteScheduledCampaign,
        saveNotificationSettings,

        // Legacy compatibility
        emailTemplates,
        smsTemplates,
        whatsappTemplates,
        automationHistory,
        automationSettings,
        saveTemplate,
        deleteTemplate,
        duplicateTemplate,
        saveAutomationSettings,

        inventory,
        inventoryHistory,
        updateInventoryStock,
        bulkUpdateStock,
        categories,
        saveCategory,
        deleteCategory,
        isLoading,
        cmsHomepage,
        cmsNavigation,
        desktopHeaderNavigation,
        mobileDrawerNavigation,
        mobileBottomNavigation,
        cmsFooter,
        cmsBranding,
        cmsPolicies,
        cmsSeo,
        cmsSettings,
        cmsSearch,
        cmsCheckoutConfig,
        splashSettings,
        drapeSpecTemplate,
        updateCMSHomepage,
        updateCMSNavigation,
        updateDesktopHeaderNavigation,
        updateMobileDrawerNavigation,
        updateMobileBottomNavigation,
        updateCMSFooter,
        resetCMSFooter,
        updateCMSBranding,
        updateCMSPolicies,
        updateCMSSeo,
        updateCMSSettings,
        updateCMSSearch,
        updateCMSCheckoutConfig,
        updateDrapeSpecTemplate,
        updateSplashSettings,
        resetSplashSettings,
        isSearchOverlayOpen,
        setIsSearchOverlayOpen,
        isCompareModalOpen,
        setIsCompareModalOpen,
        searchHistory,
        clearSearchHistory,
        addToSearchHistory,
        
        // Store Settings States
        storeSettingsGeneral,
        storeSettingsFeatures,
        isReviewsEnabled,
        storeSettingsBranding,
        storeSettingsLocalization,
        storeSettingsStatus,
        storeSettingsSocial,
        storeSettingsEmail,
        storeSettingsNotifications,
        storeSettingsSecurity,
        storeSettingsHomepage,
        storeSettingsNavigation,
        storeSettingsFooter,
        storeSettingsSEO,
        storeSettingsAnalytics,
        storeSettingsIntegrations,
        storeSettingsTaxes,
        storeSettingsMedia,
        authSettings,

        // Store Settings Actions
        loadStoreSettings,
        updateStoreSettingsSection,
        updateStoreSettingsGeneral,
        updateStoreSettingsFeatures,
        updateReviewsEnabled,
        updateStoreSettingsBranding,
        updateStoreSettingsLocalization,
        updateStoreSettingsStatus,
        updateStoreSettingsSocial,
        updateStoreSettingsEmail,
        updateStoreSettingsNotifications,
        updateStoreSettingsSecurity,
        updateStoreSettingsHomepage,
        updateStoreSettingsNavigation,
        updateStoreSettingsFooter,
        updateStoreSettingsSEO,
        updateStoreSettingsAnalytics,
        updateStoreSettingsIntegrations,
        updateStoreSettingsTaxes,
        updateStoreSettingsMedia,
        updateAuthSettings,

        // Payment states and actions
        paymentGateways,
        paymentCheckoutSettings,
        paymentLogs,
        refunds,
        paymentSessions,
        payments,
        createPaymentSession,
        failPaymentSession,
        abandonPaymentSession,
        initiateOnlineOrder,
        verifyAndProcessOnlinePayment,
        placeCODOrder,
        updatePaymentGateway,
        updatePaymentCheckoutSettings,
        createPaymentTransaction,
        createPaymentLog,
        createRefund,
        updateRefundStatus,
        loyaltySettings,
        
        addToRecentlyViewed,
        loadMoreProducts,
        hasMoreProducts,
        loadMoreOrders,
        hasMoreOrders,
        debouncedSearchQuery: debouncedSearch
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) throw new Error("useApp must be used within an AppProvider.");
  return context;
};
