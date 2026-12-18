/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum SareeFabric {
  BANARASI_SILK = "Banarasi Silk",
  KANCHIPURAM_SILK = "Kanchipuram Silk",
  CHANDERI = "Chanderi Cotton Silk",
  ORGANZA = "Premium Organza",
  GEORGETTE = "Pure Georgette",
  CHIPPON = "Luxury Chiffon",
  LINEN = "Premium Linen",
}

export enum SareeWeave {
  HANDLOOM_ZARI = "Handloom Kadwa Zari",
  JAQUARD_BROCADE = "Jacquard Brocade",
  PRINTED_WARP = "Digital Warp Print",
  CHIKANKARI = "Handcrafted Chikankari",
}

export interface StockHistoryItem {
  date: string;
  change: number;
  note: string;
}

export interface ProductVariant {
  id: string;
  colorName?: string;
  colorHex?: string;
  size?: string;
  fabricVariant?: string;
  sku: string;
  price: number;
  stock: number;
  images: string[];
}

export interface ProductCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  imageUrl?: string;
  displayOrder: number;
  enabled: boolean;
  createdAt: string;
}
export interface ProductSpecTemplateItem {
  id: string;
  label: string;
  defaultValue: string;
  enabled: boolean;
  required: boolean;
  sortOrder: number;
}

export interface DrapeSpecField {
  id: string;
  label: string;
  defaultValue: string;
}

export interface DrapeSpecTemplate {
  fields: DrapeSpecField[];
  updatedAt?: string;
}

export interface ProductSpecTemplate extends CMSBaseDocument {
  items: ProductSpecTemplateItem[];
}

export interface ProductSpecification {
  label: string;
  value: string;
  enabled: boolean;
  required: boolean;
  sortOrder: number;
}

export interface SareeProduct {
  id: string;
  name: string;
  sku: string;
  price: number;
  discountPrice?: number;
  fabric: SareeFabric;
  weave: SareeWeave;
  collection: string; // e.g. "The Zara Atelier Edit", "Summer Noir", "Imperial Gold"
  description: string;
  images: string[];
  colors: { name: string; hex: string }[];
  blouseIncluded: boolean;
  sareeLength: string; // e.g. "5.5 Meters"
  blouseLength: string; // e.g. "0.8 Meters"
  careInstructions: string;
  rating: number;
  reviewCount: number;
  isBestSeller: boolean;
  isNewArrival: boolean;
  stock: number;
  tags: string[];
  createdAt: string;
  isDisabled?: boolean;
  addedAt?: string;
  selectedColor?: { name: string; hex: string };
  // Enterprise Extensions
  slug?: string;
  barcode?: string;
  brand?: string;
  category?: string;
  subcategory?: string;
  occasion?: string;
  shortDescription?: string;
  countryOfOrigin?: string;
  costPrice?: number;
  mrp?: number;
  originalPrice?: number;
  compareAtPrice?: number;
  discountPercent?: number;
  discount?: number;
  taxClass?: string;
  variants?: ProductVariant[];
  videoUrl?: string;
  reservedStock?: number;
  lowStockAlert?: number;
  backorder?: boolean;
  stockHistory?: StockHistoryItem[];
  status?: "draft" | "published" | "hidden" | "archived";
  isArchived?: boolean;
  isDeleted?: boolean;
  isTrending?: boolean;
  isFeatured?: boolean;
  isSale?: boolean;
  isLimitedEdition?: boolean;
  specifications?: ProductSpecification[];
  drapeSpecifications?: Record<string, string>;
}

export interface Address {
  id: string;
  name: string;
  mobile: string;
  altMobile?: string;
  pincode: string;
  houseNumber: string;
  street: string;
  landmark?: string;
  area: string;
  city: string;
  state: string;
  country: string;
  type: "Home" | "Office" | "Other";
  isDefault: boolean;
}

export interface UserProfile {
  uid: string;
  name: string;
  displayName: string | null; // Keep for compatibility
  email: string;
  phone?: string;
  phoneNumber?: string;
  photoURL?: string | null;
  photoUrl?: string | null;
  loginMethod?: "email_otp" | "mobile_otp" | "google" | "password" | string;
  emailVerified?: boolean;
  isEmailVerified: boolean;
  phoneVerified?: boolean;
  role: "admin" | "customer";
  status: "active" | "suspended" | "pending";
  lastLogin?: string;
  wishlistCount?: number;
  totalOrders?: number;
  loyaltyPoints?: number;
  address?: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
  addresses?: Address[];
  notificationPreferences?: {
    orderUpdates?: boolean;
    offersPromotions?: boolean;
    wishlistAlerts?: boolean;
    backInStockAlerts?: boolean;
    priceDropAlerts?: boolean;
  };
  loyalty?: {
    points: number;
    tier: string;
    referralCode: string;
    referralCount: number;
    giftCardBalance: number;
    walletBalance: number;
    nextTierPoints: number;
  };
  privacySettings?: {
    marketingEmail?: boolean;
    marketingSms?: boolean;
    marketingPostal?: boolean;
  };
  createdAt: string;
  updatedAt: string;
}

export interface AuthState {
  isAuthenticated: boolean;
  user: UserProfile | null;
  isLoading: boolean;
  error: string | null;
}

export interface AuthSettings {
  // LOGIN METHODS
  googleLogin: boolean;
  emailOtp: boolean;
  mobileOtp: boolean;
  emailPassword: boolean;
  guestCheckout: boolean;
  allowMultipleLoginMethods?: boolean;
  enableEmailLogin?: boolean;
  enableMobileLogin?: boolean;
  enableGoogleLogin?: boolean;
  enableGuestCheckout?: boolean;

  // OTP SETTINGS
  enableEmailOtp?: boolean;
  enableSmsOtp?: boolean;
  otpLength?: 4 | 6;
  otpExpiry?: number; // Minutes (e.g., 5)
  resendTimer?: number; // Seconds (e.g., 60)
  maxAttempts?: number; // Number (e.g., 3)

  // PROVIDERS
  emailProvider?: "smtp" | "resend" | "sendgrid";
  smsProvider?: "msg91" | "fast2sms" | "twilio";
  otpProvider?: "msg91" | "fast2sms" | "twilio" | "custom";

  // SECURITY
  forceEmailVerification?: boolean;
  forceMobileVerification?: boolean;
  enableRateLimiting?: boolean;
  enableAutoLock?: boolean;
  enableLoginLogs?: boolean;
  enableDeviceTracking?: boolean;

  // BOT PROTECTION
  enableRecaptcha?: boolean;
  recaptchaSiteKey?: string;
  recaptchaSecretKey?: string;
  enableTurnstile?: boolean;
  turnstileSiteKey?: string;
  turnstileSecretKey?: string;

  // BLACKLISTS
  blockedEmails?: string[];
  blockedPhones?: string[];
  blockedIps?: string[];

  // GATEWAY CREDENTIAL CONFIGURATIONS
  msg91?: any;
  fast2sms?: any;
  twilio?: any;
  custom?: any;
  smtp?: any;
  resend?: any;
  sendgrid?: any;
}

export interface CartItem {
  product: SareeProduct;
  selectedColor: { name: string; hex: string };
  quantity: number;
}

