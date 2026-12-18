import { cmsAPI } from "./apiClient";
import { CMSFooterSubscriber, CMSFooterClickEvent } from "../../types";
import {
  CMSHomepage,
  CMSNavigation,
  CMSFooter,
  CMSBranding,
  CMSPolicies,
  CMSSeo,
  CMSCheckoutConfig,
  CMSSearch,
  CMSSettings,
  ProductSpecTemplate,
  DrapeSpecTemplate,
} from "../../types";
import { handleDBError, OperationType } from "./db";
import { fetchWithCache, invalidateCache, TTL_CMS_CONTENT } from "./cache";

const DEFAULT_BASE = {
  id: "active",
  title: "Active Configuration",
  slug: "active",
  status: "published" as const,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString(),
  createdBy: "system",
  updatedBy: "system",
  version: 1,
};

export const DEFAULT_HOMEPAGE: CMSHomepage = {
  ...DEFAULT_BASE,
  heroBanner: { title: "", subtitle: "", imageUrl: "", buttonText: "", buttonLink: "" },
  promotions: [],
  announcement: { text: "", isActive: false },
  aboutTeaser: { title: "", content: "", imageUrl: "" },
};

export const DEFAULT_NAVIGATION_LINKS: CMSNavigation["links"] = [
  { id: "main-home", label: "HOME", path: "home", icon: "🏠", enabled: true, order: 1, visibility: "both", section: "main", isExternal: false },
  { id: "main-new-arrivals", label: "NEW ARRIVALS", path: "new-arrivals", icon: "✨", enabled: true, order: 2, visibility: "both", section: "main", isExternal: false },
  {
    id: "main-collections",
    label: "COLLECTIONS",
    path: "categories",
    icon: "🧵",
    enabled: true,
    order: 3,
    visibility: "both",
    section: "main",
    isExternal: false,
    items: [
      { id: "col-1", label: "BANARASI SILK", path: "/category/banarasi-silk", isExternal: false },
      { id: "col-2", label: "KATAN SILK", path: "/category/katan-silk", isExternal: false },
      { id: "col-3", label: "ORGANZA", path: "/category/organza", isExternal: false },
      { id: "col-4", label: "TISSUE SILK", path: "/category/tissue-silk", isExternal: false },
      { id: "col-5", label: "GEORGETTE", path: "/category/georgette", isExternal: false },
      { id: "col-6", label: "BRIDAL COLLECTION", path: "/category/bridal-collection", isExternal: false },
      { id: "col-7", label: "WEDDING COLLECTION", path: "/category/wedding-collection", isExternal: false },
      { id: "col-8", label: "LUXURY COLLECTION", path: "/category/luxury-collection", isExternal: false },
      { id: "col-9", label: "FESTIVAL COLLECTION", path: "/category/festival-collection", isExternal: false },
      { id: "col-10", label: "VIEW ALL COLLECTIONS", path: "categories", isExternal: false },
    ],
  },
  { id: "main-best-sellers", label: "BEST SELLERS", path: "best-sellers", icon: "🔥", enabled: true, order: 4, visibility: "both", section: "main", isExternal: false },
  { id: "main-offers", label: "OFFERS", path: "offers", icon: "🎁", enabled: true, order: 5, visibility: "both", section: "main", isExternal: false },
  { id: "main-search", label: "SEARCH", path: "search", icon: "🔍", enabled: true, order: 6, visibility: "both", section: "main", isExternal: false },
  { id: "main-wishlist", label: "WISHLIST", path: "wishlist", icon: "❤️", enabled: true, order: 7, visibility: "both", section: "main", isExternal: false },
  { id: "main-cart", label: "SHOPPING BAG", path: "cart", icon: "🛍", enabled: true, order: 8, visibility: "both", section: "main", isExternal: false },
  { id: "main-account", label: "MY ACCOUNT", path: "profile", icon: "👤", enabled: true, order: 9, visibility: "both", section: "main", isExternal: false },
  { id: "cust-profile", label: "MY PROFILE", path: "profile:coordinates", icon: "User", enabled: true, order: 10, visibility: "login", section: "customer", isExternal: false },
  { id: "cust-orders", label: "MY ORDERS", path: "profile:orders", icon: "ShoppingBag", enabled: true, order: 11, visibility: "login", section: "customer", isExternal: false },
  { id: "cust-track", label: "TRACK ORDER", path: "profile:orders", icon: "Truck", enabled: true, order: 12, visibility: "login", section: "customer", isExternal: false },
  { id: "cust-addresses", label: "SAVED ADDRESSES", path: "profile:addresses", icon: "MapPin", enabled: true, order: 13, visibility: "login", section: "customer", isExternal: false },
  { id: "cust-coupons", label: "COUPONS", path: "profile:wishlist", icon: "Tag", enabled: true, order: 14, visibility: "login", section: "customer", isExternal: false },
  { id: "cust-notifications", label: "NOTIFICATIONS", path: "profile:notifications", icon: "Bell", enabled: true, order: 15, visibility: "login", section: "customer", isExternal: false },
  { id: "cust-rewards", label: "REWARD CENTER", path: "profile:loyalty", icon: "Award", enabled: true, order: 16, visibility: "login", section: "customer", isExternal: false },
  { id: "supp-contact", label: "CONTACT US", path: "contact", icon: "Mail", enabled: true, order: 17, visibility: "both", section: "support", isExternal: false },
  { id: "supp-help", label: "HELP CENTER", path: "help", icon: "HelpCircle", enabled: true, order: 18, visibility: "both", section: "support", isExternal: false },
  { id: "supp-faq", label: "FAQS", path: "faq", icon: "HelpCircle", enabled: true, order: 19, visibility: "both", section: "support", isExternal: false },
  { id: "supp-shipping", label: "SHIPPING POLICY", path: "shipping-policy", icon: "Truck", enabled: true, order: 20, visibility: "both", section: "support", isExternal: false },
  { id: "supp-returns", label: "RETURN & REFUND POLICY", path: "returns-policy", icon: "RefreshCw", enabled: true, order: 21, visibility: "both", section: "support", isExternal: false },
  { id: "supp-privacy", label: "PRIVACY POLICY", path: "privacy-policy", icon: "Lock", enabled: true, order: 22, visibility: "both", section: "support", isExternal: false },
  { id: "supp-terms", label: "TERMS & CONDITIONS", path: "terms-conditions", icon: "FileText", enabled: true, order: 23, visibility: "both", section: "support", isExternal: false },
  { id: "abt-about", label: "ABOUT WOVEN BANARAS", path: "about", icon: "Info", enabled: true, order: 24, visibility: "both", section: "about", isExternal: false },
  { id: "abt-stories", label: "ARTISAN STORIES", path: "artisan-stories", icon: "BookOpen", enabled: true, order: 25, visibility: "both", section: "about", isExternal: false },
  { id: "abt-heritage", label: "HANDLOOM HERITAGE", path: "handloom-heritage", icon: "Layers", enabled: true, order: 26, visibility: "both", section: "about", isExternal: false },
  { id: "abt-care", label: "FABRIC CARE GUIDE", path: "fabric-care-guide", icon: "Heart", enabled: true, order: 27, visibility: "both", section: "about", isExternal: false },
];

