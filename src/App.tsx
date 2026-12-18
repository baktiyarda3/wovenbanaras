/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, Suspense, lazy } from "react";
import { AppProvider, useApp } from "./core/providers/AppContext";
import { useResponsive } from "./core/design-system/tokens";
import { AnnouncementBar } from "./components/AnnouncementBar";
import { Navbar } from "./components/Navbar";
import { Footer } from "./components/Footer";
import { SplashView } from "./components/SplashView";
import { PageLoadingFallback } from "./components/LoadingStates";
import { ErrorBoundary } from "./components/ErrorBoundary";

// Customer Views (Lazy Loaded)
const HomeView = lazy(() => import("./features/home/HomeView").then(m => ({ default: m.HomeView })));
const CategoriesView = lazy(() => import("./features/products/CategoriesView").then(m => ({ default: m.CategoriesView })));
const ProductDetailsView = lazy(() => import("./features/products/ProductDetailsView").then(m => ({ default: m.ProductDetailsView })));
const WishlistView = lazy(() => import("./features/wishlist/WishlistView").then(m => ({ default: m.WishlistView })));
const CartView = lazy(() => import("./features/cart/CartView").then(m => ({ default: m.CartView })));
const CompareView = lazy(() => import("./features/compare/CompareView").then(m => ({ default: m.CompareView })));
const CheckoutView = lazy(() => import("./features/checkout/CheckoutView").then(m => ({ default: m.CheckoutView })));
const OrdersView = lazy(() => import("./features/orders/OrdersView").then(m => ({ default: m.OrdersView })));
const SearchView = lazy(() => import("./features/search/SearchView").then(m => ({ default: m.SearchView })));
const ProfileView = lazy(() => import("./features/profile/ProfileView").then(m => ({ default: m.ProfileView })));
const SettingsView = lazy(() => import("./features/settings/SettingsView").then(m => ({ default: m.SettingsView })));
const CustomerLoginView = lazy(() => import("./features/auth/CustomerLoginView").then(m => ({ default: m.CustomerLoginView })));
const CustomerRegisterView = lazy(() => import("./features/auth/CustomerRegisterView").then(m => ({ default: m.CustomerRegisterView })));
const ForgotPasswordView = lazy(() => import("./features/auth/ForgotPasswordView").then(m => ({ default: m.ForgotPasswordView })));
const SupportView = lazy(() => import("./features/support/SupportView").then(m => ({ default: m.SupportView })));
const InstallWizard = lazy(() => import("./features/install/InstallWizard").then(m => ({ default: m.InstallWizard })));

// Admin Views (Lazy Loaded)
const AdminCategoriesView = lazy(() => import("./admin/products/AdminCategoriesView").then(m => ({ default: m.AdminCategoriesView })));
const AdminReportsView = lazy(() => import("./admin/reports/ReportsView").then(m => ({ default: m.AdminReportsView })));
const AdminDashboardView = lazy(() => import("./admin/dashboard/DashboardView").then(m => ({ default: m.AdminDashboardView })));
const AdminProductsView = lazy(() => import("./admin/products/AdminProductsView").then(m => ({ default: m.AdminProductsView })));
const AdminOrdersView = lazy(() => import("./admin/orders/AdminOrdersView").then(m => ({ default: m.AdminOrdersView })));
const AdminCMSView = lazy(() => import("./admin/cms/AdminCMSView").then(m => ({ default: m.AdminCMSView })));
const AdminCustomersView = lazy(() => import("./admin/customers/CustomersView").then(m => ({ default: m.AdminCustomersView })));
const AdminInventoryView = lazy(() => import("./admin/inventory/InventoryView"));
const DiagnosticsView = lazy(() => import("./admin/diagnostics/DiagnosticsView").then(m => ({ default: m.DiagnosticsView })));
const StoreSettingsView = lazy(() => import("./admin/settings/StoreSettingsView").then(m => ({ default: m.StoreSettingsView })));
const AdminDeliveryView = lazy(() => import("./admin/delivery/AdminDeliveryView").then(m => ({ default: m.AdminDeliveryView })));
const AdminLoyaltyView = lazy(() => import("./admin/loyalty/LoyaltySettingsView").then(m => ({ default: m.LoyaltySettingsView })));
const AdminSearchSettingsView = lazy(() => import("./admin/settings/AdminSearchSettingsView").then(m => ({ default: m.AdminSearchSettingsView })));
const AdminInteractionSettingsView = lazy(() => import("./admin/settings/AdminInteractionSettingsView").then(m => ({ default: m.AdminInteractionSettingsView })));
const AdminReviewsView = lazy(() => import("./admin/reviews/AdminReviewsView").then(m => ({ default: m.AdminReviewsView })));
const AdminLoginView = lazy(() => import("./admin/login/AdminLoginView").then(m => ({ default: m.AdminLoginView })));
const AdminSupportView = lazy(() => import("./admin/support/AdminSupportView").then(m => ({ default: m.AdminSupportView })));