export enum OrderStatus {
  PENDING = "Pending",
  CONFIRMED = "Confirmed",
  PROCESSING = "Processing",
  PACKED = "Packed",
  SHIPPED = "Shipped",
  OUT_FOR_DELIVERY = "Out for Delivery",
  DELIVERED = "Delivered",
  CANCELLED = "Cancelled",
  RETURN_REQUESTED = "Return Requested",
  RETURNED = "Returned",
  REFUNDED = "Refunded",
  EXCHANGED = "Exchanged",
  PAID = "Paid",
  PENDING_CONFIRMATION = "Pending Confirmation",
}

export interface HomepageBanner {
  id: string;
  title: string;
  subtitle?: string;
  description?: string;
  desktopImage: string;
  mobileImage?: string;
  buttonText?: string;
  buttonUrl?: string;
  buttonStyle?: "primary" | "secondary" | "outline" | "ghost";
  textAlignment: "left" | "center" | "right";
  overlayColor: string;
  overlayOpacity: number;
  position: "hero" | "middle" | "bottom";
  displayOrder: number;
  enabled: boolean;
  startDate?: string;
  endDate?: string;
  createdAt: string;
  updatedAt: string;
  updatedBy?: string;
}

export interface HomepageHero {
  id: string;
  title: string;
  subtitle: string;
  buttonText: string;
  buttonUrl: string;
  desktopImageUrl: string;
  mobileImageUrl: string;
  enabled: boolean;
  updatedAt: string;
}

export interface HomepageCategory {
  id: string;
  title: string;
  slug: string;
  imageUrl: string;
  displayOrder: number;
  enabled: boolean;
}

export interface HomepageFeaturedProduct {
  id: string;
  productId: string;
  displayOrder: number;
  enabled: boolean;
}

export interface HomepageCollection {
  id: string;
  title: string;
  products: string[];
  displayStyle: 'grid' | 'carousel';
  enabled: boolean;
  displayOrder: number;
}

export interface HomepageAbout {
  id: string;
  heading: string;
  content: string;
  imageUrl: string;
  enabled: boolean;
}

export interface HomepageInstagram {
  id: string;
  title: string;
  images: string[];
  enabled: boolean;
}

export interface HomepageTestimonial {
  id: string;
  customerName: string;
  customerPhoto: string;
  rating: number;
  review: string;
  enabled: boolean;
  displayOrder: number;
}

export interface HomepageNewsletter {
  id: string;
  heading: string;
  description: string;
  buttonText: string;
  enabled: boolean;
}

export interface OrderItem {
  productId: string;
  productName: string;
  productImage: string;
  sku: string;
  price: number;
  selectedColor: string;
  quantity: number;
  variantId?: string;
}

export interface Order {
  id: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  items: OrderItem[];
  subtotal: number;
  shippingFee: number;
  discount: number;
  tax?: number;
  discountCode?: string;
  total: number;
  giftCardId?: string;
  giftCardCode?: string;
  giftCardAmount?: number;
  giftCardRemainingBalance?: number;
  status: OrderStatus;
  paymentStatus?: "Paid" | "Refunded" | "Pending" | "COD" | "Failed" | "COD Pending";
  fulfillmentStatus?: string;
  paymentMethod: "card" | "netbanking" | "upi" | "cod";
  shippingMethod?: string;
  invoiceNumber?: string;
  shippingAddress: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
  billingAddress?: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
  createdAt: string;
  updatedAt?: string;
  estimatedDelivery: string;
  tracking?: {
    courier: string;
    trackingNumber: string;
    trackingUrl: string;
    estimatedDeliveryDate?: string;
  };
  timeline?: {
    status: string;
    description: string;
    timestamp: string;
  }[];
  internalNotes?: string;
  returnDetails?: {
    reason: string;
    notes?: string;
    image?: string;
    type: "refund" | "exchange";
    status: "Pending" | "Approved" | "Rejected" | "Completed";
    refundMethod?: "Original Payment Mode" | "Atelier Credit Wallet";
    createdAt: string;
    resolvedAt?: string;
  };
}

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  type: "order" | "offer" | "system" | "wishlist" | "cart";
  read: boolean;
  createdAt: string;
  toastOnly?: boolean;
}

export interface Offer {
  id: string;
  code: string;
  title: string;
  description: string;
  discountType: "percentage" | "fixed";
  discountValue: number;
  maxDiscountAmount?: number;
  minPurchaseAmount?: number;
  startDate?: string;
  expiresAt: string;
  isActive: boolean;
  usageLimit?: number;
  usedCount?: number;
  perCustomerLimit?: number;
  applicableCategories?: string[];
  applicableProducts?: string[];
  excludedProducts?: string[];
}

export interface CMSBanner {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  linkText: string;
  isActive: boolean;
  displayOrder: number;
}

export interface StoreAnnouncement {
  id: string;
  text: string;
  isActive: boolean;
}

export interface AdminAnalytics {
  totalRevenue: number;
  totalOrders: number;
  totalCustomers: number;
  conversionRate: number; // percentage
  salesByFabric: { fabric: string; value: number }[];
  recentSalesTrend: { date: string; amount: number }[];
}

export interface ActivityLog {
  id: string;
  adminId: string;
  adminName: string;
  action: string; // e.g. "PRODUCT_CREATE", "ORDER_UPDATE", "LOGIN"
  details: string;
  targetId?: string;
  targetType?: string;
  timestamp: string;
}

export interface SearchSettings {
  isEnabled: boolean;
  autocompleteEnabled: boolean;
  maxResults: number;
  analyticsEnabled: boolean;
}

export interface SearchHistory {
  id: string;
  keyword: string;
  userId?: string;
  timestamp: string;
}

export interface TrendingSearch {
  id: string;
  keyword: string;
  score: number;
}

export interface PopularSearch {
  id: string;
  keyword: string;
  count: number;
}

export interface SearchAnalytics {
  id: string;
  keyword: string;
  count: number;
  hasResults: boolean;
  timestamp: string;
}

export interface Synonym {
  id: string;
  word: string;
  synonyms: string[];
}

export interface WishlistSettings {
  isEnabled: boolean;
  maxItems: number;
}

export interface CompareSettings {
  isEnabled: boolean;
  maxItems: number;
}

export interface RecentlyViewedSettings {
  isEnabled: boolean;
  maxItems: number;
}

export interface WishlistItem {
  productId: string;
  addedAt: string;
  userId?: string;
}

export interface ProductReview {
  id: string;
  productId: string;
  userId: string;
  userName: string;
  rating: number; // 1-5
  title: string;
  text: string;
  comment?: string;
  images?: string[];
  isVerifiedPurchase: boolean;
  helpfulCount: number;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  adminReply?: string;
  isAnonymous?: boolean;
  recommend?: boolean;
  reported?: boolean;
  pinned?: boolean;
  featured?: boolean;
}

export interface CompareItem {
  productId: string;
  addedAt: string;
  userId?: string;
}

export interface RecentlyViewedItem {
  productId: string;
  viewedAt: string;
  userId?: string;
}

// ==========================================
// MARKETING & PROMOTIONS
// ==========================================