export const DEFAULT_NAVIGATION: CMSNavigation = {
  ...DEFAULT_BASE,
  logoUrl: "",
  links: DEFAULT_NAVIGATION_LINKS,
  megaMenuEnabled: true,
  searchOverlayEnabled: true,
  breadcrumbsEnabled: true,
  stickyHeaderEnabled: true,
  megaMenuConfig: {
    columns: {
      categories: { enabled: true, order: 1 },
      products: { enabled: true, order: 2 },
      banner: {
        enabled: true,
        order: 3,
        title: "The Royal Banaras",
        buttonText: "Shop Heritage Collection",
        buttonLink: "categories",
        imageUrl: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=80&w=800",
      },
      background: "bg-white",
      icons: true,
    },
  },
};

export const DEFAULT_FOOTER: CMSFooter = {
  ...DEFAULT_BASE,
  enabled: true,
  stickyFooter: false,
  storeName: "WOVEN BANARAS",
  storeDescription:
    "Warp, weft, and pure gold zari intersect in our luxury collection. Crafted in collaboration with heritage weaver cooperatives across Varanasi and Kanchipuram, updating traditional looms for global markets.",
  copyrightText: "© 2026 WOVEN BANARAS. ALL RIGHTS RESERVED.",
  backgroundColor: "#0d0d0d",
  textColor: "#ffffff",
  accentColor: "#c5a059",
  logoUrl: "",
  newsletterSection: {
    enabled: true,
    heading: "THE PRIVILEGE CLUB",
    description: "Register to unlock private collection viewings, handloom scheduling, and private member offers.",
    placeholder: "YOUR EMAIL ADDRESS",
    buttonText: "JOIN CLUB",
    successMessage: "PRIVILEGE CONFIRMED — EXPECT OUR DISPATCH",
    connectFirebase: false,
  },
  collectionsSection: {
    enabled: true,
    title: "CURATED COLLECTIONS",
    links: [
      { id: "col-1", title: "Signature Banarasi Edit", icon: "Sparkles", url: "categories", openNewTab: false, visible: true, order: 1 },
      { id: "col-2", title: "Kanchipuram Heavy Silk", icon: "Crown", url: "categories", openNewTab: false, visible: true, order: 2 },
      { id: "col-3", title: "Translucent Summer Organza", icon: "Feather", url: "categories", openNewTab: false, visible: true, order: 3 },
      { id: "col-4", title: "Chikankari Handwork Off-Whites", icon: "Flower2", url: "categories", openNewTab: false, visible: true, order: 4 },
      { id: "col-5", title: "Bridal Zardozi Heritage", icon: "Gem", url: "categories", openNewTab: false, visible: true, order: 5 },
    ],
  },
  weaverSection: {
    enabled: true,
    title: "HERITAGE CRAFTSMANSHIP",
    cards: [
      { id: "weaver-1", title: "Varanasi Kadwa Looms", description: "Kadwa weaving with pure 92.5 silver-gilt zari thread.", image: "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&q=80&w=400", order: 1 },
      { id: "weaver-2", title: "Kanchipuram Mulberry Silk", description: "Three-ply heavy silk body with contrast temple borders.", image: "https://images.unsplash.com/photo-1609357605129-26f69add5d6e?auto=format&fit=crop&q=80&w=400", order: 2 },
      { id: "weaver-3", title: "Lucknow Needle Embroidery", description: "Bespoke chikankari needle embroidery shadow craftsmanship.", image: "https://images.unsplash.com/photo-1583391733956-3750e0ff4e8b?auto=format&fit=crop&q=80&w=400", order: 3 },
    ],
  },
  handloomBanner: {
    enabled: true,
    icon: "ShieldCheck",
    text: "100% CERTIFIED HANDLOOM AUTHENTIC • SILK MARK CERTIFIED",
    backgroundColor: "#1a1815",
    textColor: "#c5a059",
  },
  privilegeClub: {
    enabled: true,
    heading: "PRIVATE CLIENT SUITE",
    description: "Bespoke styling consultations & private handloom scheduling.",
    ctaButton: "BOOK CONSULTATION",
    ctaLink: "contact",
  },
  footerNavLinks: [
    { id: "nav-1", label: "About Woven Banaras", url: "about", openNewTab: false, visible: true, group: "About", order: 1 },
    { id: "nav-2", label: "Artisan Stories", url: "artisan-stories", openNewTab: false, visible: true, group: "About", order: 2 },
    { id: "nav-3", label: "Handloom Care Guide", url: "fabric-care-guide", openNewTab: false, visible: true, group: "About", order: 3 },
    { id: "nav-4", label: "Track Your Order", url: "profile:orders", openNewTab: false, visible: true, group: "Customer Care", order: 4 },
    { id: "nav-5", label: "Shipping Policy", url: "shipping-policy", openNewTab: false, visible: true, group: "Customer Care", order: 5 },
    { id: "nav-6", label: "Returns & Exchanges", url: "returns-policy", openNewTab: false, visible: true, group: "Customer Care", order: 6 },
    { id: "nav-7", label: "FAQs & Help", url: "faq", openNewTab: false, visible: true, group: "Customer Care", order: 7 },
    { id: "nav-8", label: "Privacy Policy", url: "privacy-policy", openNewTab: false, visible: true, group: "Legal", order: 8 },
    { id: "nav-9", label: "Terms of Service", url: "terms-conditions", openNewTab: false, visible: true, group: "Legal", order: 9 },
    { id: "nav-10", label: "Wishlist", url: "wishlist", openNewTab: false, visible: true, group: "Explore", order: 10 },
    { id: "nav-11", label: "Loyalty Rewards", url: "profile:loyalty", openNewTab: false, visible: true, group: "Explore", order: 11 },
    { id: "nav-12", label: "Contact Us", url: "contact", openNewTab: false, visible: true, group: "Customer Care", order: 12 },
  ],
  socialMedia: {
    enabled: true,
    instagram: "https://instagram.com/wovenbanaras",
    facebook: "https://facebook.com/wovenbanaras",
    youtube: "https://youtube.com/@wovenbanaras",
    pinterest: "https://pinterest.com/wovenbanaras",
    twitter: "https://x.com/wovenbanaras",
    whatsapp: "https://wa.me/919876543210",
    telegram: "https://t.me/wovenbanaras",
    linkedin: "https://linkedin.com/company/wovenbanaras",
    threads: "https://threads.net/@wovenbanaras",
  },
  paymentIcons: {
    enabled: true,
    upi: true,
    visa: true,
    mastercard: true,
    rupay: true,
    paytm: true,
    gpay: true,
    phonepe: true,
    amazonpay: true,
    applepay: true,
    cod: true,
  },
  contactInfo: {
    enabled: true,
    phone: "+91 98765 43210",
    email: "concierge@wovenbanaras.com",
    whatsapp: "+91 98765 43210",
    address: "74 Heritage Lane, Bunkar Colony, Varanasi, UP 221001, India",
    businessHours: "Mon - Sat: 10:00 AM - 7:00 PM IST",
    googleMapsUrl: "https://maps.google.com",
  },
  mobileConfig: {
    differentLayout: true,
    collapsibleSections: true,
    accordionDefaultOpen: false,
    stickyNewsletter: true,
  },
  sectionOrders: [
    { id: "general", name: "Footer Brand & Description", enabled: true, order: 1 },
    { id: "collections", name: "Curated Collections", enabled: true, order: 2 },
    { id: "weaver", name: "Heritage Craftsmanship", enabled: true, order: 3 },
    { id: "privilege", name: "Privilege Club & Newsletter", enabled: true, order: 4 },
    { id: "navigation", name: "Footer Navigation Links", enabled: true, order: 5 },
    { id: "contact", name: "Contact & Store Address", enabled: true, order: 6 },
    { id: "social", name: "Social Media Channels", enabled: true, order: 7 },
    { id: "payment", name: "Payment Method Icons", enabled: true, order: 8 },
    { id: "banner", name: "Certified Handloom Banner", enabled: true, order: 9 },
  ],
  aboutTitle: "WOVEN BANARAS",
  aboutText:
    "Warp, weft, and pure gold zari intersect in our luxury collection. Crafted in collaboration with heritage weaver cooperatives across Varanasi and Kanchipuram, updating traditional looms for global markets.",
  certifiedText: "CERTIFIED HANDLOOM AUTHENTIC",
  collectionsTitle: "THE COLLECTIONS",
  links: [
    {
      heading: "THE COLLECTIONS",
      items: [
        { label: "Signature Edit", url: "categories" },
        { label: "Kanchipuram Heritage Heavy", url: "categories" },
        { label: "Translucent Summer Organza", url: "categories" },
        { label: "Chikankari Handwork Off-Whites", url: "categories" },
      ],
    },
  ],
  cooperativesTitle: "WEAVER COOPERATIVES",
  cooperativesList: [
    { name: "Varanasi looms:", description: "Kadwa weaving, pure silver-gilt zari thread." },
    { name: "Kanchipuram looms:", description: "Three-ply heavy mulberry silk, contrast temple borders." },
    { name: "Lucknow craftsmanship:", description: "Bespoke needle embroidery shadow craftsmanship." },
  ],
  newsletterTitle: "THE PRIVILEGE CLUB",
  newsletterText: "Register to unlock private collection viewings, handloom scheduling, and private member offers.",
  newsletterPlaceholder: "YOUR EMAIL ADDRESS",
  privacyPolicyText: "PRIVACY POLICY",
  artisanCreditsText: "ARTISAN CREDITS",
  termsOfUseText: "TERMS OF USE",
  socialLinks: {},
};

