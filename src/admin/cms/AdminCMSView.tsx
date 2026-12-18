/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useApp } from "../../core/providers/AppContext";
import { AdminBannersView } from "./AdminBannersView";
import { AdminSeoView } from "../seo/AdminSeoView";
import { MediaLibraryView } from "./components/MediaLibraryView";
import { NavigationEditor } from "./components/NavigationEditor";
import { FooterEditor } from "./components/FooterEditor";
import { PoliciesEditor } from "./components/PoliciesEditor";
import { SearchEditor } from "./components/SearchEditor";
import { SplashManager } from "./components/SplashManager";
import { DrapeSpecTemplateEditor } from "./components/DrapeSpecTemplateEditor";
import { HomepageSectionsView } from "./components/HomepageSectionsView";
import { DiagnosticTestView } from "./components/DiagnosticTestView";
import {
  SlidersHorizontal,
  LayoutTemplate,
  Link2,
  ListCollapse,
  FileText,
  Search,
  CheckCircle2,
  Sparkles,
  FolderOpen,
  Layers,
  ShieldCheck
} from "lucide-react";

type CMSTab = "homepage" | "sections" | "navigation" | "footer" | "splash" | "policies" | "seo" | "search" | "media" | "specs" | "diagnostic";

export const AdminCMSView: React.FC = () => {
  const { navigateTo } = useApp();

  // Determine current active sub-section from pathname url
  const getActiveTabFromPath = (): CMSTab => {
    const path = window.location.pathname;
    if (path.includes("/admin/cms/sections")) return "sections";
    if (path.includes("/admin/cms/navigation")) return "navigation";
    if (path.includes("/admin/cms/footer")) return "footer";
    if (path.includes("/admin/cms/splash")) return "splash";
    if (path.includes("/admin/cms/policies")) return "policies";
    if (path.includes("/admin/cms/seo")) return "seo";
    if (path.includes("/admin/cms/search")) return "search";
    if (path.includes("/admin/cms/media")) return "media";
    if (path.includes("/admin/cms/specs")) return "specs";
    if (path.includes("/admin/cms/diagnostic")) return "diagnostic";
    return "homepage"; // default
  };

  const [activeTab, setActiveTab] = useState<CMSTab>(getActiveTabFromPath());

  // Listen to path changes (back/forward or programmatic navigation)
  useEffect(() => {
    const handleLocationChange = () => {
      setActiveTab(getActiveTabFromPath());
    };

    window.addEventListener("popstate", handleLocationChange);
    return () => {
      window.removeEventListener("popstate", handleLocationChange);
    };
  }, []);

  const handleTabChange = (tab: CMSTab) => {
    setActiveTab(tab);
    const subRoute = tab === "homepage" ? "" : `/${tab}`;
    navigateTo("admin-cms", null, `/admin/cms${subRoute}`);
  };

  const tabsConfig = [
    {
      id: "homepage" as CMSTab,
      label: "Banners & Hero",
      desc: "Hero slides and promotional banners",
      icon: LayoutTemplate
    },
    {
      id: "sections" as CMSTab,
      label: "Homepage Sections",
      desc: "Arrange storefront blocks & visibility",
      icon: Layers
    },
    {
      id: "media" as CMSTab,
      label: "Media Library",
      desc: "Manage all site assets, images, and documents",
      icon: FolderOpen
    },
    {
      id: "navigation" as CMSTab,
      label: "Navigation Menu",
      desc: "Brand logo and nested header dropdown lists",
      icon: Link2
    },
    {
      id: "footer" as CMSTab,
      label: "Footer & Socials",
      desc: "Copyright text, footer columns, and links",
      icon: ListCollapse
    },
    {
      id: "splash" as CMSTab,
      label: "Splash Screen Manager",
      desc: "Loading screens, dynamic logos & brand overlays",
      icon: Sparkles
    },
    {
      id: "policies" as CMSTab,
      label: "Policies & FAQs",
      desc: "About, Terms, Returns and collapsible FAQs list",
      icon: FileText
    },
    {
      id: "seo" as CMSTab,
      label: "SEO Manager",
      desc: "Advanced titles, site descriptions, and OG share",
      icon: Search
    },
    {
      id: "search" as CMSTab,
      label: "Search Bar",
      desc: "Trending keywords and search config",
      icon: Search
    },
    {
      id: "specs" as CMSTab,
      label: "Drape Specifications",
      desc: "Configure master template for saree technical specs",
      icon: ListCollapse
    },
    {
      id: "diagnostic" as CMSTab,
      label: "Diagnostic Tests",
      desc: "Run production readiness reports on CMS",
      icon: ShieldCheck
    }
  ];

  const renderActiveEditor = () => {
    switch (activeTab) {
      case "diagnostic":
        return <DiagnosticTestView />;
      case "homepage":
        return <AdminBannersView />;
      case "sections":
        return <HomepageSectionsView />;
      case "navigation":
        return <NavigationEditor />;
      case "footer":
        return <FooterEditor />;
      case "splash":
        return <SplashManager />;
      case "policies":
        return <PoliciesEditor />;
      case "seo":
        return <AdminSeoView />;
      case "search":
        return <SearchEditor />;
      case "media":
        return <MediaLibraryView />;
      case "specs":
        return <DrapeSpecTemplateEditor />;
      default:
        return <AdminBannersView />;
    }
  };

  return (
    <div className="w-full bg-gray-50/50 pb-12 sm:pb-24 px-3 sm:px-6 lg:px-8 min-h-screen animate-fade-in font-sans" id="admin-cms-dashboard">
      {/* Editorial Title */}
      <div className="max-w-7xl mx-auto py-6 sm:py-10 border-b border-luxury-border/30 flex flex-wrap justify-between items-center gap-4">
        <div>
          <div className="flex items-center gap-1.5 mb-1">
            <SlidersHorizontal size={14} className="text-luxury-gold" />
            <span className="text-[10px] tracking-[0.3em] text-luxury-gold font-bold uppercase">EDITORIAL CONTROL CONSOLE</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-serif text-luxury-black tracking-[0.12em] font-bold">STORE CMS CONSOLE</h2>
        </div>

        <div className="flex items-center gap-2 bg-white px-3 py-1.5 border border-luxury-border/60 rounded shadow-sm shrink-0">
          <CheckCircle2 size={12} className="text-green-600 animate-pulse" />
          <span className="text-[10px] font-mono font-bold tracking-wider text-gray-500 uppercase">CMS Core Active</span>
        </div>
      </div>

      {/* Main CMS Layout */}
      <div className="max-w-7xl mx-auto mt-6 sm:mt-10 grid grid-cols-1 lg:grid-cols-4 gap-6 lg:gap-8">
        {/* Sidebar Navigation */}
        <div className="lg:col-span-1 flex flex-col gap-3">
          <span className="text-[9px] tracking-widest text-gray-400 font-bold uppercase hidden lg:block px-3">
            CMS MODULE LIST
          </span>
          <nav className="flex flex-row lg:flex-col gap-2 overflow-x-auto lg:overflow-x-visible pb-3 lg:pb-0 scrollbar-none shrink-0 px-1 -mx-3 sm:mx-0 sm:px-0">
            {tabsConfig.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabChange(tab.id)}
                  className={`flex-shrink-0 flex items-center gap-3 px-4 py-2.5 lg:px-4 lg:py-3 rounded-xl lg:rounded-lg text-left transition-all cursor-pointer whitespace-nowrap lg:whitespace-normal ${
                    isActive
                      ? "bg-luxury-black text-white shadow-lg border-b-4 lg:border-b-0 lg:border-l-4 border-luxury-gold"
                      : "bg-white hover:bg-gray-100 border border-gray-150/80 text-gray-700"
                  } first:ml-3 sm:first:ml-0 last:mr-3 sm:last:mr-0`}
                >
                  <div className={`p-1.5 rounded-lg ${isActive ? "bg-white/10" : "bg-gray-50"}`}>
                    <Icon size={14} className={isActive ? "text-luxury-gold" : "text-gray-400"} />
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[11px] lg:text-xs font-bold uppercase tracking-wider">{tab.label}</span>
                    <span className={`text-[8px] lg:text-[9px] font-normal leading-tight hidden lg:block ${isActive ? "text-gray-300" : "text-gray-400"}`}>
                      {tab.desc}
                    </span>
                  </div>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Dynamic Editor Pane */}
        <div className="lg:col-span-3">
          <div className="bg-white/60 backdrop-blur-sm p-1 sm:p-1.5 border border-luxury-border/40 rounded-2xl shadow-sm">
            <div className="p-3 sm:p-5 lg:p-6 bg-white border border-gray-150/60 rounded-xl min-h-[500px]">
              {/* Module Header info */}
              <div className="mb-6 pb-4 border-b border-gray-100 flex items-center justify-between">
                <div>
                  <h3 className="text-xs sm:text-sm font-serif font-bold text-luxury-black uppercase tracking-widest">
                    {tabsConfig.find((t) => t.id === activeTab)?.label} Control
                  </h3>
                  <p className="text-[10px] text-gray-400 mt-0.5 font-normal line-clamp-1">
                    Real-time cloud database updates will synchronize within all client sessions.
                  </p>
                </div>
                <Sparkles size={14} className="text-luxury-gold shrink-0" />
              </div>

              {/* Active Sub-Editor */}
              <div className="overflow-x-hidden">
                {renderActiveEditor()}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
