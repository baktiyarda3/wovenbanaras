/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from "react";
import { useApp } from "../../core/providers/AppContext";
import { BarChart3, LineChart, Users, ShoppingBag, ShieldCheck, TrendingUp, Sparkles } from "lucide-react";

export const AdminDashboardView: React.FC = () => {
  const { orders, products } = useApp();

  // Metrics computation based on live orders
  const totalRevenue = orders.reduce((acc, o) => acc + o.total, 0);
  const totalOrdersCount = orders.length;
  const uniqueCustomers = Array.from(new Set(orders.map(o => o.customerEmail))).length;

  // Compute fabric ratio from products catalogue
  const fabricStats = React.useMemo(() => {
    const counts: Record<string, number> = {};
    products.forEach(p => {
      const f = p.fabric || "Other";
      counts[f] = (counts[f] || 0) + 1;
    });
    const total = products.length || 1;
    return Object.entries(counts)
      .map(([name, count]) => ({
        name,
        percentage: Math.round((count / total) * 100)
      }))
      .sort((a, b) => b.percentage - a.percentage)
      .slice(0, 4);
  }, [products]);

  return (
    <div className="w-full bg-luxury-cream/10 pb-24 px-4 sm:px-8 min-h-screen animate-fade-in font-sans">
      {/* Admin header */}
      <div className="max-w-7xl mx-auto py-10 border-b border-luxury-border/60 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 mb-1">
            <ShieldCheck size={13} className="text-luxury-gold animate-pulse" />
            <span className="text-[10px] tracking-[0.3em] text-luxury-gold font-bold uppercase">STORE ADMINISTRATION</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-serif text-luxury-black tracking-[0.15em] font-bold">ADMIN DASHBOARD</h2>
        </div>
        <div className="text-[10px] tracking-widest text-gray-400 font-semibold uppercase">
          STORE ANALYTICS
        </div>
      </div>

      {/* Metrics Cards */}
      <div className="max-w-7xl mx-auto mt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6">
        {/* Metric 1 */}
        <div className="bg-white p-5 sm:p-6 border border-luxury-border rounded-xl shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <span className="text-[9px] sm:text-[10px] tracking-widest text-gray-400 font-bold uppercase">TOTAL REVENUE</span>
            <TrendingUp size={16} className="text-green-600" />
          </div>
          <div className="mt-4">
            <h3 className="text-xl sm:text-2xl font-mono font-bold text-luxury-black">₹{totalRevenue.toLocaleString()}</h3>
            <p className="text-[9px] text-gray-400 mt-1 uppercase font-semibold">Live Consolidated</p>
          </div>
        </div>

        {/* Metric 2 */}
        <div className="bg-white p-5 sm:p-6 border border-luxury-border rounded-xl shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <span className="text-[9px] sm:text-[10px] tracking-widest text-gray-400 font-bold uppercase">ORDER VOLUME</span>
            <ShoppingBag size={16} className="text-luxury-gold" />
          </div>
          <div className="mt-4">
            <h3 className="text-xl sm:text-2xl font-mono font-bold text-luxury-black">{totalOrdersCount}</h3>
            <p className="text-[9px] text-gray-400 mt-1 uppercase font-semibold">Total Orders</p>
          </div>
        </div>

        {/* Metric 3 */}
        <div className="bg-white p-5 sm:p-6 border border-luxury-border rounded-xl shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <span className="text-[9px] sm:text-[10px] tracking-widest text-gray-400 font-bold uppercase">CUSTOMER BASE</span>
            <Users size={16} className="text-blue-500" />
          </div>
          <div className="mt-4">
            <h3 className="text-xl sm:text-2xl font-mono font-bold text-luxury-black">{uniqueCustomers}</h3>
            <p className="text-[9px] text-gray-400 mt-1 uppercase font-semibold">Unique Profiles</p>
          </div>
        </div>

        {/* Metric 4 */}
        <div className="bg-white p-5 sm:p-6 border border-luxury-border rounded-xl shadow-xs flex flex-col justify-between hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <span className="text-[9px] sm:text-[10px] tracking-widest text-gray-400 font-bold uppercase">ACTIVE PRODUCTS</span>
            <Sparkles size={16} className="text-luxury-gold animate-spin-slow" />
          </div>
          <div className="mt-4">
            <h3 className="text-xl sm:text-2xl font-mono font-bold text-luxury-black">{products.length}</h3>
            <p className="text-[9px] text-gray-400 mt-1 uppercase font-semibold">In Catalogue</p>
          </div>
        </div>
      </div>

      {/* Analytics Visualization and Logs */}
      <div className="max-w-7xl mx-auto mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Fabric Popularity List (Col-span-7) */}
        <div className="lg:col-span-7 bg-white p-6 border border-luxury-border rounded-xl shadow-xs flex flex-col">
          <div className="flex items-center gap-2 text-xs font-serif text-luxury-black tracking-widest font-semibold uppercase mb-6 pb-2 border-b border-luxury-border/40">
            <BarChart3 size={15} className="text-luxury-gold" />
            <span>CATALOG FABRIC DISTRIBUTION</span>
          </div>

          <div className="flex flex-col gap-5 justify-center flex-grow">
            {fabricStats.length > 0 ? fabricStats.map((stat, idx) => (
              <div key={idx}>
                <div className="flex justify-between text-xs font-semibold mb-1 uppercase tracking-wide">
                  <span>{stat.name}</span>
                  <span>{stat.percentage}%</span>
                </div>
                <div className="w-full bg-luxury-gray-light h-1.5 rounded-full overflow-hidden">
                  <div 
                    className={`h-full ${idx % 2 === 0 ? "bg-luxury-black" : "bg-luxury-gold"}`} 
                    style={{ width: `${stat.percentage}%` }}
                  ></div>
                </div>
              </div>
            )) : (
              <p className="text-center text-gray-400 text-xs italic py-10 uppercase tracking-widest">No catalogue data available</p>
            )}
          </div>
        </div>

        {/* Sales trends summary details (Col-span-5) */}
        <div className="lg:col-span-5 bg-white p-6 border border-luxury-border rounded-xl shadow-xs flex flex-col justify-between">
          <div className="flex items-center gap-2 text-xs font-serif text-luxury-black tracking-widest font-semibold uppercase mb-6 pb-2 border-b border-luxury-border/40">
            <LineChart size={15} className="text-luxury-gold" />
            <span>SYSTEM STATUS</span>
          </div>

          <div className="flex flex-col gap-4 font-sans text-xs text-luxury-black font-light leading-relaxed flex-grow">
            <div className="flex items-center gap-3 bg-luxury-cream/40 p-3 border border-luxury-border/40 rounded">
              <span className="h-2 w-2 rounded-full bg-green-500 shrink-0"></span>
              <div>
                <span className="font-semibold block uppercase text-[10px] tracking-wider">DATABASE SYNC OK</span>
                <p className="text-gray-400 text-[11px]">Successfully connected to the store database.</p>
              </div>
            </div>

            <div className="flex items-center gap-3 bg-luxury-cream/40 p-3 border border-luxury-border/40 rounded">
              <span className="h-2 w-2 rounded-full bg-luxury-gold shrink-0"></span>
              <div>
                <span className="font-semibold block uppercase text-[10px] tracking-wider">Administrator</span>
                <p className="text-gray-400 text-[11px]">You have full access to manage products, orders, and store content.</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