export const DEFAULT_BRANDING: CMSBranding = {
  ...DEFAULT_BASE,
  logoUrl: "",
  faviconUrl: "",
  splashImageUrl: "",
  brandName: "",
  tagline: "",
};
export const DEFAULT_POLICIES: CMSPolicies = {
  ...DEFAULT_BASE,
  aboutUs: "",
  contactUs: { email: "", phone: "", address: "" },
  privacyPolicy: "",
  returnPolicy: "",
  shippingPolicy: "",
  termsAndConditions: "",
  faq: [],
};
export const DEFAULT_SEO: CMSSeo = {
  ...DEFAULT_BASE,
  siteTitle: "",
  metaTitle: "",
  metaDescription: "",
  keywords: "",
  ogImage: "",
  favicon: "",
  canonicalUrl: "",
};
export const DEFAULT_SEARCH: CMSSearch = {
  ...DEFAULT_BASE,
  trendingSearches: [],
  popularKeywords: [],
  searchSuggestions: [],
  bannerTitle: "",
  bannerSubtitle: "",
};
export const DEFAULT_CHECKOUT_CONFIG: CMSCheckoutConfig = {
  ...DEFAULT_BASE,
  standardDeliveryFee: 0,
  expressDeliveryFee: 0,
  freeShippingThreshold: 0,
  allowedPaymentMethods: ["card", "upi", "netbanking", "cod"],
  orderStatusRules: {},
  requireAccountForCheckout: false,
  enableGuestCheckout: true,
  orderNotesEnabled: true,
};
export const DEFAULT_SETTINGS: CMSSettings = {
  ...DEFAULT_BASE,
  primaryColor: "",
  secondaryColor: "",
  accentColor: "",
  fontFamily: "",
};

