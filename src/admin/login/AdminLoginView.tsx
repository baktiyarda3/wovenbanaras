import React, { useState } from "react";
import { useApp } from "../../core/providers/AppContext";
import { authService } from "../../core/services/authService";
import { sessionManager } from "../../core/services/sessionManager";
import { logActivity } from "../../core/services/db";
import { Shield, ChevronRight, AlertCircle, Eye, EyeOff } from "lucide-react";
import { motion } from "motion/react";

export const AdminLoginView: React.FC = () => {
  const { setUser, navigateTo, addNotification, storeSettingsGeneral } = useApp();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      setError("Please enter valid administrative credentials.");
      return;
    }
    setError(null);
    setIsLoading(true);

    try {
      const profile = await authService.loginWithEmail(email, password);
      
      sessionManager.saveSession(profile);
      setUser(profile);
      
      if (profile.role === "admin") {
        await logActivity({
          adminId: profile.uid,
          adminName: profile.displayName || profile.name || "Admin",
          action: "ADMIN_LOGIN",
          details: `Admin logged in from ${window.location.hostname}`,
          targetType: "auth"
        });
        navigateTo("admin-dashboard");
      } else {
        navigateTo("home");
      }
      addNotification("Welcome", "Successfully logged in.", "system");
    } catch (err: any) {
      console.error("ADMIN_LOGIN_ERROR:", err);
      const errorCode = err.code || "unknown_error";
      setError(`Firebase Error: ${errorCode} - ${err.message}`);
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F5F5] flex flex-col justify-center items-center px-4 font-sans text-[#111111] antialiased">
      <div className="w-full max-w-md bg-white border border-[#E5E5E5] p-8 md:p-10 shadow-sm relative overflow-hidden">
        {/* Decorative Top Line */}
        <div className="absolute top-0 left-0 right-0 h-[3px] bg-[#C8A96A]" />

        {/* Brand Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-neutral-50 border border-neutral-150 mb-3 text-[#C8A96A]">
            <Shield size={20} />
          </div>
          <h1 className="font-serif text-2xl font-bold tracking-[0.3em] uppercase">{(storeSettingsGeneral?.storeName || "WOVEN BANARAS").toUpperCase()}</h1>
          <p className="text-[9px] tracking-[0.3em] text-[#C8A96A] font-medium uppercase mt-1">AUTHORIZED ADMINS ONLY</p>
        </div>

        {/* Error Alert */}
        {error && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-3.5 bg-red-50 border-l-2 border-[#D32F2F] text-[#D32F2F] flex items-start gap-2.5"
          >
            <AlertCircle size={15} className="shrink-0 mt-0.5" />
            <span className="text-xs font-medium leading-relaxed">{error}</span>
          </motion.div>
        )}

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-[10px] tracking-[0.25em] font-semibold uppercase text-neutral-500 mb-2">
              Admin Email
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="e.g. user@email.com"
              className="w-full px-4 py-3 text-xs bg-[#FAFAFA] border border-[#E5E5E5] rounded-none focus:outline-none focus:border-[#111111] focus:bg-white transition-all placeholder-neutral-400"
              required
            />
          </div>

          <div>
            <label className="block text-[10px] tracking-[0.25em] font-semibold uppercase text-neutral-500 mb-2">
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3 text-xs bg-[#FAFAFA] border border-[#E5E5E5] rounded-none focus:outline-none focus:border-[#111111] focus:bg-white transition-all placeholder-neutral-400 pr-10"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-[#111111] transition-colors"
              >
                {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 bg-[#111111] hover:bg-[#C8A96A] text-white hover:text-black font-sans font-bold text-xs tracking-[0.25em] uppercase transition-all duration-300 disabled:bg-neutral-300 disabled:text-neutral-500 flex items-center justify-center gap-2 cursor-pointer"
          >
            {isLoading ? "SIGNING IN..." : "ADMIN LOGIN"}
            {!isLoading && <ChevronRight size={13} />}
          </button>
        </form>
      </div>

      {/* Brand Footer */}
      <div className="mt-8 text-center text-[10px] tracking-widest text-neutral-400">
        {(storeSettingsGeneral?.storeName || "WOVEN BANARAS").toUpperCase()} ADMINISTRATION
      </div>
    </div>
  );
};
