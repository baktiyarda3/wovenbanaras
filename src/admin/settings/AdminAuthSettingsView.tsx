/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useApp } from "../../core/providers/AppContext";
import { 
  Shield, 
  Mail, 
  Phone, 
  Lock, 
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  Eye,
  EyeOff,
  Server,
  Play,
  History,
  Info,
  Settings,
  Database
} from "lucide-react";
import { apiFetch, cmsAPI } from "../../core/services/apiClient";
import { OtpService, encryptSecret, decryptSecret } from "../../core/services/otpService";

export const AdminAuthSettingsView: React.FC = () => {
  const { authSettings, updateAuthSettings } = useApp();
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<"general" | "providers" | "email_otp" | "tester" | "logs" | "security">("general");

  // OTP Providers configuration states
  const [selectedProvider, setSelectedProvider] = useState<"msg91" | "fast2sms" | "twilio" | "custom">("msg91");
  
  // Settings values for provider cards
  const [msg91Config, setMsg91Config] = useState({ enabled: false, authKey: "", templateId: "", senderId: "", route: "", country: "91" });
  const [fast2smsConfig, setFast2smsConfig] = useState({ enabled: false, apiKey: "", senderId: "", route: "otp", language: "english" });
  const [twilioConfig, setTwilioConfig] = useState({ enabled: false, accountSid: "", authToken: "", messagingServiceSid: "", phoneNumber: "" });
  const [customConfig, setCustomConfig] = useState({ enabled: false, baseUrl: "", headers: "{}", jsonBody: "{}", successField: "", failureField: "" });

  // Email OTP States
  const [emailOtpConfig, setEmailOtpConfig] = useState({
    enabled: true,
    expiryTime: 5,
    otpLength: 6,
    resendTimer: 60,
    maxAttempts: 5,
    developerMode: true,
    provider: "smtp",
    senderName: "Woven Banaras",
    senderAddress: "noreply@wovenbanaras.com",
    emailSubject: "Your Woven Banaras Verification Code",
    emailTemplate: `
<div style="font-family: serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #eaeaea; border-radius: 12px; background-color: #ffffff;">
  <div style="text-align: center; margin-bottom: 24px;">
    <h2 style="color: #9A7B56; letter-spacing: 0.2em; font-size: 14px; margin: 0; text-transform: uppercase;">Woven Banaras</h2>
    <h1 style="font-family: serif; font-size: 24px; color: #111111; margin: 8px 0 0 0; font-weight: 500; letter-spacing: 0.1em;">SECURE VERIFICATION CODE</h1>
  </div>
  <p style="font-size: 14px; color: #555555; line-height: 1.6; text-align: center;">
    Please use the secure one-time verification code below to authorize your sign-in session. This code is valid for 5 minutes.
  </p>
  <div style="text-align: center; margin: 32px 0;">
    <span style="font-family: monospace; font-size: 32px; font-weight: bold; letter-spacing: 0.25em; background-color: #fcfbf9; border: 1px dashed #9A7B56; padding: 12px 24px; border-radius: 8px; color: #111111;">
      {otp}
    </span>
  </div>
  <p style="font-size: 11px; color: #999999; text-align: center; margin-top: 32px; border-top: 1px solid #f5f5f5; padding-top: 16px;">
    If you did not make this request, please disregard this email or contact support. Never share this code with anyone.
  </p>
</div>
    `.trim(),
    smtpHost: "",
    smtpPort: "587",
    smtpSecure: false,
    smtpUser: "",
    smtpPass: "",
    resendApiKey: "",
    sendgridApiKey: "",
    mailgunDomain: "",
    mailgunApiKey: "",
    sesAccessKey: "",
    sesSecretKey: "",
    sesRegion: "us-east-1"
  });

  const [emailLogs, setEmailLogs] = useState<any[]>([]);
  const [loadingEmailLogs, setLoadingEmailLogs] = useState(false);
  const [testEmailAddress, setTestEmailAddress] = useState("");
  const [sendingTestEmail, setSendingTestEmail] = useState(false);
  const [testEmailResult, setTestEmailResult] = useState<{ success: boolean; message: string } | null>(null);

  // Key Visibility States
  const [showKeys, setShowKeys] = useState<Record<string, boolean>>({});

  // Tester Form States
  const [testPhone, setTestPhone] = useState("");
  const [testingOtp, setTestingOtp] = useState(false);
  const [testResult, setTestResult] = useState<{
    success: boolean;
    providerUsed: string;
    timestamp: string;
    response: string;
    error?: string;
  } | null>(null);

  // Live OTP Logs State
  const [otpLogs, setOtpLogs] = useState<any[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(true);

  // Security & Bot settings local form states
  const [otpLength, setOtpLength] = useState<4 | 6>(6);
  const [otpExpiry, setOtpExpiry] = useState<number>(5);
  const [resendTimer, setResendTimer] = useState<number>(60);
  const [maxAttempts, setMaxAttempts] = useState<number>(3);

  const [enableRecaptcha, setEnableRecaptcha] = useState(false);
  const [recaptchaSiteKey, setRecaptchaSiteKey] = useState("");
  const [recaptchaSecretKey, setRecaptchaSecretKey] = useState("");
  const [enableTurnstile, setEnableTurnstile] = useState(false);
  const [turnstileSiteKey, setTurnstileSiteKey] = useState("");
  const [turnstileSecretKey, setTurnstileSecretKey] = useState("");

  const [blockedEmails, setBlockedEmails] = useState("");
  const [blockedPhones, setBlockedPhones] = useState("");
  const [blockedIps, setBlockedIps] = useState("");

  // Load configuration from MySQL backend
  useEffect(() => {
    cmsAPI.getAdminConfig("auth_settings").then((data) => {
      if (data && typeof data === "object") {
        if (data.otpProvider && ["msg91", "fast2sms", "twilio", "custom"].includes(data.otpProvider)) {
          setSelectedProvider(data.otpProvider);
        }
        if (data.msg91) setMsg91Config(data.msg91);
        if (data.fast2sms) setFast2smsConfig(data.fast2sms);
        if (data.twilio) setTwilioConfig(data.twilio);
        if (data.custom) setCustomConfig(data.custom);

        // Sync security settings
        if (data.otpLength) setOtpLength(data.otpLength);
        if (data.otpExpiry) setOtpExpiry(data.otpExpiry);
        if (data.resendTimer) setResendTimer(data.resendTimer);
        if (data.maxAttempts) setMaxAttempts(data.maxAttempts);
        
        setEnableRecaptcha(!!data.enableRecaptcha);
        setRecaptchaSiteKey(data.recaptchaSiteKey || "");
        setRecaptchaSecretKey(data.recaptchaSecretKey ? decryptSecret(data.recaptchaSecretKey) : "");
        setEnableTurnstile(!!data.enableTurnstile);
        setTurnstileSiteKey(data.turnstileSiteKey || "");
        setTurnstileSecretKey(data.turnstileSecretKey ? decryptSecret(data.turnstileSecretKey) : "");

        setBlockedEmails(Array.isArray(data.blockedEmails) ? data.blockedEmails.join("\n") : "");
        setBlockedPhones(Array.isArray(data.blockedPhones) ? data.blockedPhones.join("\n") : "");
        setBlockedIps(Array.isArray(data.blockedIps) ? data.blockedIps.join("\n") : "");
      }
    }).catch(err => console.error("Error loading auth settings:", err));

    // Load email OTP config
    apiFetch("/api/otp/settings")
      .then(data => {
        if (data && typeof data === "object") {
          setEmailOtpConfig(prev => ({ ...prev, ...data }));
        }
      })
      .catch(err => console.error("Error fetching email settings:", err));
  }, []);

  const handleSaveSecuritySettings = async () => {
    setSaving("security_settings");
    setError(null);
    try {
      const emailList = blockedEmails.split("\n").map(s => s.trim().toLowerCase()).filter(Boolean);
      const phoneList = blockedPhones.split("\n").map(s => s.trim().replace(/[^0-9+]/g, "")).filter(Boolean);
      const ipList = blockedIps.split("\n").map(s => s.trim()).filter(Boolean);

      await updateAuthSettings({
        otpLength,
        otpExpiry,
        resendTimer,
        maxAttempts,
        enableRecaptcha,
        recaptchaSiteKey,
        recaptchaSecretKey: recaptchaSecretKey ? encryptSecret(recaptchaSecretKey) : "",
        enableTurnstile,
        turnstileSiteKey,
        turnstileSecretKey: turnstileSecretKey ? encryptSecret(turnstileSecretKey) : "",
        blockedEmails: emailList,
        blockedPhones: phoneList,
        blockedIps: ipList
      });
      alert("Security and Bot Protection settings saved successfully.");
    } catch (err: any) {
      setError(err.message || "Failed to update security settings.");
    } finally {
      setSaving(null);
    }
  };

  // Fetch Email Logs Handler
  const fetchEmailLogs = async () => {
    setLoadingEmailLogs(true);
    try {
      const data = await apiFetch("/api/otp/logs");
      setEmailLogs(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error fetching email logs:", err);
    } finally {
      setLoadingEmailLogs(false);
    }
  };

  useEffect(() => {
    if (activeSubTab === "email_otp") {
      fetchEmailLogs();
    }
  }, [activeSubTab]);

  // Save Email settings handler
  const handleSaveEmailSettings = async () => {
    setSaving("email_otp");
    setError(null);
    try {
      await apiFetch("/api/otp/settings", {
        method: "POST",
        body: JSON.stringify(emailOtpConfig)
      });
      alert("Email OTP Settings successfully saved.");
    } catch (err: any) {
      setError(err.message || "Failed to save Email OTP settings.");
    } finally {
      setSaving(null);
    }
  };

  // Send Test Email handler
  const handleSendTestEmail = async () => {
    if (!testEmailAddress || !testEmailAddress.includes("@")) {
      alert("Please enter a valid target email address.");
      return;
    }
    setSendingTestEmail(true);
    setTestEmailResult(null);
    try {
      const data = await apiFetch("/api/otp/test-email", {
        method: "POST",
        body: JSON.stringify({
          config: emailOtpConfig,
          targetEmail: testEmailAddress
        })
      });
      setTestEmailResult({ success: true, message: data.message });
      fetchEmailLogs();
    } catch (err: any) {
      setTestEmailResult({ success: false, message: err.message || "Failed to deliver test email." });
    } finally {
      setSendingTestEmail(false);
    }
  };

  // Fetch OTP logs
  useEffect(() => {
    setLoadingLogs(true);
    apiFetch("/api/otp/logs")
      .then((logsList) => {
        const mapped = Array.isArray(logsList)
          ? logsList.map((l: any) => ({
              ...l,
              phone: l.phone || l.recipient || l.email || "N/A",
            }))
          : [];
        setOtpLogs(mapped);
      })
      .catch((err) => {
        console.error("Error fetching OTP logs:", err);
      })
      .finally(() => {
        setLoadingLogs(false);
      });
  }, []);

  const handleToggle = async (key: keyof typeof authSettings) => {
    setSaving(key);
    setError(null);
    try {
      const updatedValue = !authSettings[key];
      
      // Enforce that at least one main login method is enabled
      const primaryLoginKeys = ["googleLogin", "emailOtp", "mobileOtp", "emailPassword"];
      if (primaryLoginKeys.includes(key as string)) {
        const otherMethodsEnabled = primaryLoginKeys
          .filter(k => k !== key as string)
          .some(k => authSettings[k as any] === true);
        
        if (!otherMethodsEnabled && !updatedValue) {
          setError("At least one primary authentication method must remain enabled.");
          setSaving(null);
          return;
        }
      }

      await updateAuthSettings({ [key]: updatedValue });
    } catch (err: any) {
      setError(err.message || "Failed to update authentication settings.");
    } finally {
      setSaving(null);
    }
  };

  const handleSaveProviderSettings = async (provider: string) => {
    setSaving(provider);
    setError(null);
    try {
      let payloadToSave: any = {};
      if (provider === "msg91") {
        payloadToSave = {
          msg91: {
            ...msg91Config,
            authKey: encryptSecret(decryptSecret(msg91Config.authKey)) // verify double encryption safety
          }
        };
      } else if (provider === "fast2sms") {
        payloadToSave = {
          fast2sms: {
            ...fast2smsConfig,
            apiKey: encryptSecret(decryptSecret(fast2smsConfig.apiKey))
          }
        };
      } else if (provider === "twilio") {
        payloadToSave = {
          twilio: {
            ...twilioConfig,
            accountSid: encryptSecret(decryptSecret(twilioConfig.accountSid)),
            authToken: encryptSecret(decryptSecret(twilioConfig.authToken))
          }
        };
      } else if (provider === "custom") {
        payloadToSave = { custom: customConfig };
      }

      await cmsAPI.saveConfig("auth_settings", payloadToSave, true);
      alert(`${provider.toUpperCase()} configurations stored securely.`);
    } catch (err: any) {
      setError(err.message || "Failed to save provider settings.");
    } finally {
      setSaving(null);
    }
  };

  const handleActiveProviderChange = async (provider: "msg91" | "fast2sms" | "twilio" | "custom") => {
    setSaving("activeProvider");
    setError(null);
    try {
      setSelectedProvider(provider);
      await cmsAPI.saveConfig("auth_settings", { otpProvider: provider }, true);
    } catch (err: any) {
      setError(err.message || "Failed to change active provider.");
    } finally {
      setSaving(null);
    }
  };

  // Run Test OTP send
  const handleSendTestOtp = async () => {
    if (!testPhone) {
      alert("Please enter a valid phone number with country code.");
      return;
    }
    setTestingOtp(true);
    setTestResult(null);
    try {
      const start = Date.now();
      const res = await OtpService.sendOtp(testPhone);
      const latency = Date.now() - start;
      setTestResult({
        success: res.success,
        providerUsed: res.provider,
        timestamp: new Date().toLocaleTimeString(),
        response: res.response || "No response details payload returned."
      });
    } catch (err: any) {
      setTestResult({
        success: false,
        providerUsed: selectedProvider,
        timestamp: new Date().toLocaleTimeString(),
        response: "N/A",
        error: err.message || "Network Error or Connection Handshake Timeout"
      });
    } finally {
      setTestingOtp(false);
    }
  };

  const toggleKeyVisibility = (field: string) => {
    setShowKeys(prev => ({ ...prev, [field]: !prev[field] }));
  };

  const renderKeyInput = (
    label: string, 
    value: string, 
    onChange: (val: string) => void, 
    visibleKey: string,
    placeholder = "Enter API Key / Credential"
  ) => {
    const isVisible = !!showKeys[visibleKey];
    const isEncrypted = value.startsWith("enc:");
    const displayValue = isEncrypted ? (isVisible ? decryptSecret(value) : "••••••••••••••••") : value;

    return (
      <div className="flex flex-col gap-1.5 flex-1">
        <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">
          {label}
        </label>
        <div className="relative flex items-center">
          <input
            type={isVisible ? "text" : "password"}
            value={displayValue}
            placeholder={placeholder}
            onChange={(e) => onChange(e.target.value)}
            className="w-full bg-gray-50/50 border border-gray-100 rounded px-3.5 py-2.5 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono text-luxury-black pr-10"
          />
          <button
            type="button"
            onClick={() => toggleKeyVisibility(visibleKey)}
            className="absolute right-3 text-gray-400 hover:text-luxury-black"
          >
            {isVisible ? <EyeOff size={15} /> : <Eye size={15} />}
          </button>
        </div>
      </div>
    );
  };

  // Dynamic Connection Status & Last Error Log calculations for Email Service sub-tab
  const lastEmailLog = emailLogs && emailLogs.length > 0 ? emailLogs[0] : null;
  const lastEmailErrorLog = emailLogs && emailLogs.find((log: any) => log.status === "failed")?.error || "No active transmission error logged.";
  const connectionStatus = !emailOtpConfig.enabled 
    ? "Disabled" 
    : lastEmailLog 
      ? (lastEmailLog.status === "success" ? "Connected (Online)" : "Connection Failure") 
      : "Awaiting Transmission (Idle)";

  return (
    <div className="max-w-7xl mx-auto py-8 px-4 sm:px-6 lg:px-8 font-sans">
      {/* Page Title Header */}
      <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3 mb-2">
            <Shield className="text-luxury-gold" size={26} />
            <h1 className="text-xl sm:text-2xl font-serif text-luxury-black tracking-tight font-bold">
              Authentication & OTP Orchestrator
            </h1>
          </div>
          <p className="text-xs sm:text-sm text-gray-500 max-w-2xl leading-relaxed">
            Configure social sign-in, login policies, and route passwordless verification messages through multi-gateway backup chains.
          </p>
        </div>

        {/* Dynamic sub-tabs navigation */}
        <div className="flex flex-wrap md:flex-nowrap border border-gray-100 rounded-lg p-1 bg-white shadow-sm overflow-hidden text-xs font-mono font-bold gap-1">
          <button
            onClick={() => setActiveSubTab("general")}
            className={`px-4 py-2 rounded-md uppercase transition-all ${
              activeSubTab === "general" ? "bg-luxury-black text-white" : "text-gray-500 hover:text-luxury-black"
            }`}
          >
            <Settings className="inline-block mr-1.5" size={13} />
            General
          </button>
          <button
            onClick={() => setActiveSubTab("providers")}
            className={`px-4 py-2 rounded-md uppercase transition-all ${
              activeSubTab === "providers" ? "bg-luxury-black text-white" : "text-gray-500 hover:text-luxury-black"
            }`}
          >
            <Server className="inline-block mr-1.5" size={13} />
            Gateways
          </button>
          <button
            onClick={() => setActiveSubTab("email_otp")}
            className={`px-4 py-2 rounded-md uppercase transition-all ${
              activeSubTab === "email_otp" ? "bg-luxury-black text-white" : "text-gray-500 hover:text-luxury-black"
            }`}
          >
            <Mail className="inline-block mr-1.5" size={13} />
            Email Service
          </button>
          <button
            onClick={() => setActiveSubTab("tester")}
            className={`px-4 py-2 rounded-md uppercase transition-all ${
              activeSubTab === "tester" ? "bg-luxury-black text-white" : "text-gray-500 hover:text-luxury-black"
            }`}
          >
            <Play className="inline-block mr-1.5" size={13} />
            Testing
          </button>
          <button
            onClick={() => setActiveSubTab("security")}
            className={`px-4 py-2 rounded-md uppercase transition-all ${
              activeSubTab === "security" ? "bg-luxury-black text-white" : "text-gray-500 hover:text-luxury-black"
            }`}
          >
            <Shield className="inline-block mr-1.5" size={13} />
            Security
          </button>
          <button
            onClick={() => setActiveSubTab("logs")}
            className={`px-4 py-2 rounded-md uppercase transition-all ${
              activeSubTab === "logs" ? "bg-luxury-black text-white" : "text-gray-500 hover:text-luxury-black"
            }`}
          >
            <History className="inline-block mr-1.5" size={13} />
            Logs
          </button>
        </div>
      </div>

      {error && (
        <div className="mb-6 flex items-start gap-3 p-4 bg-red-50/80 border border-red-100 rounded-lg text-red-700 text-xs sm:text-sm">
          <AlertCircle className="flex-shrink-0 mt-0.5" size={16} />
          <div className="flex-1 font-medium">{error}</div>
        </div>
      )}

      {/* SUB-TAB 1: GENERAL SYSTEM LOGINS */}
      {activeSubTab === "general" && (
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-gray-50 flex items-center justify-between">
            <h3 className="font-serif font-bold text-sm tracking-widest text-luxury-black uppercase">
              Primary System Access Portals
            </h3>
            <span className="text-[10px] font-mono text-gray-400">STATUS: RE-SHAPED</span>
          </div>

          <div className="divide-y divide-gray-50">
            {[
              {
                key: "googleLogin" as const,
                title: "Google Sign-In (OAuth)",
                description: "Allow clients to securely access profiles with single-click Google federation.",
                badge: "Federated"
              },
              {
                key: "emailOtp" as const,
                title: "Email OTP Sign-In",
                description: "Passwordless 6-digit numeric codes generated and delivered to user mailbox.",
                badge: "Passwordless"
              },
              {
                key: "mobileOtp" as const,
                title: "Mobile OTP Sign-In",
                description: "SMS OTP routing engine. Sends codes dynamically via the selected gateways queue.",
                badge: "Passwordless"
              },
              {
                key: "emailPassword" as const,
                title: "Email + Password Credentials",
                description: "Traditional credentials check against database. Uses PBKDF2 or SHA256 hashed credentials.",
                badge: "Traditional"
              },
              {
                key: "guestCheckout" as const,
                title: "Guest Checkout Access",
                description: "Permit anonymous clients to check out their saree orders without creating an explicit profile.",
                badge: "Policy"
              },
              {
                key: "forceEmailVerification" as const,
                title: "Require Email Verification",
                description: "Demand that customer email mailboxes are successfully validated before checkout is permitted.",
                badge: "Verification"
              },
              {
                key: "forceMobileVerification" as const,
                title: "Require Mobile Verification",
                description: "Enforce that customers must have a verified mobile number on file before checkout is cleared.",
                badge: "Verification"
              },
              {
                key: "allowMultipleLoginMethods" as const,
                title: "Allow Multiple Login Methods",
                description: "Allow a single user profile to link and login via multiple provider options.",
                badge: "UX Policy"
              }
            ].map((option) => {
              const isEnabled = authSettings[option.key];
              const isSaving = saving === option.key;

              return (
                <div 
                  key={option.key} 
                  className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-gray-50/20 transition-colors"
                >
                  <div className="flex items-start gap-4">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="text-sm font-semibold text-luxury-black">
                          {option.title}
                        </h3>
                        <span className="inline-flex items-center px-2 py-0.5 rounded text-[10px] font-medium bg-gray-100 text-gray-600 font-mono">
                          {option.badge}
                        </span>
                      </div>
                      <p className="text-xs text-gray-500 leading-relaxed max-w-xl">
                        {option.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center self-end sm:self-center gap-3">
                    {isSaving && (
                      <RefreshCw className="animate-spin text-luxury-gold" size={14} />
                    )}
                    
                    <button
                      type="button"
                      disabled={isSaving}
                      onClick={() => handleToggle(option.key)}
                      className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        isEnabled ? "bg-luxury-gold" : "bg-gray-200"
                      } ${isSaving ? "opacity-50 cursor-not-allowed" : ""}`}
                    >
                      <span className="sr-only">Toggle {option.title}</span>
                      <span
                        aria-hidden="true"
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
                          isEnabled ? "translate-x-5" : "translate-x-0"
                        }`}
                      />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SUB-TAB 2: OTP PROVIDERS MANAGEMENT */}
      {activeSubTab === "providers" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* Left panel: Active Selection & Navigation */}
          <div className="lg:col-span-4 bg-white border border-gray-100 rounded-xl p-5 shadow-sm space-y-5">
            <div>
              <h3 className="font-serif font-bold text-xs tracking-widest text-luxury-black uppercase mb-3 flex items-center gap-2">
                <Database size={14} className="text-luxury-gold" />
                Active SMS Routing
              </h3>
              <p className="text-[11px] text-gray-400 uppercase leading-relaxed mb-4">
                Define the primary gateway. All login requests will target this provider first, automatically falling back downwards in case of system dropouts.
              </p>

              <div className="relative">
                <select
                  value={selectedProvider}
                  onChange={(e) => handleActiveProviderChange(e.target.value as any)}
                  className="w-full bg-gray-50 border border-gray-100 rounded px-3 py-2.5 text-xs text-luxury-black focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono"
                >
                  <option value="msg91">MSG91 SMS Gateway</option>
                  <option value="fast2sms">Fast2SMS Gateway</option>
                  <option value="twilio">Twilio Cloud API</option>
                  <option value="custom">Custom REST Endpoints</option>
                </select>
                {saving === "activeProvider" && (
                  <RefreshCw className="animate-spin text-luxury-gold absolute right-10 top-3" size={14} />
                )}
              </div>
            </div>

            <div className="border-t border-gray-100 pt-4 space-y-2">
              <h4 className="text-[10px] font-mono font-bold uppercase text-gray-400">
                Fallback Priority Chain
              </h4>
              <div className="space-y-1 text-xs font-mono">
                {[
                  { name: "MSG91 SMS Gateway", id: "msg91" },
                  { name: "Fast2SMS Gateway", id: "fast2sms" },
                  { name: "Twilio Cloud API", id: "twilio" },
                  { name: "Custom API Endpoint", id: "custom" }
                ].map((item, idx) => {
                  const isPrimary = selectedProvider === item.id;
                  return (
                    <div 
                      key={item.id} 
                      className={`p-2.5 rounded flex items-center justify-between border ${
                        isPrimary 
                          ? "bg-luxury-cream/10 border-luxury-gold text-luxury-gold font-bold" 
                          : "bg-gray-50/50 border-gray-100 text-gray-500"
                      }`}
                    >
                      <span>{idx + 1}. {item.name}</span>
                      {isPrimary ? (
                        <span className="text-[9px] font-sans px-1.5 py-0.5 bg-luxury-gold/20 text-luxury-gold rounded uppercase">
                          Primary
                        </span>
                      ) : (
                        <span className="text-[9px] text-gray-400">Backup</span>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right panel: Separate Configuration Cards */}
          <div className="lg:col-span-8 space-y-6">

            {/* 2. MSG91 CARD */}
            <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
              <div className="p-5 border-b border-gray-50 flex items-center justify-between bg-gray-50/50">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold bg-[#3F51B5]/20 text-[#3F51B5] px-2 py-1 rounded font-mono">
                    MSG91
                  </span>
                  <h4 className="font-serif text-xs font-bold tracking-widest text-luxury-black uppercase">
                    MSG91 SMS Gateway Config
                  </h4>
                </div>
                <input
                  type="checkbox"
                  checked={msg91Config.enabled}
                  onChange={(e) => setMsg91Config(prev => ({ ...prev, enabled: e.target.checked }))}
                  className="w-4 h-4 text-luxury-gold border-gray-300 rounded focus:ring-luxury-gold"
                />
              </div>

              <div className="p-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {renderKeyInput("Auth Key", msg91Config.authKey, (val) => setMsg91Config(prev => ({ ...prev, authKey: val })), "msg91_auth_key")}

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">
                      Template ID
                    </label>
                    <input
                      type="text"
                      value={msg91Config.templateId}
                      onChange={(e) => setMsg91Config(prev => ({ ...prev, templateId: e.target.value }))}
                      placeholder="e.g. 6140df03d6fc2c62c2626e25"
                      className="w-full bg-gray-50/50 border border-gray-100 rounded px-3.5 py-2.5 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">
                      Sender ID
                    </label>
                    <input
                      type="text"
                      value={msg91Config.senderId}
                      onChange={(e) => setMsg91Config(prev => ({ ...prev, senderId: e.target.value }))}
                      placeholder="e.g. WVENBN"
                      className="w-full bg-gray-50/50 border border-gray-100 rounded px-3.5 py-2.5 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">
                        Route
                      </label>
                      <input
                        type="text"
                        value={msg91Config.route}
                        onChange={(e) => setMsg91Config(prev => ({ ...prev, route: e.target.value }))}
                        placeholder="e.g. 4 (Transactional)"
                        className="w-full bg-gray-50/50 border border-gray-100 rounded px-3.5 py-2.5 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">
                        Country
                      </label>
                      <input
                        type="text"
                        value={msg91Config.country}
                        onChange={(e) => setMsg91Config(prev => ({ ...prev, country: e.target.value }))}
                        placeholder="e.g. 91"
                        className="w-full bg-gray-50/50 border border-gray-100 rounded px-3.5 py-2.5 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono"
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-2 flex justify-end gap-3">
                  <button
                    onClick={() => { setActiveSubTab("tester"); setTestPhone(""); }}
                    className="border border-gray-200 text-gray-600 px-4 py-2 text-xs font-mono font-bold uppercase rounded hover:border-luxury-black transition-all"
                  >
                    Test Routing
                  </button>
                  <button
                    onClick={() => handleSaveProviderSettings("msg91")}
                    disabled={saving === "msg91"}
                    className="bg-luxury-black text-white px-4 py-2 text-xs font-mono font-bold uppercase rounded hover:bg-luxury-gold hover:text-luxury-black transition-all shadow"
                  >
                    {saving === "msg91" ? "Saving..." : "Save Config"}
                  </button>
                </div>
              </div>
            </div>

            {/* 3. FAST2SMS CARD */}
            <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
              <div className="p-5 border-b border-gray-50 flex items-center justify-between bg-gray-50/50">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold bg-[#E91E63]/20 text-[#E91E63] px-2 py-1 rounded font-mono">
                    FAST2SMS
                  </span>
                  <h4 className="font-serif text-xs font-bold tracking-widest text-luxury-black uppercase">
                    Fast2SMS Integration Config
                  </h4>
                </div>
                <input
                  type="checkbox"
                  checked={fast2smsConfig.enabled}
                  onChange={(e) => setFast2smsConfig(prev => ({ ...prev, enabled: e.target.checked }))}
                  className="w-4 h-4 text-luxury-gold border-gray-300 rounded focus:ring-luxury-gold"
                />
              </div>

              <div className="p-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {renderKeyInput("API Key", fast2smsConfig.apiKey, (val) => setFast2smsConfig(prev => ({ ...prev, apiKey: val })), "fast2sms_api_key")}

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">
                      Sender ID
                    </label>
                    <input
                      type="text"
                      value={fast2smsConfig.senderId}
                      onChange={(e) => setFast2smsConfig(prev => ({ ...prev, senderId: e.target.value }))}
                      placeholder="e.g. FSTSMS (6-char only)"
                      className="w-full bg-gray-50/50 border border-gray-100 rounded px-3.5 py-2.5 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">
                      Route
                    </label>
                    <input
                      type="text"
                      value={fast2smsConfig.route}
                      onChange={(e) => setFast2smsConfig(prev => ({ ...prev, route: e.target.value }))}
                      placeholder="e.g. otp"
                      className="w-full bg-gray-50/50 border border-gray-100 rounded px-3.5 py-2.5 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">
                      Language
                    </label>
                    <input
                      type="text"
                      value={fast2smsConfig.language}
                      onChange={(e) => setFast2smsConfig(prev => ({ ...prev, language: e.target.value }))}
                      placeholder="english"
                      className="w-full bg-gray-50/50 border border-gray-100 rounded px-3.5 py-2.5 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono"
                    />
                  </div>
                </div>

                <div className="pt-2 flex justify-end gap-3">
                  <button
                    onClick={() => { setActiveSubTab("tester"); setTestPhone(""); }}
                    className="border border-gray-200 text-gray-600 px-4 py-2 text-xs font-mono font-bold uppercase rounded hover:border-luxury-black transition-all"
                  >
                    Test Routing
                  </button>
                  <button
                    onClick={() => handleSaveProviderSettings("fast2sms")}
                    disabled={saving === "fast2sms"}
                    className="bg-luxury-black text-white px-4 py-2 text-xs font-mono font-bold uppercase rounded hover:bg-luxury-gold hover:text-luxury-black transition-all shadow"
                  >
                    {saving === "fast2sms" ? "Saving..." : "Save Config"}
                  </button>
                </div>
              </div>
            </div>

            {/* 4. TWILIO CARD */}
            <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
              <div className="p-5 border-b border-gray-50 flex items-center justify-between bg-gray-50/50">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold bg-[#E1251B]/20 text-[#E1251B] px-2 py-1 rounded font-mono">
                    TWILIO
                  </span>
                  <h4 className="font-serif text-xs font-bold tracking-widest text-luxury-black uppercase">
                    Twilio Enterprise API Config
                  </h4>
                </div>
                <input
                  type="checkbox"
                  checked={twilioConfig.enabled}
                  onChange={(e) => setTwilioConfig(prev => ({ ...prev, enabled: e.target.checked }))}
                  className="w-4 h-4 text-luxury-gold border-gray-300 rounded focus:ring-luxury-gold"
                />
              </div>

              <div className="p-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {renderKeyInput("Account SID", twilioConfig.accountSid, (val) => setTwilioConfig(prev => ({ ...prev, accountSid: val })), "twilio_account_sid")}
                  {renderKeyInput("Auth Token", twilioConfig.authToken, (val) => setTwilioConfig(prev => ({ ...prev, authToken: val })), "twilio_auth_token")}

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">
                      Messaging Service SID
                    </label>
                    <input
                      type="text"
                      value={twilioConfig.messagingServiceSid}
                      onChange={(e) => setTwilioConfig(prev => ({ ...prev, messagingServiceSid: e.target.value }))}
                      placeholder="e.g. MGxxxxxxxx"
                      className="w-full bg-gray-50/50 border border-gray-100 rounded px-3.5 py-2.5 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">
                      Phone Number (Fallback Sender)
                    </label>
                    <input
                      type="text"
                      value={twilioConfig.phoneNumber}
                      onChange={(e) => setTwilioConfig(prev => ({ ...prev, phoneNumber: e.target.value }))}
                      placeholder="e.g. +14155552671"
                      className="w-full bg-gray-50/50 border border-gray-100 rounded px-3.5 py-2.5 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono"
                    />
                  </div>
                </div>

                <div className="pt-2 flex justify-end gap-3">
                  <button
                    onClick={() => { setActiveSubTab("tester"); setTestPhone(""); }}
                    className="border border-gray-200 text-gray-600 px-4 py-2 text-xs font-mono font-bold uppercase rounded hover:border-luxury-black transition-all"
                  >
                    Test Routing
                  </button>
                  <button
                    onClick={() => handleSaveProviderSettings("twilio")}
                    disabled={saving === "twilio"}
                    className="bg-luxury-black text-white px-4 py-2 text-xs font-mono font-bold uppercase rounded hover:bg-luxury-gold hover:text-luxury-black transition-all shadow"
                  >
                    {saving === "twilio" ? "Saving..." : "Save Config"}
                  </button>
                </div>
              </div>
            </div>

            {/* 5. CUSTOM REST API CARD */}
            <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
              <div className="p-5 border-b border-gray-50 flex items-center justify-between bg-gray-50/50">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-bold bg-[#9C27B0]/20 text-[#9C27B0] px-2 py-1 rounded font-mono">
                    CUSTOM
                  </span>
                  <h4 className="font-serif text-xs font-bold tracking-widest text-luxury-black uppercase">
                    Custom REST API Gateways
                  </h4>
                </div>
                <input
                  type="checkbox"
                  checked={customConfig.enabled}
                  onChange={(e) => setCustomConfig(prev => ({ ...prev, enabled: e.target.checked }))}
                  className="w-4 h-4 text-luxury-gold border-gray-300 rounded focus:ring-luxury-gold"
                />
              </div>

              <div className="p-5 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5 md:col-span-2">
                    <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">
                      Base URL
                    </label>
                    <input
                      type="text"
                      value={customConfig.baseUrl}
                      onChange={(e) => setCustomConfig(prev => ({ ...prev, baseUrl: e.target.value }))}
                      placeholder="https://api.sms-aggregator.com/send"
                      className="w-full bg-gray-50/50 border border-gray-100 rounded px-3.5 py-2.5 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">
                      Request Headers (JSON format)
                    </label>
                    <textarea
                      rows={4}
                      value={customConfig.headers}
                      onChange={(e) => setCustomConfig(prev => ({ ...prev, headers: e.target.value }))}
                      placeholder='{ "Authorization": "Bearer SEC_KEY_HERE" }'
                      className="w-full bg-gray-50/50 border border-gray-100 rounded px-3.5 py-2.5 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">
                      JSON Payload Body Template
                    </label>
                    <textarea
                      rows={4}
                      value={customConfig.jsonBody}
                      onChange={(e) => setCustomConfig(prev => ({ ...prev, jsonBody: e.target.value }))}
                      placeholder='{ "to": "{phone}", "message": "Code is {code}" }'
                      className="w-full bg-gray-50/50 border border-gray-100 rounded px-3.5 py-2.5 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">
                      Success Match Field in JSON Response
                    </label>
                    <input
                      type="text"
                      value={customConfig.successField}
                      onChange={(e) => setCustomConfig(prev => ({ ...prev, successField: e.target.value }))}
                      placeholder="e.g. status"
                      className="w-full bg-gray-50/50 border border-gray-100 rounded px-3.5 py-2.5 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono"
                    />
                  </div>

                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">
                      Failure Error Field in JSON Response
                    </label>
                    <input
                      type="text"
                      value={customConfig.failureField}
                      onChange={(e) => setCustomConfig(prev => ({ ...prev, failureField: e.target.value }))}
                      placeholder="e.g. error"
                      className="w-full bg-gray-50/50 border border-gray-100 rounded px-3.5 py-2.5 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono"
                    />
                  </div>
                </div>

                <div className="pt-2 flex justify-end gap-3">
                  <button
                    onClick={() => { setActiveSubTab("tester"); setTestPhone(""); }}
                    className="border border-gray-200 text-gray-600 px-4 py-2 text-xs font-mono font-bold uppercase rounded hover:border-luxury-black transition-all"
                  >
                    Test Routing
                  </button>
                  <button
                    onClick={() => handleSaveProviderSettings("custom")}
                    disabled={saving === "custom"}
                    className="bg-luxury-black text-white px-4 py-2 text-xs font-mono font-bold uppercase rounded hover:bg-luxury-gold hover:text-luxury-black transition-all shadow"
                  >
                    {saving === "custom" ? "Saving..." : "Save Config"}
                  </button>
                </div>
              </div>
            </div>

          </div>
        </div>
      )}

      {/* SUB-TAB: EMAIL OTP MANAGEMENT */}
      {activeSubTab === "email_otp" && (
        <div className="space-y-8 animate-fade-in">
          {/* Main settings card */}
          <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden p-6 space-y-6">
            <div className="border-b border-gray-100 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-serif font-bold text-sm tracking-widest text-luxury-black uppercase flex items-center gap-2">
                  <Mail size={16} className="text-luxury-gold" />
                  Email OTP Security Configuration
                </h3>
                <p className="text-xs text-gray-400 mt-1 uppercase font-mono">
                  Manage secure random OTP generation, expiry guidelines, SMTP nodes, and backup transactional APIs.
                </p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={handleSaveEmailSettings}
                  disabled={saving === "email_otp"}
                  className="bg-luxury-black text-white hover:bg-luxury-gold hover:text-luxury-black px-5 py-2.5 text-xs font-mono font-bold uppercase rounded transition-all shadow flex items-center gap-2"
                >
                  {saving === "email_otp" ? <RefreshCw className="animate-spin" size={13} /> : <Settings size={13} />}
                  Save All Settings
                </button>
              </div>
            </div>

            {/* Core Switches */}
            <div className="grid grid-cols-1 gap-6 bg-gray-50/50 p-5 border border-gray-100 rounded-lg">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h4 className="text-xs font-bold text-luxury-black uppercase tracking-wider">Enable Email OTP Auth</h4>
                  <p className="text-[11px] text-gray-500 mt-0.5">Activate or deactivate passwordless sign-ins and sign-ups via secure Email verification.</p>
                </div>
                <button
                  type="button"
                  onClick={() => setEmailOtpConfig(prev => ({ ...prev, enabled: !prev.enabled }))}
                  className={`relative inline-flex h-6 w-11 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                    emailOtpConfig.enabled ? "bg-luxury-gold" : "bg-gray-200"
                  }`}
                >
                  <span className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow transition duration-200 ease-in-out ${
                    emailOtpConfig.enabled ? "translate-x-5" : "translate-x-0"
                  }`} />
                </button>
              </div>
            </div>

            {/* OTP Parameters Grid */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">OTP Expiry (Minutes)</label>
                <input
                  type="number"
                  min="1"
                  max="60"
                  value={emailOtpConfig.expiryTime}
                  onChange={(e) => setEmailOtpConfig(prev => ({ ...prev, expiryTime: parseInt(e.target.value) || 5 }))}
                  className="bg-gray-50/50 border border-gray-100 rounded px-3 py-2 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">OTP Length (Digits)</label>
                <select
                  value={emailOtpConfig.otpLength}
                  onChange={(e) => setEmailOtpConfig(prev => ({ ...prev, otpLength: parseInt(e.target.value) || 6 }))}
                  className="bg-gray-50/50 border border-gray-100 rounded px-3 py-2 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono font-bold text-luxury-black"
                >
                  <option value={4}>4 Digits</option>
                  <option value={6}>6 Digits</option>
                  <option value={8}>8 Digits</option>
                </select>
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">Resend Timer (Seconds)</label>
                <input
                  type="number"
                  min="10"
                  max="300"
                  value={emailOtpConfig.resendTimer}
                  onChange={(e) => setEmailOtpConfig(prev => ({ ...prev, resendTimer: parseInt(e.target.value) || 60 }))}
                  className="bg-gray-50/50 border border-gray-100 rounded px-3 py-2 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono"
                />
              </div>

              <div className="flex flex-col gap-1.5">
                <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">Maximum Verification Attempts</label>
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={emailOtpConfig.maxAttempts}
                  onChange={(e) => setEmailOtpConfig(prev => ({ ...prev, maxAttempts: parseInt(e.target.value) || 5 }))}
                  className="bg-gray-50/50 border border-gray-100 rounded px-3 py-2 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono"
                />
              </div>
            </div>

            {/* Email Sender Details */}
            <div className="border-t border-gray-100 pt-6 space-y-4">
              <h4 className="text-xs font-serif font-bold tracking-wider text-luxury-black uppercase">Sender Address Configuration</h4>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">From Name</label>
                  <input
                    type="text"
                    value={emailOtpConfig.senderName}
                    onChange={(e) => setEmailOtpConfig(prev => ({ ...prev, senderName: e.target.value }))}
                    className="bg-gray-50/50 border border-gray-100 rounded px-3.5 py-2 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none text-luxury-black"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">From Email</label>
                  <input
                    type="email"
                    value={emailOtpConfig.senderAddress}
                    onChange={(e) => setEmailOtpConfig(prev => ({ ...prev, senderAddress: e.target.value }))}
                    className="bg-gray-50/50 border border-gray-100 rounded px-3.5 py-2 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono text-luxury-black"
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">Email Subject Line</label>
                  <input
                    type="text"
                    value={emailOtpConfig.emailSubject}
                    onChange={(e) => setEmailOtpConfig(prev => ({ ...prev, emailSubject: e.target.value }))}
                    className="bg-gray-50/50 border border-gray-100 rounded px-3.5 py-2 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none text-luxury-black"
                  />
                </div>
              </div>

              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">Email Template Editor (HTML / Plain Text)</label>
                  <span className="text-[9px] text-luxury-gold font-mono uppercase font-bold">Incorporate {"{otp}"} placeholder anywhere in the body</span>
                </div>
                <textarea
                  rows={8}
                  value={emailOtpConfig.emailTemplate}
                  onChange={(e) => setEmailOtpConfig(prev => ({ ...prev, emailTemplate: e.target.value }))}
                  className="w-full bg-gray-50/50 border border-gray-100 rounded p-3.5 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono text-luxury-black leading-relaxed"
                />
              </div>
            </div>

            {/* Provider Gateways Selection */}
            <div className="border-t border-gray-100 pt-6 space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-serif font-bold tracking-wider text-luxury-black uppercase">Primary Transactional Email Provider</h4>
                <select
                  value={emailOtpConfig.provider}
                  onChange={(e) => setEmailOtpConfig(prev => ({ ...prev, provider: e.target.value }))}
                  className="bg-gray-50 border border-gray-100 rounded px-3 py-1.5 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono font-bold text-luxury-black"
                >
                  <option value="resend">Resend</option>
                  <option value="sendgrid">SendGrid</option>
                  <option value="smtp">SMTP</option>
                </select>
              </div>

              {/* Dynamic Connection Status and Error Logs Display */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5 bg-gray-50/30 p-4 rounded-lg border border-gray-100">
                <div className="flex flex-col gap-1">
                  <span className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">Connection Status</span>
                  <div className="flex items-center gap-2 mt-1.5">
                    <span className={`h-2.5 w-2.5 rounded-full ${
                      !emailOtpConfig.enabled 
                        ? "bg-gray-300" 
                        : connectionStatus.includes("Connected") 
                          ? "bg-emerald-500 animate-pulse" 
                          : "bg-red-500 animate-pulse"
                    }`} />
                    <span className="text-xs font-bold font-mono uppercase text-luxury-black">
                      {connectionStatus}
                    </span>
                  </div>
                </div>

                <div className="flex flex-col gap-1">
                  <span className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">Last Error Log</span>
                  <span className="text-xs font-semibold text-red-500 mt-1.5 leading-relaxed truncate" title={lastEmailErrorLog}>
                    {lastEmailErrorLog}
                  </span>
                </div>
              </div>

              {/* SMTP Provider Configurations */}
              {emailOtpConfig.provider === "smtp" && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 bg-gray-50/50 p-5 rounded-lg border border-gray-100 animate-fade-in">
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">SMTP Host</label>
                    <input
                      type="text"
                      placeholder="e.g. smtp.gmail.com"
                      value={emailOtpConfig.smtpHost}
                      onChange={(e) => setEmailOtpConfig(prev => ({ ...prev, smtpHost: e.target.value }))}
                      className="bg-white border border-gray-100 rounded px-3 py-2 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono text-luxury-black"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">SMTP Port</label>
                    <input
                      type="text"
                      placeholder="e.g. 587"
                      value={emailOtpConfig.smtpPort}
                      onChange={(e) => setEmailOtpConfig(prev => ({ ...prev, smtpPort: e.target.value }))}
                      className="bg-white border border-gray-100 rounded px-3 py-2 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono text-luxury-black"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">Username</label>
                    <input
                      type="text"
                      placeholder="Username / Auth Account"
                      value={emailOtpConfig.smtpUser}
                      onChange={(e) => setEmailOtpConfig(prev => ({ ...prev, smtpUser: e.target.value }))}
                      className="bg-white border border-gray-100 rounded px-3 py-2 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono text-luxury-black"
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    {renderKeyInput(
                      "Password",
                      emailOtpConfig.smtpPass,
                      (val) => setEmailOtpConfig(prev => ({ ...prev, smtpPass: val })),
                      "smtpPass",
                      "SMTP Password"
                    )}
                  </div>
                </div>
              )}

              {/* Resend Provider Configuration */}
              {emailOtpConfig.provider === "resend" && (
                <div className="bg-gray-50/50 p-5 rounded-lg border border-gray-100 animate-fade-in space-y-4">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold bg-luxury-black text-white px-2 py-1 rounded font-mono">RESEND API</span>
                    <p className="text-xs text-gray-400">Route verified messages instantly using Resend's high-deliverability developer portal.</p>
                  </div>
                  {renderKeyInput(
                    "API Key",
                    emailOtpConfig.resendApiKey,
                    (val) => setEmailOtpConfig(prev => ({ ...prev, resendApiKey: val, apiKey: val })),
                    "resendApiKey",
                    "re_••••••••••••••••••••••••"
                  )}
                </div>
              )}

              {/* SendGrid Provider Configuration */}
              {emailOtpConfig.provider === "sendgrid" && (
                <div className="bg-gray-50/50 p-5 rounded-lg border border-gray-100 animate-fade-in space-y-4">
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-bold bg-[#1A82E2]/10 text-[#1A82E2] px-2 py-1 rounded font-mono">SENDGRID</span>
                    <p className="text-xs text-gray-400">Deploy high-performance OTP codes globally over Twilio SendGrid's email engine.</p>
                  </div>
                  {renderKeyInput(
                    "API Key",
                    emailOtpConfig.sendgridApiKey,
                    (val) => setEmailOtpConfig(prev => ({ ...prev, sendgridApiKey: val, apiKey: val })),
                    "sendgridApiKey",
                    "SG.••••••••••••••••"
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Test Console */}
          <div className="bg-white border border-gray-100 rounded-xl shadow-sm p-6 space-y-6">
            <div>
              <h3 className="font-serif font-bold text-sm tracking-widest text-luxury-black uppercase flex items-center gap-2">
                <Play size={16} className="text-luxury-gold" />
                Secure Email OTP Tester
              </h3>
              <p className="text-xs text-gray-400 mt-1 uppercase font-mono">
                Trigger a mock or live transactional handshake message to test active DNS MX configurations or provider API status.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              <div className="space-y-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">Recipient Email Address</label>
                  <div className="flex gap-3">
                    <input
                      type="email"
                      value={testEmailAddress}
                      onChange={(e) => setTestEmailAddress(e.target.value)}
                      placeholder="e.g. testing@wovenbanaras.com"
                      className="flex-1 bg-gray-50 border border-gray-100 rounded px-3.5 py-2.5 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono text-luxury-black"
                    />
                    <button
                      onClick={handleSendTestEmail}
                      disabled={sendingTestEmail}
                      className="bg-luxury-black text-white hover:bg-luxury-gold hover:text-luxury-black px-5 py-2.5 text-xs font-mono font-bold uppercase rounded transition-all shadow flex items-center gap-2"
                    >
                      {sendingTestEmail ? <RefreshCw className="animate-spin" size={13} /> : <Play size={13} />}
                      Dispatch Test Email
                    </button>
                  </div>
                </div>
              </div>

              {testEmailResult && (
                <div className="border border-gray-100 rounded-lg p-4 bg-gray-50/50 space-y-2 font-mono text-xs animate-fade-in">
                  <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                    <span className="text-gray-400 uppercase tracking-widest text-[9px] font-bold">Outcome</span>
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                      testEmailResult.success 
                        ? "bg-emerald-50 text-emerald-800 border border-emerald-200" 
                        : "bg-red-50 text-red-800 border border-red-200"
                    }`}>
                      {testEmailResult.success ? "SUCCESS" : "TRANSMISSION EXCEPTION"}
                    </span>
                  </div>
                  <p className="text-luxury-black text-[11px] leading-relaxed font-semibold">{testEmailResult.message}</p>
                </div>
              )}
            </div>
          </div>

          {/* Email Logs Dashboard */}
          <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-serif font-bold text-sm tracking-widest text-luxury-black uppercase">
                  Email Transaction Logs & Audit Trails
                </h3>
                <p className="text-xs text-gray-400 mt-1 font-mono uppercase">Showing dynamic dispatch logs and transmission states</p>
              </div>
              <button
                onClick={fetchEmailLogs}
                disabled={loadingEmailLogs}
                className="p-2 border border-gray-100 hover:border-luxury-gold rounded hover:text-luxury-gold transition-colors"
                title="Refresh logs"
              >
                <RefreshCw className={loadingEmailLogs ? "animate-spin" : ""} size={14} />
              </button>
            </div>

            <div className="overflow-x-auto border border-gray-50 rounded-lg">
              {loadingEmailLogs ? (
                <div className="py-12 text-center text-gray-400 flex flex-col items-center justify-center gap-2">
                  <RefreshCw className="animate-spin text-luxury-gold" size={20} />
                  <span className="text-xs font-mono font-bold uppercase tracking-wider">Refreshing logs...</span>
                </div>
              ) : emailLogs.length === 0 ? (
                <div className="py-12 text-center text-gray-400 font-mono text-xs uppercase">No transactional transmission logs recorded yet.</div>
              ) : (
                <table className="w-full text-left border-collapse text-xs font-mono">
                  <thead>
                    <tr className="bg-gray-50 text-gray-400 text-[10px] uppercase tracking-wider border-b border-gray-100">
                      <th className="py-3 px-4">Recipient</th>
                      <th className="py-3 px-4">Provider</th>
                      <th className="py-3 px-4">Latency</th>
                      <th className="py-3 px-4">Timestamp</th>
                      <th className="py-3 px-4">Type</th>
                      <th className="py-3 px-4">Status</th>
                      <th className="py-3 px-4">Exception Detail</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {emailLogs.map((log: any) => (
                      <tr key={log.id} className="hover:bg-gray-50/40 transition-colors">
                        <td className="py-3 px-4 font-bold text-luxury-black">{log.email}</td>
                        <td className="py-3 px-4 font-bold uppercase text-gray-500">{log.provider}</td>
                        <td className="py-3 px-4 text-gray-500">{log.responseTime}ms</td>
                        <td className="py-3 px-4 text-gray-500">
                          {log.timestamp ? new Date(log.timestamp).toLocaleString() : "N/A"}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                            log.isTest ? "bg-amber-50 text-amber-700 border border-amber-100" : "bg-purple-50 text-purple-700 border border-purple-100"
                          }`}>
                            {log.isTest ? "Test Mail" : "OTP Sign-In"}
                          </span>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            log.status === "success" 
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-100" 
                              : "bg-red-50 text-red-700 border border-red-100"
                          }`}>
                            {log.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-gray-400 max-w-xs truncate" title={log.error}>
                          {log.error ? (
                            <span className="text-red-500 font-sans font-medium">{log.error}</span>
                          ) : (
                            <span className="text-gray-300">N/A</span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 3: ADMIN TESTING CONSOLE */}
      {activeSubTab === "tester" && (
        <div className="max-w-2xl mx-auto bg-white border border-gray-100 rounded-xl p-6 shadow-sm space-y-6">
          <div className="border-b border-gray-50 pb-4">
            <h3 className="font-serif font-bold text-sm tracking-widest text-luxury-black uppercase flex items-center gap-2">
              <Play size={16} className="text-luxury-gold" />
              Live Send OTP Test Console
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              Attempt to dispatch a real-time verification handshake payload. This forces immediate traversal of active routers and fallbacks.
            </p>
          </div>

          <div className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">
                Recipient Mobile Phone Number
              </label>
              <div className="flex gap-3">
                <input
                  type="text"
                  value={testPhone}
                  onChange={(e) => setTestPhone(e.target.value)}
                  placeholder="e.g. +919876543210"
                  className="flex-1 bg-gray-50 border border-gray-100 rounded px-3.5 py-2.5 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono text-luxury-black"
                />
                <button
                  onClick={handleSendTestOtp}
                  disabled={testingOtp}
                  className="bg-luxury-black hover:bg-luxury-gold hover:text-luxury-black text-white px-5 py-2 text-xs font-mono font-bold uppercase rounded transition-all shadow flex items-center gap-2"
                >
                  {testingOtp ? <RefreshCw className="animate-spin" size={13} /> : <Play size={13} />}
                  Send Test OTP
                </button>
              </div>
            </div>

            {testResult && (
              <div className="border border-gray-100 rounded-lg p-5 bg-gray-50/50 space-y-4 font-mono text-xs text-left animate-fade-in">
                <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                  <span className="text-gray-400 uppercase tracking-widest text-[9px] font-bold">
                    Transmission Outcome
                  </span>
                  <span className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase ${
                    testResult.success 
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200" 
                      : "bg-red-50 text-red-800 border border-red-200"
                  }`}>
                    {testResult.success ? "SUCCESS" : "FAILED"}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <span className="block text-gray-400 text-[9px] uppercase tracking-wider mb-1">
                      Router Used
                    </span>
                    <span className="font-bold uppercase text-luxury-black">
                      {testResult.providerUsed}
                    </span>
                  </div>
                  <div>
                    <span className="block text-gray-400 text-[9px] uppercase tracking-wider mb-1">
                      Dispatch Time
                    </span>
                    <span className="text-luxury-black">
                      {testResult.timestamp}
                    </span>
                  </div>
                </div>

                {testResult.error && (
                  <div className="p-3.5 bg-red-50/50 border border-red-100 text-red-700 rounded space-y-1">
                    <span className="block text-[9px] text-red-500 uppercase tracking-widest font-bold">
                      Failover / Delivery Exception Logged
                    </span>
                    <p className="font-sans text-[11px] font-semibold">{testResult.error}</p>
                  </div>
                )}

                <div>
                  <span className="block text-gray-400 text-[9px] uppercase tracking-wider mb-1.5">
                    Server Response Output
                  </span>
                  <pre className="bg-luxury-black text-gray-300 p-3.5 rounded text-[10px] overflow-x-auto select-all max-h-40 whitespace-pre-wrap leading-relaxed">
                    {testResult.response}
                  </pre>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SUB-TAB: SECURITY & BOT PROTECTION */}
      {activeSubTab === "security" && (
        <div className="space-y-8 animate-fade-in">
          <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden p-6 space-y-6">
            <div className="border-b border-gray-100 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h3 className="font-serif font-bold text-sm tracking-widest text-luxury-black uppercase flex items-center gap-2">
                  <Shield size={16} className="text-luxury-gold" />
                  Security & Bot Protection
                </h3>
                <p className="text-xs text-gray-400 mt-1 uppercase font-mono">
                  Configure overall OTP restrictions, rate limiting rules, bot guards, and list-based client blocklists.
                </p>
              </div>
              <div>
                <button
                  onClick={handleSaveSecuritySettings}
                  disabled={saving === "security_settings"}
                  className="bg-luxury-black text-white hover:bg-luxury-gold hover:text-luxury-black px-5 py-2.5 text-xs font-mono font-bold uppercase rounded transition-all shadow flex items-center gap-2"
                >
                  {saving === "security_settings" ? <RefreshCw className="animate-spin" size={13} /> : <Settings size={13} />}
                  Save Security Settings
                </button>
              </div>
            </div>

            {/* OTP Settings Card */}
            <div className="space-y-4">
              <h4 className="font-serif text-xs font-bold tracking-widest text-luxury-black uppercase flex items-center gap-2">
                <Lock size={12} className="text-luxury-gold" />
                OTP Guard Parameters
              </h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">OTP Code Length</label>
                  <select
                    value={otpLength}
                    onChange={(e) => setOtpLength(parseInt(e.target.value) as 4 | 6)}
                    className="bg-gray-50/50 border border-gray-100 rounded px-3 py-2 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono font-bold text-luxury-black"
                  >
                    <option value={4}>4 Digits</option>
                    <option value={6}>6 Digits</option>
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">OTP Expiry Time (Min)</label>
                  <select
                    value={otpExpiry}
                    onChange={(e) => setOtpExpiry(parseInt(e.target.value))}
                    className="bg-gray-50/50 border border-gray-100 rounded px-3 py-2 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono font-bold text-luxury-black"
                  >
                    {Array.from({ length: 15 }, (_, i) => i + 1).map(min => (
                      <option key={min} value={min}>{min} {min === 1 ? 'Minute' : 'Minutes'}</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">Max Verification Attempts</label>
                  <select
                    value={maxAttempts}
                    onChange={(e) => setMaxAttempts(parseInt(e.target.value))}
                    className="bg-gray-50/50 border border-gray-100 rounded px-3 py-2 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono font-bold text-luxury-black"
                  >
                    {Array.from({ length: 10 }, (_, i) => i + 1).map(att => (
                      <option key={att} value={att}>{att} {att === 1 ? 'Attempt' : 'Attempts'}</option>
                    ))}
                  </select>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">Resend Delay (Seconds)</label>
                  <input
                    type="number"
                    min="15"
                    max="300"
                    value={resendTimer}
                    onChange={(e) => setResendTimer(parseInt(e.target.value) || 60)}
                    className="bg-gray-50/50 border border-gray-100 rounded px-3 py-2 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Bot Protection Card */}
            <div className="border-t border-gray-100 pt-6 space-y-6">
              <h4 className="font-serif text-xs font-bold tracking-widest text-luxury-black uppercase flex items-center gap-2">
                <Shield size={12} className="text-luxury-gold" />
                Anti-Bot & Automation Protections
              </h4>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Google reCAPTCHA */}
                <div className="border border-gray-100 rounded-lg p-5 bg-gray-50/30 space-y-4">
                  <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                    <span className="text-[11px] font-bold text-luxury-black uppercase tracking-wider">Google reCAPTCHA</span>
                    <button
                      type="button"
                      onClick={() => setEnableRecaptcha(!enableRecaptcha)}
                      className={`relative inline-flex h-5 w-10 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        enableRecaptcha ? "bg-luxury-gold" : "bg-gray-200"
                      }`}
                    >
                      <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition duration-200 ease-in-out ${
                        enableRecaptcha ? "translate-x-5" : "translate-x-0"
                      }`} />
                    </button>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[9px] uppercase tracking-wider text-gray-400 font-bold font-mono">Site Key</label>
                      <input
                        type="text"
                        disabled={!enableRecaptcha}
                        value={recaptchaSiteKey}
                        onChange={(e) => setRecaptchaSiteKey(e.target.value)}
                        placeholder="6L..."
                        className="w-full bg-white border border-gray-150 rounded px-3 py-2 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono disabled:opacity-50"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[9px] uppercase tracking-wider text-gray-400 font-bold font-mono">Secret Key</label>
                      <div className="relative">
                        <input
                          type={showKeys.recaptcha ? "text" : "password"}
                          disabled={!enableRecaptcha}
                          value={recaptchaSecretKey}
                          onChange={(e) => setRecaptchaSecretKey(e.target.value)}
                          placeholder="Secret token..."
                          className="w-full bg-white border border-gray-150 rounded pl-3 pr-10 py-2 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono disabled:opacity-50"
                        />
                        <button
                          type="button"
                          onClick={() => setShowKeys(p => ({ ...p, recaptcha: !p.recaptcha }))}
                          className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600 focus:outline-none"
                        >
                          {showKeys.recaptcha ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Cloudflare Turnstile */}
                <div className="border border-gray-100 rounded-lg p-5 bg-gray-50/30 space-y-4">
                  <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                    <span className="text-[11px] font-bold text-luxury-black uppercase tracking-wider">Cloudflare Turnstile</span>
                    <button
                      type="button"
                      onClick={() => setEnableTurnstile(!enableTurnstile)}
                      className={`relative inline-flex h-5 w-10 flex-shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${
                        enableTurnstile ? "bg-luxury-gold" : "bg-gray-200"
                      }`}
                    >
                      <span className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow transition duration-200 ease-in-out ${
                        enableTurnstile ? "translate-x-5" : "translate-x-0"
                      }`} />
                    </button>
                  </div>
                  
                  <div className="space-y-3">
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[9px] uppercase tracking-wider text-gray-400 font-bold font-mono">Site Key</label>
                      <input
                        type="text"
                        disabled={!enableTurnstile}
                        value={turnstileSiteKey}
                        onChange={(e) => setTurnstileSiteKey(e.target.value)}
                        placeholder="0x..."
                        className="w-full bg-white border border-gray-150 rounded px-3 py-2 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono disabled:opacity-50"
                      />
                    </div>
                    <div className="flex flex-col gap-1.5">
                      <label className="text-[9px] uppercase tracking-wider text-gray-400 font-bold font-mono">Secret Key</label>
                      <div className="relative">
                        <input
                          type={showKeys.turnstile ? "text" : "password"}
                          disabled={!enableTurnstile}
                          value={turnstileSecretKey}
                          onChange={(e) => setTurnstileSecretKey(e.target.value)}
                          placeholder="Secret token..."
                          className="w-full bg-white border border-gray-150 rounded pl-3 pr-10 py-2 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono disabled:opacity-50"
                        />
                        <button
                          type="button"
                          onClick={() => setShowKeys(p => ({ ...p, turnstile: !p.turnstile }))}
                          className="absolute right-3 top-2.5 text-gray-400 hover:text-gray-600 focus:outline-none"
                        >
                          {showKeys.turnstile ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Blacklist Management Card */}
            <div className="border-t border-gray-100 pt-6 space-y-4">
              <h4 className="font-serif text-xs font-bold tracking-widest text-luxury-black uppercase flex items-center gap-2">
                <Database size={12} className="text-luxury-gold" />
                Security Access Restriction List (Blocklist / Blacklist)
              </h4>
              <p className="text-xs text-gray-400 font-mono">
                Provide one record per line. Emails and phone numbers matching these lists will be blocked from sending/verifying OTPs instantly.
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">Blocked Emails</label>
                  <textarea
                    rows={6}
                    value={blockedEmails}
                    onChange={(e) => setBlockedEmails(e.target.value)}
                    placeholder="spammer@gmail.com&#10;abuse@yahoo.com"
                    className="w-full bg-gray-50/50 border border-gray-150 rounded p-3 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono leading-relaxed"
                  />
                </div>
                
                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">Blocked Phone Numbers</label>
                  <textarea
                    rows={6}
                    value={blockedPhones}
                    onChange={(e) => setBlockedPhones(e.target.value)}
                    placeholder="+919999999999&#10;+1234567890"
                    className="w-full bg-gray-50/50 border border-gray-150 rounded p-3 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono leading-relaxed"
                  />
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">Blocked IP Addresses</label>
                  <textarea
                    rows={6}
                    value={blockedIps}
                    onChange={(e) => setBlockedIps(e.target.value)}
                    placeholder="192.168.1.1&#10;203.0.113.50"
                    className="w-full bg-gray-50/50 border border-gray-150 rounded p-3 text-xs focus:ring-1 focus:ring-luxury-gold focus:outline-none font-mono leading-relaxed"
                  />
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="pt-4 flex justify-end gap-3 border-t border-gray-100">
              <button
                onClick={handleSaveSecuritySettings}
                disabled={saving === "security_settings"}
                className="bg-luxury-black text-white hover:bg-luxury-gold hover:text-luxury-black px-6 py-3 text-xs font-mono font-bold uppercase rounded transition-all shadow flex items-center gap-2"
              >
                {saving === "security_settings" ? <RefreshCw className="animate-spin" size={13} /> : <Settings size={13} />}
                {saving === "security_settings" ? "Saving settings..." : "Commit Security Guard Changes"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 4: TRANSACTION LOG VIEWER */}
      {activeSubTab === "logs" && (
        <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-gray-50 flex items-center justify-between">
            <h3 className="font-serif font-bold text-sm tracking-widest text-luxury-black uppercase">
              Dynamic OTP Routing Logs
            </h3>
            <span className="text-[10px] font-mono text-gray-400">Showing Last 50 Transactions</span>
          </div>

          <div className="overflow-x-auto">
            {loadingLogs ? (
              <div className="py-12 text-center text-gray-400 flex flex-col items-center justify-center gap-3">
                <RefreshCw className="animate-spin text-luxury-gold" size={24} />
                <span className="text-xs font-mono font-bold uppercase tracking-wider">Retrieving transaction history...</span>
              </div>
            ) : otpLogs.length === 0 ? (
              <div className="py-12 text-center text-gray-400 font-mono text-xs uppercase">
                No SMS transmission events logged yet.
              </div>
            ) : (
              <table className="w-full text-left border-collapse text-xs font-mono">
                <thead>
                  <tr className="bg-gray-50 text-gray-400 text-[10px] uppercase tracking-wider border-b border-gray-100">
                    <th className="py-3 px-4">Recipient</th>
                    <th className="py-3 px-4">Provider</th>
                    <th className="py-3 px-4">Latency</th>
                    <th className="py-3 px-4">Timestamp</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Errors / Response</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {otpLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-gray-50/40 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-luxury-black">
                        {log.phone}
                      </td>
                      <td className="py-3.5 px-4 font-bold uppercase text-gray-600">
                        {log.provider}
                      </td>
                      <td className="py-3.5 px-4 text-gray-500">
                        {log.responseTime}ms
                      </td>
                      <td className="py-3.5 px-4 text-gray-500">
                        {log.timestamp ? new Date(log.timestamp).toLocaleString() : "N/A"}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                          log.status === "success" 
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-100" 
                            : "bg-red-50 text-red-700 border border-red-100"
                        }`}>
                          {log.status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-gray-400 max-w-xs truncate" title={log.error || log.response}>
                        {log.error ? (
                          <span className="text-red-500 font-sans font-medium">{log.error}</span>
                        ) : (
                          <span>{log.response || "No exception payload."}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {/* Footer Status Indicators */}
      <div className="mt-8 flex items-center gap-2 text-[11px] text-gray-400 justify-end font-mono">
        <CheckCircle2 size={12} className="text-emerald-500" />
        <span>Failover Gateway Synchronizer Active</span>
      </div>
    </div>
  );
};