// Marketing Views (Lazy Loaded)
const CouponManager = lazy(() => import("./admin/marketing/CouponManager").then(m => ({ default: m.CouponManager })));
const GiftCardManager = lazy(() => import("./admin/marketing/GiftCardManager").then(m => ({ default: m.GiftCardManager })));
const PromotionManager = lazy(() => import("./admin/marketing/PromotionManager").then(m => ({ default: m.PromotionManager })));

// Marketing Automation Views
const PushNotificationManager = lazy(() => import("./admin/marketing/PushNotificationManager").then(m => ({ default: m.PushNotificationManager })));
const WhatsAppNotificationManager = lazy(() => import("./admin/marketing/WhatsAppNotificationManager").then(m => ({ default: m.WhatsAppNotificationManager })));
const NotificationTemplateManager = lazy(() => import("./admin/marketing/NotificationTemplateManager").then(m => ({ default: m.NotificationTemplateManager })));
const ScheduledCampaignManager = lazy(() => import("./admin/marketing/ScheduledCampaignManager").then(m => ({ default: m.ScheduledCampaignManager })));
const NotificationHistoryView = lazy(() => import("./admin/marketing/automation/NotificationHistoryView").then(m => ({ default: m.NotificationHistoryView })));
const AutomationSettingsView = lazy(() => import("./admin/marketing/automation/AutomationSettingsView").then(m => ({ default: m.AutomationSettingsView })));
const ThemeManager = lazy(() => import("./admin/theme/ThemeManager"));

import { SnackBarManager } from "./components/design-system";

