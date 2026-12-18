/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { Truck, MapPin, DollarSign, Settings, Gift } from "lucide-react";
import { ShippingMethodsEditor } from "./components/ShippingMethodsEditor";
import { ShippingZonesEditor } from "./components/ShippingZonesEditor";
import { ShippingRatesEditor } from "./components/ShippingRatesEditor";
import { FreeShippingEditor } from "./components/FreeShippingEditor";
import { DeliverySettingsEditor } from "./components/DeliverySettingsEditor";

type ShippingTab = "methods" | "zones" | "rates" | "free-shipping" | "delivery-settings";

export const AdminShippingView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<ShippingTab>("methods");

  const tabsConfig = [
    { id: "methods", label: "Shipping Methods", desc: "Manage fulfillment options", icon: Truck },
    { id: "zones", label: "Shipping Zones", desc: "Configure delivery regions", icon: MapPin },
    { id: "rates", label: "Shipping Rates", desc: "Set charge rules and conditions", icon: DollarSign },
    { id: "free-shipping", label: "Free Shipping", desc: "Configure complimentary delivery rules", icon: Gift },
    { id: "delivery-settings", label: "Delivery Settings", desc: "Processing time & holidays", icon: Settings }
  ];

  const handleTabChange = (tabId: string) => {
    setActiveTab(tabId as ShippingTab);
  };

  return (
    <div className="p-4 lg:p-8 max-w-7xl mx-auto min-h-[calc(100vh-64px)] bg-gray-50/50">
      <div className="mb-8">
        <h1 className="text-3xl font-serif font-bold text-luxury-black">Shipping Management</h1>
        <p className="text-gray-500 mt-1">Configure shipping methods, zones, rates, and delivery rules.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
        {/* Sidebar Navigation */}
        <div className="lg:col-span-1 flex flex-col gap-2">
          <span className="text-[9px] tracking-widest text-gray-400 font-bold uppercase block px-3 lg:block hidden">
            SHIPPING MODULES
          </span>
          <nav className="flex flex-row lg:flex-col gap-2 overflow-x-auto lg:overflow-x-visible pb-3 lg:pb-0 scrollbar-none shrink-0 px-1">
            {tabsConfig.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabChange(tab.id)}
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
          {activeTab === "methods" && <ShippingMethodsEditor />}
          {activeTab === "zones" && <ShippingZonesEditor />}
          {activeTab === "rates" && <ShippingRatesEditor />}
          {activeTab === "free-shipping" && <FreeShippingEditor />}
          {activeTab === "delivery-settings" && <DeliverySettingsEditor />}
        </div>
      </div>
    </div>
  );
};
