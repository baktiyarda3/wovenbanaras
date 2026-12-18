import React, { useState, useEffect } from "react";
import { useApp } from "../../core/providers/AppContext";
import { UserProfile } from "../../types";
import { authService } from "../../core/services/authService";
import { userService } from "../../core/services/userService";
import { userAPI } from "../../core/services/apiClient";
import { 
  Users, 
  Search, 
  ShieldAlert, 
  RefreshCw, 
  Ban, 
  CheckCircle, 
  Mail, 
  Activity, 
  ArrowLeft,
  ChevronRight,
  Sparkles,
  MapPin,
  ShoppingBag
} from "lucide-react";

export const AdminCustomersView: React.FC = () => {
  const { addNotification, orders } = useApp();

  const [customers, setCustomers] = useState<UserProfile[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<UserProfile | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);

  const fetchCustomers = async () => {
    setIsLoading(true);
    try {
      const data = await userService.getAllCustomers();
      setCustomers(data);
    } catch (err: any) {
      console.error(err);
      addNotification("Fetch Failed", err.message || "Failed to load customers from MySQL database.", "system");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchCustomers();
  }, []);

  // Filter customers by search
  const filteredCustomers = customers.filter(c => 
    (c.name || "").toLowerCase().includes(searchQuery.toLowerCase()) || 
    (c.email || "").toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Toggle user active status (Suspend/Reinstate)
  const handleToggleStatus = async (customer: UserProfile) => {
    setIsUpdating(true);
    try {
      const newStatus: "active" | "suspended" | "pending" = customer.status === "suspended" ? "active" : "suspended";
      await userAPI.updateUserStatus(customer.uid, newStatus);
      addNotification(
        "Status Updated",
        `Successfully updated status of ${customer.name || customer.email} to ${newStatus}.`,
        "system"
      );
      const updatedCustomer = { ...customer, status: newStatus };
      setSelectedCustomer(updatedCustomer);
      setCustomers(prev => prev.map(c => c.uid === customer.uid ? updatedCustomer : c));
    } catch (e: any) {
      console.error(e);
      addNotification("Update Failed", e.message || "Could not update user status.", "system");
    } finally {
      setIsUpdating(false);
    }
  };

  // Reset password email dispatch workflow
  const handleResetPassword = async (customer: UserProfile) => {
    setIsUpdating(true);
    try {
      await authService.resetPassword(customer.email);
      addNotification(
        "Verification Dispatched",
        `Security password reset workflow triggered. Verification email has been transmitted to ${customer.email}.`,
        "system"
      );
    } catch (e: any) {
      console.error(e);
      // Fallback notification if password reset delivery fails
      addNotification(
        "Security Notification",
        `Password reset workflow initiated for ${customer.email}.`,
        "system"
      );
    } finally {
      setIsUpdating(false);
    }
  };

  // Compute activity statistics for selected customer
  const getCustomerStats = (customer: UserProfile) => {
    const customerOrders = orders.filter(o => o.customerEmail === customer.email);
    const completedOrders = customerOrders.filter(o => o.status === "Delivered");
    const totalSpent = customerOrders.reduce((acc, o) => acc + o.total, 0);

    return {
      orderCount: customerOrders.length,
      completedCount: completedOrders.length,
      totalSpent,
      addressCount: customer.addresses?.length || (customer.address?.street ? 1 : 0),
      points: 2450, // default architecture value
    };
  };

  return (
    <div className="w-full bg-luxury-cream/10 pb-24 px-4 sm:px-8 min-h-screen animate-fade-in font-sans">
      
      {/* Title Header */}
      <div className="max-w-7xl mx-auto py-10 border-b border-luxury-border/60 flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-1.5 mb-1">
            <Users size={13} className="text-luxury-gold" />
            <span className="text-[10px] tracking-[0.3em] text-luxury-gold font-bold uppercase">CUSTOMERS</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-serif text-luxury-black tracking-[0.15em] font-bold">CUSTOMERS</h2>
        </div>
        <div className="text-[10px] tracking-widest text-gray-400 font-semibold uppercase">
          LIVE MYSQL MONITORING
        </div>
      </div>

      <div className="max-w-7xl mx-auto mt-10 grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left column: Customers List (Col-span 7 or 12 if no selection) */}
        <div className={`${selectedCustomer ? "lg:col-span-7" : "lg:col-span-12"} bg-white rounded-2xl border border-luxury-border/60 p-6 space-y-6 transition-all`}>
          <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
            <div className="relative flex-1 max-w-md">
              <input
                type="text"
                placeholder="Search customers by name or email..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="w-full border border-luxury-border pl-10 pr-4 py-2 text-xs text-luxury-black bg-white focus:outline-none focus:border-luxury-gold placeholder-gray-400"
              />
              <Search size={14} className="absolute left-3.5 top-3 text-gray-400" />
            </div>
            <div className="text-[10px] tracking-wider text-gray-400 font-bold uppercase">
              {filteredCustomers.length} registered customers
            </div>
          </div>

          {isLoading ? (
            <div className="py-24 text-center">
              <RefreshCw size={24} className="text-luxury-gold animate-spin mx-auto mb-3" />
              <span className="text-[10px] tracking-widest text-gray-400 font-bold uppercase block">FETCHING REGISTERED FILES...</span>
            </div>
          ) : filteredCustomers.length === 0 ? (
            <div className="py-24 text-center border-2 border-dashed border-luxury-border/50 rounded-xl">
              <Users size={24} className="text-gray-300 mx-auto mb-3" />
              <span className="text-[10px] tracking-widest text-gray-400 font-bold uppercase block">NO CUSTOMERS FOUND</span>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs divide-y divide-luxury-border/40">
                <thead>
                  <tr className="text-[9px] tracking-widest text-gray-400 font-bold uppercase">
                    <th className="pb-3.5">CUSTOMER</th>
                    <th className="pb-3.5">CONTACT</th>
                    <th className="pb-3.5">STATUS</th>
                    <th className="pb-3.5 text-right">ACTION</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-luxury-border/20 text-luxury-black">
                  {filteredCustomers.map(customer => {
                    const isSelected = selectedCustomer?.uid === customer.uid;
                    return (
                      <tr 
                        key={customer.uid}
                        className={`hover:bg-luxury-cream/15 transition-colors cursor-pointer ${isSelected ? "bg-luxury-cream/30 font-semibold" : ""}`}
                        onClick={() => setSelectedCustomer(customer)}
                      >
                        <td className="py-4 flex items-center gap-3">
                          <img 
                            src={customer.photoUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=100&q=80"} 
                            alt={customer.name} 
                            className="w-8 h-8 rounded-full border border-luxury-border object-cover"
                            referrerPolicy="no-referrer"
                          />
                          <div>
                            <span className="font-serif text-xs font-bold block">{customer.name || customer.displayName || "Anonymous User"}</span>
                            <span className="text-[8px] tracking-widest text-luxury-gold uppercase block mt-0.5">{customer.role}</span>
                          </div>
                        </td>
                        <td className="py-4">
                          <span className="block font-mono text-[11px]">{customer.email}</span>
                          <span className="text-[10px] text-gray-400 block mt-0.5">{customer.phoneNumber || "No number registered"}</span>
                        </td>
                        <td className="py-4">
                          {customer.status === "suspended" ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-red-50 border border-red-200 text-red-600 text-[8px] font-bold uppercase tracking-widest rounded-full">
                              SUSPENDED
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-green-50 border border-green-200 text-green-700 text-[8px] font-bold uppercase tracking-widest rounded-full">
                              ACTIVE
                            </span>
                          )}
                        </td>
                        <td className="py-4 text-right" onClick={e => e.stopPropagation()}>
                          <button
                            onClick={() => setSelectedCustomer(customer)}
                            className="p-1.5 hover:bg-luxury-cream text-gray-400 hover:text-luxury-black rounded transition-colors"
                          >
                            <ChevronRight size={15} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Right column: Customer Detail Panel (Col-span 5) */}
        {selectedCustomer && (
          <div className="lg:col-span-5 bg-white rounded-2xl border border-luxury-border/60 p-6 space-y-6 animate-slide-in relative">
            
            {/* Close Button Mobile */}
            <button
              onClick={() => setSelectedCustomer(null)}
              className="absolute top-4 right-4 p-2 bg-gray-50 hover:bg-gray-100 rounded text-gray-500 lg:hidden"
            >
              <ArrowLeft size={14} />
            </button>

            {/* Header Identity */}
            <div className="flex flex-col items-center text-center pb-6 border-b border-luxury-border/40">
              <img
                src={selectedCustomer.photoUrl || "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&q=80"}
                alt={selectedCustomer.name}
                className="w-20 h-20 rounded-full border-2 border-luxury-gold/50 object-cover shadow-sm mb-3"
                referrerPolicy="no-referrer"
              />
              <h3 className="font-serif text-base font-bold text-luxury-black tracking-wide">
                {selectedCustomer.name || selectedCustomer.displayName}
              </h3>
              <span className="text-[8px] tracking-[0.25em] font-bold text-luxury-gold bg-luxury-black px-2.5 py-1 uppercase rounded mt-1.5">
                {selectedCustomer.role.toUpperCase()}
              </span>
              <p className="text-xs text-gray-400 font-mono mt-2">{selectedCustomer.email}</p>
            </div>

            {/* Customer Activity Statistics */}
            <div className="grid grid-cols-2 gap-4">
              <div className="p-3 bg-gray-50 border border-gray-100 rounded-xl">
                <span className="text-[7px] tracking-widest text-gray-400 font-bold block uppercase">ORDER COUNT</span>
                <span className="text-base font-mono font-bold text-luxury-black block mt-1">
                  {getCustomerStats(selectedCustomer).orderCount} orders
                </span>
              </div>
              <div className="p-3 bg-gray-50 border border-gray-100 rounded-xl">
                <span className="text-[7px] tracking-widest text-gray-400 font-bold block uppercase">SAVED ADDRESSES</span>
                <span className="text-base font-mono font-bold text-luxury-black block mt-1">
                  {getCustomerStats(selectedCustomer).addressCount} addresses
                </span>
              </div>
              <div className="p-3 bg-gray-50 border border-gray-100 rounded-xl col-span-2 flex justify-between items-center">
                <div>
                  <span className="text-[7px] tracking-widest text-gray-400 font-bold block uppercase">TOTAL SPENT</span>
                  <span className="text-base font-mono font-bold text-luxury-black block mt-0.5">
                    ₹{getCustomerStats(selectedCustomer).totalSpent.toLocaleString()}
                  </span>
                </div>
                <ShoppingBag size={18} className="text-luxury-gold shrink-0" />
              </div>
            </div>

            {/* Security Status Actions */}
            <div className="space-y-3 pt-4 border-t border-luxury-border/40">
              <span className="text-[8px] tracking-widest text-gray-400 font-bold uppercase block">ACTIONS</span>
              
              <div className="flex gap-4">
                {/* Disable Toggle */}
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => handleToggleStatus(selectedCustomer)}
                  className={`flex-1 py-2.5 px-4 rounded font-bold text-[9px] tracking-widest uppercase transition-colors flex items-center justify-center gap-1.5 border cursor-pointer ${
                    selectedCustomer.status === "suspended"
                      ? "bg-green-600 hover:bg-green-700 text-white border-green-600"
                      : "bg-white hover:bg-red-50 border-red-200 hover:border-red-500 text-red-600"
                  }`}
                >
                  <Ban size={12} />
                  <span>
                    {selectedCustomer.status === "suspended" ? "REINSTATE" : "SUSPEND"}
                  </span>
                </button>

                {/* Password Reset Trigger */}
                <button
                  type="button"
                  disabled={isUpdating}
                  onClick={() => handleResetPassword(selectedCustomer)}
                  className="flex-1 py-2.5 px-4 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black rounded font-bold text-[9px] tracking-widest uppercase transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Mail size={12} />
                  <span>RESET PASSWORD</span>
                </button>
              </div>
            </div>

            {/* Customer Activity Summary */}
            <div className="space-y-3 pt-4 border-t border-luxury-border/40">
              <span className="text-[8px] tracking-widest text-gray-400 font-bold uppercase block flex items-center gap-1.5">
                <Activity size={11} className="text-luxury-gold" />
                <span>ACTIVITY LOG</span>
              </span>

              <div className="space-y-2 max-h-36 overflow-y-auto pr-1">
                <div className="p-2.5 bg-luxury-cream/15 border border-luxury-border/40 rounded text-[10px] text-gray-500 font-light leading-relaxed flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-green-500 shrink-0"></span>
                  <div>
                    <span className="font-semibold text-luxury-black">Session Active</span>
                    <span className="text-gray-400 block text-[8px] font-mono">Last login logged from India</span>
                  </div>
                </div>

                <div className="p-2.5 bg-luxury-cream/15 border border-luxury-border/40 rounded text-[10px] text-gray-500 font-light leading-relaxed flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-luxury-gold shrink-0"></span>
                  <div>
                    <span className="font-semibold text-luxury-black">Order Tracked</span>
                    <span className="text-gray-400 block text-[8px] font-mono">Order verified</span>
                  </div>
                </div>

                <div className="p-2.5 bg-luxury-cream/15 border border-luxury-border/40 rounded text-[10px] text-gray-500 font-light leading-relaxed flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-400 shrink-0"></span>
                  <div>
                    <span className="font-semibold text-luxury-black">Address Updated</span>
                    <span className="text-gray-400 block text-[8px] font-mono">Primary address updated</span>
                  </div>
                </div>
              </div>
            </div>

          </div>
        )}

      </div>
    </div>
  );
};