import {
  SlidersHorizontal,
  Palette,
  BarChart3,
  Box,
  Truck,
  Sparkles,
  LogOut,
  ChevronRight,
  User,
  X,
  Menu,
  ShieldCheck,
  ChevronLeft,
  Users,
  Activity,
  Package,
  Settings,
  CreditCard,
  Globe,
  Database,
  Layers,
  Heart,
  Award,
  Ticket,
  Mail,
  Smartphone,
  MessageSquare,
  Clock,
  Zap,
  MapPin,
  Share2
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

import { SEOMeta } from "./components/SEOMeta";
import { WhatsAppSupportWidget } from "./components/WhatsAppSupportWidget";

const AppContentInner: React.FC = () => {
  const { 
    currentRoute, 
    navigateTo, 
    user, 
    isLoading, 
    logout, 
    notifications, 
    markNotificationAsRead,
    storeSettingsGeneral,
    storeSettingsBranding,
    storeSettingsStatus,
    cmsNavigation,
    isReviewsEnabled
  } = useApp();
  const { isMobile, isTablet, isLaptop, isDesktop, isLargeDesktop } = useResponsive();
  const [isAdminSidebarOpen, setIsAdminSidebarOpen] = useState(false);

  // Dynamic Head SEO Assets are now managed by SEOMeta via React Helmet Async

  const isUserAdmin = user && user.role === "admin";

  // Maintenance screen routing interceptor
  if (storeSettingsStatus?.maintenanceMode && !isUserAdmin && !currentRoute.startsWith("admin-")) {
    return (
      <div className="min-h-screen bg-luxury-black text-white flex flex-col items-center justify-center p-8 text-center font-sans">
        <div className="max-w-md w-full space-y-8 flex flex-col items-center">
          <Sparkles className="text-luxury-gold animate-spin-slow" size={40} />
          <h1 className="text-2xl sm:text-3xl font-serif tracking-[0.3em] uppercase text-white">
            {storeSettingsGeneral?.storeName || "WOVEN BANARAS"}
          </h1>
          <div className="h-[1px] w-12 bg-luxury-gold"></div>
          <p className="text-xs text-luxury-gold tracking-[0.2em] uppercase">A Timeless Upgrade in Progress</p>
          <p className="text-sm font-light text-gray-300 leading-relaxed font-sans">
            {storeSettingsStatus.maintenanceMessage || "Our digital looms are currently upgrading. We will return shortly with our latest signature edits."}
          </p>
          <div className="pt-6 text-[10px] text-gray-500 tracking-widest uppercase space-y-1">
            <p>For urgent inquiries</p>
            <p className="text-luxury-gold">{storeSettingsGeneral?.supportEmail || "support@wovenbanarassarees.com"}</p>
            <p className="text-gray-400 mt-1">{storeSettingsGeneral?.phoneNumber || "+91 98765 43210"}</p>
          </div>
        </div>
      </div>
    );
  }

  // Coming Soon screen routing interceptor
  if (storeSettingsStatus?.comingSoonMode && !isUserAdmin && !currentRoute.startsWith("admin-")) {
    return (
      <div className="min-h-screen bg-luxury-black text-white flex flex-col items-center justify-center p-8 text-center font-sans">
        <div className="max-w-lg w-full space-y-8 flex flex-col items-center">
          <Sparkles className="text-luxury-gold animate-pulse" size={32} />
          <h1 className="text-2xl sm:text-4xl font-serif tracking-[0.3em] uppercase text-white leading-tight">
            {storeSettingsStatus.comingSoonTitle || "The Next Masterwork is Coming"}
          </h1>
          <div className="h-[1px] w-20 bg-luxury-gold"></div>
          <p className="text-sm font-light text-gray-300 leading-relaxed max-w-md">
            {storeSettingsStatus.comingSoonDescription || "A curated collection of vintage gold zari and Kanchipuram heavy silks is currently being loaded onto the drapes. Stay tuned."}
          </p>
          <div className="pt-8 text-[10px] text-gray-500 tracking-[0.3em] uppercase">
            <p>Atelier {(storeSettingsGeneral?.storeName || "WOVEN BANARAS").toUpperCase()}</p>
            <p className="text-luxury-gold mt-2">{storeSettingsGeneral?.supportEmail || "support@wovenbanarassarees.com"}</p>
          </div>
        </div>
      </div>
    );
  }



  // Helper to check if route is an admin view
  const isAdminRoute = currentRoute.startsWith("admin-");

  const renderActiveView = () => {
    switch (currentRoute) {
      case "home":
        return <HomeView />;
      case "categories":
        return <CategoriesView />;
      case "product-details":
        return <ProductDetailsView />;
      case "wishlist":
        return <WishlistView />;
      case "compare":
        return <CompareView />;
      case "cart":
        return <CartView />;
      case "checkout":
        return <CheckoutView />;
      case "orders":
        return <OrdersView />;
      case "search":
        return <SearchView />;
      case "profile":
        return <ProfileView />;
      case "settings":
        return <SettingsView />;
      case "login":
        return <CustomerLoginView />;
      case "register":
        return <CustomerRegisterView />;
      case "forgot-password":
        return <ForgotPasswordView />;
      case "support":
        return <SupportView />;
      case "install":
        return <InstallWizard />;
      case "admin-support":
        return <AdminSupportView />;
      case "admin-login":
        return <AdminLoginView />;
      case "admin-dashboard":
        return <AdminDashboardView />;
      case "admin-reports":
        return <AdminReportsView />;
      case "admin-products":
        return <AdminProductsView />;
      case "admin-categories":
        return <AdminCategoriesView />;
      case "admin-orders":
        return <AdminOrdersView />;
      case "admin-cms":
        return <AdminCMSView />;
      case "admin-customers":
        return <AdminCustomersView />;
      case "admin-inventory":
        return <AdminInventoryView />;
      case "admin-diagnostics":
        return <DiagnosticsView />;
      case "admin-settings":
        return <StoreSettingsView />;
      case "admin-delivery":
        return <AdminDeliveryView />;
      case "admin-reviews":
        return <AdminReviewsView />;
      case "admin-loyalty":
        return <AdminLoyaltyView />;
      case "admin-search":
        return <AdminSearchSettingsView />;
      case "admin-interactions":
        return <AdminInteractionSettingsView />;
      case "admin-coupons":
        return <CouponManager />;
      case "admin-gift-cards":
        return <GiftCardManager />;
      case "admin-promotions":
        return <PromotionManager />;
      case "admin-push-notifications":
        return <PushNotificationManager />;
      case "admin-notification-templates":
        return <NotificationTemplateManager />;
      case "admin-notification-history":
        return <NotificationHistoryView />;
      case "admin-scheduled-campaigns":
        return <ScheduledCampaignManager />;
      case "admin-automation-settings":
        return <AutomationSettingsView />;
      case "admin-whatsapp":
        return <WhatsAppNotificationManager />;
      case "admin-theme":
        return <ThemeManager />;
      default:
        return <HomeView />;
    }
  };

  // ==========================================
  // RENDER: INSTALLER ROUTE (Separate Frame)
  // ==========================================
  if (currentRoute === "install") {
    return (
      <Suspense fallback={<PageLoadingFallback />}>
        <InstallWizard />
      </Suspense>
    );
  }

  // ==========================================
  // RENDER: ADMIN LOGIN ROUTE (Separate Frame)
  // ==========================================
  if (currentRoute === "admin-login") {
    return (
      <Suspense fallback={<PageLoadingFallback />}>
        <AdminLoginView />
      </Suspense>
    );
  }

  // ==========================================
  // RENDER: ADMIN LAYOUT SYSTEM (Navigation Only)
  // ==========================================
  const isAdminUser = user && user.role === "admin";

  if (isAdminRoute && isAdminUser) {
    const adminMenu = [
      { 
        group: "CORE",
        items: [
          { id: "admin-dashboard", label: "Dashboard", icon: <BarChart3 size={15} /> },
          { id: "admin-reports", label: "Analytics", icon: <Activity size={15} /> },
        ]
      },
      {
        group: "CATALOG",
        items: [
          { id: "admin-products", label: "Products", icon: <Box size={15} /> },
          { id: "admin-categories", label: "Categories", icon: <Layers size={15} /> },
          { id: "admin-inventory", label: "Inventory", icon: <Package size={15} /> },
        ]
      },
      {
        group: "SALES",
        items: [
          { id: "admin-orders", label: "Orders", icon: <Truck size={15} /> },
          { id: "admin-customers", label: "Customers", icon: <Users size={15} /> },
        ]
      },
      {
        group: "MARKETING",
        items: [
          { id: "admin-coupons", label: "Coupons", icon: <Ticket size={15} /> },
          { id: "admin-gift-cards", label: "Gift Cards", icon: <CreditCard size={15} /> },
          { id: "admin-promotions", label: "Promotions", icon: <Sparkles size={15} /> },
          { id: "admin-push-notifications", label: "Push Notifications", icon: <Zap size={15} /> },
          { id: "admin-whatsapp", label: "WhatsApp Notifications", icon: <MessageSquare size={15} /> },
          { id: "admin-notification-templates", label: "Notification Templates", icon: <Mail size={15} /> },
          { id: "admin-notification-history", label: "Notification History", icon: <Clock size={15} /> },
          { id: "admin-scheduled-campaigns", label: "Scheduled Campaigns", icon: <Smartphone size={15} /> },
          { id: "admin-automation-settings", label: "Automation Settings", icon: <Settings size={15} /> },
        ]
      },
      {
        group: "MANAGEMENT",
        items: [
          { id: "admin-cms", label: "CMS", icon: <SlidersHorizontal size={15} /> },
          { id: "admin-theme", label: "Theme Manager", icon: <Palette size={15} /> },
          ...(isReviewsEnabled ? [{ id: "admin-reviews", label: "Product Reviews", icon: <MessageSquare size={15} /> }] : []),
          { id: "admin-search", label: "Search Engine", icon: <Sparkles size={15} /> },
          { id: "admin-interactions", label: "Interactions", icon: <Heart size={15} /> },
          { id: "admin-loyalty", label: "Loyalty & Rewards", icon: <Award size={15} /> },
          { id: "admin-settings", label: "Store Settings", icon: <Settings size={15} /> },
          { id: "admin-support", label: "Customer Support", icon: <MessageSquare size={15} /> },
          { id: "admin-delivery", label: "Delivery Management", icon: <MapPin size={15} /> },
          { id: "admin-diagnostics", label: "Diagnostics", icon: <ShieldCheck size={15} /> },
        ]
      }
    ];

    const allAdminItems = adminMenu.flatMap(g => g.items);
    const activeMenuItem = allAdminItems.find(item => item.id === currentRoute);

    return (
      <>
        <div className="flex h-screen bg-luxury-gray-light text-luxury-black font-sans overflow-hidden antialiased select-none">
          
          {/* Mobile Overlay */}
          <AnimatePresence>
            {isMobile && isAdminSidebarOpen && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onClick={() => setIsAdminSidebarOpen(false)}
                className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[45]"
              />
            )}
          </AnimatePresence>

          {/* Admin Responsive Sidebar (Persistent on large, drawer on mobile) */}
          <AnimatePresence mode="wait">
            {(!isMobile || isAdminSidebarOpen) && (
              <motion.aside
                initial={isMobile ? { x: "-100%" } : { opacity: 0, x: -20 }}
                animate={isMobile ? { x: 0 } : { opacity: 1, x: 0 }}
                exit={isMobile ? { x: "-100%" } : { opacity: 0, x: -20 }}
                transition={{ type: "spring", damping: 25, stiffness: 200 }}
                className={`fixed inset-y-0 left-0 z-50 w-72 bg-luxury-black text-white flex flex-col justify-between border-r border-luxury-gray-dark md:relative md:flex shrink-0 shadow-2xl md:shadow-none h-full`}
              >
                {/* Header inside sidebar & Scrollable Navigation Menu wrapper */}
                <div className="flex flex-col flex-grow overflow-y-auto scrollbar-none">
                  <div className="p-6 border-b border-luxury-gray-dark flex items-center justify-between shrink-0">
                    <div className="flex flex-col">
                      <span className="text-sm font-serif font-bold tracking-[0.3em] text-white">{(storeSettingsGeneral?.storeName || "WOVEN BANARAS").toUpperCase()}</span>
                      <span className="text-[8px] font-sans tracking-[0.3em] text-luxury-gold uppercase mt-0.5">ADMIN</span>
                    </div>
                    {isMobile && (
                      <button
                        onClick={() => setIsAdminSidebarOpen(false)}
                        className="p-1.5 text-gray-400 hover:text-white hover:bg-luxury-gray-dark rounded-full transition-colors"
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>
  
                  {/* Navigation Menu Links */}
                  <nav className="p-4 flex flex-col gap-6 mt-4 pb-20">
                    {adminMenu.map((group, gIdx) => (
                      <div key={gIdx} className="flex flex-col gap-1.5">
                        <span className="px-4 text-[9px] font-bold tracking-[0.3em] text-gray-500 uppercase mb-1">
                          {group.group}
                        </span>
                        {group.items.map(item => {
                          const isActive = currentRoute === item.id;
                          return (
                            <button
                              key={item.id}
                              onClick={() => {
                                navigateTo(item.id as any);
                                if (isMobile) setIsAdminSidebarOpen(false);
                              }}
                              className={`w-full flex items-center gap-3.5 px-4 py-2.5 text-[11px] tracking-wider font-semibold uppercase transition-all duration-200 cursor-pointer rounded ${
                                isActive
                                  ? "bg-luxury-gold text-luxury-black font-bold shadow-lg"
                                  : "text-white/75 hover:bg-luxury-gray-dark hover:text-white"
                              }`}
                            >
                              {item.icon && <span className="flex items-center justify-center shrink-0">{item.icon}</span>}
                              <span>{item.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    ))}
                  </nav>
                </div>
   
                {/* Sidebar Footer Controls */}
                <div className="p-4 border-t border-luxury-gray-dark/50">
                  <div className="p-3.5 bg-luxury-gray-dark/40 border border-luxury-gray-dark/60 rounded mb-4">
                    <div className="flex items-center gap-2">
                      <ShieldCheck size={14} className="text-luxury-gold animate-pulse" />
                      <span className="text-[9px] tracking-widest text-luxury-gold font-bold">{user?.role.toUpperCase()}</span>
                    </div>
                    <p className="text-[11px] font-bold mt-1 text-white truncate">{user?.displayName}</p>
                  </div>
  
                  <button
                    onClick={() => navigateTo("home")}
                    className="w-full py-2 bg-luxury-gray-dark hover:bg-white hover:text-luxury-black transition-colors text-[10px] font-sans font-bold tracking-widest uppercase mb-2 border border-transparent hover:border-luxury-black cursor-pointer"
                  >
                    Return to Storefront
                  </button>
  
                  <button
                    onClick={() => logout()}
                    className="w-full flex items-center justify-center gap-2 py-2 text-red-400 hover:bg-red-950/20 hover:text-red-300 transition-colors text-[10px] font-bold tracking-widest uppercase cursor-pointer"
                  >
                    <LogOut size={12} />
                    <span>Sign Out Session</span>
                  </button>
                </div>
              </motion.aside>
            )}
          </AnimatePresence>
  
          {/* Right Pane Workspace (Top Appbar + scrollable content) */}
          <div className="flex-grow flex flex-col overflow-hidden">
            
            {/* Top AppBar */}
            <header className="h-16 bg-white border-b border-luxury-border/60 px-6 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-4">
                {isMobile && (
                  <button
                    onClick={() => setIsAdminSidebarOpen(true)}
                    className="p-2 text-luxury-black hover:bg-luxury-gray-light"
                  >
                    <Menu size={18} />
                  </button>
                )}
                <h2 className="text-xs sm:text-sm tracking-[0.2em] font-serif text-luxury-black font-semibold uppercase leading-none">
                  {activeMenuItem?.label || "ADMIN DASHBOARD"}
                </h2>
              </div>
  
              <div className="flex items-center gap-4">
                <span className="hidden sm:inline text-[9px] tracking-widest text-gray-400 font-mono">
                  Administrator
                </span>
                <button
                  onClick={() => navigateTo("home")}
                  className="text-[10px] tracking-[0.2em] font-bold bg-luxury-black text-white px-3.5 py-1.5 uppercase hover:bg-luxury-gold hover:text-luxury-black transition-colors cursor-pointer"
                >
                  STOREFRONT
                </button>
              </div>
            </header>
  
            {/* Active Workspace Container */}
            <main className="flex-grow overflow-y-auto bg-luxury-gray-light/30">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentRoute}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.35, ease: "easeOut" }}
                  className="w-full min-h-full"
                >
                  <ErrorBoundary>
                    <Suspense fallback={<PageLoadingFallback />}>
                      {renderActiveView()}
                    </Suspense>
                  </ErrorBoundary>
                </motion.div>
              </AnimatePresence>
            </main>
          </div>
        </div>
      </>
    );
  }

  // ==========================================
  // RENDER: CUSTOMER STOREFRONT LAYOUT SYSTEM
  // ==========================================
  return (
    <>
      <div
        className={`flex flex-col min-h-screen bg-white text-luxury-black font-sans antialiased select-none ${
          isMobile ? "pb-16" : ""
        }`}
      >
        {/* 1. Dynamic Announcement Marquee */}
        <AnnouncementBar />
  
        {/* 2. Responsive Luxury Navigation Systems */}
        <Navbar />
  
        {/* 3. Main Active Content Screen with animated page transition */}
        <main className="flex-grow">
          <ErrorBoundary>
            <Suspense fallback={<PageLoadingFallback />}>
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentRoute}
                  initial={{ opacity: 0, y: 15 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.45, ease: "easeOut" }}
                  className="w-full"
                >
                  {renderActiveView()}
                </motion.div>
              </AnimatePresence>
            </Suspense>
          </ErrorBoundary>
        </main>
  
        {/* 4. Luxury Brand Footer */}
        <Footer />
        <WhatsAppSupportWidget />
      </div>
    </>
  );
};

const AppContent: React.FC = () => {
  const { isLoading, currentRoute } = useApp();
  const showSplash = isLoading || currentRoute === "splash";

  return (
    <AnimatePresence mode="wait">
      {showSplash ? (
        <motion.div
          key="splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.6, ease: "easeInOut" }}
          className="fixed inset-0 z-50 bg-luxury-black"
        >
          <SplashView />
        </motion.div>
      ) : (
        <motion.div
          key="main-app"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.6, ease: "easeInOut" }}
          className="min-h-screen bg-luxury-black"
        >
          <AppContentInner />
        </motion.div>
      )}
    </AnimatePresence>
  );
};

const RouteSEO: React.FC = () => {
  const { currentRoute } = useApp();
  const fallbackTitle = currentRoute.charAt(0).toUpperCase() + currentRoute.slice(1).replace('-', ' ');
  return <SEOMeta pageId={currentRoute} fallbackTitle={fallbackTitle} />;
};

const GlobalNotificationRoot: React.FC = () => {
  const { notifications, markNotificationAsRead } = useApp();
  const activeSnackbars = (notifications || [])
    .filter(n => !n.read)
    .map(n => {
      let snackbarType: "success" | "error" | "info" | "warning" = "info";
      const titleLower = n.title.toLowerCase();
      const msgLower = n.message.toLowerCase();
      if (
        titleLower.includes("fail") || 
        titleLower.includes("error") || 
        titleLower.includes("denied") || 
        titleLower.includes("delete") || 
        titleLower.includes("remove") ||
        msgLower.includes("fail") ||
        msgLower.includes("error")
      ) {
        snackbarType = "error";
      } else if (
        titleLower.includes("warn") || 
        titleLower.includes("alert")
      ) {
        snackbarType = "warning";
      } else if (
        titleLower.includes("success") || 
        titleLower.includes("saved") || 
        titleLower.includes("updated") || 
        titleLower.includes("added") || 
        titleLower.includes("processed") ||
        titleLower.includes("registered") ||
        titleLower.includes("placed") ||
        titleLower.includes("confirmed")
      ) {
        snackbarType = "success";
      } else {
        snackbarType = "info";
      }
      return {
        id: n.id,
        message: `${n.title}: ${n.message}`,
        type: snackbarType
      };
    });

  return <SnackBarManager snackbars={activeSnackbars} onRemove={markNotificationAsRead} />;
};

export default function App() {
  return (
    <AppProvider>
      <RouteSEO />
      <AppContent />
      <GlobalNotificationRoot />
    </AppProvider>
  );
}
