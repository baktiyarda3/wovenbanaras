# Firebase to Node.js / Prisma / MySQL Migration Map

This document outlines all files with Firebase/Firestore dependencies, their currently used functionality, required replacement APIs, target MySQL tables, and current migration status for Phase 1.

| File Path | Firebase Functionality | Replacement API | Target MySQL Table | Migration Status |
|---|---|---|---|---|
| `src/core/services/firebase.ts` | Firebase App, Auth & Firestore exports | Native REST API Client (`pgClient` proxy) | All tables via Prisma | Adapter Active |
| `src/core/services/pgClient.ts` | Client-side Firestore & Auth SDK shim over Express HTTP | Direct Fetch SDK / Custom API Hooks | `User`, `Product`, `Order`, `Category`, etc. | Active Shim |
| `src/core/providers/AppContext.tsx` | Firestore collection subscribers & Auth state listener | REST API `/api/categories`, `/api/cms`, `/api/users`, `/api/auth/me` | `Category`, `Settings`, `User`, `Payment` | Ready for Phase 2 |
| `src/components/WhatsAppSupportWidget.tsx` | Firestore query for support phone number | REST API `/api/cms` | `Settings` | Ready for Phase 2 |
| `src/components/SEOMeta.tsx` | Firestore query for page SEO metadata | REST API `/api/cms` | `SEO`, `Settings` | Ready for Phase 2 |
| `src/components/NavigationManager.tsx` | Firestore query for navigation links | REST API `/api/cms` | `NavigationMenu`, `NavigationItem` | Ready for Phase 2 |
| `src/features/profile/components/LoyaltyTab.tsx` | Firestore query for gift cards & loyalty points | REST API `/api/gift-cards`, `/api/users` | `CustomerGiftCard`, `User` | Ready for Phase 2 |
| `src/features/home/HomeView.tsx` | Firestore queries for banners & homepage sections | REST API `/api/cms` | `Banner`, `HeroSection`, `HomepageSection` | Ready for Phase 2 |
| `src/features/products/ProductReviewsWidget.tsx` | Firestore reviews CRUD & Firebase Auth context | REST API `/api/reviews` | `Review` | Ready for Phase 2 |
| `src/features/checkout/CheckoutView.tsx` | Firebase Auth user state during checkout | REST API `/api/auth/me` | `User`, `Session` | Ready for Phase 2 |
| `src/admin/cms/components/DiagnosticTestView.tsx` | Firestore query for CMS diagnostics | REST API `/api/admin` | `AuditLog`, `Settings` | Ready for Phase 2 |
| `src/admin/cms/components/HomepageSectionsView.tsx` | Firestore CRUD for homepage section layout | REST API `/api/cms` | `HomepageSection` | Ready for Phase 2 |
| `src/admin/seo/components/CategorySeoEditor.tsx` | Firestore CRUD for category SEO fields | REST API `/api/admin` | `SEO`, `Category` | Ready for Phase 2 |
| `src/admin/seo/components/ProductSeoEditor.tsx` | Firestore CRUD for product SEO fields | REST API `/api/admin` | `SEO`, `Product` | Ready for Phase 2 |
| `src/admin/seo/components/UrlSlugManager.tsx` | Firestore CRUD for URL redirect slugs | REST API `/api/admin` | `SEO` | Ready for Phase 2 |
| `src/admin/seo/hooks/useSeo.ts` | Firestore query for page SEO details | REST API `/api/cms` | `SEO` | Ready for Phase 2 |
| `src/admin/shipping/hooks/useShipping.ts` | Firestore CRUD for shipping rules & zones | REST API `/api/admin` | `ShippingMethod`, `ShippingZone` | Ready for Phase 2 |
| `src/admin/marketing/AICarouselGenerator.tsx` | Firestore query & save ad campaign drafts | REST API `/api/admin` | `Analytics`, `DocumentStore` | Ready for Phase 2 |
| `src/admin/marketing/AIVideoGenerator.tsx` | Firestore query & save video campaign drafts | REST API `/api/admin` | `Analytics`, `DocumentStore` | Ready for Phase 2 |
| `src/admin/settings/WhatsAppSupportView.tsx` | Firestore update for WhatsApp support config | REST API `/api/admin` | `Settings` | Ready for Phase 2 |
| `src/admin/settings/AdminAuthSettingsView.tsx` | Firestore update for auth provider config | REST API `/api/admin` | `Settings` | Ready for Phase 2 |
| `src/admin/settings/AdminSearchSettingsView.tsx` | Firestore update for search configurations | REST API `/api/admin` | `Settings` | Ready for Phase 2 |
| `src/admin/reports/ReportsView.tsx` | Firestore collection queries for sales reports | REST API `/api/admin` | `Analytics`, `Order`, `User` | Ready for Phase 2 |
| `src/admin/diagnostics/DiagnosticsView.tsx` | Firebase Auth & Firestore health diagnostics | REST API `/api/health`, `/api/admin` | `AuditLog` | Ready for Phase 2 |
| `src/admin/reviews/AdminReviewsView.tsx` | Firestore queries for review moderation | REST API `/api/reviews` | `Review` | Ready for Phase 2 |

## Summary of Statistics
- **Total Files with Firebase References**: 25 files
- **Total Firebase Import References**: 23 files
- **MySQL Architecture Status**: Configured and validated with Prisma ORM
- **REST API Routes Mounted**: 16 Express endpoint modules (`/api/auth`, `/api/users`, `/api/products`, `/api/categories`, `/api/cart`, `/api/wishlist`, `/api/orders`, `/api/reviews`, `/api/coupons`, `/api/gift-cards`, `/api/support`, `/api/cms`, `/api/admin`, `/api/media`, `/api/payments`)
- **Phase 1 Verification**: Passed compilation and linter without errors