export const DEFAULT_PRODUCT_SPEC_TEMPLATE: ProductSpecTemplate = {
  ...DEFAULT_BASE,
  items: [
    { id: "spec-1", label: "Fabric", defaultValue: "Banarasi Silk", enabled: true, required: false, sortOrder: 1 },
    { id: "spec-2", label: "Weave", defaultValue: "Handloom Kadwa Zari", enabled: true, required: false, sortOrder: 2 },
    { id: "spec-3", label: "Saree Length", defaultValue: "5.5 Meters", enabled: true, required: false, sortOrder: 3 },
    { id: "spec-4", label: "Blouse Piece", defaultValue: "Included (0.8 Meter)", enabled: true, required: false, sortOrder: 4 },
    { id: "spec-5", label: "Wash Care", defaultValue: "Dry Clean Only", enabled: true, required: false, sortOrder: 5 },
    { id: "spec-6", label: "Delivery", defaultValue: "3-5 Business Days", enabled: true, required: false, sortOrder: 6 },
    { id: "spec-7", label: "Return Policy", defaultValue: "7 Days Easy Return", enabled: true, required: false, sortOrder: 7 },
  ],
};

export const DEFAULT_DRAPE_SPEC_TEMPLATE: DrapeSpecTemplate = {
  fields: [
    { id: "fabric", label: "Fabric", defaultValue: "" },
    { id: "weave", label: "Weave", defaultValue: "" },
    { id: "sareeLength", label: "Saree Length", defaultValue: "5.5 Meters" },
    { id: "blousePiece", label: "Blouse Piece", defaultValue: "Included" },
    { id: "border", label: "Border", defaultValue: "" },
    { id: "technique", label: "Technique", defaultValue: "" },
    { id: "pattern", label: "Pattern", defaultValue: "" },
    { id: "occasion", label: "Occasion", defaultValue: "" },
    { id: "weight", label: "Weight", defaultValue: "" },
    { id: "color", label: "Color", defaultValue: "" },
    { id: "washCare", label: "Wash Care", defaultValue: "Dry Clean Only" },
    { id: "origin", label: "Origin", defaultValue: "India" },
  ],
};

