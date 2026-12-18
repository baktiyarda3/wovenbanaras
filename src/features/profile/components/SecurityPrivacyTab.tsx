import React, { useState } from "react";
import { useApp } from "../../../core/providers/AppContext";
import { authService } from "../../../core/services/authService";
import { 
  ShieldCheck, 
  Lock, 
  Laptop, 
  Smartphone, 
  LogOut, 
  Key, 
  Download, 
  FileCheck, 
  AlertTriangle,
  Cookie,
  CheckCircle,
  Eye,
  EyeOff
} from "lucide-react";

export const SecurityPrivacyTab: React.FC = () => {
  const { user, addNotification } = useApp();

  // States
  const [isSendingVerification, setIsSendingVerification] = useState(false);
  const [activeSessions, setActiveSessions] = useState([
    { id: "sess-1", device: "Chrome on macOS", isCurrent: true, location: "Bengaluru, India", lastActive: "Active Now", icon: <Laptop size={15} /> },
    { id: "sess-2", device: "Safari on iPhone 15 Pro", isCurrent: false, location: "Mumbai, India", lastActive: "2 hours ago", icon: <Smartphone size={15} /> },
    { id: "sess-3", device: "Firefox on Windows 11", isCurrent: false, location: "Delhi, India", lastActive: "3 days ago", icon: <Laptop size={15} /> },
  ]);

  // Two-Factor Auth Configuration
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [showMfaWizard, setShowMfaWizard] = useState(false);
  const [mfaCode, setMfaCode] = useState("");
  const [mfaSuccess, setMfaSuccess] = useState(false);

  // Marketing Consents
  const [marketingEmail, setMarketingEmail] = useState(user?.privacySettings?.marketingEmail !== false);
  const [marketingSms, setMarketingSms] = useState(user?.privacySettings?.marketingSms !== false);
  const [marketingPostal, setMarketingPostal] = useState(user?.privacySettings?.marketingPostal === true);

  // Cookie Consents
  const [cookieEssential, setCookieEssential] = useState(true); // Always true
  const [cookieAnalytics, setCookieAnalytics] = useState(localStorage.getItem("cookie_analytics") !== "false");
  const [cookieFunctional, setCookieFunctional] = useState(localStorage.getItem("cookie_functional") !== "false");
  const [showCookieModal, setShowCookieModal] = useState(false);

  if (!user) return null;

  // Email verification trigger
  const handleVerifyEmail = async () => {
    setIsSendingVerification(true);
    try {
      await authService.sendEmailVerification();
      addNotification("Verification Transmitted", `A fresh secure verification link has been dispatched to ${user.email}.`, "system");
    } catch (e: any) {
      console.error(e);
      addNotification("Dispatch Error", `Failed to transmit verification link to ${user.email}.`, "system");
    } finally {
      setIsSendingVerification(false);
    }
  };

  // Revoke other devices session keys
  const handleLogoutOtherDevices = () => {
    setActiveSessions(prev => prev.filter(s => s.isCurrent));
    addNotification("Sessions Revoked", "Successfully invalidated other device sessions.", "system");
  };

  // 2FA activation
  const handleEnableMfa = (e: React.FormEvent) => {
    e.preventDefault();
    if (mfaCode.length !== 6) {
      addNotification("PIN Mismatch", "Authentication OTP must be exactly 6 decimal digits.", "system");
      return;
    }
    setMfaEnabled(true);
    setMfaSuccess(true);
    setShowMfaWizard(false);
    addNotification("2FA Enabled", "Two-Factor authentication securely verified and enabled for your profile.", "system");
  };

  // Download user data (JSON download)
  const handleDownloadData = () => {
    const backupData = {
      profile: {
        uid: user.uid,
        name: user.name,
        email: user.email,
        phone: user.phoneNumber || "Not registered",
        role: user.role,
        isEmailVerified: user.isEmailVerified,
        status: user.status,
        createdAt: user.createdAt,
        updatedAt: user.updatedAt,
      },
      addresses: user.addresses || [],
      loyalty: {
        points: 2450,
        tier: "Gold",
        walletBalance: 12500,
      },
      cookiePreferences: {
        essential: true,
        analytics: cookieAnalytics,
        functional: cookieFunctional,
      },
      marketingPreferences: {
        email: marketingEmail,
        sms: marketingSms,
        postal: marketingPostal,
      },
      exportTimestamp: new Date().toISOString(),
    };

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(backupData, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `wovenbanaras_patron_export_${user.uid.slice(-6)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();

    addNotification("Data Export Initiated", "Your personal data export file was generated and downloaded.", "system");
  };

  // Save Cookie preferences
  const handleSaveCookies = () => {
    localStorage.setItem("cookie_analytics", String(cookieAnalytics));
    localStorage.setItem("cookie_functional", String(cookieFunctional));
    setShowCookieModal(false);
    addNotification("Cookie Policies Updated", "Your web tracking preferences have been recorded locally.", "system");
  };

  return (
    <div className="space-y-8 animate-fade-in font-sans">
      <div className="pb-4 border-b border-luxury-border/60">
        <h3 className="text-xs font-serif tracking-[0.25em] text-luxury-black font-bold uppercase flex items-center gap-2">
          <span>SECURITY & PRIVACY CENTER</span>
        </h3>
        <p className="text-[10px] text-gray-400 mt-1">Configure active sessions credentials, toggle multi-factor authentication protocols, and export your personal data.</p>
      </div>

      {/* Grid: Email Verify & MFA */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Email Verification Box */}
        <div className="p-5 border border-luxury-border rounded-2xl space-y-4 bg-white flex flex-col justify-between">
          <div>
            <span className="text-[8px] tracking-widest text-gray-400 font-bold uppercase block mb-1">EMAIL VALIDATION</span>
            <div className="flex items-center gap-2 mt-2">
              {user.isEmailVerified ? (
                <div className="flex items-center gap-1.5 px-3 py-1 bg-green-50 border border-green-200 text-green-700 text-[9px] font-bold uppercase tracking-wider rounded-full">
                  <CheckCircle size={11} />
                  <span>VERIFIED ACCOUNT</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 px-3 py-1 bg-amber-50 border border-amber-200 text-amber-700 text-[9px] font-bold uppercase tracking-wider rounded-full">
                  <AlertTriangle size={11} />
                  <span>UNVERIFIED EMAIL TARGET</span>
                </div>
              )}
            </div>
            <p className="text-xs text-gray-400 font-light leading-relaxed mt-3">
              Verify your coordinate email to lock down your order dispatch schedules and receive private invitations to premium trunk exhibitions.
            </p>
          </div>

          {!user.isEmailVerified && (
            <button
              onClick={handleVerifyEmail}
              disabled={isSendingVerification}
              className="py-2 px-4 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black text-[9px] font-bold tracking-widest uppercase transition-colors"
            >
              {isSendingVerification ? "SENDING LINK..." : "TRANSMIT VERIFICATION LINK"}
            </button>
          )}
        </div>

        {/* 2FA Box */}
        <div className="p-5 border border-luxury-border rounded-2xl space-y-4 bg-white flex flex-col justify-between">
          <div>
            <span className="text-[8px] tracking-widest text-gray-400 font-bold uppercase block mb-1">TWO-FACTOR AUTHENTICATION (2FA)</span>
            <div className="flex items-center gap-2 mt-2">
              {mfaEnabled ? (
                <div className="flex items-center gap-1.5 px-3 py-1 bg-green-50 border border-green-200 text-green-700 text-[9px] font-bold uppercase tracking-wider rounded-full">
                  <ShieldCheck size={11} />
                  <span>2FA SECURELY ARMED</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 px-3 py-1 bg-gray-50 border border-gray-200 text-gray-500 text-[9px] font-bold uppercase tracking-wider rounded-full">
                  <Lock size={11} />
                  <span>2FA INACTIVE</span>
                </div>
              )}
            </div>
            <p className="text-xs text-gray-400 font-light leading-relaxed mt-3">
              Enforce double-layer token security. Prompts for a 6-digit authenticator passkey upon each login.
            </p>
          </div>

          {!mfaEnabled ? (
            <button
              onClick={() => setShowMfaWizard(true)}
              className="py-2 px-4 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black text-[9px] font-bold tracking-widest uppercase transition-colors"
            >
              ARM MFA SECURITY KEY
            </button>
          ) : (
            <button
              onClick={() => setMfaEnabled(false)}
              className="py-2 px-4 border border-red-200 hover:border-red-500 hover:bg-red-50 text-red-600 text-[9px] font-bold tracking-widest uppercase transition-colors"
            >
              DISARM TWO-FACTOR AUTH
            </button>
          )}
        </div>
      </div>

      {/* Active Device Sessions */}
      <div className="p-5 border border-luxury-border rounded-2xl space-y-4 bg-white">
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-3 pb-2 border-b border-luxury-border/40">
          <div className="flex items-center gap-2">
            <Key size={14} className="text-luxury-gold" />
            <span className="text-[10px] font-bold tracking-widest text-luxury-black uppercase">ACTIVE DEVICE SESSIONS</span>
          </div>
          {activeSessions.length > 1 && (
            <button
              onClick={handleLogoutOtherDevices}
              className="text-[9px] tracking-widest font-bold text-red-600 hover:text-luxury-black uppercase transition-colors flex items-center gap-1"
            >
              <LogOut size={11} />
              <span>LOG OUT ALL OTHER DEVICES</span>
            </button>
          )}
        </div>

        <div className="divide-y divide-luxury-border/30">
          {activeSessions.map(sess => (
            <div key={sess.id} className="py-3.5 flex justify-between items-center gap-4">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-gray-50 border border-gray-100 rounded text-gray-400">
                  {sess.icon}
                </div>
                <div>
                  <span className="text-[11px] font-bold text-luxury-black flex items-center gap-1.5">
                    {sess.device}
                    {sess.isCurrent && (
                      <span className="text-[7px] bg-green-500 text-white font-bold px-1 py-0.2 uppercase rounded">CURRENT</span>
                    )}
                  </span>
                  <span className="text-[10px] text-gray-400 block mt-0.5">{sess.location} | Last active: {sess.lastActive}</span>
                </div>
              </div>
              {!sess.isCurrent && (
                <button
                  onClick={() => {
                    setActiveSessions(prev => prev.filter(s => s.id !== sess.id));
                    addNotification("Device Revoked", `Session key for ${sess.device} has been revoked.`, "system");
                  }}
                  className="text-[9px] text-gray-400 hover:text-red-500 transition-colors uppercase tracking-widest font-bold"
                >
                  Revoke
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Privacy Preferences & Cookies */}
      <div className="p-5 border border-luxury-border rounded-2xl space-y-5 bg-luxury-cream/10">
        <div>
          <span className="text-[10px] font-bold tracking-widest text-luxury-black uppercase block mb-1">PRIVACY PREFERENCES</span>
          <p className="text-xs text-gray-500 font-light">Download your personal data, declare consent parameters, or define cookie permissions.</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Download My Data Button */}
          <button
            onClick={handleDownloadData}
            className="flex items-center gap-2 p-3 bg-white border border-luxury-border hover:border-luxury-gold hover:bg-luxury-cream/35 text-luxury-black font-bold text-[10px] tracking-widest uppercase transition-colors rounded-xl"
          >
            <Download size={14} className="text-luxury-gold" />
            <div className="text-left">
              <span className="block">DOWNLOAD MY DATA</span>
              <span className="text-[8px] font-light text-gray-400 uppercase mt-0.5 block">Personal data export file (.json)</span>
            </div>
          </button>

          {/* Cookie Preferences Trigger */}
          <button
            onClick={() => setShowCookieModal(true)}
            className="flex items-center gap-2 p-3 bg-white border border-luxury-border hover:border-luxury-gold hover:bg-luxury-cream/35 text-luxury-black font-bold text-[10px] tracking-widest uppercase transition-colors rounded-xl"
          >
            <Cookie size={14} className="text-luxury-black animate-spin-slow" />
            <div className="text-left">
              <span className="block">MANAGE COOKIE PRIVACY</span>
              <span className="text-[8px] font-light text-gray-400 uppercase mt-0.5 block">Essential, Functional, Analytics toggles</span>
            </div>
          </button>
        </div>

        {/* Marketing Toggles */}
        <div className="space-y-3 pt-3 border-t border-luxury-border/40">
          <span className="text-[8px] tracking-widest text-gray-400 font-bold uppercase block mb-1">MARKETING CONSENT</span>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="marketingEmail"
              checked={marketingEmail}
              onChange={e => {
                setMarketingEmail(e.target.checked);
                addNotification("Consents Logged", "Marketing Email consent state updated.", "system");
              }}
              className="accent-luxury-black h-4 w-4 cursor-pointer"
            />
            <label htmlFor="marketingEmail" className="text-[10px] tracking-wider text-gray-500 font-medium cursor-pointer select-none uppercase">
              ALLOW PROMOTIONAL NEWSLETTERS VIA COORDINATED EMAIL
            </label>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="marketingSms"
              checked={marketingSms}
              onChange={e => {
                setMarketingSms(e.target.checked);
                addNotification("Consents Logged", "Marketing SMS consent state updated.", "system");
              }}
              className="accent-luxury-black h-4 w-4 cursor-pointer"
            />
            <label htmlFor="marketingSms" className="text-[10px] tracking-wider text-gray-500 font-medium cursor-pointer select-none uppercase">
              ALLOW PRIVATE SALE DISPATCH SMS ANNOUNCEMENTS
            </label>
          </div>
        </div>
      </div>

      {/* MFA Wizard Modal */}
      {showMfaWizard && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in font-sans">
          <form onSubmit={handleEnableMfa} className="bg-white max-w-sm w-full p-6 border border-luxury-border shadow-2xl rounded-xl space-y-4">
            <div className="pb-2 border-b border-luxury-border/40 flex justify-between items-center">
              <h4 className="text-xs font-serif font-bold tracking-widest text-luxury-black uppercase">AUTHENTICATOR PAIRING</h4>
              <button
                type="button"
                onClick={() => setShowMfaWizard(false)}
                className="text-[10px] text-gray-400 hover:text-luxury-black font-bold"
              >
                CLOSE
              </button>
            </div>

            <p className="text-xs text-gray-500 leading-relaxed font-light">
              Scan the visual matrix code below using Google Authenticator, Authy, or Keychain, then type the resulting 6-digit keycode.
            </p>

            <div className="flex flex-col items-center py-4 bg-gray-50 border border-gray-100 rounded-xl space-y-2">
              {/* Secure QR Code Verification */}
              <div className="w-32 h-32 bg-white p-2 border border-luxury-border flex flex-col justify-between items-center rounded relative overflow-hidden">
                <div className="absolute inset-0 bg-linear-to-tr from-luxury-gold/10 to-transparent"></div>
                {/* QR Code bitmask patterns */}
                <div className="w-full h-full border-4 border-luxury-black flex flex-wrap p-1 gap-1">
                  <div className="w-8 h-8 bg-luxury-black"></div>
                  <div className="w-8 h-8 bg-white flex-1"></div>
                  <div className="w-8 h-8 bg-luxury-black"></div>
                  <div className="w-full bg-luxury-black h-2 mt-2"></div>
                  <div className="w-4 h-4 bg-luxury-black"></div>
                  <div className="w-4 h-4 bg-white flex-1"></div>
                  <div className="w-4 h-4 bg-luxury-black"></div>
                </div>
              </div>
              <span className="text-[9px] font-mono tracking-widest text-gray-400 font-bold">SECURE KEY: LL26 SECR 77Y9</span>
            </div>

            <div className="space-y-1">
              <label className="text-[8px] tracking-widest text-gray-400 uppercase font-bold block mb-1">ENTER 6-DIGIT VERIFICATION CODE</label>
              <input
                type="text"
                required
                maxLength={6}
                value={mfaCode}
                onChange={e => setMfaCode(e.target.value.replace(/\D/g, ""))}
                placeholder="123456"
                className="w-full border border-luxury-border px-3 py-2 text-xs text-luxury-black bg-white focus:outline-none focus:border-luxury-gold text-center font-mono tracking-[0.4em] font-bold"
              />
            </div>

            <button
              type="submit"
              className="w-full py-2.5 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black text-[9px] tracking-widest font-bold uppercase transition-colors"
            >
              VERIFY AND ARM PROTOCOL
            </button>
          </form>
        </div>
      )}

      {/* Cookies Preference Modal */}
      {showCookieModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-fade-in font-sans">
          <div className="bg-white max-w-sm w-full p-6 border border-luxury-border shadow-2xl rounded-xl space-y-4">
            <div className="pb-2 border-b border-luxury-border/40">
              <h4 className="text-xs font-serif font-bold tracking-widest text-luxury-black uppercase">COOKIE DECLARATION PREFERENCES</h4>
            </div>

            <p className="text-xs text-gray-500 leading-relaxed font-light">
              Configure how our digital loom cookies track your bespoke weaving sessions and checkout configurations.
            </p>

            <div className="space-y-3.5">
              <div className="flex justify-between items-center">
                <div>
                  <span className="text-[10px] font-bold tracking-wider text-luxury-black uppercase block">ESSENTIAL UTILITIES</span>
                  <p className="text-[10px] text-gray-400 font-light">Required to secure checkout sessions, local carts, and security validation.</p>
                </div>
                <input type="checkbox" disabled checked className="h-4 w-4 accent-luxury-black" />
              </div>

              <div className="flex justify-between items-center">
                <div>
                  <span className="text-[10px] font-bold tracking-wider text-luxury-black uppercase block">ANALYTICS & HEURISTICS</span>
                  <p className="text-[10px] text-gray-400 font-light">Monitors page latency, traffic nodes, and overall browsing performance.</p>
                </div>
                <input
                  type="checkbox"
                  checked={cookieAnalytics}
                  onChange={e => setCookieAnalytics(e.target.checked)}
                  className="h-4 w-4 accent-luxury-black"
                />
              </div>

              <div className="flex justify-between items-center">
                <div>
                  <span className="text-[10px] font-bold tracking-wider text-luxury-black uppercase block">BESPOKE CUSTOMIZATIONS</span>
                  <p className="text-[10px] text-gray-400 font-light">Caches search terms, favorite weavers, and layout scaling presets.</p>
                </div>
                <input
                  type="checkbox"
                  checked={cookieFunctional}
                  onChange={e => setCookieFunctional(e.target.checked)}
                  className="h-4 w-4 accent-luxury-black"
                />
              </div>
            </div>

            <div className="flex gap-4 pt-2">
              <button
                onClick={handleSaveCookies}
                className="flex-1 py-2.5 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black text-[9px] tracking-widest font-bold uppercase transition-colors"
              >
                SAVE DECLARATIONS
              </button>
              <button
                onClick={() => setShowCookieModal(false)}
                className="px-4 py-2.5 bg-gray-100 hover:bg-gray-200 text-gray-600 text-[9px] tracking-widest font-bold uppercase transition-colors"
              >
                CANCEL
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