export interface Coupon {
  id: string;
  code: string;
  name: string;
  description?: string;
  discountType: "percentage" | "fixed_amount";
  discountValue: number;
  freeShipping: boolean;
  minOrderValue?: number;
  maxDiscount?: number;
  usageLimit?: number;
  usagePerCustomer?: number;
  validFrom: string;
  validUntil: string;
  applicableCategories?: string[];
  applicableProducts?: string[];
  excludedProducts?: string[];
  excludedCategories?: string[];
  customerEligibility: "all" | "first_time" | "vip";
  autoApply: boolean;
  enabled: boolean;
  status: "active" | "scheduled" | "expired" | "disabled";
  usageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface GiftCard {
  id: string;
  title: string;
  code: string;
  description: string;
  amount: number;
  currency: string;
  status: "active" | "expired" | "redeemed" | "disabled";
  expiryDate: string;
  usageLimit: number;
  usedCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface GiftCardTransaction {
  id: string;
  customerGiftCardId: string;
  orderId: string;
  amount: number;
  type: "redeem" | "refund" | "admin_adjustment";
  timestamp: string;
  userId: string;
  remainingBalance: number;
}

export interface CustomerGiftCard {
  id: string;
  userId: string;
  giftCardId: string;
  code: string;
  title: string;
  description?: string;
  originalAmount: number;
  remainingBalance: number;
  currency: string;
  redeemedAt: string;
  expiryDate: string;
  status: "active" | "used" | "expired" | "disabled";
  usageHistory: {
    orderId: string;
    amountUsed: number;
    timestamp: string;
  }[];
}

export interface Promotion {
  id: string;
  campaignName: string;
  bannerImage: string;
  startDate: string;
  endDate: string;
  targetProducts?: string[];
  targetCategories?: string[];
  discountRules: {
    type: "buy_x_get_y" | "flat_discount" | "category_discount" | "free_shipping";
    value?: number;
    buyQty?: number;
    getQty?: number;
  };
  priority: number;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CouponHistory {
  id: string;
  userId: string;
  couponCode: string;
  orderId: string;
  discountAmount: number;
  timestamp: string;
}

// ==========================================
// COMMUNICATION & AUTOMATION
// ==========================================

export type NotificationChannel = "email" | "sms" | "whatsapp" | "push";

export interface NotificationTemplate {
  id: string;
  name: string;
  event: string;
  subject?: string; // For Email
  content: string;
  channel: NotificationChannel;
  enabled: boolean;
  variables: string[];
  createdAt: string;
  updatedAt: string;
}

export type NotificationSegmentType = "all" | "specific" | "vip" | "new" | "city" | "state" | "history" | "loyalty" | "interest";

export interface NotificationSegment {
  type: NotificationSegmentType;
  targetIds?: string[]; // userIds
  value?: string; // Generic value field (city name, loyalty tier, etc)
  city?: string;
  state?: string;
  minSpend?: number;
  loyaltyLevel?: string;
  interests?: string[]; // Category or Collection IDs
}

export interface NotificationStats {
  sent: number;
  delivered: number;
  opened: number;
  clicked: number;
  failed: number;
}

export interface PushNotification {
  id: string;
  title: string;
  message: string;
  bannerImage?: string;
  icon?: string;
  actionUrl?: string; // Unified deep link/action
  deepLink?: string;
  buttonText?: string;
  buttonUrl?: string;
  priority: "high" | "normal";
  sound: string;
  segment: NotificationSegment;
  schedule: {
    type: "immediate" | "scheduled" | "recurring";
    scheduledTime?: string;
    recurringPattern?: "daily" | "weekly" | "monthly";
  };
  status: "draft" | "scheduled" | "sending" | "sent" | "failed";
  stats: NotificationStats;
  createdAt: string;
  updatedAt: string;
  sentBy: string;
}

export interface NotificationHistory {
  id: string;
  title?: string;
  message?: string;
  recipient: string;
  channel: NotificationChannel;
  templateId?: string;
  templateName?: string;
  status: "queued" | "sent" | "delivered" | "failed" | "opened" | "clicked";
  sentTime: string;
  deliveredTime?: string;
  openedTime?: string;
  clickedTime?: string;
  failedReason?: string;
  orderId?: string;
  userId?: string;
  clickCount: number;
  metadata?: Record<string, any>;
}

export interface ScheduledCampaign {
  id: string;
  name: string;
  notificationId: string;
  scheduledAt: string;
  recurring: boolean;
  pattern?: "daily" | "weekly" | "monthly";
  lastRun?: string;
  nextRun?: string;
  status: "active" | "completed" | "paused";
  createdAt: string;
  updatedAt: string;
}

export interface NotificationSettings {
  id: string;
  fcmWebKey?: string;
  fcmServerKey?: string; // Should be handled server-side ideally
  fcmEnabled: boolean;
  instantSending: boolean;
  retryFailed: boolean;
  maxRetries: number;
  delayMinutes: number;
  globalEnabled: boolean;
  emailEnabled: boolean;
  smsEnabled: boolean;
  whatsappEnabled: boolean;
  pushEnabled: boolean;
  updatedAt: string;
}

export type AutomationSettings = NotificationSettings; // Backward compatibility

export type AppRoute =
  | "splash"
  | "home"
  | "login"
  | "register"
  | "forgot-password"
  | "categories"
  | "product-details"
  | "wishlist"
  | "cart"
  | "checkout"
  | "orders"
  | "search"
  | "notifications"
  | "profile"
  | "settings"
  | "install"
  | "admin-login"
  | "admin-dashboard"
  | "admin-products"
  | "admin-orders"
  | "admin-customers"
  | "admin-inventory"
  | "admin-analytics"
  | "admin-offers"
  | "admin-coupons"
  | "admin-gift-cards"
  | "admin-promotions"
  | "admin-push-notifications"
  | "admin-notification-templates"
  | "admin-notification-history"
  | "admin-scheduled-campaigns"
  | "admin-marketing"
  | "admin-email-automation"
  | "admin-sms-automation"
  | "admin-whatsapp-automation"
  | "admin-automation-settings"
  | "admin-settings"
  | "admin-delivery"
  | "admin-cms"
  | "admin-banners"
  | "admin-notifications"
  | "admin-diagnostics"
  | "admin-payment-gateway"
  | "admin-backup-restore"
  | "admin-support"
  | "admin-theme"
  | "admin-reports"
  | "admin-categories"
  | "admin-reviews"
  | "admin-loyalty"
  | "admin-search"
  | "admin-interactions"
  | "admin-whatsapp"
  | "compare"
  | "support"
  | "unknown";

export type CMSDocumentStatus = "draft" | "published" | "archived";

export interface CMSBaseDocument {
  id: string;
  title: string;
  slug: string;
  status: CMSDocumentStatus;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy: string;
  version: number;
}

export interface CMSHeroBanner {
  title: string;
  subtitle: string;
  imageUrl: string;
  buttonText: string;
  buttonLink: string;
}

export interface CMSPromotion {
  id: string;
  title: string;
  subtitle: string;
  imageUrl: string;
  link: string;
  isActive: boolean;
}

export interface CMSHomepageSection {
  id: string;
  type: "hero" | "announcement" | "featured_collections" | "new_arrivals" | "trending_sarees" | "best_sellers" | "flash_sale" | "categories" | "promotional_banner" | "bottom_banners" | "recently_viewed" | "footer";
  enabled: boolean;
  sortOrder: number;
  title: string;
  subtitle: string;
}

export interface CMSHomepage extends CMSBaseDocument {
  bannerSliderInterval?: number;
  heroBanner: CMSHeroBanner;
  promotions: CMSPromotion[];
  announcement: {
    text: string;
    isActive: boolean;
  };
  aboutTeaser: {
    title: string;
    content: string;
    imageUrl: string;
  };
  sections?: CMSHomepageSection[];
}

export interface CMSNavLink {
  id?: string;
  label: string;
  path: string;
  order?: number;
  icon?: string;
  enabled?: boolean;
  visibility?: "both" | "guest" | "login" | "mobile" | "desktop" | "tablet" | "desktop_tablet" | "desktop_mobile" | "tablet_mobile" | "all" | string;
  isExternal?: boolean;
  section?: "main" | "customer" | "support" | "about" | "desktop" | "drawer" | "bottom" | string;
  items?: CMSNavLink[];
  userVisibility?: "everyone" | "guest" | "login" | "admin" | "manager" | string;
  menuType?: "internal" | "external" | "category" | "collection" | "product" | "cms" | "policy" | "blog" | "custom" | string;
  featureFlag?: "wishlist" | "lottery" | "coupons" | "offers" | "blog" | "none" | string;
}

export interface CMSNavigation extends CMSBaseDocument {
  logoUrl: string;
  links: CMSNavLink[];
  megaMenuEnabled?: boolean;
  searchOverlayEnabled?: boolean;
  breadcrumbsEnabled?: boolean;
  stickyHeaderEnabled?: boolean;
  megaMenuConfig?: any;
}

export interface NavigationItem {
  id: string;
  title: string;
  slug: string;
  icon: string;
  iconLibrary: string; // e.g. "Lucide", "Material Symbols", "Heroicons", etc.
  type: string;        // e.g. "internal", "external", "category", etc.
  parentId: string | null;
  order: number;
  badge: string;
  visibility: string;
  enabled: boolean;
  roles: string[];
  openInNewTab: boolean;
  children: NavigationItem[];
}

export interface CMSFooterLinkGroup {
  heading: string;
  items: { label: string; url: string }[];
}

export interface CMSFooterCooperative {
  name: string;
  description: string;
}

export interface CMSFooterCollectionLink {
  id: string;
  title: string;
  icon?: string;
  url: string;
  openNewTab: boolean;
  visible: boolean;
  order: number;
}

export interface CMSFooterWeaverCard {
  id: string;
  title: string;
  description: string;
  image?: string;
  order: number;
}

export interface CMSFooterNavItem {
  id: string;
  label: string;
  url: string;
  openNewTab: boolean;
  visible: boolean;
  group?: string;
  order: number;
}

export interface CMSFooterSocialLinks {
  enabled?: boolean;
  instagram?: string;
  facebook?: string;
  youtube?: string;
  pinterest?: string;
  twitter?: string;
  whatsapp?: string;
  telegram?: string;
  linkedin?: string;
  threads?: string;
}

export interface CMSFooterPaymentIcons {
  enabled?: boolean;
  upi?: boolean;
  visa?: boolean;
  mastercard?: boolean;
  rupay?: boolean;
  paytm?: boolean;
  gpay?: boolean;
  phonepe?: boolean;
  amazonpay?: boolean;
  applepay?: boolean;
  cod?: boolean;
}

export interface CMSFooterContact {
  enabled?: boolean;
  phone?: string;
  email?: string;
  whatsapp?: string;
  address?: string;
  businessHours?: string;
  googleMapsUrl?: string;
}

export interface CMSFooterMobileConfig {
  differentLayout?: boolean;
  collapsibleSections?: boolean;
  accordionDefaultOpen?: boolean;
  stickyNewsletter?: boolean;
}

export interface CMSFooterSectionOrder {
  id: string;
  name: string;
  enabled: boolean;
  order: number;
}

export interface CMSFooterSubscriber {
  id: string;
  email: string;
  subscribedAt: string;
  source?: string;
}

export interface CMSFooterClickEvent {
  id?: string;
  linkLabel: string;
  linkUrl: string;
  timestamp: string;
}

export interface CMSFooter extends CMSBaseDocument {
  // General Controls
  enabled?: boolean;
  stickyFooter?: boolean;
  storeName?: string;
  storeDescription?: string;
  copyrightText?: string;
  backgroundColor?: string;
  textColor?: string;
  accentColor?: string;
  logoUrl?: string;

  // Newsletter Section
  newsletterSection?: {
    enabled: boolean;
    heading: string;
    description: string;
    placeholder: string;
    buttonText: string;
    successMessage: string;
    connectFirebase: boolean;
  };

  // Collections Section
  collectionsSection?: {
    enabled: boolean;
    title: string;
    links: CMSFooterCollectionLink[];
  };

  // Weaver / Craftsmanship Section
  weaverSection?: {
    enabled: boolean;
    title: string;
    cards: CMSFooterWeaverCard[];
  };

  // Certified Handloom Banner
  handloomBanner?: {
    enabled: boolean;
    icon: string;
    text: string;
    backgroundColor: string;
    textColor: string;
  };

  // Privilege Club
  privilegeClub?: {
    enabled: boolean;
    heading: string;
    description: string;
    ctaButton: string;
    ctaLink: string;
  };

  // Footer Navigation
  footerNavLinks?: CMSFooterNavItem[];

  // Social Media
  socialMedia?: CMSFooterSocialLinks;

  // Payment Icons
  paymentIcons?: CMSFooterPaymentIcons;

  // Contact
  contactInfo?: CMSFooterContact;

  // Mobile Footer
  mobileConfig?: CMSFooterMobileConfig;

  // Section Drag & Drop Order
  sectionOrders?: CMSFooterSectionOrder[];

  // Legacy fields for backward compatibility
  aboutTitle?: string;
  aboutText?: string;
  certifiedText?: string;
  collectionsTitle?: string;
  links?: CMSFooterLinkGroup[];
  cooperativesTitle?: string;
  cooperativesList?: CMSFooterCooperative[];
  newsletterTitle?: string;
  newsletterText?: string;
  newsletterPlaceholder?: string;
  privacyPolicyText?: string;
  artisanCreditsText?: string;
  termsOfUseText?: string;
  socialLinks?: {
    facebook?: string;
    instagram?: string;
    twitter?: string;
    pinterest?: string;
    youtube?: string;
    linkedin?: string;
    telegram?: string;
  };
}

export interface CMSBranding extends CMSBaseDocument {
  logoUrl: string;
  faviconUrl: string;
  splashImageUrl: string;
  brandName: string;
  tagline: string;
}

export interface SplashSettings {
  id?: string;
  enabled: boolean;
  isDefault: boolean;
  logoUrl: string;
  backgroundColor: string;
  loadingText: string;
  loadingAnimation: "slide" | "spin" | "pulse" | "none";
  imageUrl: string;
  updatedAt: string;
}

export interface CMSPolicies extends CMSBaseDocument {
  aboutUs: string;
  contactUs: {
    email: string;
    phone: string;
    address: string;
  };
  privacyPolicy: string;
  returnPolicy: string;
  shippingPolicy: string;
  termsAndConditions: string;
  faq: { id: string; question: string; answer: string }[];
}

export interface CMSSeo extends CMSBaseDocument {
  siteTitle: string;
  metaTitle: string;
  metaDescription: string;
  keywords: string;
  ogImage: string;
  favicon: string;
  canonicalUrl: string;
}

export interface CMSSettings extends CMSBaseDocument {
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  fontFamily: string;
}

export interface CMSSearch extends CMSBaseDocument {
  trendingSearches: string[];
  popularKeywords: string[];
  searchSuggestions: string[];
  bannerTitle: string;
  bannerSubtitle: string;
}

export interface CMSCheckoutConfig extends CMSBaseDocument {
  standardDeliveryFee: number;
  expressDeliveryFee: number;
  freeShippingThreshold: number;
  allowedPaymentMethods: string[];
  orderStatusRules: Record<string, any>;
  requireAccountForCheckout: boolean;
  enableGuestCheckout: boolean;
  orderNotesEnabled: boolean;
}

export enum InventoryStatus {
  IN_STOCK = "In Stock",
  LOW_STOCK = "Low Stock",
  OUT_OF_STOCK = "Out of Stock",
  DISCONTINUED = "Discontinued",
}

export interface InventoryItem {
  id: string; // productId
  productId: string;
  sku: string;
  currentStock: number;
  reservedStock: number;
  availableStock: number;
  lowStockLimit: number;
  status: InventoryStatus;
  warehouse?: string;
  warehouseLocation?: string;
  lastUpdated: string;
  updatedBy: string;
  productName: string; 
  productImage: string;
  category?: string;
}

export interface InventoryHistory {
  id: string;
  productId: string;
  action: string;
  quantity: number;
  previousStock: number;
  newStock: number;
  updatedBy: string;
  timestamp: string;
  note?: string;
}

export interface MediaLibrary {
  id: string;
  name: string;
  folder: string;
  type: string;
  url: string;
  storagePath: string;
  size: number;
  width?: number;
  height?: number;
  uploadedBy: string;
  uploadedAt: string;
  lastUsed?: string;
  status: string;
}

export interface InventoryDashboardStats {
  totalItems: number;
  outOfStock: number;
  lowStock: number;
  totalValue?: number;
}

export interface StoreSettingsGeneral {
  storeName: string;
  storeTagline: string;
  storeDescription: string;
  businessEmail: string;
  supportEmail: string;
  phoneNumber: string;
  whatsappNumber: string;
  websiteUrl: string;
  businessAddress: string;
  businessHours: string;
}

export interface StoreSettingsFeatures {
  isGiftCardsEnabled: boolean;
  isLoyaltyEnabled: boolean;
  isReviewsEnabled: boolean;
  isWishlistEnabled: boolean;
  isPincodeCheckerEnabled?: boolean;
}

export interface PincodeRule {
  id: string;
  pincode: string;
  city: string;
  state: string;
  country: string;
  deliveryAvailable: boolean;
  codAvailable: boolean;
  expressAvailable: boolean;
  estimatedDays: string;
  shippingCharge: number;
  freeShippingAbove: number;
  priority: number;
  notes?: string;
  active: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface DeliveryRequest {
  id: string;
  name: string;
  email: string;
  phone: string;
  pincode: string;
  productId?: string;
  productName?: string;
  status: "pending" | "reviewed" | "notified";
  createdAt: string;
  notes?: string;
}

export interface StoreSettingsBranding {
  storeLogo: string;
  mobileLogo: string;
  adminLogo: string;
  favicon: string;
  splashLogo: string;
  browserTitle: string;
  browserDescription: string;
  appIcon: string;
  defaultPlaceholderImage: string;
  headerDisplayType?: "logo" | "logo_name" | "name" | "text" | "both";
}

export interface StoreSettingsLocalization {
  country: string;
  state: string;
  city: string;
  language: string;
  currency: string;
  currencySymbol: string;
  timeZone: string;
  dateFormat: string;
  timeFormat: string;
  weightUnit: string;
  dimensionUnit: string;
}

export interface StoreSettingsStatus {
  storeOpen: boolean;
  maintenanceMode: boolean;
  maintenanceMessage: string;
  comingSoonMode: boolean;
  comingSoonTitle: string;
  comingSoonDescription: string;
}

export interface StoreSettingsSocial {
  facebook: string;
  instagram: string;
  xTwitter: string;
  youtube: string;
  pinterest: string;
  linkedin: string;
  whatsapp: string;
  telegram: string;
}

export interface StoreSettingsEmail {
  supportEmail: string;
  salesEmail: string;
  orderEmail: string;
  newsletterEmail: string;
  replyToEmail: string;
}

export interface StoreSettingsNotifications {
  enableEmailNotifications: boolean;
  enableOrderNotifications: boolean;
  enableCustomerNotifications: boolean;
  enableNewsletter: boolean;
}

export interface StoreSettingsSecurity {
  sessionTimeout: number;
  maxLoginAttempts: number;
  autoLogout: boolean;
  adminActivityLog: boolean;
}

export interface StoreSettingsHomepage {
  heroTitle: string;
  heroSubtitle: string;
  bannerText: string;
  enableCarousel: boolean;
  autoPlayInterval: number;
  featuredCategoryCount: number;
}

export interface StoreSettingsNavigation {
  headerStyle: "minimal" | "classic" | "centered";
  stickyHeader: boolean;
  enableMobileBottomBar: boolean;
  searchBarPosition: "header" | "drawer" | "both";
  showCategoryIcons: boolean;
}

export interface StoreSettingsFooter {
  copyrightText: string;
  showSocialLinks: boolean;
  showPaymentBadges: boolean;
  newsletterTitle: string;
  newsletterSubtitle: string;
}

export interface StoreSettingsSEO {
  metaTitle: string;
  metaKeywords: string;
  metaDescription: string;
  ogImage: string;
  googleSiteVerification: string;
  robotsTxt: string;
}

export interface StoreSettingsAnalytics {
  googleAnalyticsId: string;
  facebookPixelId: string;
  enableTracking: boolean;
  logUserSearches: boolean;
  trackCartEvents: boolean;
}

export interface StoreSettingsIntegrations {
  whatsappWidgetEnabled: boolean;
  googleMapsApiKey: string;
  webhookUrl: string;
  smtpHost: string;
  smtpPort: number;
  whatsappApiKey?: string;
  shiprocketToken?: string;
}

export interface StoreSettingsTaxes {
  taxEnabled: boolean;
  taxPercentage: number;
  taxIncludedInPrice: boolean;
  hsnCodeRequired: boolean;
  defaultTaxName: string;
}

export interface StoreSettingsMedia {
  maxUploadSizeMb: number;
  allowedImageFormats: string;
  enableImageOptimization: boolean;
  defaultCompressQuality: number;
  enableWebpCompression?: boolean;
}

export const DEFAULT_STORE_SETTINGS_GENERAL: StoreSettingsGeneral = {
  storeName: "Woven Banaras",
  storeTagline: "The Pinnacle of Handwoven Luxury",
  storeDescription: "Exquisite handloom sarees crafted for timeless elegance",
  businessEmail: "info@wovenbanaras.com",
  supportEmail: "support@wovenbanaras.com",
  phoneNumber: "+91 98765 43210",
  whatsappNumber: "+91 98765 43210",
  websiteUrl: "https://www.wovenbanaras.com",
  businessAddress: "Atelier Woven Banaras, Varanasi, Uttar Pradesh, India",
  businessHours: "Mon - Sat: 10:00 AM - 08:00 PM"
};

export const DEFAULT_STORE_SETTINGS_BRANDING: StoreSettingsBranding = {
  storeLogo: "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&q=80&w=300",
  mobileLogo: "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&q=80&w=300",
  adminLogo: "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&q=80&w=300",
  favicon: "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&q=80&w=32",
  splashLogo: "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&q=80&w=600",
  browserTitle: "Woven Banaras | Finest Handloom Artistry",
  browserDescription: "Experience authentic Kanchipuram, Banarasi, and Organza luxury sarees directly from master weavers.",
  appIcon: "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&q=80&w=150",
  defaultPlaceholderImage: "https://images.unsplash.com/photo-1601924994987-69e26d50dc26?auto=format&fit=crop&q=80&w=600",
  headerDisplayType: "logo"
};

export const DEFAULT_STORE_SETTINGS_LOCALIZATION: StoreSettingsLocalization = {
  country: "India",
  state: "Uttar Pradesh",
  city: "Varanasi",
  language: "English",
  currency: "INR",
  currencySymbol: "₹",
  timeZone: "Asia/Kolkata (GMT+5:30)",
  dateFormat: "DD/MM/YYYY",
  timeFormat: "12-hour (hh:mm AM/PM)",
  weightUnit: "kg",
  dimensionUnit: "cm"
};

export const DEFAULT_STORE_SETTINGS_STATUS: StoreSettingsStatus = {
  storeOpen: true,
  maintenanceMode: false,
  maintenanceMessage: "Atelier Woven Banaras is currently upgrading its digital looms. We will return shortly with our latest signature edits.",
  comingSoonMode: false,
  comingSoonTitle: "The Next Masterwork is Coming",
  comingSoonDescription: "A curated collection of vintage gold zari and Kanchipuram heavy silks is currently being loaded onto the drapes. Stay tuned."
};

export const DEFAULT_STORE_SETTINGS_SOCIAL: StoreSettingsSocial = {
  facebook: "https://facebook.com/wovenbanaras",
  instagram: "https://instagram.com/wovenbanaras",
  xTwitter: "https://x.com/wovenbanaras",
  youtube: "https://youtube.com/wovenbanaras",
  pinterest: "https://pinterest.com/wovenbanaras",
  linkedin: "https://linkedin.com/company/wovenbanaras",
  whatsapp: "https://wa.me/919876543210",
  telegram: "https://t.me/wovenbanaras"
};

export const DEFAULT_STORE_SETTINGS_EMAIL: StoreSettingsEmail = {
  supportEmail: "support@wovenbanaras.com",
  salesEmail: "sales@wovenbanaras.com",
  orderEmail: "orders@wovenbanaras.com",
  newsletterEmail: "newsletter@wovenbanaras.com",
  replyToEmail: "no-reply@wovenbanaras.com"
};

export const DEFAULT_STORE_SETTINGS_FEATURES: StoreSettingsFeatures = {
  isGiftCardsEnabled: true,
  isLoyaltyEnabled: true,
  isReviewsEnabled: true,
  isWishlistEnabled: true,
  isPincodeCheckerEnabled: true
};

export const DEFAULT_STORE_SETTINGS_NOTIFICATIONS: StoreSettingsNotifications = {
  enableEmailNotifications: true,
  enableOrderNotifications: true,
  enableCustomerNotifications: true,
  enableNewsletter: true
};

export const DEFAULT_STORE_SETTINGS_SECURITY: StoreSettingsSecurity = {
  sessionTimeout: 30,
  maxLoginAttempts: 5,
  autoLogout: true,
  adminActivityLog: true
};

export const DEFAULT_STORE_SETTINGS_HOMEPAGE: StoreSettingsHomepage = {
  heroTitle: "Woven Banaras Luxury Sarees",
  heroSubtitle: "Handwoven elegance direct from master artisans",
  bannerText: "Complimentary Express Domestic Shipping on All Heritage Handloom Orders",
  enableCarousel: true,
  autoPlayInterval: 5000,
  featuredCategoryCount: 6
};

export const DEFAULT_STORE_SETTINGS_NAVIGATION: StoreSettingsNavigation = {
  headerStyle: "classic",
  stickyHeader: true,
  enableMobileBottomBar: true,
  searchBarPosition: "header",
  showCategoryIcons: true
};

export const DEFAULT_STORE_SETTINGS_FOOTER: StoreSettingsFooter = {
  copyrightText: "© 2026 Woven Banaras. All Rights Reserved.",
  showSocialLinks: true,
  showPaymentBadges: true,
  newsletterTitle: "Join Our Private Salon",
  newsletterSubtitle: "Receive private previews of new handloom drops and silk edits."
};

export const DEFAULT_STORE_SETTINGS_SEO: StoreSettingsSEO = {
  metaTitle: "Woven Banaras | Luxury Handloom Sarees",
  metaKeywords: "banarasi saree, handloom sarees, silk saree, luxury saree, Varanasi handloom",
  metaDescription: "Explore authentic Banarasi, Kanchipuram, and Organza luxury sarees handcrafted by master weavers.",
  ogImage: "https://images.unsplash.com/photo-1617627143750-d86bc21e42bb?auto=format&fit=crop&q=80&w=1200",
  googleSiteVerification: "",
  robotsTxt: "User-agent: *\nAllow: /"
};

export const DEFAULT_STORE_SETTINGS_ANALYTICS: StoreSettingsAnalytics = {
  googleAnalyticsId: "",
  facebookPixelId: "",
  enableTracking: true,
  logUserSearches: true,
  trackCartEvents: true
};

export const DEFAULT_STORE_SETTINGS_INTEGRATIONS: StoreSettingsIntegrations = {
  whatsappWidgetEnabled: true,
  googleMapsApiKey: "",
  webhookUrl: "",
  smtpHost: "smtp.gmail.com",
  smtpPort: 587
};

export const DEFAULT_STORE_SETTINGS_TAXES: StoreSettingsTaxes = {
  taxEnabled: true,
  taxPercentage: 5,
  taxIncludedInPrice: true,
  hsnCodeRequired: true,
  defaultTaxName: "GST"
};

export const DEFAULT_STORE_SETTINGS_MEDIA: StoreSettingsMedia = {
  maxUploadSizeMb: 10,
  allowedImageFormats: "image/jpeg, image/png, image/webp",
  enableImageOptimization: true,
  defaultCompressQuality: 85
};

// ==========================================
// PAYMENT GATEWAY & CHECKOUT SYSTEM MODELS
// ==========================================

export interface PaymentGatewaySettings {
  id: string; // e.g., 'cod', 'razorpay', 'stripe', 'paypal', 'phonepe', 'gpay', 'upi', 'bank_transfer'
  name: string;
  description: string;
  enabled: boolean;
  sandboxMode: boolean;
  liveMode: boolean;
  apiKey: string;
  secretKey: string;
  webhookSecret: string;
  merchantId: string;
  logo: string;
  sortOrder: number;

  // UPI specific settings
  upiId?: string;
  qrCode?: string;
  merchantName?: string;
  paymentInstructions?: string;

  // Bank transfer specific settings
  bankName?: string;
  accountHolder?: string;
  accountNumber?: string;
  ifscCode?: string;
  branch?: string;

  // Custom & Advanced settings
  isCustom?: boolean;
  gatewayType?: string;
  statusTab?: "draft" | "published";
  whatsAppNumber?: string;
  confirmationMessage?: string;
  availableCountries?: string[];
  availableStates?: string[];
  minOrderAmount?: number;
  maxOrderAmount?: number;
  requireScreenshot?: boolean;
  requireTransactionId?: boolean;
  autoApprove?: boolean;
  manualVerification?: boolean;
}

export type PaymentSessionStatus = "PENDING" | "PAID" | "FAILED" | "ABANDONED" | "AWAITING_PAYMENT";

export interface PaymentSession {
  id: string;
  userId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  cartItems: CartItem[];
  subtotal: number;
  shippingFee: number;
  discount: number;
  discountCode?: string | null;
  giftCardId?: string | null;
  giftCardCode?: string | null;
  giftCardAmount?: number;
  tax: number;
  total: number;
  currency: string;
  gateway: string;
  status: PaymentSessionStatus;
  shippingAddress: Address | any;
  billingAddress: Address | any;
  shippingMethod: string;
  estimatedDelivery?: string;
  createdAt: string;
  updatedAt: string;
  expiresAt: string;
  orderId?: string | null;
  failureReason?: string;
}

export interface PaymentRecord {
  id: string;
  sessionId?: string;
  orderId?: string;
  userId: string;
  customerId: string;
  customerName?: string;
  customerEmail?: string;
  gateway: string;
  transactionId: string;
  amount: number;
  currency: string;
  status: "PAID" | "PENDING" | "FAILED" | "REFUNDED" | "COD_PENDING" | "CANCELLED" | "ABANDONED";
  signatureVerified: boolean;
  failureReason?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface PaymentCheckoutSettings {
  defaultPaymentMethod: string;
  allowMultiplePayments: boolean;
  autoSelectLastUsed: boolean;
  minOrderAmount: number;
  maxOrderAmount: number;
  codCharges: number;
  codCities: string;
}

export interface PaymentTransaction {
  id: string;
  orderId: string;
  customerId: string;
  gateway: string;
  transactionId: string;
  amount: number;
  status: "success" | "pending" | "failed" | "refunded";
  createdAt: string;
  failureReason?: string;
}

export interface PaymentLog {
  id: string;
  sessionId?: string;
  orderId: string;
  customerId: string;
  gateway: string;
  transactionId: string;
  amount: number;
  status: string;
  paymentTime: string;
  failureReason?: string;
}

export interface Refund {
  id: string;
  orderId: string;
  transactionId: string;
  amount: number;
  status: "pending" | "completed" | "failed";
  type: "manual" | "automatic";
  reason: string;
  createdAt: string;
}

export const DEFAULT_PAYMENT_CHECKOUT_SETTINGS: PaymentCheckoutSettings = {
  defaultPaymentMethod: "cod",
  allowMultiplePayments: false,
  autoSelectLastUsed: true,
  minOrderAmount: 500,
  maxOrderAmount: 1000000,
  codCharges: 0,
  codCities: "Mumbai, Delhi, Bangalore, Chennai, Kolkata, Hyderabad, Pune"
};

// ==========================================
// SHIPPING MANAGEMENT
// ==========================================

export interface ShippingZone {
  id: string;
  name: string; // e.g., "North America", "Local Pickup Zone"
  countries: string[];
  states?: string[];
  cities?: string[];
  postalCodes?: string[];
  enabled: boolean;
  createdAt?: string;
  updatedAt?: string;
}

export interface ShippingRate {
  id: string;
  methodId: string;
  zoneId: string;
  rateType: 'flat' | 'weight' | 'price' | 'free';
  baseCharge: number;
  extraCharge?: number;
  minOrderValue?: number;
  maxOrderValue?: number;
  minWeight?: number;
  maxWeight?: number;
}

export interface FreeShippingRule {
  enabled: boolean;
  minOrderValue?: number;
  requiredCoupon?: string;
  selectedCategories?: string[];
  selectedProducts?: string[];
}

export interface ShippingMethod {
  id: string;
  name: string;
  description?: string;
  enabled: boolean;
  displayOrder: number;
  deliveryTimeEstimation: string;
  freeShippingRule?: FreeShippingRule;
  createdAt?: string;
  updatedAt?: string;
}

export interface ShippingSettings {
  id: string; // Typically 'global'
  processingTimeDays: number;
  holidayCalendar: string[]; // dates in YYYY-MM-DD
  workingDays: number[]; // 0-6
  weekendDelivery: boolean;
  deliveryNotes: string;
  updatedAt?: string;
}

export interface TrackingEvent {
  status: string;
  location?: string;
  timestamp: string;
  notes?: string;
}

export interface ShipmentTracking {
  id: string;
  orderId: string;
  trackingNumber: string;
  courierName: string;
  trackingUrl: string;
  shipmentStatus: 'pending' | 'ready_to_ship' | 'shipped' | 'out_for_delivery' | 'delivered' | 'returned' | 'cancelled';
  events: TrackingEvent[];
  estimatedDelivery?: string;
  createdAt?: string;
  updatedAt?: string;
}

export const DEFAULT_GATEWAYS: PaymentGatewaySettings[] = [

  {
    id: "cod",
    name: "Cash on Delivery (COD)",
    description: "Pay in cash upon receiving your luxury handloom saree.",
    enabled: true,
    sandboxMode: false,
    liveMode: true,
    apiKey: "",
    secretKey: "",
    webhookSecret: "",
    merchantId: "",
    logo: "https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&q=80&w=150",
    sortOrder: 1
  },
  {
    id: "stripe",
    name: "Stripe Secure Cards",
    description: "Accept Visa, Mastercard, American Express, and corporate credit cards.",
    enabled: true,
    sandboxMode: true,
    liveMode: false,
    apiKey: "pk_test_stripe_wovenbanaras_5123",
    secretKey: "sk_test_stripe_wovenbanaras_secret",
    webhookSecret: "whsec_test_stripe_wovenbanaras",
    merchantId: "acct_stripe_wovenbanaras",
    logo: "https://images.unsplash.com/photo-1556740734-944754675619?auto=format&fit=crop&q=80&w=150",
    sortOrder: 2
  },
  {
    id: "razorpay",
    name: "Razorpay Privilege",
    description: "Indian Netbanking, Rupay cards, Wallets, and EMI options.",
    enabled: true,
    sandboxMode: true,
    liveMode: false,
    apiKey: "rzp_test_wovenbanaras_9876",
    secretKey: "rzp_secret_wovenbanaras_key",
    webhookSecret: "rzp_webhook_secret",
    merchantId: "mid_razorpay_wovenbanaras",
    logo: "https://images.unsplash.com/photo-1563013544-824ae1d704d3?auto=format&fit=crop&q=80&w=150",
    sortOrder: 3
  },
  {
    id: "paypal",
    name: "PayPal Global Premium",
    description: "International checkout with PayPal balances, cards, and bank connections.",
    enabled: false,
    sandboxMode: true,
    liveMode: false,
    apiKey: "client_id_paypal_wovenbanaras",
    secretKey: "client_secret_paypal_wovenbanaras",
    webhookSecret: "webhook_secret_paypal",
    merchantId: "m_paypal_wovenbanaras",
    logo: "https://images.unsplash.com/photo-1563013544-824ae1d704d3?auto=format&fit=crop&q=80&w=150",
    sortOrder: 4
  },
  {
    id: "phonepe",
    name: "PhonePe Smart Gateway",
    description: "Instant transaction with India's largest merchant payment app.",
    enabled: false,
    sandboxMode: true,
    liveMode: false,
    apiKey: "phonepe_api_key_test_123",
    secretKey: "phonepe_salt_key_test",
    webhookSecret: "phonepe_webhook_secret",
    merchantId: "mid_phonepe_wovenbanaras",
    logo: "https://images.unsplash.com/photo-1563013544-824ae1d704d3?auto=format&fit=crop&q=80&w=150",
    sortOrder: 5
  },
  {
    id: "gpay",
    name: "Google Pay Express",
    description: "Biometric authentication checkout for Android and iOS devices.",
    enabled: false,
    sandboxMode: true,
    liveMode: false,
    apiKey: "gpay_client_key_987",
    secretKey: "gpay_secret_key_883",
    webhookSecret: "gpay_webhook_secret",
    merchantId: "mid_gpay_wovenbanaras",
    logo: "https://images.unsplash.com/photo-1563013544-824ae1d704d3?auto=format&fit=crop&q=80&w=150",
    sortOrder: 6
  },
  {
    id: "upi",
    name: "UPI Direct QR / VPA",
    description: "Scan QR code or use UPI ID (GPay, PhonePe, Paytm, BHIM) for payment.",
    enabled: true,
    sandboxMode: false,
    liveMode: true,
    apiKey: "",
    secretKey: "",
    webhookSecret: "",
    merchantId: "",
    logo: "https://images.unsplash.com/photo-1563013544-824ae1d704d3?auto=format&fit=crop&q=80&w=150",
    sortOrder: 7,
    upiId: "wovenbanaras@okaxis",
    merchantName: "Woven Banaras Boutique India",
    qrCode: "https://images.unsplash.com/photo-1595079676339-1534801ad6cf?auto=format&fit=crop&q=80&w=250",
    paymentInstructions: "Scan the QR code below or send to UPI ID, and enter your transaction ID for approval."
  },
  {
    id: "bank_transfer",
    name: "Direct Bank Transfer",
    description: "Secure wire transfer directly to our corporate bank account.",
    enabled: true,
    sandboxMode: false,
    liveMode: true,
    apiKey: "",
    secretKey: "",
    webhookSecret: "",
    merchantId: "",
    logo: "https://images.unsplash.com/photo-1601597111158-2fceff270190?auto=format&fit=crop&q=80&w=150",
    sortOrder: 8,
    bankName: "State Bank of India (SBI)",
    accountHolder: "WOVEN BANARAS WEAVES PRIVATE LIMITED",
    accountNumber: "4092817283419",
    ifscCode: "SBIN0001824",
    branch: "Colaba Waterfront Branch, Mumbai",
    paymentInstructions: "Please transfer the invoice total amount to our bank account. Include your Order ID in the transfer memo. We will approve shipment once funds clear."
  }
];

// SEO Management Types
export interface GlobalSeoSettings {
  id: string; // "global"
  siteTitle: string;
  metaDescription: string;
  keywords: string;
  canonicalUrl: string;
  robotsIndex: boolean;
  robotsFollow: boolean;
  authorName: string;
  themeColor: string;
  ogImage: string;
  twitterImage: string;
  favicon: string;
  appleTouchIcon: string;
  robotsTxt: string;
  sitemapXml: string;
}

export interface PageSeo {
  id: string; // e.g. "home", "about", "contact"
  pageName: string;
  metaTitle: string;
  metaDescription: string;
  keywords: string;
  canonicalUrl: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  twitterTitle: string;
  twitterDescription: string;
  twitterImage: string;
}

export interface ProductSeo {
  id: string; // productId
  seoTitle: string;
  seoDescription: string;
  keywords: string;
  canonicalUrl: string;
  ogImage: string;
  twitterImage: string;
  customSlug: string;
}

export interface CategorySeo {
  id: string; // categoryId
  seoTitle: string;
  seoDescription: string;
  keywords: string;
  slug: string;
  ogImage: string;
}

export interface RedirectRule {
  id: string;
  sourceUrl: string;
  targetUrl: string;
  type: 301 | 302 | "custom";
  isActive: boolean;
  createdAt: string;
}

// Loyalty & Referral System Types
export interface EarningRule {
  isEnabled: boolean;
  points: number;
}

export interface EarningRules {
  registration: EarningRule;
  firstPurchase: EarningRule;
  everyPurchase: EarningRule; // points per ₹100 spent rule
  productReview: EarningRule;
  birthdayReward: EarningRule;
  referralBonus: EarningRule;
  promotionalCampaign: EarningRule;
}

export interface LoyaltySettings {
  id: string; // "config"
  isEnabled: boolean;
  isReferralEnabled: boolean;
  pointsPer100Spent: number;
  minRedeemablePoints: number;
  maxRedeemablePointsPerOrder: number;
  pointExpiryMonths: number;
  welcomeBonus: number;
  birthdayBonus: number;
  earningRules: EarningRules;
  lotteryRewardsEnabled?: boolean;
}

export interface CustomerPoints {
  userId: string;
  totalPoints: number;
  availablePoints: number;
  redeemedPoints: number;
  expiredPoints: number;
  currentPoints?: number;
  lifetimeEarned?: number;
  lifetimeSpent?: number;
  vipLevel?: string;
  totalReferrals?: number;
  successfulReferrals?: number;
  referralCode: string;
  vipTier: string;
  vipProgressSpent: number;
  updatedAt: string;
}

export interface PointsHistoryItem {
  id: string;
  type: "earn" | "redeem" | "expire" | "refund" | "admin" | string;
  points: number;
  description: string;
  createdAt: string;
  timestamp?: string;
  orderId?: string;
}

export interface RewardHistory {
  id: string;
  userId: string;
  rewardType: "discount_amount" | "discount_percentage" | "free_shipping" | "exclusive_coupon" | "free_gift" | string;
  rewardValue: number; // value (discount amount, percent, etc)
  pointsCost: number;
  pointsSpent?: number;
  discountValue?: number;
  status: "active" | "used" | "expired";
  code: string;
  createdAt: string;
  usedAt?: string;
  freeGiftName?: string;
}

export interface Referral {
  id: string;
  referrerId: string;
  referredId: string;
  referredEmail: string;
  codeUsed: string;
  status: "registered" | "purchased" | "rewarded";
  pointsAwarded: number;
  createdAt: string;
  completedAt?: string;
}

export interface VipLevel {
  id: string; // bronze, silver, gold, platinum, diamond
  name: string;
  minSpending: number;
  pointMultiplier: number;
  freeShipping: boolean;
  earlySaleAccess: boolean;
  exclusiveBenefits: string[];
}

export interface CustomerNotification {
  id: string;
  userId: string;
  title: string;
  message: string;
  type: "earn" | "redeem" | "expire" | "vip_upgrade" | "referral";
  createdAt: string;
  isRead: boolean;
}