function resolveConfigKey(collectionName: string, docId?: string): string {
  if (!docId || docId === "active" || docId === "config" || docId === "main") {
    return collectionName;
  }
  if (collectionName === "store_settings" && docId === "store_settings") return "store_settings";
  if (collectionName === "store_settings" && docId === "splash_settings") return "splash_settings";
  if (collectionName === "settings" && docId === "authentication") return "auth_settings";
  if (collectionName === "settings" && docId === "email_otp") return "email_otp_settings";
  return collectionName;
}

export const cmsService = {
  async getHomepageConfig(): Promise<CMSHomepage> {
    const val = await cmsAPI.getConfig("cms_homepage").catch(() => null);
    return val ? { ...DEFAULT_HOMEPAGE, ...val } : DEFAULT_HOMEPAGE;
  },
  async getProductSpecTemplateConfig(): Promise<ProductSpecTemplate> {
    const val = await cmsAPI.getConfig("cms_product_spec_template").catch(() => null);
    return val ? { ...DEFAULT_PRODUCT_SPEC_TEMPLATE, ...val } : DEFAULT_PRODUCT_SPEC_TEMPLATE;
  },
  async getDrapeSpecTemplate(): Promise<DrapeSpecTemplate> {
    const val = await cmsAPI.getConfig("drape_spec_template").catch(() => null);
    return val ? { ...DEFAULT_DRAPE_SPEC_TEMPLATE, ...val } : DEFAULT_DRAPE_SPEC_TEMPLATE;
  },
  async saveDrapeSpecTemplate(template: DrapeSpecTemplate): Promise<void> {
    try {
      await cmsAPI.saveConfig("drape_spec_template", { ...template, updatedAt: new Date().toISOString() }, false);
    } catch (err) {
      handleDBError(err, OperationType.UPDATE, "drape_spec_template");
    }
  },
  async getNavigationConfig(): Promise<CMSNavigation> {
    const val = await cmsAPI.getConfig("cms_navigation").catch(() => null);
    return val ? { ...DEFAULT_NAVIGATION, ...val } : DEFAULT_NAVIGATION;
  },
  async getFooterConfig(): Promise<CMSFooter> {
    const val = await cmsAPI.getConfig("cms_footer").catch(() => null);
    return val ? { ...DEFAULT_FOOTER, ...val } : DEFAULT_FOOTER;
  },
  async updateCMSFooter(data: Partial<CMSFooter>): Promise<CMSFooter> {
    try {
      const payload = {
        ...data,
        updatedAt: new Date().toISOString(),
        version: (data as any).version ? (data as any).version + 1 : 1,
      };
      const saved = await cmsAPI.saveConfig("cms_footer", payload, true);
      invalidateCache("cms_cms_footer");
      return { ...DEFAULT_FOOTER, ...(saved || payload) } as CMSFooter;
    } catch (err) {
      handleDBError(err, OperationType.UPDATE, "cms_footer");
    }
  },
  subscribeToCMSFooter(callback: (data: CMSFooter) => void, fallbackData?: CMSFooter): () => void {
    const initialData = fallbackData || DEFAULT_FOOTER;
    fetchWithCache<CMSFooter>(
      "cms_cms_footer_active",
      async () => {
        const val = await cmsAPI.getConfig("cms_footer").catch(() => null);
        return val ? { ...DEFAULT_FOOTER, ...val } : initialData;
      },
      initialData,
      TTL_CMS_CONTENT
    )
      .then((data) => callback(data))
      .catch(() => callback(initialData));

    return () => {};
  },
  async getBrandingConfig(): Promise<CMSBranding> {
    return fetchWithCache(
      "cms_branding_active",
      async () => {
        const val = await cmsAPI.getConfig("cms_branding").catch(() => null);
        return val ? { ...DEFAULT_BRANDING, ...val } : DEFAULT_BRANDING;
      },
      DEFAULT_BRANDING,
      TTL_CMS_CONTENT
    );
  },
  async getPoliciesConfig(): Promise<CMSPolicies> {
    return fetchWithCache(
      "cms_policies_active",
      async () => {
        const val = await cmsAPI.getConfig("cms_policies").catch(() => null);
        return val ? { ...DEFAULT_POLICIES, ...val } : DEFAULT_POLICIES;
      },
      DEFAULT_POLICIES,
      TTL_CMS_CONTENT
    );
  },
  async getSEOConfig(): Promise<CMSSeo> {
    return fetchWithCache(
      "cms_seo_active",
      async () => {
        const val = await cmsAPI.getConfig("cms_seo").catch(() => null);
        return val ? { ...DEFAULT_SEO, ...val } : DEFAULT_SEO;
      },
      DEFAULT_SEO,
      TTL_CMS_CONTENT
    );
  },
  async getCheckoutConfig(): Promise<CMSCheckoutConfig> {
    return fetchWithCache(
      "cms_checkout_config_active",
      async () => {
        const val = await cmsAPI.getConfig("cms_checkout_config").catch(() => null);
        return val ? { ...DEFAULT_CHECKOUT_CONFIG, ...val } : DEFAULT_CHECKOUT_CONFIG;
      },
      DEFAULT_CHECKOUT_CONFIG,
      TTL_CMS_CONTENT
    );
  },
  async getSearchConfig(): Promise<CMSSearch> {
    return fetchWithCache(
      "cms_search_active",
      async () => {
        const val = await cmsAPI.getConfig("cms_search").catch(() => null);
        return val ? { ...DEFAULT_SEARCH, ...val } : DEFAULT_SEARCH;
      },
      DEFAULT_SEARCH,
      TTL_CMS_CONTENT
    );
  },
  async getSettingsConfig(): Promise<CMSSettings> {
    return fetchWithCache(
      "cms_settings_active",
      async () => {
        const val = await cmsAPI.getConfig("cms_settings").catch(() => null);
        return val ? { ...DEFAULT_SETTINGS, ...val } : DEFAULT_SETTINGS;
      },
      DEFAULT_SETTINGS,
      TTL_CMS_CONTENT
    );
  },
  async getHomepageSections(): Promise<any[]> {
    return fetchWithCache(
      "homepage_sections",
      async () => {
        const res = await cmsAPI.getHomepageSections().catch(() => []);
        return Array.isArray(res) ? res : [];
      },
      [],
      TTL_CMS_CONTENT
    );
  },
  async updateHomepageSection(section: any): Promise<void> {
    invalidateCache("homepage_sections");
    if (section?.id && !String(section.id).startsWith("sec-")) {
      await cmsAPI.updateSection(section.id, section).catch(async () => {
        await cmsAPI.createSection(section);
      });
    } else {
      await cmsAPI.createSection(section);
    }
  },
  async bulkSaveHomepageSections(sections: any[]): Promise<any[]> {
    invalidateCache("homepage_sections");
    return cmsAPI.bulkSaveSections(sections);
  },
  async deleteHomepageSection(id: string): Promise<void> {
    invalidateCache("homepage_sections");
    await cmsAPI.deleteSection(id);
  },
  async getCMSDoc<T>(collectionName: string, docId: string, defaultVal?: T): Promise<T> {
    const key = resolveConfigKey(collectionName, docId);
    const res = await fetchWithCache<T | null>(
      `cms_${collectionName}_${docId}`,
      async () => {
        return cmsAPI.getConfig(key).catch(() => null);
      },
      null,
      TTL_CMS_CONTENT
    );
    return (res ?? defaultVal) as T;
  },
  async setCMSDoc<T>(collectionName: string, docId: string, data: T): Promise<void> {
    const key = resolveConfigKey(collectionName, docId);
    invalidateCache(`cms_${collectionName}`);
    try {
      await cmsAPI.saveConfig(key, { ...(data as any), updatedAt: new Date().toISOString() }, true);
    } catch (err) {
      handleDBError(err, OperationType.UPDATE, key);
    }
  },
  async updateConfig(collectionName: string, id: string, config: any): Promise<void> {
    const key = resolveConfigKey(collectionName, id);
    invalidateCache(`cms_${collectionName}`);
    try {
      await cmsAPI.saveConfig(key, config, true);
    } catch (err) {
      handleDBError(err, OperationType.UPDATE, key);
    }
  },
  async updateCMSDoc<T>(collectionName: string, docId: string, data: Partial<T>): Promise<T> {
    const key = resolveConfigKey(collectionName, docId);
    invalidateCache(`cms_${collectionName}`);
    try {
      const payload = {
        ...data,
        updatedAt: new Date().toISOString(),
        version: (data as any).version ? (data as any).version + 1 : 1,
      };
      await cmsAPI.saveConfig(key, payload, true);
      return data as T;
    } catch (err) {
      handleDBError(err, OperationType.UPDATE, key);
    }
  },
  subscribeToCMSDoc<T>(collectionName: string, docId: string, callback: (data: T) => void, fallbackData?: T): () => void {
    const key = resolveConfigKey(collectionName, docId);
    const fallback = fallbackData || ({} as T);
    fetchWithCache<T>(
      `cms_${collectionName}_${docId}`,
      async () => {
        const res = await cmsAPI.getConfig(key).catch(() => null);
        return res || fallback;
      },
      fallback,
      TTL_CMS_CONTENT
    )
      .then((data) => callback(data))
      .catch(() => callback(fallback));

    return () => {};
  },
  async loadCMSDoc<T>(collectionName: string, docId: string, callback: (data: T) => void, fallbackData?: T): Promise<void> {
    const key = resolveConfigKey(collectionName, docId);
    const fallback = fallbackData || ({} as T);
    const data = await fetchWithCache<T>(
      `cms_${collectionName}_${docId}`,
      async () => {
        const res = await cmsAPI.getConfig(key).catch(() => null);
        return res || fallback;
      },
      fallback,
      TTL_CMS_CONTENT
    );
    callback(data);
  },
  async addNewsletterSubscriber(email: string, source: string = "footer"): Promise<void> {
    try {
      await cmsAPI.subscribeNewsletter(email.trim().toLowerCase(), source);
    } catch (err) {
      handleDBError(err, OperationType.CREATE, "newsletter_subscribers");
    }
  },
  async getNewsletterSubscribers(): Promise<CMSFooterSubscriber[]> {
    try {
      const res = await cmsAPI.getNewsletterSubscribers().catch(() => []);
      return Array.isArray(res) ? res : [];
    } catch (err) {
      console.warn("Could not fetch newsletter subscribers:", err);
      return [];
    }
  },
  async deleteNewsletterSubscriber(id: string): Promise<void> {
    try {
      await cmsAPI.deleteNewsletterSubscriber(id);
    } catch (err) {
      handleDBError(err, OperationType.DELETE, `newsletter_subscribers/${id}`);
    }
  },
  async trackFooterClick(linkLabel: string, linkUrl: string): Promise<void> {
    try {
      await cmsAPI.trackFooterClick({
        label: linkLabel || "Unknown Link",
        href: linkUrl || "#",
      });
    } catch {
      // ignore non-critical analytics failure
    }
  },
  async getFooterClickAnalytics(): Promise<{ totalClicks: number; topLinks: { label: string; count: number }[] }> {
    try {
      const res = await cmsAPI.getFooterAnalytics();
      return {
        totalClicks: Number(res?.totalClicks || 0),
        topLinks: Array.isArray(res?.topLinks) ? res.topLinks : [],
      };
    } catch {
      return { totalClicks: 0, topLinks: [] };
    }
  },
};
