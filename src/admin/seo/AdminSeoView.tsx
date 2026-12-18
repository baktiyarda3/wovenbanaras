import React, { useState } from "react";
import { Globe, FileText, ShoppingBag, FolderTree, Link as LinkIcon, Search, AlertCircle, RefreshCw, BarChart } from "lucide-react";
import { GlobalSeoEditor } from "./components/GlobalSeoEditor";
import { PageSeoEditor } from "./components/PageSeoEditor";
import { ProductSeoEditor } from "./components/ProductSeoEditor";
import { CategorySeoEditor } from "./components/CategorySeoEditor";
import { SitemapManager } from "./components/SitemapManager";
import { RobotsEditor } from "./components/RobotsEditor";
import { RedirectManager } from "./components/RedirectManager";
import { SeoAnalyzer } from "./components/SeoAnalyzer";
import { UrlSlugManager } from "./components/UrlSlugManager";

type SeoTab = "global" | "pages" | "products" | "categories" | "sitemap" | "robots" | "slugs" | "redirects" | "analyzer";

export const AdminSeoView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<SeoTab>("global");

  const tabsConfig = [
    { id: "global", label: "Global SEO", desc: "Site-wide meta & settings", icon: Globe },
    { id: "pages", label: "Page SEO", desc: "Meta for static pages", icon: FileText },
    { id: "products", label: "Product SEO", desc: "Meta & slugs for products", icon: ShoppingBag },
    { id: "categories", label: "Category SEO", desc: "Meta for collections", icon: FolderTree },
    { id: "sitemap", label: "Sitemap", desc: "Manage sitemap.xml", icon: RefreshCw },
    { id: "robots", label: "Robots.txt", desc: "Crawling instructions", icon: Search },
    { id: "slugs", label: "URL Slugs", desc: "Friendly URLs manager", icon: LinkIcon },
    { id: "redirects", label: "Redirects", desc: "301 & 302 rules", icon: AlertCircle },
    { id: "analyzer", label: "SEO Analyzer", desc: "Check score & errors", icon: BarChart }
  ];

  return (
    <div className="p-4 lg:p-8 max-w-7xl mx-auto min-h-[calc(100vh-64px)] bg-gray-50/50">
      <div className="mb-8">
        <h1 className="text-3xl font-serif font-bold text-luxury-black">SEO Manager</h1>
        <p className="text-gray-500 mt-1">Configure search engine optimization across the store.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Sidebar Navigation */}
        <div className="lg:col-span-1 flex flex-col gap-2">
          <span className="text-[9px] tracking-widest text-gray-400 font-bold uppercase block px-3 lg:block hidden">
            SEO MODULES
          </span>
          <nav className="flex flex-row lg:flex-col gap-2 overflow-x-auto lg:overflow-x-visible pb-3 lg:pb-0 scrollbar-none shrink-0 px-1">
            {tabsConfig.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id as SeoTab)}
                  className={`flex-shrink-0 flex items-center gap-3 px-3.5 py-2 lg:px-4 lg:py-3 rounded-lg text-left transition-all cursor-pointer whitespace-nowrap lg:whitespace-normal ${
                    isActive
                      ? "bg-luxury-black text-white shadow-md border-l-4 border-luxury-gold"
                      : "bg-white hover:bg-gray-100 border border-gray-150/80 text-gray-700"
                  }`}
                >
                  <div className={`p-1.5 rounded ${isActive ? "bg-white/10" : "bg-gray-50"}`}>
                    <Icon size={14} className={isActive ? "text-luxury-gold" : "text-gray-400"} />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[10px] lg:text-xs font-bold uppercase tracking-wider">{tab.label}</span>
                    <span className={`text-[8px] lg:text-[9px] font-normal leading-tight lg:block hidden ${isActive ? "text-gray-300" : "text-gray-400"}`}>
                      {tab.desc}
                    </span>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Content Area */}
        <div className="lg:col-span-3">
          {activeTab === "global" && <GlobalSeoEditor />}
          {activeTab === "pages" && <PageSeoEditor />}
          {activeTab === "products" && <ProductSeoEditor />}
          {activeTab === "categories" && <CategorySeoEditor />}
          {activeTab === "sitemap" && <SitemapManager />}
          {activeTab === "robots" && <RobotsEditor />}
          {activeTab === "slugs" && <UrlSlugManager />}
          {activeTab === "redirects" && <RedirectManager />}
          {activeTab === "analyzer" && <SeoAnalyzer />}
        </div>
      </div>
    </div>
  );
};
