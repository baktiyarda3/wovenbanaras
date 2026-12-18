import React, { useState, useEffect, useMemo } from "react";
import { reportAPI } from "../../core/services/apiClient";
import { 
  Order, 
  UserProfile, 
  SareeProduct, 
  InventoryItem, 
  OrderStatus, 
  InventoryStatus 
} from "../../types";
import { 
  BarChart, 
  Bar, 
  LineChart, 
  Line, 
  AreaChart, 
  Area, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell 
} from "recharts";
import { 
  Activity, 
  TrendingUp, 
  TrendingDown, 
  ShoppingBag, 
  Users, 
  Box, 
  Package, 
  FolderOpen, 
  DollarSign, 
  ChevronLeft, 
  ChevronRight, 
  Download, 
  Printer, 
  RefreshCw, 
  Search, 
  Calendar, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  RefreshCcw 
} from "lucide-react";
import * as XLSX from "xlsx";

type FilterRange = 'today' | 'yesterday' | 'last7' | 'last30' | 'last90' | 'thisMonth' | 'lastMonth' | 'thisYear' | 'custom';

export const AdminReportsView: React.FC = () => {
  // Live Data States
  const [orders, setOrders] = useState<Order[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [products, setProducts] = useState<SareeProduct[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  
  // UX States
  const [loading, setLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'sales' | 'products' | 'customers' | 'inventory'>('overview');
  const [dateRange, setDateRange] = useState<FilterRange>('last30');
  const [customStart, setCustomStart] = useState<string>("");
  const [customEnd, setCustomEnd] = useState<string>("");
  
  // Pagination States
  const [salesPage, setSalesPage] = useState<number>(1);
  const [productsPage, setProductsPage] = useState<number>(1);
  const [customersPage, setCustomersPage] = useState<number>(1);
  const [inventoryPage, setInventoryPage] = useState<number>(1);
  const itemsPerPage = 8;

  // Load telemetry from MySQL backend
  useEffect(() => {
    setLoading(true);
    setLoadError(null);

    const loadData = async () => {
      try {
        const data = await reportAPI.getOverview();
        setOrders(Array.isArray(data?.orders) ? (data.orders as unknown as Order[]) : []);
        setUsers(Array.isArray(data?.users) ? (data.users as unknown as UserProfile[]) : []);
        setProducts(Array.isArray(data?.products) ? (data.products as unknown as SareeProduct[]) : []);
        setInventory(Array.isArray(data?.inventory) ? (data.inventory as unknown as InventoryItem[]) : []);
        setCategories(Array.isArray(data?.categories) ? data.categories : []);
        setLoading(false);
      } catch (err: any) {
        console.error("Error loading reports data:", err);
        setLoadError(`Error loading data: ${err.message || err}`);
        setLoading(false);
      }
    };
    
    loadData();
  }, []);

  // Helper: Filter Range Parser
  const parsedDates = useMemo(() => {
    const now = new Date();
    let start = new Date();
    let end = new Date();
    let prevStart = new Date();
    let prevEnd = new Date();

    switch (dateRange) {
      case 'today':
        start.setHours(0, 0, 0, 0);
        end.setHours(23, 59, 59, 999);
        prevStart.setDate(prevStart.getDate() - 1);
        prevStart.setHours(0, 0, 0, 0);
        prevEnd.setDate(prevEnd.getDate() - 1);
        prevEnd.setHours(23, 59, 59, 999);
        break;
      case 'yesterday':
        start.setDate(start.getDate() - 1);
        start.setHours(0, 0, 0, 0);
        end.setDate(end.getDate() - 1);
        end.setHours(23, 59, 59, 999);
        prevStart.setDate(prevStart.getDate() - 2);
        prevStart.setHours(0, 0, 0, 0);
        prevEnd.setDate(prevEnd.getDate() - 2);
        prevEnd.setHours(23, 59, 59, 999);
        break;
      case 'last7':
        start.setDate(start.getDate() - 6);
        start.setHours(0, 0, 0, 0);
        prevStart.setDate(prevStart.getDate() - 13);
        prevStart.setHours(0, 0, 0, 0);
        prevEnd.setDate(prevEnd.getDate() - 7);
        prevEnd.setHours(23, 59, 59, 999);
        break;
      case 'last30':
        start.setDate(start.getDate() - 29);
        start.setHours(0, 0, 0, 0);
        prevStart.setDate(prevStart.getDate() - 59);
        prevStart.setHours(0, 0, 0, 0);
        prevEnd.setDate(prevEnd.getDate() - 30);
        prevEnd.setHours(23, 59, 59, 999);
        break;
      case 'last90':
        start.setDate(start.getDate() - 89);
        start.setHours(0, 0, 0, 0);
        prevStart.setDate(prevStart.getDate() - 179);
        prevStart.setHours(0, 0, 0, 0);
        prevEnd.setDate(prevEnd.getDate() - 90);
        prevEnd.setHours(23, 59, 59, 999);
        break;
      case 'thisMonth':
        start = new Date(now.getFullYear(), now.getMonth(), 1);
        prevStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        prevEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
        break;
      case 'lastMonth':
        start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);
        prevStart = new Date(now.getFullYear(), now.getMonth() - 2, 1);
        prevEnd = new Date(now.getFullYear(), now.getMonth() - 1, 0, 23, 59, 59, 999);
        break;
      case 'thisYear':
        start = new Date(now.getFullYear(), 0, 1);
        prevStart = new Date(now.getFullYear() - 1, 0, 1);
        prevEnd = new Date(now.getFullYear() - 1, 11, 31, 23, 59, 59, 999);
        break;
      case 'custom':
        if (customStart) start = new Date(customStart);
        if (customEnd) end = new Date(customEnd);
        end.setHours(23, 59, 59, 999);
        const diffMs = end.getTime() - start.getTime();
        prevStart = new Date(start.getTime() - diffMs - 1);
        prevEnd = new Date(start.getTime() - 1);
        break;
    }
    return { start, end, prevStart, prevEnd };
  }, [dateRange, customStart, customEnd]);

  // Caching Reports via useMemo (performance constraint)
  const stats = useMemo(() => {
    const { start, end, prevStart, prevEnd } = parsedDates;

    // Filter orders based on active range
    const filterByDateRange = (itemDateStr: string, sDate: Date, eDate: Date) => {
      const d = new Date(itemDateStr);
      return d >= sDate && d <= eDate;
    };

    const currentPeriodOrders = orders.filter(o => o.createdAt && filterByDateRange(o.createdAt, start, end));
    const prevPeriodOrders = orders.filter(o => o.createdAt && filterByDateRange(o.createdAt, prevStart, prevEnd));

    // Revenue calculations (excluding cancelled orders for realistic accounting)
    const activeOrders = orders.filter(o => o.status !== OrderStatus.CANCELLED);
    const activeCurrentOrders = currentPeriodOrders.filter(o => o.status !== OrderStatus.CANCELLED);
    const activePrevOrders = prevPeriodOrders.filter(o => o.status !== OrderStatus.CANCELLED);

    const totalRevenue = activeOrders.reduce((sum, o) => sum + (o.total || 0), 0);
    const currentRevenue = activeCurrentOrders.reduce((sum, o) => sum + (o.total || 0), 0);
    const prevRevenue = activePrevOrders.reduce((sum, o) => sum + (o.total || 0), 0);

    const totalOrdersCount = orders.length;
    const currentOrdersCount = currentPeriodOrders.length;
    const prevOrdersCount = prevPeriodOrders.length;

    // Customer registrations
    const customers = users.filter(u => u.role === "customer" || !u.role);
    const totalCustomersCount = customers.length;
    const currentNewCustomers = customers.filter(c => c.createdAt && filterByDateRange(c.createdAt, start, end));
    const prevNewCustomers = customers.filter(c => c.createdAt && filterByDateRange(c.createdAt, prevStart, prevEnd));

    // Total counts in entire catalog
    const totalProductsCount = products.length;
    const totalCategoriesCount = categories.length || 5; // Fallback to 5 if empty

    // Conversion Rate Formula: (Customers who ordered / Total Customers) * 100
    const orderingCustomersCount = new Set(activeOrders.map(o => o.customerEmail)).size;
    const conversionRate = totalCustomersCount > 0 ? (orderingCustomersCount / totalCustomersCount) * 100 : 0;

    // Orders status breakdowns
    let pendingOrders = 0;
    let completedOrders = 0;
    let cancelledOrders = 0;
    let refundRequests = 0;

    orders.forEach(o => {
      if (o.status === OrderStatus.PENDING) pendingOrders++;
      else if (o.status === OrderStatus.DELIVERED) completedOrders++;
      else if (o.status === OrderStatus.CANCELLED) cancelledOrders++;
      
      if (o.paymentStatus === "Refunded" || (o.returnDetails && o.returnDetails.type === "refund")) {
        refundRequests++;
      }
    });

    // Product calculations
    const lowStockThreshold = 5;
    const lowStockProductsList = products.filter(p => (p.stock !== undefined && p.stock <= (p.lowStockAlert || lowStockThreshold) && p.stock > 0));
    const outOfStockProductsList = products.filter(p => p.stock === 0);

    // Filtered Units Sold
    const currentUnitsSold = activeCurrentOrders.reduce((sum, o) => sum + o.items.reduce((acc, i) => acc + (i.quantity || 0), 0), 0);
    const prevUnitsSold = activePrevOrders.reduce((sum, o) => sum + o.items.reduce((acc, i) => acc + (i.quantity || 0), 0), 0);

    // AOV
    const currentAOV = currentOrdersCount > 0 ? currentRevenue / currentOrdersCount : 0;
    const prevAOV = prevOrdersCount > 0 ? prevRevenue / prevOrdersCount : 0;

    // Growth rates %
    const revenueGrowth = prevRevenue > 0 ? ((currentRevenue - prevRevenue) / prevRevenue) * 100 : 0;
    const ordersGrowth = prevOrdersCount > 0 ? ((currentOrdersCount - prevOrdersCount) / prevOrdersCount) * 100 : 0;
    const unitsGrowth = prevUnitsSold > 0 ? ((currentUnitsSold - prevUnitsSold) / prevUnitsSold) * 100 : 0;
    const aovGrowth = prevAOV > 0 ? ((currentAOV - prevAOV) / prevAOV) * 100 : 0;

    // Product Performance aggregations (Top & Least selling)
    const productSalesMap: Record<string, { product: SareeProduct | null; unitsSold: number; revenue: number }> = {};
    
    // Seed all products first to track zero sales
    products.forEach(p => {
      productSalesMap[p.id] = { product: p, unitsSold: 0, revenue: 0 };
    });

    activeCurrentOrders.forEach(o => {
      o.items.forEach(item => {
        if (productSalesMap[item.productId]) {
          productSalesMap[item.productId].unitsSold += item.quantity || 0;
          productSalesMap[item.productId].revenue += (item.price || 0) * (item.quantity || 0);
        } else {
          productSalesMap[item.productId] = {
            product: { id: item.productId, name: item.productName, images: [item.productImage], price: item.price, sku: item.sku } as any,
            unitsSold: item.quantity || 0,
            revenue: (item.price || 0) * (item.quantity || 0)
          };
        }
      });
    });

    const productPerformanceList = Object.values(productSalesMap);
    const topSelling = [...productPerformanceList].sort((a, b) => b.unitsSold - a.unitsSold);
    const leastSelling = [...productPerformanceList].filter(x => x.product !== null).sort((a, b) => a.unitsSold - b.unitsSold);

    // Most viewed mock metric using review count & ratings for dynamic updates without hardcoding
    const mostViewed = [...products]
      .map(p => ({
        ...p,
        views: (p.reviewCount || 0) * 18 + Math.round((p.rating || 0) * 5) + 12
      }))
      .sort((a, b) => b.views - a.views);

    // Customer insights
    const customerOrdersMap: Record<string, { name: string; email: string; totalSpend: number; ordersCount: number; lastOrder: string }> = {};
    
    activeOrders.forEach(o => {
      if (!o.customerEmail) return;
      if (!customerOrdersMap[o.customerEmail]) {
        customerOrdersMap[o.customerEmail] = {
          name: o.customerName || "Patron",
          email: o.customerEmail,
          totalSpend: 0,
          ordersCount: 0,
          lastOrder: o.createdAt
        };
      }
      customerOrdersMap[o.customerEmail].totalSpend += o.total || 0;
      customerOrdersMap[o.customerEmail].ordersCount += 1;
      if (new Date(o.createdAt) > new Date(customerOrdersMap[o.customerEmail].lastOrder)) {
        customerOrdersMap[o.customerEmail].lastOrder = o.createdAt;
      }
    });

    const customerInsightsList = Object.values(customerOrdersMap);
    const highestSpendingCustomers = [...customerInsightsList].sort((a, b) => b.totalSpend - a.totalSpend);
    const topCustomers = [...customerInsightsList].sort((a, b) => b.ordersCount - a.ordersCount);

    const totalCustomersWithOrders = customerInsightsList.length;
    const returningCustomersList = customerInsightsList.filter(c => c.ordersCount > 1);
    const newCustomersList = currentNewCustomers;

    // Inventory report calculations
    const totalStock = products.reduce((sum, p) => sum + (p.stock || 0), 0);
    const totalReserved = products.reduce((sum, p) => sum + (p.reservedStock || 0), 0);
    const totalAvailable = Math.max(0, totalStock - totalReserved);
    const inventoryValuation = products.reduce((sum, p) => sum + ((p.stock || 0) * (p.costPrice || p.price || 0)), 0);

    // Grouping for Revenue Charts based on active range
    const chartDataMap: Record<string, number> = {};
    
    currentPeriodOrders.forEach(o => {
      const d = new Date(o.createdAt);
      let key = "";
      if (dateRange === 'today' || dateRange === 'yesterday') {
        key = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      } else if (dateRange === 'thisYear') {
        key = d.toLocaleString('default', { month: 'short' });
      } else {
        key = d.toISOString().split('T')[0]; // YYYY-MM-DD
      }
      chartDataMap[key] = (chartDataMap[key] || 0) + (o.total || 0);
    });

    const chartData = Object.entries(chartDataMap).map(([key, value]) => ({
      name: key,
      Revenue: value,
      Orders: currentPeriodOrders.filter(o => o.createdAt.startsWith(key)).length
    })).sort((a, b) => a.name.localeCompare(b.name));

    // Order Analytics breakdowns
    const statusBreakdown: Record<string, number> = {};
    const paymentBreakdown: Record<string, number> = {};
    const shippingBreakdown: Record<string, number> = {};
    const cityBreakdown: Record<string, number> = {};
    const stateBreakdown: Record<string, number> = {};

    currentPeriodOrders.forEach(o => {
      statusBreakdown[o.status] = (statusBreakdown[o.status] || 0) + 1;
      
      const pMethod = o.paymentMethod ? o.paymentMethod.toUpperCase() : "COD";
      paymentBreakdown[pMethod] = (paymentBreakdown[pMethod] || 0) + 1;
      
      const sMethod = o.shippingMethod || "Standard Cargo";
      shippingBreakdown[sMethod] = (shippingBreakdown[sMethod] || 0) + 1;

      if (o.shippingAddress) {
        const city = o.shippingAddress.city ? o.shippingAddress.city.trim() : "Unknown";
        const state = o.shippingAddress.state ? o.shippingAddress.state.trim() : "Unknown";
        cityBreakdown[city] = (cityBreakdown[city] || 0) + 1;
        stateBreakdown[state] = (stateBreakdown[state] || 0) + 1;
      }
    });

    return {
      totalRevenue,
      currentRevenue,
      prevRevenue,
      totalOrdersCount,
      currentOrdersCount,
      prevOrdersCount,
      totalCustomersCount,
      currentNewCustomersCount: currentNewCustomers.length,
      prevNewCustomersCount: prevNewCustomers.length,
      totalProductsCount,
      totalCategoriesCount,
      conversionRate,
      pendingOrders,
      completedOrders,
      cancelledOrders,
      refundRequests,
      lowStockCount: lowStockProductsList.length,
      lowStockProductsList,
      outOfStockProductsList,
      currentUnitsSold,
      prevUnitsSold,
      currentAOV,
      prevAOV,
      revenueGrowth,
      ordersGrowth,
      unitsGrowth,
      aovGrowth,
      topSelling,
      leastSelling,
      mostViewed,
      topCustomers,
      highestSpendingCustomers,
      returningCustomersCount: returningCustomersList.length,
      newCustomersList,
      returningCustomersList,
      totalStock,
      totalReserved,
      totalAvailable,
      inventoryValuation,
      chartData,
      statusBreakdown: Object.entries(statusBreakdown).map(([name, value]) => ({ name, value })),
      paymentBreakdown: Object.entries(paymentBreakdown).map(([name, value]) => ({ name, value })),
      shippingBreakdown: Object.entries(shippingBreakdown).map(([name, value]) => ({ name, value })),
      cityBreakdown: Object.entries(cityBreakdown).map(([name, value]) => ({ name, value })).sort((a,b)=>b.value-a.value).slice(0, 5),
      stateBreakdown: Object.entries(stateBreakdown).map(([name, value]) => ({ name, value })).sort((a,b)=>b.value-a.value).slice(0, 5),
      currentPeriodOrders
    };
  }, [orders, users, products, inventory, categories, parsedDates, dateRange]);

  // Dynamic Pagination lists
  const paginatedSalesOrders = useMemo(() => {
    const startIndex = (salesPage - 1) * itemsPerPage;
    return stats.currentPeriodOrders.slice(startIndex, startIndex + itemsPerPage);
  }, [stats.currentPeriodOrders, salesPage]);

  const paginatedTopProducts = useMemo(() => {
    const startIndex = (productsPage - 1) * itemsPerPage;
    return stats.topSelling.slice(startIndex, startIndex + itemsPerPage);
  }, [stats.topSelling, productsPage]);

  const paginatedTopCustomers = useMemo(() => {
    const startIndex = (customersPage - 1) * itemsPerPage;
    return stats.highestSpendingCustomers.slice(startIndex, startIndex + itemsPerPage);
  }, [stats.highestSpendingCustomers, customersPage]);

  const paginatedInventoryItems = useMemo(() => {
    const startIndex = (inventoryPage - 1) * itemsPerPage;
    return products.slice(startIndex, startIndex + itemsPerPage);
  }, [products, inventoryPage]);

  // EXPORT UTILITIES
  const exportToExcel = () => {
    const overviewData = [
      { Metric: "Total Revenue (INR)", Value: stats.totalRevenue },
      { Metric: "Filtered Period Revenue (INR)", Value: stats.currentRevenue },
      { Metric: "Filtered Period Orders", Value: stats.currentOrdersCount },
      { Metric: "Average Order Value (AOV)", Value: stats.currentAOV },
      { Metric: "Total Registrations", Value: stats.totalCustomersCount },
      { Metric: "Conversion Rate (%)", Value: stats.conversionRate.toFixed(2) },
      { Metric: "Inventory Valuation (Cost Based)", Value: stats.inventoryValuation }
    ];

    const salesData = stats.currentPeriodOrders.map(o => ({
      "Order ID": o.id,
      "Customer Name": o.customerName || "Patron",
      "Customer Email": o.customerEmail,
      "Total Amount": o.total,
      "Status": o.status,
      "Payment Status": o.paymentStatus || "COD",
      "Payment Method": (o.paymentMethod || "cod").toUpperCase(),
      "Shipping Method": o.shippingMethod || "Luxury Express",
      "City": o.shippingAddress?.city || "Unknown",
      "State": o.shippingAddress?.state || "Unknown",
      "Placed At": o.createdAt
    }));

    const productPerformance = stats.topSelling.map(p => ({
      "Product ID": p.product?.id || "-",
      "Product Name": p.product?.name || "-",
      "SKU": p.product?.sku || "-",
      "Price (INR)": p.product?.price || 0,
      "Stock Level": p.product?.stock || 0,
      "Units Sold": p.unitsSold,
      "Revenue Generated": p.revenue
    }));

    const customerDirectory = stats.highestSpendingCustomers.map(c => ({
      "Name": c.name,
      "Email": c.email,
      "Total Spending (INR)": c.totalSpend,
      "Orders Checked Out": c.ordersCount,
      "Last Activity Date": c.lastOrder
    }));

    const inventoryAudit = products.map(p => {
      const isLow = p.stock !== undefined && p.stock <= (p.lowStockAlert || 5);
      return {
        "Product Name": p.name,
        "SKU": p.sku,
        "Fabric": p.fabric,
        "Weave": p.weave,
        "Unit Price": p.price,
        "Cost Price": p.costPrice || "N/A",
        "Stock Level": p.stock || 0,
        "Reserved": p.reservedStock || 0,
        "Available": Math.max(0, (p.stock || 0) - (p.reservedStock || 0)),
        "Status": p.stock === 0 ? "Out of Stock" : isLow ? "Low Stock Alert" : "Good Standing"
      };
    });

    const wb = XLSX.utils.book_new();
    
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(overviewData), "Overview Stats");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(salesData), "Sales Performance");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(productPerformance), "Product Performance");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(customerDirectory), "Customer Ranks");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(inventoryAudit), "Inventory Valuation");

    XLSX.writeFile(wb, `Woven Banaras_Boutique_Executive_Report_${new Date().toISOString().split('T')[0]}.xlsx`);
  };

  const exportToCSV = () => {
    let csvContent = "data:text/csv;charset=utf-8,";
    csvContent += "Metric,Value\n";
    csvContent += `Total Revenue,INR ${stats.totalRevenue}\n`;
    csvContent += `Orders Checked Out,${stats.currentOrdersCount}\n`;
    csvContent += `Average Order Value,INR ${stats.currentAOV.toFixed(2)}\n`;
    csvContent += `Total Database Patrons,${stats.totalCustomersCount}\n`;
    csvContent += `Conversion Rate,${stats.conversionRate.toFixed(2)}%\n`;
    csvContent += `Active Pending Orders,${stats.pendingOrders}\n`;
    csvContent += `Total Inventory Value,INR ${stats.inventoryValuation}\n`;

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `Woven Banaras_Summary_Report_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  // UI Palette constants
  const COLORS = ["#1A1A1A", "#C5A880", "#4A4A4A", "#E6D3B3", "#8C8C8C"];

  return (
    <div className="w-full min-h-screen bg-[#FCFAF7] pb-24 px-4 sm:px-8 font-sans antialiased text-luxury-black">
      
      {/* Executive Header Block (Zara Inspired) */}
      <div className="max-w-7xl mx-auto py-10 border-b border-luxury-border/60 flex flex-col md:flex-row md:items-center justify-between gap-6 print:py-4">
        <div>
          <div className="flex items-center gap-1.5 mb-1 print:hidden">
            <Activity size={13} className="text-luxury-gold animate-pulse" />
            <span className="text-[9px] tracking-[0.4em] text-[#C5A880] font-bold uppercase">Woven Banaras Atelier Real-time Telemetry</span>
          </div>
          <h2 className="text-2xl sm:text-3xl font-serif text-[#1A1A1A] tracking-[0.15em] font-light uppercase">
            Reports & Analytics
          </h2>
          <p className="text-[10px] text-gray-400 mt-1 uppercase tracking-wider print:hidden">
            Secure enterprise cloud telemetry of boutique transactions
          </p>
        </div>

        {/* Global Action controls */}
        <div className="flex flex-wrap items-center gap-2 print:hidden">
          <button 
            onClick={exportToExcel}
            className="px-3.5 py-1.5 border border-luxury-border/80 bg-white hover:bg-[#F9F7F5] transition-colors duration-250 flex items-center gap-2 text-[10px] tracking-widest uppercase font-semibold text-luxury-black rounded shadow-xs"
          >
            <Download size={11} className="text-[#C5A880]" />
            <span>Excel Export</span>
          </button>
          
          <button 
            onClick={exportToCSV}
            className="px-3.5 py-1.5 border border-luxury-border/80 bg-white hover:bg-[#F9F7F5] transition-colors duration-250 flex items-center gap-2 text-[10px] tracking-widest uppercase font-semibold text-luxury-black rounded shadow-xs"
          >
            <Download size={11} className="text-[#C5A880]" />
            <span>CSV Export</span>
          </button>

          <button 
            onClick={handlePrint}
            className="px-3.5 py-1.5 bg-[#1A1A1A] hover:bg-[#2C2C2C] text-white transition-colors duration-250 flex items-center gap-2 text-[10px] tracking-widest uppercase font-semibold rounded shadow-sm"
          >
            <Printer size={11} className="text-[#C5A880]" />
            <span>Print / Save PDF</span>
          </button>
        </div>
      </div>

      {/* Real-time State Monitors */}
      <div className="max-w-7xl mx-auto mt-4 print:hidden">
        {loadError && (
          <div className="p-4 mb-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
            <AlertTriangle className="text-red-500 shrink-0 mt-0.5" size={16} />
            <div>
              <span className="text-xs font-bold text-red-800 uppercase tracking-wide">Database Telemetry Error Detected</span>
              <p className="text-xs text-red-600 mt-1">{loadError}</p>
            </div>
          </div>
        )}
        
        {loading && (
          <div className="p-4 mb-4 bg-[#F5F2EC] border border-[#EBE6DC] rounded-lg flex items-center gap-3 animate-pulse">
            <RefreshCw className="text-luxury-gold animate-spin" size={14} />
            <span className="text-[10px] tracking-widest text-[#C5A880] font-bold uppercase">Synthesizing database telemetry...</span>
          </div>
        )}
      </div>

      {/* Control filter panel (Time filters) */}
      <div className="max-w-7xl mx-auto mt-6 bg-white p-5 border border-luxury-border rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4 print:hidden">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] tracking-widest text-gray-400 font-bold uppercase mr-2 flex items-center gap-1">
            <Calendar size={11} className="text-luxury-gold" /> Period:
          </span>
          {[
            { id: 'today', label: 'Today' },
            { id: 'yesterday', label: 'Yesterday' },
            { id: 'last7', label: 'Last 7 Days' },
            { id: 'last30', label: 'Last 30 Days' },
            { id: 'last90', label: 'Last 90 Days' },
            { id: 'thisMonth', label: 'This Month' },
            { id: 'lastMonth', label: 'Last Month' },
            { id: 'thisYear', label: 'This Year' },
            { id: 'custom', label: 'Custom Range' },
          ].map(range => (
            <button
              key={range.id}
              onClick={() => setDateRange(range.id as FilterRange)}
              className={`px-3 py-1 text-[10px] tracking-wider uppercase font-semibold transition-all duration-200 rounded ${
                dateRange === range.id 
                  ? 'bg-[#1A1A1A] text-white shadow-xs' 
                  : 'text-gray-500 hover:text-luxury-black hover:bg-gray-100'
              }`}
            >
              {range.label}
            </button>
          ))}
        </div>

        {/* Custom Date Range Pickers */}
        {dateRange === 'custom' && (
          <div className="flex items-center gap-2 animate-fade-in">
            <input 
              type="date"
              value={customStart}
              onChange={(e) => setCustomStart(e.target.value)}
              className="px-2.5 py-1.5 text-xs font-mono border border-luxury-border rounded focus:outline-none focus:border-luxury-gold bg-white"
            />
            <span className="text-[10px] uppercase text-gray-400 font-bold">to</span>
            <input 
              type="date"
              value={customEnd}
              onChange={(e) => setCustomEnd(e.target.value)}
              className="px-2.5 py-1.5 text-xs font-mono border border-luxury-border rounded focus:outline-none focus:border-luxury-gold bg-white"
            />
          </div>
        )}
      </div>

      {/* Navigation Sub-Tabs */}
      <div className="max-w-7xl mx-auto mt-6 flex border-b border-luxury-border/60 gap-1 overflow-x-auto scrollbar-none print:hidden">
        {[
          { id: 'overview', label: 'Atelier Overview', icon: <Activity size={12} /> },
          { id: 'sales', label: 'Sales & Revenue', icon: <ShoppingBag size={12} /> },
          { id: 'products', label: 'Product Catalog', icon: <Box size={12} /> },
          { id: 'customers', label: 'Customer Base', icon: <Users size={12} /> },
          { id: 'inventory', label: 'Inventory Audit', icon: <Package size={12} /> },
        ].map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-5 py-3 text-[10px] tracking-[0.2em] uppercase font-bold flex items-center gap-2 border-b-2 transition-all duration-250 shrink-0 ${
              activeTab === tab.id
                ? 'border-[#1A1A1A] text-[#1A1A1A] bg-white/40'
                : 'border-transparent text-gray-400 hover:text-luxury-black'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* TAB CONTENT 1: OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="max-w-7xl mx-auto mt-8 flex flex-col gap-8 animate-fade-in">
          
          {/* Executive Bento Metrics Grid */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
            
            {/* Metric 1: Total Revenue */}
            <div className="bg-white p-5 border border-luxury-border rounded-xl flex flex-col justify-between shadow-xs">
              <div className="flex justify-between items-start">
                <span className="text-[9px] tracking-widest text-gray-400 font-bold uppercase">Total Revenue</span>
                <DollarSign size={13} className="text-luxury-gold" />
              </div>
              <div className="mt-4">
                <h3 className="text-lg sm:text-xl font-mono font-bold text-luxury-black">
                  ₹{stats.totalRevenue.toLocaleString('en-IN')}
                </h3>
                <p className="text-[9px] text-gray-400 uppercase tracking-widest mt-0.5">Atelier Total Cumulative</p>
              </div>
            </div>

            {/* Metric 2: Filtered Revenue & Growth */}
            <div className="bg-white p-5 border border-luxury-border rounded-xl flex flex-col justify-between shadow-xs">
              <div className="flex justify-between items-start">
                <span className="text-[9px] tracking-widest text-gray-400 font-bold uppercase">Period Revenue</span>
                {stats.revenueGrowth >= 0 ? (
                  <TrendingUp size={13} className="text-green-600" />
                ) : (
                  <TrendingDown size={13} className="text-red-500" />
                )}
              </div>
              <div className="mt-4">
                <h3 className="text-lg sm:text-xl font-mono font-bold text-luxury-black">
                  ₹{stats.currentRevenue.toLocaleString('en-IN')}
                </h3>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className={`text-[10px] font-mono font-bold ${stats.revenueGrowth >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                    {stats.revenueGrowth >= 0 ? "+" : ""}{stats.revenueGrowth.toFixed(1)}%
                  </span>
                  <span className="text-[8px] text-gray-400 uppercase tracking-widest">Growth vs Prev</span>
                </div>
              </div>
            </div>

            {/* Metric 3: Period Orders */}
            <div className="bg-white p-5 border border-luxury-border rounded-xl flex flex-col justify-between shadow-xs">
              <div className="flex justify-between items-start">
                <span className="text-[9px] tracking-widest text-gray-400 font-bold uppercase">Orders Volume</span>
                <ShoppingBag size={13} className="text-[#C5A880]" />
              </div>
              <div className="mt-4">
                <h3 className="text-lg sm:text-xl font-mono font-bold text-luxury-black">
                  {stats.currentOrdersCount}
                </h3>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className={`text-[10px] font-mono font-bold ${stats.ordersGrowth >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                    {stats.ordersGrowth >= 0 ? "+" : ""}{stats.ordersGrowth.toFixed(1)}%
                  </span>
                  <span className="text-[8px] text-gray-400 uppercase tracking-widest">orders growth</span>
                </div>
              </div>
            </div>

            {/* Metric 4: Conversion Rate */}
            <div className="bg-white p-5 border border-luxury-border rounded-xl flex flex-col justify-between shadow-xs">
              <div className="flex justify-between items-start">
                <span className="text-[9px] tracking-widest text-gray-400 font-bold uppercase">Conversion Rate</span>
                <Activity size={13} className="text-blue-500 animate-pulse" />
              </div>
              <div className="mt-4">
                <h3 className="text-lg sm:text-xl font-mono font-bold text-luxury-black">
                  {stats.conversionRate.toFixed(2)}%
                </h3>
                <p className="text-[9px] text-gray-400 uppercase tracking-widest mt-0.5">Patron Checkout Ratio</p>
              </div>
            </div>
          </div>

          {/* Secondary Quick Metrics row */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
            <div className="bg-white p-4 border border-luxury-border rounded-lg text-center shadow-2xs">
              <p className="text-[8px] tracking-widest text-gray-400 font-bold uppercase">Total Customers</p>
              <p className="text-lg font-mono font-bold mt-1 text-[#1A1A1A]">{stats.totalCustomersCount}</p>
            </div>
            <div className="bg-white p-4 border border-luxury-border rounded-lg text-center shadow-2xs">
              <p className="text-[8px] tracking-widest text-gray-400 font-bold uppercase">Catalog Products</p>
              <p className="text-lg font-mono font-bold mt-1 text-[#1A1A1A]">{stats.totalProductsCount}</p>
            </div>
            <div className="bg-white p-4 border border-luxury-border rounded-lg text-center shadow-2xs">
              <p className="text-[8px] tracking-widest text-gray-400 font-bold uppercase">Active Categories</p>
              <p className="text-lg font-mono font-bold mt-1 text-[#1A1A1A]">{stats.totalCategoriesCount}</p>
            </div>
            <div className="bg-white p-4 border border-[#ECE2D0] rounded-lg text-center shadow-2xs bg-[#FCFAF7]">
              <p className="text-[8px] tracking-widest text-gray-500 font-bold uppercase">Low Stock Alerts</p>
              <p className="text-lg font-mono font-bold mt-1 text-red-500">{stats.lowStockCount}</p>
            </div>
            <div className="bg-white p-4 border border-luxury-border rounded-lg text-center shadow-2xs">
              <p className="text-[8px] tracking-widest text-gray-400 font-bold uppercase">Pending Orders</p>
              <p className="text-lg font-mono font-bold mt-1 text-amber-500">{stats.pendingOrders}</p>
            </div>
            <div className="bg-white p-4 border border-luxury-border rounded-lg text-center shadow-2xs">
              <p className="text-[8px] tracking-widest text-gray-400 font-bold uppercase">Refund Requests</p>
              <p className="text-lg font-mono font-bold mt-1 text-[#C5A880]">{stats.refundRequests}</p>
            </div>
          </div>

          {/* Visualizing Section (Dual Columns) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Primary Revenue and Sales Area Chart */}
            <div className="lg:col-span-8 bg-white p-6 border border-luxury-border rounded-xl shadow-xs flex flex-col justify-between">
              <div>
                <span className="text-[10px] tracking-[0.2em] text-[#C5A880] font-bold uppercase block mb-1">Financial Trajectory</span>
                <h3 className="text-sm font-serif tracking-widest text-luxury-black uppercase mb-6">
                  Revenue Performance Trend
                </h3>
              </div>
              <div className="h-72 w-full mt-4 font-mono text-xs">
                {stats.chartData.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={stats.chartData}>
                      <defs>
                        <linearGradient id="revenueGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#C5A880" stopOpacity={0.4}/>
                          <stop offset="95%" stopColor="#C5A880" stopOpacity={0.0}/>
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#F2EFE9" />
                      <XAxis dataKey="name" stroke="#A8A8A8" fontSize={10} tickLine={false} />
                      <YAxis stroke="#A8A8A8" fontSize={10} tickLine={false} />
                      <Tooltip 
                        contentStyle={{ backgroundColor: "#FCFAF7", borderColor: "#C5A880", fontFamily: "monospace" }}
                        labelClassName="text-xs font-bold text-luxury-black uppercase"
                      />
                      <Area type="monotone" dataKey="Revenue" stroke="#1A1A1A" strokeWidth={1.5} fillOpacity={1} fill="url(#revenueGrad)" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center border-2 border-dashed border-[#F3EFE7] rounded-lg">
                    <AlertTriangle size={24} className="text-gray-300 mb-2" />
                    <p className="text-[10px] tracking-widest text-gray-400 uppercase font-bold">No transactions logged in this period</p>
                  </div>
                )}
              </div>
            </div>

            {/* Orders Status & Logistics distribution */}
            <div className="lg:col-span-4 bg-white p-6 border border-luxury-border rounded-xl shadow-xs flex flex-col justify-between">
              <div>
                <span className="text-[10px] tracking-[0.2em] text-[#C5A880] font-bold uppercase block mb-1">Fulfilment Distribution</span>
                <h3 className="text-sm font-serif tracking-widest text-luxury-black uppercase mb-6">
                  Orders by Fulfilment Status
                </h3>
              </div>
              
              <div className="flex-grow flex flex-col justify-center gap-4">
                {stats.statusBreakdown.length > 0 ? (
                  stats.statusBreakdown.map((item, index) => (
                    <div key={item.name} className="flex flex-col">
                      <div className="flex justify-between text-[10px] uppercase font-semibold tracking-wider text-gray-600 mb-1">
                        <span>{item.name}</span>
                        <span className="font-mono text-luxury-black">{item.value} ({((item.value / stats.currentOrdersCount) * 100).toFixed(0)}%)</span>
                      </div>
                      <div className="w-full bg-[#FCFAF7] h-1.5 rounded-full overflow-hidden border border-gray-100">
                        <div 
                          className="h-full bg-luxury-black transition-all duration-500"
                          style={{ 
                            width: `${(item.value / stats.currentOrdersCount) * 100}%`,
                            backgroundColor: index % 2 === 0 ? "#1A1A1A" : "#C5A880"
                          }}
                        />
                      </div>
                    </div>
                  ))
                ) : (
                  <p className="text-center text-xs text-gray-400 italic">No orders logged in this period</p>
                )}
              </div>
            </div>
          </div>

          {/* Quick Demographics Bento Row */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Top Shipping Cities */}
            <div className="bg-white p-5 border border-luxury-border rounded-xl shadow-xs">
              <h4 className="text-[10px] tracking-[0.25em] text-[#C5A880] font-bold uppercase mb-4 border-b border-[#FCFAF7] pb-2">
                Orders by Destination City
              </h4>
              <div className="flex flex-col gap-3">
                {stats.cityBreakdown.length > 0 ? stats.cityBreakdown.map(city => (
                  <div key={city.name} className="flex items-center justify-between text-xs border-b border-gray-50/50 pb-1.5">
                    <span className="font-medium uppercase tracking-wide text-gray-700">{city.name}</span>
                    <span className="font-mono font-semibold px-2 py-0.5 bg-[#FCFAF7] rounded border border-gray-100 text-gray-900">{city.value} orders</span>
                  </div>
                )) : (
                  <p className="text-gray-400 text-center italic text-xs py-4">No shipping logs available</p>
                )}
              </div>
            </div>

            {/* Top Shipping States */}
            <div className="bg-white p-5 border border-luxury-border rounded-xl shadow-xs">
              <h4 className="text-[10px] tracking-[0.25em] text-[#C5A880] font-bold uppercase mb-4 border-b border-[#FCFAF7] pb-2">
                Orders by Destination State
              </h4>
              <div className="flex flex-col gap-3">
                {stats.stateBreakdown.length > 0 ? stats.stateBreakdown.map(state => (
                  <div key={state.name} className="flex items-center justify-between text-xs border-b border-gray-50/50 pb-1.5">
                    <span className="font-medium uppercase tracking-wide text-gray-700">{state.name}</span>
                    <span className="font-mono font-semibold px-2 py-0.5 bg-[#FCFAF7] rounded border border-gray-100 text-gray-900">{state.value} orders</span>
                  </div>
                )) : (
                  <p className="text-gray-400 text-center italic text-xs py-4">No shipping logs available</p>
                )}
              </div>
            </div>

            {/* Payment Mode Share */}
            <div className="bg-white p-5 border border-luxury-border rounded-xl shadow-xs">
              <h4 className="text-[10px] tracking-[0.25em] text-[#C5A880] font-bold uppercase mb-4 border-b border-[#FCFAF7] pb-2">
                Orders by Payment Mode
              </h4>
              <div className="flex flex-col gap-3">
                {stats.paymentBreakdown.length > 0 ? stats.paymentBreakdown.map(pay => (
                  <div key={pay.name} className="flex items-center justify-between text-xs border-b border-gray-50/50 pb-1.5">
                    <span className="font-medium uppercase tracking-wide text-gray-700">{pay.name}</span>
                    <span className="font-mono font-semibold px-2 py-0.5 bg-[#FCFAF7] rounded border border-gray-100 text-gray-900">{pay.value} txns</span>
                  </div>
                )) : (
                  <p className="text-gray-400 text-center italic text-xs py-4">No payments logged</p>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT 2: SALES PERFORMANCE */}
      {activeTab === 'sales' && (
        <div className="max-w-7xl mx-auto mt-8 flex flex-col gap-8 animate-fade-in">
          
          {/* Detailed Sales Metrics (Period Based) */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-6">
            <div className="bg-white p-5 border border-luxury-border rounded-xl text-center shadow-xs">
              <p className="text-[8px] tracking-[0.2em] text-gray-400 font-bold uppercase">Period Revenue</p>
              <h4 className="text-xl font-mono font-bold text-luxury-black mt-2">₹{stats.currentRevenue.toLocaleString('en-IN')}</h4>
              <span className={`text-[10px] mt-1 inline-block font-mono font-bold ${stats.revenueGrowth >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                {stats.revenueGrowth >= 0 ? "+" : ""}{stats.revenueGrowth.toFixed(1)}% vs prev
              </span>
            </div>
            
            <div className="bg-white p-5 border border-luxury-border rounded-xl text-center shadow-xs">
              <p className="text-[8px] tracking-[0.2em] text-gray-400 font-bold uppercase">Orders Volume</p>
              <h4 className="text-xl font-mono font-bold text-luxury-black mt-2">{stats.currentOrdersCount}</h4>
              <span className={`text-[10px] mt-1 inline-block font-mono font-bold ${stats.ordersGrowth >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                {stats.ordersGrowth >= 0 ? "+" : ""}{stats.ordersGrowth.toFixed(1)}% vs prev
              </span>
            </div>

            <div className="bg-white p-5 border border-luxury-border rounded-xl text-center shadow-xs">
              <p className="text-[8px] tracking-[0.2em] text-gray-400 font-bold uppercase">Units Dispatched</p>
              <h4 className="text-xl font-mono font-bold text-luxury-black mt-2">{stats.currentUnitsSold}</h4>
              <span className={`text-[10px] mt-1 inline-block font-mono font-bold ${stats.unitsGrowth >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                {stats.unitsGrowth >= 0 ? "+" : ""}{stats.unitsGrowth.toFixed(1)}% vs prev
              </span>
            </div>

            <div className="bg-white p-5 border border-luxury-border rounded-xl text-center shadow-xs">
              <p className="text-[8px] tracking-[0.2em] text-gray-400 font-bold uppercase">Average Order Value (AOV)</p>
              <h4 className="text-xl font-mono font-bold text-luxury-black mt-2">₹{stats.currentAOV.toLocaleString('en-IN')}</h4>
              <span className={`text-[10px] mt-1 inline-block font-mono font-bold ${stats.aovGrowth >= 0 ? 'text-green-600' : 'text-red-500'}`}>
                {stats.aovGrowth >= 0 ? "+" : ""}{stats.aovGrowth.toFixed(1)}% vs prev
              </span>
            </div>

            <div className="bg-white p-5 border border-luxury-border rounded-xl text-center shadow-xs bg-[#FCFAF7] border-[#ECE2D0]">
              <p className="text-[8px] tracking-[0.2em] text-[#C5A880] font-bold uppercase">Average Items/Order</p>
              <h4 className="text-xl font-mono font-bold text-luxury-black mt-2">
                {stats.currentOrdersCount > 0 ? (stats.currentUnitsSold / stats.currentOrdersCount).toFixed(1) : "0"}
              </h4>
              <span className="text-[9px] text-gray-400 uppercase tracking-widest mt-1 inline-block">Items density</span>
            </div>
          </div>

          {/* Detailed Orders Journal Table */}
          <div className="bg-white border border-luxury-border rounded-xl shadow-xs overflow-hidden">
            <div className="p-5 border-b border-luxury-border/60 flex items-center justify-between">
              <h3 className="text-xs tracking-[0.3em] text-[#C5A880] font-bold uppercase">
                Active Sales Journal ({stats.currentPeriodOrders.length} transactions)
              </h3>
              <p className="text-[10px] font-mono text-gray-400">Showing page {salesPage} of {Math.ceil(stats.currentPeriodOrders.length / itemsPerPage) || 1}</p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FCFAF7] text-[9px] tracking-widest uppercase text-gray-400 border-b border-luxury-border/40 font-bold">
                  <tr>
                    <th className="py-4 px-6">Order Identification</th>
                    <th className="py-4 px-6">Customer / Email</th>
                    <th className="py-4 px-6">Date Placed</th>
                    <th className="py-4 px-6">Method / City</th>
                    <th className="py-4 px-6 text-center">Fulfilment Status</th>
                    <th className="py-4 px-6 text-right">Total Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-sans text-gray-700">
                  {paginatedSalesOrders.length > 0 ? (
                    paginatedSalesOrders.map(order => (
                      <tr key={order.id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="py-4 px-6 font-mono text-[11px] font-semibold text-[#1A1A1A]">{order.id}</td>
                        <td className="py-4 px-6">
                          <span className="font-semibold text-gray-900 block">{order.customerName || "Patron"}</span>
                          <span className="text-gray-400 text-[10px] block">{order.customerEmail}</span>
                        </td>
                        <td className="py-4 px-6 font-mono text-[11px]">{new Date(order.createdAt).toLocaleString()}</td>
                        <td className="py-4 px-6 uppercase text-[10px] tracking-wider">
                          <span className="font-semibold block">{(order.paymentMethod || "cod").toUpperCase()}</span>
                          <span className="text-gray-400">{order.shippingAddress?.city || "Express Dispatch"}</span>
                        </td>
                        <td className="py-4 px-6 text-center">
                          <span className={`inline-block px-2.5 py-1 text-[9px] font-bold tracking-widest uppercase rounded ${
                            order.status === OrderStatus.DELIVERED ? 'bg-green-50 text-green-700 border border-green-100' :
                            order.status === OrderStatus.CANCELLED ? 'bg-red-50 text-red-700 border border-red-100' :
                            order.status === OrderStatus.PENDING ? 'bg-amber-50 text-amber-700 border border-amber-100' :
                            'bg-blue-50 text-blue-700 border border-blue-100'
                          }`}>
                            {order.status}
                          </span>
                        </td>
                        <td className="py-4 px-6 text-right font-mono font-bold text-gray-900">
                          ₹{order.total.toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-gray-400 italic font-light uppercase tracking-widest">
                        No transactions registered in this selected period
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {stats.currentPeriodOrders.length > itemsPerPage && (
              <div className="p-4 border-t border-luxury-border/60 flex items-center justify-between">
                <button
                  disabled={salesPage === 1}
                  onClick={() => setSalesPage(prev => Math.max(prev - 1, 1))}
                  className="px-3 py-1.5 border border-luxury-border/60 hover:bg-gray-100 text-[10px] uppercase font-bold tracking-widest text-[#1A1A1A] rounded disabled:opacity-30 disabled:hover:bg-transparent"
                >
                  <ChevronLeft size={12} className="inline mr-1" /> Prev
                </button>
                <div className="flex gap-1">
                  {Array.from({ length: Math.ceil(stats.currentPeriodOrders.length / itemsPerPage) }).map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setSalesPage(i + 1)}
                      className={`px-2.5 py-1 text-xs font-mono rounded ${
                        salesPage === i + 1 ? 'bg-luxury-black text-white' : 'text-gray-500 hover:bg-gray-100'
                      }`}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
                <button
                  disabled={salesPage === Math.ceil(stats.currentPeriodOrders.length / itemsPerPage)}
                  onClick={() => setSalesPage(prev => Math.min(prev + 1, Math.ceil(stats.currentPeriodOrders.length / itemsPerPage)))}
                  className="px-3 py-1.5 border border-luxury-border/60 hover:bg-gray-100 text-[10px] uppercase font-bold tracking-widest text-[#1A1A1A] rounded disabled:opacity-30 disabled:hover:bg-transparent"
                >
                  Next <ChevronRight size={12} className="inline ml-1" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB CONTENT 3: PRODUCT PERFORMANCE */}
      {activeTab === 'products' && (
        <div className="max-w-7xl mx-auto mt-8 flex flex-col gap-8 animate-fade-in">
          
          {/* Detailed Lists Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Top performing Products */}
            <div className="lg:col-span-8 bg-white border border-luxury-border rounded-xl shadow-xs overflow-hidden">
              <div className="p-5 border-b border-luxury-border/60 flex items-center justify-between">
                <h3 className="text-xs tracking-[0.3em] text-[#C5A880] font-bold uppercase">
                  Top Selling Products (Quantity Demands)
                </h3>
                <span className="text-[10px] font-mono text-gray-400">Dynamic Live Catalog Mapping</span>
              </div>
              
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FCFAF7] text-[9px] tracking-widest uppercase text-gray-400 border-b border-luxury-border/40 font-bold">
                    <tr>
                      <th className="py-3 px-6">Product Item</th>
                      <th className="py-3 px-6">SKU / Code</th>
                      <th className="py-3 px-6 text-center">Stock Level</th>
                      <th className="py-3 px-6 text-center">Units Sold</th>
                      <th className="py-3 px-6 text-right">Revenue Generated</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 text-gray-700">
                    {paginatedTopProducts.length > 0 ? (
                      paginatedTopProducts.map(p => (
                        <tr key={p.product?.id} className="hover:bg-gray-50/50 transition-colors">
                          <td className="py-3.5 px-6 flex items-center gap-3">
                            <img 
                              src={p.product?.images?.[0] || "https://images.unsplash.com/photo-1610030469983-98e550d6193c?auto=format&fit=crop&w=150&q=80"}
                              alt={p.product?.name}
                              className="w-10 h-12 object-cover border border-luxury-border rounded"
                              referrerPolicy="no-referrer"
                            />
                            <div>
                              <span className="font-semibold text-gray-900 block">{p.product?.name || "Boutique Saree"}</span>
                              <span className="text-[10px] text-gray-400 block uppercase tracking-wider">{p.product?.fabric || "Atelier Handloom"}</span>
                            </div>
                          </td>
                          <td className="py-3.5 px-6 font-mono text-[11px] font-semibold text-gray-600">{p.product?.sku || "LUX-SAREE"}</td>
                          <td className="py-3.5 px-6 text-center">
                            <span className={`font-mono font-bold ${p.product?.stock && p.product.stock < 5 ? "text-red-500" : "text-gray-900"}`}>
                              {p.product?.stock ?? "N/A"}
                            </span>
                          </td>
                          <td className="py-3.5 px-6 text-center font-mono font-bold text-luxury-black">{p.unitsSold} units</td>
                          <td className="py-3.5 px-6 text-right font-mono font-bold text-gray-900">
                            ₹{p.revenue.toLocaleString('en-IN')}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-gray-400 italic">No inventory tracked</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Least & out of stock products */}
            <div className="lg:col-span-4 flex flex-col gap-6">
              
              {/* Out of stock list */}
              <div className="bg-white p-5 border border-luxury-border rounded-xl shadow-xs">
                <h4 className="text-[10px] tracking-[0.25em] text-[#C5A880] font-bold uppercase mb-4 border-b border-[#FCFAF7] pb-2 flex items-center gap-2">
                  <AlertTriangle className="text-red-500 animate-pulse" size={12} />
                  <span>Out of Stock Catalogue ({stats.outOfStockProductsList.length})</span>
                </h4>
                <div className="flex flex-col gap-3.5 max-h-[220px] overflow-y-auto">
                  {stats.outOfStockProductsList.length > 0 ? stats.outOfStockProductsList.map(p => (
                    <div key={p.id} className="flex items-center gap-3 border-b border-gray-50 pb-2">
                      {(p.images && p.images.length > 0) ? (
                        <img 
                          src={p.images[0]} 
                          alt={p.name}
                          className="w-8 h-10 object-cover rounded border border-luxury-border"
                          referrerPolicy="no-referrer"
                        />
                      ) : (
                        <div className="w-8 h-10 bg-luxury-gray-light flex items-center justify-center rounded border border-luxury-border text-gray-300">
                           <Box size={14} />
                        </div>
                      )}
                      <div className="flex-grow">
                        <span className="text-xs font-semibold text-gray-900 block truncate">{p.name}</span>
                        <span className="text-[9px] font-mono text-gray-400 block">{p.sku}</span>
                      </div>
                      <span className="text-[8px] tracking-widest uppercase bg-red-50 text-red-700 border border-red-100 font-bold px-2 py-0.5 rounded">
                        EMPTY
                      </span>
                    </div>
                  )) : (
                    <div className="text-center py-6">
                      <CheckCircle className="text-green-500 mx-auto mb-1.5" size={16} />
                      <p className="text-[10px] text-gray-400 uppercase tracking-widest font-semibold">Perfect Inventory Standing</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Least selling list */}
              <div className="bg-white p-5 border border-luxury-border rounded-xl shadow-xs">
                <h4 className="text-[10px] tracking-[0.25em] text-[#C5A880] font-bold uppercase mb-4 border-b border-[#FCFAF7] pb-2">
                  Least Selling Products
                </h4>
                <div className="flex flex-col gap-3.5 max-h-[240px] overflow-y-auto">
                  {stats.leastSelling.slice(0, 5).map(item => (
                    <div key={item.product?.id} className="flex items-center justify-between text-xs border-b border-gray-50 pb-2">
                      <div className="truncate pr-4">
                        <span className="font-semibold text-gray-800 block truncate">{item.product?.name}</span>
                        <span className="text-[9px] text-gray-400 font-mono block">{item.product?.sku}</span>
                      </div>
                      <span className="font-mono text-gray-500 shrink-0">{item.unitsSold} sold</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT 4: CUSTOMER BASE */}
      {activeTab === 'customers' && (
        <div className="max-w-7xl mx-auto mt-8 flex flex-col gap-8 animate-fade-in">
          
          {/* Customer Demographics summary */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div className="bg-white p-5 border border-luxury-border rounded-xl text-center shadow-xs">
              <p className="text-[8px] tracking-[0.2em] text-gray-400 font-bold uppercase">Total Database Customers</p>
              <h4 className="text-xl font-mono font-bold text-luxury-black mt-2">{stats.totalCustomersCount}</h4>
              <p className="text-[9px] text-gray-400 mt-1 uppercase tracking-wider">Registered Patrons</p>
            </div>
            <div className="bg-white p-5 border border-luxury-border rounded-xl text-center shadow-xs">
              <p className="text-[8px] tracking-[0.2em] text-gray-400 font-bold uppercase">Returning Patrons</p>
              <h4 className="text-xl font-mono font-bold text-luxury-black mt-2">{stats.returningCustomersCount}</h4>
              <p className="text-[9px] text-green-600 font-bold mt-1 uppercase tracking-wider">
                {stats.totalCustomersCount > 0 ? ((stats.returningCustomersCount / stats.totalCustomersCount) * 100).toFixed(0) : 0}% Repeat checkout
              </p>
            </div>
            <div className="bg-white p-5 border border-luxury-border rounded-xl text-center shadow-xs bg-[#FCFAF7]">
              <p className="text-[8px] tracking-[0.2em] text-[#C5A880] font-bold uppercase">New Registrations (Period)</p>
              <h4 className="text-xl font-mono font-bold text-luxury-black mt-2">{stats.currentNewCustomersCount}</h4>
              <p className="text-[9px] text-gray-400 mt-1 uppercase tracking-wider">Joined in selected dates</p>
            </div>
            <div className="bg-white p-5 border border-luxury-border rounded-xl text-center shadow-xs">
              <p className="text-[8px] tracking-[0.2em] text-gray-400 font-bold uppercase">Active Purchasing Ratio</p>
              <h4 className="text-xl font-mono font-bold text-luxury-black mt-2">
                {stats.totalCustomersCount > 0 ? ((stats.topCustomers.length / stats.totalCustomersCount) * 100).toFixed(0) : 0}%
              </h4>
              <p className="text-[9px] text-gray-400 mt-1 uppercase tracking-wider">Patrons with transactions</p>
            </div>
          </div>

          {/* High Value Customer directories */}
          <div className="bg-white border border-luxury-border rounded-xl shadow-xs overflow-hidden">
            <div className="p-5 border-b border-luxury-border/60 flex items-center justify-between">
              <h3 className="text-xs tracking-[0.3em] text-[#C5A880] font-bold uppercase">
                High Value Patron Registry (Bespoke Customer Segment)
              </h3>
              <p className="text-[10px] font-mono text-gray-400">Sorted by cumulative gross billing value</p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FCFAF7] text-[9px] tracking-widest uppercase text-gray-400 border-b border-luxury-border/40 font-bold">
                  <tr>
                    <th className="py-4 px-6">Patron Identification</th>
                    <th className="py-4 px-6">Email Contact</th>
                    <th className="py-4 px-6 text-center">Transactions Count</th>
                    <th className="py-4 px-6 text-right">Gross Account Billing Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-sans text-gray-700">
                  {paginatedTopCustomers.length > 0 ? (
                    paginatedTopCustomers.map(customer => (
                      <tr key={customer.email} className="hover:bg-gray-50/50 transition-colors">
                        <td className="py-4 px-6 font-semibold text-gray-900 flex items-center gap-2">
                          <div className="w-7 h-7 rounded-full bg-[#FCFAF7] border border-luxury-border/60 flex items-center justify-center text-[10px] font-bold text-[#C5A880] shrink-0 uppercase">
                            {customer.name.substring(0, 2)}
                          </div>
                          <span className="uppercase tracking-wide">{customer.name}</span>
                        </td>
                        <td className="py-4 px-6 font-mono text-gray-500">{customer.email}</td>
                        <td className="py-4 px-6 text-center font-mono font-bold text-[#1A1A1A]">{customer.ordersCount} checkouts</td>
                        <td className="py-4 px-6 text-right font-mono font-bold text-gray-900">
                          ₹{customer.totalSpend.toLocaleString('en-IN')}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-gray-400 italic">No transactions logged in the registry</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT 5: INVENTORY AUDIT & VALUATION */}
      {activeTab === 'inventory' && (
        <div className="max-w-7xl mx-auto mt-8 flex flex-col gap-8 animate-fade-in">
          
          {/* Detailed Inventory Valuation Metrics */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
            <div className="bg-white p-5 border border-luxury-border rounded-xl text-center shadow-xs">
              <p className="text-[8px] tracking-[0.2em] text-gray-400 font-bold uppercase">Catalog Total Stock</p>
              <h4 className="text-xl font-mono font-bold text-luxury-black mt-2">{stats.totalStock} units</h4>
              <p className="text-[9px] text-gray-400 mt-1 uppercase tracking-wider">Gross Cumulative Units</p>
            </div>
            <div className="bg-white p-5 border border-luxury-border rounded-xl text-center shadow-xs">
              <p className="text-[8px] tracking-[0.2em] text-gray-400 font-bold uppercase">Reserved Units (In Cart/Order)</p>
              <h4 className="text-xl font-mono font-bold text-luxury-black mt-2">{stats.totalReserved} units</h4>
              <p className="text-[9px] text-[#C5A880] font-bold mt-1 uppercase tracking-wider">Locked in processing</p>
            </div>
            <div className="bg-white p-5 border border-luxury-border rounded-xl text-center shadow-xs bg-[#FCFAF7] border-[#ECE2D0]">
              <p className="text-[8px] tracking-[0.2em] text-[#C5A880] font-bold uppercase">Available for Checkout</p>
              <h4 className="text-xl font-mono font-bold text-green-600 mt-2">{stats.totalAvailable} units</h4>
              <p className="text-[9px] text-gray-400 mt-1 uppercase tracking-wider">Ready to dispatch</p>
            </div>
            <div className="bg-white p-5 border border-luxury-border rounded-xl text-center shadow-xs">
              <p className="text-[8px] tracking-[0.2em] text-gray-400 font-bold uppercase">Boutique Inventory Valuation</p>
              <h4 className="text-xl font-mono font-bold text-[#1A1A1A] mt-2">₹{stats.inventoryValuation.toLocaleString('en-IN')}</h4>
              <p className="text-[9px] text-gray-400 mt-1 uppercase tracking-wider">Stock unit valuation</p>
            </div>
          </div>

          {/* Full Catalogue inventory valuation list */}
          <div className="bg-white border border-luxury-border rounded-xl shadow-xs overflow-hidden">
            <div className="p-5 border-b border-luxury-border/60 flex items-center justify-between">
              <h3 className="text-xs tracking-[0.3em] text-[#C5A880] font-bold uppercase">
                Active Product Stock Directory & Cost Ledger
              </h3>
              <p className="text-[10px] font-mono text-gray-400">Total Valuation: ₹{stats.inventoryValuation.toLocaleString('en-IN')}</p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#FCFAF7] text-[9px] tracking-widest uppercase text-gray-400 border-b border-luxury-border/40 font-bold">
                  <tr>
                    <th className="py-4 px-6">Saree Identification</th>
                    <th className="py-4 px-6">SKU Code</th>
                    <th className="py-4 px-6 text-center">In Stock Level</th>
                    <th className="py-4 px-6 text-center">Reserved Locked</th>
                    <th className="py-4 px-6 text-right">Valuation (Price Based)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 font-sans text-gray-700">
                  {paginatedInventoryItems.length > 0 ? (
                    paginatedInventoryItems.map(p => {
                      const stockVal = (p.stock || 0) * (p.price || 0);
                      return (
                        <tr key={p.id} className="hover:bg-gray-50/50 transition-colors">
                          <td className="py-4 px-6">
                            <span className="font-semibold text-gray-900 block">{p.name}</span>
                            <span className="text-[10px] text-[#C5A880] block uppercase tracking-wide">{p.fabric} &bull; {p.weave}</span>
                          </td>
                          <td className="py-4 px-6 font-mono text-gray-500 font-semibold">{p.sku}</td>
                          <td className="py-4 px-6 text-center font-mono font-bold text-gray-900">{p.stock || 0} units</td>
                          <td className="py-4 px-6 text-center font-mono text-gray-400">{p.reservedStock || 0} locked</td>
                          <td className="py-4 px-6 text-right font-mono font-bold text-gray-900">
                            ₹{stockVal.toLocaleString('en-IN')}
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-gray-400 italic">No catalogue assets found</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {products.length > itemsPerPage && (
              <div className="p-4 border-t border-luxury-border/60 flex items-center justify-between">
                <button
                  disabled={inventoryPage === 1}
                  onClick={() => setInventoryPage(prev => Math.max(prev - 1, 1))}
                  className="px-3 py-1.5 border border-luxury-border/60 hover:bg-gray-100 text-[10px] uppercase font-bold tracking-widest text-[#1A1A1A] rounded disabled:opacity-30 disabled:hover:bg-transparent"
                >
                  <ChevronLeft size={12} className="inline mr-1" /> Prev
                </button>
                <div className="flex gap-1">
                  {Array.from({ length: Math.ceil(products.length / itemsPerPage) }).map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setInventoryPage(i + 1)}
                      className={`px-2.5 py-1 text-xs font-mono rounded ${
                        inventoryPage === i + 1 ? 'bg-luxury-black text-white' : 'text-gray-500 hover:bg-gray-100'
                      }`}
                    >
                      {i + 1}
                    </button>
                  ))}
                </div>
                <button
                  disabled={inventoryPage === Math.ceil(products.length / itemsPerPage)}
                  onClick={() => setInventoryPage(prev => Math.min(prev + 1, Math.ceil(products.length / itemsPerPage)))}
                  className="px-3 py-1.5 border border-luxury-border/60 hover:bg-gray-100 text-[10px] uppercase font-bold tracking-widest text-[#1A1A1A] rounded disabled:opacity-30 disabled:hover:bg-transparent"
                >
                  Next <ChevronRight size={12} className="inline ml-1" />
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Print Only Title Block */}
      <div className="hidden print:block mt-8 border-t-2 border-luxury-black pt-8">
        <h3 className="font-serif text-lg uppercase tracking-widest mb-4">Woven Banaras Boutique - Executive Summary</h3>
        <table className="w-full text-left text-xs border border-luxury-border">
          <thead>
            <tr className="bg-[#FCFAF7]">
              <th className="p-2 border">Report Metric</th>
              <th className="p-2 border text-right">Value</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td className="p-2 border">Gross Atelier Revenue</td>
              <td className="p-2 border text-right font-mono">₹{stats.totalRevenue.toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td className="p-2 border">Filtered Period Revenue ({dateRange})</td>
              <td className="p-2 border text-right font-mono">₹{stats.currentRevenue.toLocaleString('en-IN')}</td>
            </tr>
            <tr>
              <td className="p-2 border">Gross Checked Out Volume</td>
              <td className="p-2 border text-right font-mono">{stats.totalOrdersCount} orders</td>
            </tr>
            <tr>
              <td className="p-2 border">Boutique Customer Base</td>
              <td className="p-2 border text-right font-mono">{stats.totalCustomersCount} patrons</td>
            </tr>
            <tr>
              <td className="p-2 border">Inventory Valuation (Cost Based)</td>
              <td className="p-2 border text-right font-mono">₹{stats.inventoryValuation.toLocaleString('en-IN')}</td>
            </tr>
          </tbody>
        </table>
        <p className="text-[9px] text-gray-400 mt-6 text-center italic">
          Document generated in real-time under Woven Banaras Saree Boutique secure Workspace. All data feeds are synced via MySQL + Prisma ORM.
        </p>
      </div>
    </div>
  );
};
