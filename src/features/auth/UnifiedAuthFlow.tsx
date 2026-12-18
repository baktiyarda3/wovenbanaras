/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef } from "react";
import { useApp } from "../../core/providers/AppContext";
import { authService } from "../../core/services/authService";
import { userService } from "../../core/services/userService";
import { sessionManager } from "../../core/services/sessionManager";
import { OtpInput } from "../../components/OtpInput";
import { 
  ChevronRight, 
  AlertCircle, 
  Eye, 
  EyeOff, 
  Sparkles, 
  Mail, 
  Phone, 
  Lock, 
  Chrome, 
  ArrowRight,
  ShieldCheck,
  User,
  CheckCircle,
  ArrowLeft,
  X,
  Check
} from "lucide-react";
import { motion, AnimatePresence } from "motion/react";

interface UnifiedAuthFlowProps {
  initialStep?: "entry" | "email_signup" | "mobile_signup" | "sign_in" | "forgot_password";
}

export const UnifiedAuthFlow: React.FC<UnifiedAuthFlowProps> = ({ initialStep = "entry" }) => {
  const { navigateTo, setUser, addNotification, storeSettingsGeneral, authSettings } = useApp();
  const storeName = storeSettingsGeneral?.storeName || "WOVEN BANARAS";

  // Unified State Engine
  const [step, setStep] = useState<
    | "entry" 
    | "email_signup" 
    | "email_signup_otp" 
    | "mobile_signup" 
    | "mobile_signup_otp" 
    | "mobile_new_profile" 
    | "sign_in" 
    | "forgot_password"
  >(initialStep);

  // Form Inputs
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [countryCode, setCountryCode] = useState("+91");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Forgot Password Sub-steps: 1: target_input, 2: otp_verify, 3: new_password, 4: complete
  const [forgotSubStep, setForgotSubStep] = useState<1 | 2 | 3 | 4>(1);
  const [forgotTargetType, setForgotTargetType] = useState<"email" | "phone">("email");

  // OTP flow states
  const [otpCode, setOtpCode] = useState("");
  const [verificationProof, setVerificationProof] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);

  // UX Feedback States
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  // Timer Ref for cooldowns
  const cooldownTimerRef = useRef<NodeJS.Timeout | null>(null);

  // Synchronize step with initialStep on mount
  useEffect(() => {
    setStep(initialStep);
  }, [initialStep]);

  // Handle countdown timer for OTP resend
  useEffect(() => {
    if (resendCooldown > 0) {
      cooldownTimerRef.current = setTimeout(() => {
        setResendCooldown((prev) => prev - 1);
      }, 1000);
    }
    return () => {
      if (cooldownTimerRef.current) clearTimeout(cooldownTimerRef.current);
    };
  }, [resendCooldown]);

  // Password Strength Calculator
  const getPasswordStrength = (pass: string) => {
    if (!pass) return { score: 0, label: "Empty", color: "bg-gray-200", text: "text-gray-400" };
    let score = 0;
    if (pass.length >= 8) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;

    switch (score) {
      case 1:
        return { score: 25, label: "Weak", color: "bg-red-500", text: "text-red-500" };
      case 2:
        return { score: 50, label: "Moderate", color: "bg-amber-500", text: "text-amber-500" };
      case 3:
        return { score: 75, label: "Strong", color: "bg-emerald-500", text: "text-emerald-500" };
      case 4:
        return { score: 100, label: "Very Strong", color: "bg-luxury-gold", text: "text-luxury-gold" };
      default:
        return { score: 15, label: "Too Short", color: "bg-red-400", text: "text-red-400" };
    }
  };

  const pStrength = getPasswordStrength(password);

  // STEP 4: Google Sign-In Execution
  const handleGoogleLogin = async () => {
    setError(null);
    setIsLoading(true);
    try {
      const profile = await authService.loginWithGoogle();
      sessionManager.saveSession(profile);
      setUser(profile);
      addNotification("Welcome to Woven Banaras", `Successfully signed in via Google as ${profile.displayName}.`, "system");
      navigateTo(profile.role === "admin" ? "admin-dashboard" : "home");
    } catch (err: any) {
      console.error("GOOGLE_AUTH_ERROR:", err);
      setError(err.message || "Failed to authenticate via Google. Please ensure browser popups are enabled.");
    } finally {
      setIsLoading(false);
    }
  };

  // STEP 2: Request Email OTP
  const handleRequestEmailOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Please input your full name.");
      return;
    }
    if (!email.trim()) {
      setError("Please input a valid email address.");
      return;
    }
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError("Please enter a valid email format.");
      return;
    }
    if (!acceptTerms) {
      setError("Please accept the Terms of Service & Privacy Policy to proceed.");
      return;
    }

    setError(null);
    setIsLoading(true);

    try {
      // Validate unique email before dispatch
      const exists = await userService.checkEmailExists(email);
      if (exists) {
        throw new Error("This email address is already registered. Please sign in instead.");
      }

      await authService.sendOtpCode(email, "email");
      setResendCooldown(60);
      setStep("email_signup_otp");
      setOtpCode("");
      addNotification("Verification Code Sent", `A security code was sent to ${email}.`, "system");
    } catch (err: any) {
      setError(err.message || "Unable to send verification code.");
    } finally {
      setIsLoading(false);
    }
  };

  // STEP 2: Verify Email OTP & Save Member
  const handleVerifyEmailOtp = async (codeToVerify?: string) => {
    const code = codeToVerify || otpCode;
    if (!code || code.length < 6) {
      setError("Please enter the complete 6-digit code.");
      return;
    }

    setError(null);
    setIsLoading(true);

    try {
      const verifyRes = await authService.verifyOtpCode(email, "email", code);
      if (verifyRes.valid && verifyRes.verificationProof) {
        setVerificationProof(verifyRes.verificationProof);
        const profile = await authService.loginWithEmailOtp(email, verifyRes.verificationProof, name.trim());

        sessionManager.saveSession(profile);
        setUser(profile);
        addNotification("Registration Successful", `Welcome to Woven Banaras, ${profile.displayName || name || "Member"}!`, "system");
        navigateTo(profile.role === "admin" ? "admin-dashboard" : "home");
      } else {
        setError("Invalid verification code. Please check and try again.");
      }
    } catch (err: any) {
      setError(err.message || "Failed to verify security code.");
    } finally {
      setIsLoading(false);
    }
  };

  // STEP 3: Request Mobile OTP
  const handleRequestMobileOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!phone.trim()) {
      setError("Please enter a valid phone number.");
      return;
    }
    
    let formattedPhone = phone.trim().replace(/[^0-9]/g, "");
    if (formattedPhone.length < 10) {
      setError("Please enter a valid 10-digit phone number.");
      return;
    }

    const fullPhone = `${countryCode}${formattedPhone}`;
    setError(null);
    setIsLoading(true);

    try {
      await authService.sendOtpCode(fullPhone, "phone");
      setResendCooldown(60);
      setStep("mobile_signup_otp");
      setOtpCode("");
      addNotification("Security Code Sent", `OTP code was sent to ${fullPhone}.`, "system");
    } catch (err: any) {
      setError(err.message || "Failed to dispatch mobile verification code.");
    } finally {
      setIsLoading(false);
    }
  };

  // STEP 3: Verify Mobile OTP & Route or Ask Profile
  const handleVerifyMobileOtp = async (codeToVerify?: string) => {
    const code = codeToVerify || otpCode;
    if (!code || code.length < 6) {
      setError("Please enter the complete 6-digit code.");
      return;
    }

    const fullPhone = `${countryCode}${phone.trim().replace(/[^0-9]/g, "")}`;
    setError(null);
    setIsLoading(true);

    try {
      const verifyRes = await authService.verifyOtpCode(fullPhone, "phone", code);
      if (verifyRes.valid && verifyRes.verificationProof) {
        setVerificationProof(verifyRes.verificationProof);
        const exists = await userService.checkPhoneExists(fullPhone);

        if (exists) {
          const profile = await authService.loginWithMobileOtp(fullPhone, verifyRes.verificationProof);
          sessionManager.saveSession(profile);
          setUser(profile);
          addNotification("Welcome Back", `Signed in successfully via mobile as ${profile.displayName}.`, "system");
          navigateTo(profile.role === "admin" ? "admin-dashboard" : "home");
        } else {
          setStep("mobile_new_profile");
          setName("");
          setEmail("");
        }
      } else {
        setError("Invalid verification code. Please check and try again.");
      }
    } catch (err: any) {
      setError(err.message || "Failed to verify security code.");
    } finally {
      setIsLoading(false);
    }
  };

  // STEP 3: Save New Mobile Profile Info & Login
  const handleCreateMobileProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError("Please input your full name to proceed.");
      return;
    }

    const fullPhone = `${countryCode}${phone.trim().replace(/[^0-9]/g, "")}`;
    setError(null);
    setIsLoading(true);

    try {
      const sanitizedOptionalEmail =
        email.trim() && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
          ? email.trim().toLowerCase()
          : undefined;

      const profile = await authService.loginWithMobileOtp(fullPhone, verificationProof, {
        name: name.trim(),
        email: sanitizedOptionalEmail,
      });

      sessionManager.saveSession(profile);
      setUser(profile);
      addNotification("Welcome to Woven Banaras", `Account created successfully, ${name.trim()}!`, "system");
      navigateTo(profile.role === "admin" ? "admin-dashboard" : "home");
    } catch (err: any) {
      setError(err.message || "Failed to complete mobile profile creation.");
    } finally {
      setIsLoading(false);
    }
  };

  // STEP 5: Traditional Sign In
  const handlePasswordSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError("Please provide both your registered email and password.");
      return;
    }

    setError(null);
    setIsLoading(true);

    try {
      const profile = await authService.loginWithEmail(email.trim(), password);
      sessionManager.saveSession(profile);
      setUser(profile);
      addNotification("Welcome Back", `Successfully signed into your profile.`, "system");
      navigateTo(profile.role === "admin" ? "admin-dashboard" : "home");
    } catch (err: any) {
      console.error("PASSWORD_SIGNIN_ERROR:", err);
      let errorMsg = err.message || "Authentication failed.";
      if (
        err.code === "auth/invalid-credential" || 
        err.code === "auth/wrong-password" || 
        err.code === "auth/user-not-found"
      ) {
        errorMsg = "Incorrect email/password combination. Please re-verify credentials.";
      }
      setError(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  // STEP 6: Forgot Password Flow Handler
  const handleForgotPassSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    
    if (forgotSubStep === 1) {
      // Verify Target Input & Send OTP
      if (forgotTargetType === "email") {
        if (!email.trim()) {
          setError("Please input your registered email address.");
          return;
        }
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        if (!emailRegex.test(email.trim())) {
          setError("Please enter a valid email format.");
          return;
        }

        setError(null);
        setIsLoading(true);

        try {
          // Check if email actually exists
          const exists = await userService.checkEmailExists(email.trim());
          if (!exists) {
            throw new Error("No account was found with this email address.");
          }

          await authService.sendOtpCode(email.trim(), "email");
          setResendCooldown(60);
          setForgotSubStep(2);
          setOtpCode("");
          addNotification("Reset Code Dispatched", `A recovery OTP was sent to ${email.trim()}.`, "system");
        } catch (err: any) {
          setError(err.message || "Unable to send recovery OTP.");
        } finally {
          setIsLoading(false);
        }
      } else {
        if (!phone.trim()) {
          setError("Please input your registered phone number.");
          return;
        }
        const fullPhone = `${countryCode}${phone.trim().replace(/[^0-9]/g, "")}`;
        
        setError(null);
        setIsLoading(true);

        try {
          const exists = await userService.checkPhoneExists(fullPhone);
          if (!exists) {
            throw new Error("No account was found matching this phone number.");
          }

          await authService.sendOtpCode(fullPhone, "phone");
          setResendCooldown(60);
          setForgotSubStep(2);
          setOtpCode("");
          addNotification("Reset Code Dispatched", `A recovery OTP was sent to ${fullPhone}.`, "system");
        } catch (err: any) {
          setError(err.message || "Unable to send recovery OTP.");
        } finally {
          setIsLoading(false);
        }
      }
    } else if (forgotSubStep === 2) {
      // Verify OTP Code
      const targetVal = forgotTargetType === "email" ? email.trim() : `${countryCode}${phone.trim().replace(/[^0-9]/g, "")}`;
      if (!otpCode || otpCode.length < 6) {
        setError("Please enter the complete 6-digit OTP code.");
        return;
      }

      setError(null);
      setIsLoading(true);

      try {
        const verifyRes = await authService.verifyOtpCode(targetVal, forgotTargetType, otpCode);
        if (verifyRes.valid && verifyRes.verificationProof) {
          setVerificationProof(verifyRes.verificationProof);
          setForgotSubStep(3);
          setPassword("");
          setConfirmPassword("");
          addNotification("OTP Confirmed", "Identity verified. Please customize your new password.", "system");
        } else {
          setError("Invalid verification code. Please check and try again.");
        }
      } catch (err: any) {
        setError(err.message || "Security verification failed.");
      } finally {
        setIsLoading(false);
      }
    } else if (forgotSubStep === 3) {
      // Update password
      if (!password || password.length < 6) {
        setError("Password must contain at least 6 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }

      setError(null);
      setIsLoading(true);

      try {
        const targetEmail = forgotTargetType === "email" ? email.trim() : "";
        await authService.resetPassword(targetEmail, {
          verificationProof,
          newPassword: password,
        });
        setForgotSubStep(4);
        addNotification("Security Reset Completed", "Password updated successfully.", "system");
      } catch (err: any) {
        setError(err.message || "Failed to update your password.");
      } finally {
        setIsLoading(false);
      }
    }
  };

  // Helper: Go back to Selection Screen
  const handleResetToEntry = () => {
    setError(null);
    setStep("entry");
  };

  return (
    <div className="min-h-screen bg-luxury-gray-light flex flex-col justify-center items-center px-4 py-8 font-sans text-luxury-black antialiased relative">
      
      {/* Background visual detail */}
      <div className="absolute inset-0 bg-[radial-gradient(#C8A96A_1px,transparent_1px)] [background-size:16px_16px] opacity-15 pointer-events-none" />

      {/* Primary Card - Desktop Centered Modal, Mobile Full Screen viewport adapter */}
      <div className="w-full max-w-md bg-white border border-neutral-100 rounded-xl shadow-2xl relative overflow-hidden flex flex-col my-auto transition-all duration-300">
        
        {/* Top gold line accent */}
        <div className="absolute top-0 left-0 right-0 h-[3px] bg-luxury-gold" />

        {/* Dynamic header */}
        <div className="pt-10 pb-6 px-8 text-center border-b border-neutral-50">
          <div className="inline-flex items-center justify-center gap-1.5 mb-2.5">
            <Sparkles size={11} className="text-luxury-gold animate-pulse" />
            <span className="text-[9px] tracking-[0.35em] text-luxury-gold font-bold uppercase font-mono">
              {storeName}
            </span>
          </div>
          <h2 className="font-serif text-2xl font-semibold tracking-[0.1em] uppercase text-luxury-black">
            {step === "entry" && "Welcome to Woven Banaras"}
            {step === "email_signup" && "Email Sign Up"}
            {step === "email_signup_otp" && "Verify Security Code"}
            {step === "mobile_signup" && "Mobile Sign Up"}
            {step === "mobile_signup_otp" && "Verify Security Code"}
            {step === "mobile_new_profile" && "Complete Profile"}
            {step === "sign_in" && "Sign In"}
            {step === "forgot_password" && "Forgot Password"}
          </h2>
          <p className="text-[10px] tracking-widest text-neutral-400 uppercase mt-1.5 font-medium">
            {step === "entry" && "Choose how you'd like to continue"}
            {step === "email_signup" && "Step 1: Enter your registered details"}
            {step === "email_signup_otp" && `OTP sent to ${email}`}
            {step === "mobile_signup" && "Step 1: Enter your mobile number"}
            {step === "mobile_signup_otp" && `OTP sent to ${countryCode} ${phone}`}
            {step === "mobile_new_profile" && "Join as an exclusive storefront member"}
            {step === "sign_in" && "Enter credentials to access account"}
            {step === "forgot_password" && `Step ${forgotSubStep} of 4: Recovery Process`}
          </p>
        </div>

        {/* Error notification banner */}
        <AnimatePresence mode="wait">
          {error && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className="bg-red-50 border-b border-red-100 px-8 py-3.5 text-red-700 flex items-start gap-2.5 overflow-hidden"
            >
              <AlertCircle size={15} className="shrink-0 mt-0.5" />
              <span className="text-[11px] font-medium leading-relaxed font-sans">{error}</span>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Main interactive content container */}
        <div className="p-8 sm:p-10 flex-1 overflow-y-auto max-h-[75dvh]">
          
          <AnimatePresence mode="wait">
            {/* STEP 1: Selection Screen */}
            {step === "entry" && (
              <motion.div
                key="entry"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.25 }}
                className="space-y-4"
              >
                {/* Email Option Card */}
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setStep("email_signup");
                  }}
                  className="w-full py-4 px-5 border border-neutral-200 hover:border-luxury-gold hover:bg-luxury-cream/10 flex items-center justify-between text-left transition-all duration-300 rounded-lg group cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-neutral-50 flex items-center justify-center text-luxury-black group-hover:bg-luxury-cream/30 transition-colors">
                      <Mail size={16} />
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-800">
                        Continue with Email
                      </h4>
                      <p className="text-[9px] text-neutral-400 mt-0.5 uppercase tracking-widest font-mono">
                        Register with verification code
                      </p>
                    </div>
                  </div>
                  <ChevronRight size={14} className="text-neutral-300 group-hover:text-luxury-gold group-hover:translate-x-1 transition-all" />
                </button>

                {/* Mobile Option Card */}
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setStep("mobile_signup");
                  }}
                  className="w-full py-4 px-5 border border-neutral-200 hover:border-luxury-gold hover:bg-luxury-cream/10 flex items-center justify-between text-left transition-all duration-300 rounded-lg group cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-neutral-50 flex items-center justify-center text-luxury-black group-hover:bg-luxury-cream/30 transition-colors">
                      <Phone size={16} />
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-800">
                        Continue with Mobile Number
                      </h4>
                      <p className="text-[9px] text-neutral-400 mt-0.5 uppercase tracking-widest font-mono">
                        SMS OTP authentication
                      </p>
                    </div>
                  </div>
                  <ChevronRight size={14} className="text-neutral-300 group-hover:text-luxury-gold group-hover:translate-x-1 transition-all" />
                </button>

                {/* Google Option Card */}
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={isLoading}
                  className="w-full py-4 px-5 border border-neutral-200 hover:border-luxury-gold hover:bg-luxury-cream/10 flex items-center justify-between text-left transition-all duration-300 rounded-lg group cursor-pointer"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-neutral-50 flex items-center justify-center text-luxury-black group-hover:bg-luxury-cream/30 transition-colors">
                      <Chrome className="text-[#4285F4]" size={16} />
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-neutral-800">
                        Continue with Google
                      </h4>
                      <p className="text-[9px] text-neutral-400 mt-0.5 uppercase tracking-widest font-mono">
                        Instant OAuth launch
                      </p>
                    </div>
                  </div>
                  <ChevronRight size={14} className="text-neutral-300 group-hover:text-luxury-gold group-hover:translate-x-1 transition-all" />
                </button>

                {/* Divider OR */}
                <div className="relative py-4 flex items-center justify-center font-mono">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-neutral-100"></div>
                  </div>
                  <span className="relative px-3 text-[9px] tracking-[0.2em] text-neutral-400 bg-white uppercase font-bold">
                    OR
                  </span>
                </div>

                {/* Footer Switcher Options */}
                <div className="flex flex-col gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setStep("sign_in");
                    }}
                    className="w-full py-3.5 border border-neutral-200 hover:border-luxury-gold text-neutral-800 font-mono font-bold text-[10px] tracking-[0.2em] uppercase transition-all duration-300 rounded-lg flex items-center justify-center cursor-pointer bg-white"
                  >
                    Already have an account? Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setStep("email_signup");
                    }}
                    className="w-full py-3.5 bg-neutral-50 hover:bg-neutral-100 text-neutral-500 hover:text-luxury-black font-mono font-bold text-[10px] tracking-[0.2em] uppercase transition-all duration-300 rounded-lg flex items-center justify-center cursor-pointer"
                  >
                    Create New Account
                  </button>
                </div>
              </motion.div>
            )}

            {/* STEP 2: Email Signup Form */}
            {step === "email_signup" && (
              <motion.form
                key="email_signup"
                onSubmit={handleRequestEmailOtp}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.25 }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-[9px] tracking-[0.2em] font-bold uppercase text-neutral-400 mb-1.5 font-mono">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-300" size={14} />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Aditi Sharma"
                      className="w-full pl-10 pr-4 py-3 text-xs bg-luxury-gray-light border border-neutral-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-luxury-gold focus:border-luxury-gold focus:bg-white transition-all placeholder-neutral-300"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[9px] tracking-[0.2em] font-bold uppercase text-neutral-400 mb-1.5 font-mono">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-300" size={14} />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. aditi@example.com"
                      className="w-full pl-10 pr-4 py-3 text-xs bg-luxury-gray-light border border-neutral-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-luxury-gold focus:border-luxury-gold focus:bg-white transition-all placeholder-neutral-300"
                      required
                    />
                  </div>
                </div>

                {/* Terms and conditions check */}
                <div className="flex items-start gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setAcceptTerms(!acceptTerms)}
                    className={`w-4 h-4 shrink-0 rounded border border-neutral-300 flex items-center justify-center transition-colors cursor-pointer ${
                      acceptTerms ? "bg-luxury-black border-luxury-black text-white" : "bg-white"
                    }`}
                  >
                    {acceptTerms && <Check size={10} strokeWidth={3} />}
                  </button>
                  <label className="text-[10px] text-neutral-500 leading-normal">
                    I accept the Woven Banaras Terms of Service & Privacy Policy.
                  </label>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-4 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black font-mono font-bold text-xs tracking-[0.2em] uppercase transition-all duration-300 rounded-lg flex items-center justify-center gap-2 cursor-pointer shadow-md"
                  >
                    {isLoading ? "SENDING OTP..." : "SEND VERIFICATION CODE"}
                    {!isLoading && <ChevronRight size={13} />}
                  </button>
                </div>

                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={handleResetToEntry}
                    className="text-[10px] font-mono text-neutral-400 hover:text-luxury-gold uppercase font-bold tracking-wider transition-colors cursor-pointer flex items-center justify-center gap-1.5 mx-auto"
                  >
                    <ArrowLeft size={12} />
                    Back to selections
                  </button>
                </div>
              </motion.form>
            )}

            {/* STEP 2: Email Signup OTP Verification */}
            {step === "email_signup_otp" && (
              <motion.div
                key="email_signup_otp"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.25 }}
                className="space-y-5"
              >
                <div className="p-4 bg-luxury-cream/40 border border-neutral-100 rounded-lg text-center flex flex-col items-center justify-center gap-1.5">
                  <ShieldCheck className="text-luxury-gold animate-pulse" size={22} />
                  <p className="text-[11px] font-medium leading-relaxed text-luxury-black">
                    A secure 6-digit OTP code has been successfully dispatched to your email.
                  </p>
                  <span className="text-[9px] text-neutral-400 font-mono uppercase tracking-wider">
                    Please check your inbox or spam folder
                  </span>
                </div>

                <OtpInput
                  length={6}
                  value={otpCode}
                  onChange={(val) => setOtpCode(val)}
                  onComplete={(completedCode) => handleVerifyEmailOtp(completedCode)}
                  disabled={isLoading}
                />

                <button
                  type="button"
                  onClick={() => handleVerifyEmailOtp()}
                  disabled={isLoading || otpCode.length < 6}
                  className="w-full py-4 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black font-mono font-bold text-xs tracking-[0.2em] uppercase transition-all duration-300 rounded-lg flex items-center justify-center gap-2 cursor-pointer shadow-md disabled:bg-neutral-50 disabled:text-neutral-300"
                >
                  {isLoading ? "VERIFYING..." : "CONFIRM VERIFICATION"}
                  {!isLoading && <ArrowRight size={13} />}
                </button>

                <div className="flex justify-between items-center text-[10px] font-mono text-neutral-400 pt-2">
                  <button
                    type="button"
                    onClick={() => setStep("email_signup")}
                    className="hover:text-luxury-black font-bold uppercase transition-colors cursor-pointer"
                  >
                    Edit Email
                  </button>
                  <button
                    type="button"
                    disabled={resendCooldown > 0 || isLoading}
                    onClick={(e) => handleRequestEmailOtp(e)}
                    className="text-luxury-gold hover:text-luxury-black font-bold uppercase transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {resendCooldown > 0 ? `Resend (${resendCooldown}s)` : "Resend Code"}
                  </button>
                </div>
              </motion.div>
            )}

            {/* STEP 3: Mobile Signup Form */}
            {step === "mobile_signup" && (
              <motion.form
                key="mobile_signup"
                onSubmit={handleRequestMobileOtp}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.25 }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-[9px] tracking-[0.2em] font-bold uppercase text-neutral-400 mb-1.5 font-mono">
                    Mobile Number
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={countryCode}
                      onChange={(e) => setCountryCode(e.target.value)}
                      className="py-3 px-3.5 text-xs bg-luxury-gray-light border border-neutral-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-luxury-gold font-mono cursor-pointer"
                    >
                      <option value="+91">IN (+91)</option>
                      <option value="+1">US (+1)</option>
                      <option value="+44">UK (+44)</option>
                      <option value="+971">AE (+971)</option>
                      <option value="+65">SG (+65)</option>
                    </select>
                    <div className="relative flex-1">
                      <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-300" size={14} />
                      <input
                        type="tel"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder="e.g. 98765 43210"
                        className="w-full pl-10 pr-4 py-3 text-xs bg-luxury-gray-light border border-neutral-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-luxury-gold focus:border-luxury-gold focus:bg-white transition-all placeholder-neutral-300"
                        required
                      />
                    </div>
                  </div>
                  <p className="text-[9px] text-neutral-400 font-sans mt-2 tracking-wide uppercase leading-normal">
                    We will dispatch a secure 6-digit OTP code to verify this phone number ownership.
                  </p>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-4 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black font-mono font-bold text-xs tracking-[0.2em] uppercase transition-all duration-300 rounded-lg flex items-center justify-center gap-2 cursor-pointer shadow-md"
                  >
                    {isLoading ? "DISPATCHING OTP..." : "SEND MOBILE OTP"}
                    {!isLoading && <ChevronRight size={13} />}
                  </button>
                </div>

                <div className="text-center pt-2">
                  <button
                    type="button"
                    onClick={handleResetToEntry}
                    className="text-[10px] font-mono text-neutral-400 hover:text-luxury-gold uppercase font-bold tracking-wider transition-colors cursor-pointer flex items-center justify-center gap-1.5 mx-auto"
                  >
                    <ArrowLeft size={12} />
                    Back to selections
                  </button>
                </div>
              </motion.form>
            )}

            {/* STEP 3: Mobile Signup OTP Verification */}
            {step === "mobile_signup_otp" && (
              <motion.div
                key="mobile_signup_otp"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.25 }}
                className="space-y-5"
              >
                <div className="p-4 bg-luxury-cream/40 border border-neutral-100 rounded-lg text-center flex flex-col items-center justify-center gap-1.5">
                  <ShieldCheck className="text-luxury-gold animate-pulse" size={22} />
                  <p className="text-[11px] font-medium leading-relaxed text-luxury-black">
                    A secure 6-digit mobile verification code has been dispatched to your phone number.
                  </p>
                  <span className="text-[9px] text-neutral-400 font-mono uppercase tracking-wider">
                    Please check your messages inbox
                  </span>
                </div>

                <OtpInput
                  length={6}
                  value={otpCode}
                  onChange={(val) => setOtpCode(val)}
                  onComplete={(completedCode) => handleVerifyMobileOtp(completedCode)}
                  disabled={isLoading}
                />

                <button
                  type="button"
                  onClick={() => handleVerifyMobileOtp()}
                  disabled={isLoading || otpCode.length < 6}
                  className="w-full py-4 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black font-mono font-bold text-xs tracking-[0.2em] uppercase transition-all duration-300 rounded-lg flex items-center justify-center gap-2 cursor-pointer shadow-md disabled:bg-neutral-50 disabled:text-neutral-300"
                >
                  {isLoading ? "VERIFYING..." : "CONFIRM VERIFICATION"}
                  {!isLoading && <ArrowRight size={13} />}
                </button>

                <div className="flex justify-between items-center text-[10px] font-mono text-neutral-400 pt-2">
                  <button
                    type="button"
                    onClick={() => setStep("mobile_signup")}
                    className="hover:text-luxury-black font-bold uppercase transition-colors cursor-pointer"
                  >
                    Edit Phone
                  </button>
                  <button
                    type="button"
                    disabled={resendCooldown > 0 || isLoading}
                    onClick={(e) => handleRequestMobileOtp(e)}
                    className="text-luxury-gold hover:text-luxury-black font-bold uppercase transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {resendCooldown > 0 ? `Resend (${resendCooldown}s)` : "Resend Code"}
                  </button>
                </div>
              </motion.div>
            )}

            {/* STEP 3: Mobile Signup New Profile Information Customizer */}
            {step === "mobile_new_profile" && (
              <motion.form
                key="mobile_new_profile"
                onSubmit={handleCreateMobileProfile}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.25 }}
                className="space-y-4"
              >
                <div className="p-4 bg-luxury-cream/30 border border-neutral-100 rounded-lg text-center flex flex-col justify-center items-center gap-1 mb-1">
                  <CheckCircle className="text-emerald-600" size={24} />
                  <p className="text-xs font-semibold uppercase text-neutral-800 tracking-wider">
                    Ownership Verified!
                  </p>
                  <p className="text-[10px] text-neutral-500 leading-normal max-w-xs">
                    Please customize your new storefront profile. No passwords required.
                  </p>
                </div>

                <div>
                  <label className="block text-[9px] tracking-[0.2em] font-bold uppercase text-neutral-400 mb-1.5 font-mono">
                    Full Name
                  </label>
                  <div className="relative">
                    <User className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-300" size={14} />
                    <input
                      type="text"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="e.g. Aditi Sharma"
                      className="w-full pl-10 pr-4 py-3 text-xs bg-luxury-gray-light border border-neutral-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-luxury-gold focus:border-luxury-gold focus:bg-white transition-all placeholder-neutral-300"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[9px] tracking-[0.2em] font-bold uppercase text-neutral-400 mb-1.5 font-mono">
                    Email Address (Optional)
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-300" size={14} />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. aditi@example.com"
                      className="w-full pl-10 pr-4 py-3 text-xs bg-luxury-gray-light border border-neutral-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-luxury-gold focus:border-luxury-gold focus:bg-white transition-all placeholder-neutral-300"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-4 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black font-mono font-bold text-xs tracking-[0.2em] uppercase transition-all duration-300 rounded-lg flex items-center justify-center gap-2 cursor-pointer shadow-md"
                  >
                    {isLoading ? "SAVING PROFILE..." : "COMPLETE ACCOUNT CREATION"}
                    {!isLoading && <ChevronRight size={13} />}
                  </button>
                </div>
              </motion.form>
            )}

            {/* STEP 5: Traditional Sign In Screen */}
            {step === "sign_in" && (
              <motion.form
                key="sign_in"
                onSubmit={handlePasswordSignIn}
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.25 }}
                className="space-y-4"
              >
                <div>
                  <label className="block text-[9px] tracking-[0.2em] font-bold uppercase text-neutral-400 mb-1.5 font-mono">
                    Email Address
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-300" size={14} />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="e.g. aditi@example.com"
                      className="w-full pl-10 pr-4 py-3 text-xs bg-luxury-gray-light border border-neutral-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-luxury-gold focus:border-luxury-gold focus:bg-white transition-all placeholder-neutral-300"
                      required
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1.5">
                    <label className="block text-[9px] tracking-[0.2em] font-bold uppercase text-neutral-400 font-mono">
                      Security Password
                    </label>
                    <button
                      type="button"
                      onClick={() => {
                        setError(null);
                        setStep("forgot_password");
                        setForgotSubStep(1);
                      }}
                      className="text-[9px] font-mono text-luxury-gold hover:text-luxury-black font-bold uppercase tracking-wider transition-colors cursor-pointer"
                    >
                      Forgot Password?
                    </button>
                  </div>
                  <div className="relative">
                    <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-300" size={14} />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="Enter credentials"
                      className="w-full pl-10 pr-10 py-3 text-xs bg-luxury-gray-light border border-neutral-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-luxury-gold focus:border-luxury-gold focus:bg-white transition-all placeholder-neutral-300"
                      required
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-luxury-black cursor-pointer"
                    >
                      {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                    </button>
                  </div>
                </div>

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={isLoading}
                    className="w-full py-4 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black font-mono font-bold text-xs tracking-[0.2em] uppercase transition-all duration-300 rounded-lg flex items-center justify-center gap-2 cursor-pointer shadow-md"
                  >
                    {isLoading ? "SIGNING IN..." : "SECURE LOG IN"}
                    {!isLoading && <ChevronRight size={13} />}
                  </button>
                </div>

                {/* Google Sign-in Inside Sign In Page */}
                <div className="relative py-3.5 flex items-center justify-center font-mono">
                  <div className="absolute inset-0 flex items-center">
                    <div className="w-full border-t border-neutral-100"></div>
                  </div>
                  <span className="relative px-3 text-[9px] tracking-[0.2em] text-neutral-400 bg-white uppercase font-bold">
                    OR CONTINUE WITH
                  </span>
                </div>

                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={isLoading}
                  className="w-full py-3.5 border border-neutral-200 hover:border-luxury-gold hover:bg-neutral-50 text-neutral-800 font-mono font-bold text-[10px] tracking-[0.2em] uppercase transition-all duration-300 rounded-lg flex items-center justify-center gap-2.5 cursor-pointer shadow-sm bg-white"
                >
                  <Chrome className="text-[#4285F4]" size={14} />
                  Sign In with Google
                </button>

                <div className="text-center pt-3 border-t border-neutral-50 mt-4">
                  <p className="text-[10px] text-neutral-400 font-mono">
                    Don't have an account?{" "}
                    <button
                      type="button"
                      onClick={handleResetToEntry}
                      className="text-luxury-gold hover:text-luxury-black font-bold uppercase tracking-wider ml-1 transition-colors cursor-pointer"
                    >
                      Create Account
                    </button>
                  </p>
                </div>
              </motion.form>
            )}

            {/* STEP 6: Forgot Password View with integrated Sub-steps */}
            {step === "forgot_password" && (
              <motion.div
                key="forgot_password"
                initial={{ opacity: 0, y: 15 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -15 }}
                transition={{ duration: 0.25 }}
                className="space-y-4"
              >
                {/* Substep 1: Enter recovery target */}
                {forgotSubStep === 1 && (
                  <form onSubmit={(e) => handleForgotPassSubmit(e)} className="space-y-4">
                    {/* Method Tabs inside Recovery */}
                    <div className="flex border-b border-neutral-100 font-mono text-[9px] mb-4">
                      <button
                        type="button"
                        onClick={() => setForgotTargetType("email")}
                        className={`flex-1 pb-2.5 text-center tracking-wider font-semibold border-b-2 uppercase transition-all cursor-pointer ${
                          forgotTargetType === "email"
                            ? "border-luxury-gold text-luxury-black font-bold"
                            : "border-transparent text-neutral-400 hover:text-luxury-black"
                        }`}
                      >
                        Email Recovery
                      </button>
                      <button
                        type="button"
                        onClick={() => setForgotTargetType("phone")}
                        className={`flex-1 pb-2.5 text-center tracking-wider font-semibold border-b-2 uppercase transition-all cursor-pointer ${
                          forgotTargetType === "phone"
                            ? "border-luxury-gold text-luxury-black font-bold"
                            : "border-transparent text-neutral-400 hover:text-luxury-black"
                        }`}
                      >
                        Phone Recovery
                      </button>
                    </div>

                    {forgotTargetType === "email" ? (
                      <div>
                        <label className="block text-[9px] tracking-[0.2em] font-bold uppercase text-neutral-400 mb-1.5 font-mono">
                          Registered Email Address
                        </label>
                        <div className="relative">
                          <Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-300" size={14} />
                          <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            placeholder="e.g. aditi@example.com"
                            className="w-full pl-10 pr-4 py-3 text-xs bg-luxury-gray-light border border-neutral-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-luxury-gold focus:border-luxury-gold focus:bg-white transition-all placeholder-neutral-300"
                            required
                          />
                        </div>
                      </div>
                    ) : (
                      <div>
                        <label className="block text-[9px] tracking-[0.2em] font-bold uppercase text-neutral-400 mb-1.5 font-mono">
                          Registered Mobile Number
                        </label>
                        <div className="flex gap-2">
                          <select
                            value={countryCode}
                            onChange={(e) => setCountryCode(e.target.value)}
                            className="py-3 px-3 text-xs bg-luxury-gray-light border border-neutral-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-luxury-gold font-mono cursor-pointer"
                          >
                            <option value="+91">IN (+91)</option>
                            <option value="+1">US (+1)</option>
                            <option value="+44">UK (+44)</option>
                            <option value="+971">AE (+971)</option>
                            <option value="+65">SG (+65)</option>
                          </select>
                          <div className="relative flex-1">
                            <Phone className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-300" size={14} />
                            <input
                              type="tel"
                              value={phone}
                              onChange={(e) => setPhone(e.target.value)}
                              placeholder="e.g. 9876543210"
                              className="w-full pl-10 pr-4 py-3 text-xs bg-luxury-gray-light border border-neutral-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-luxury-gold focus:border-luxury-gold focus:bg-white transition-all placeholder-neutral-300"
                              required
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={isLoading}
                        className="w-full py-4 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black font-mono font-bold text-xs tracking-[0.2em] uppercase transition-all duration-300 rounded-lg flex items-center justify-center gap-2 cursor-pointer shadow-md"
                      >
                        {isLoading ? "DISPATCHING CODE..." : "SEND RECOVERY CODE"}
                        {!isLoading && <ChevronRight size={13} />}
                      </button>
                    </div>

                    <div className="text-center pt-2">
                      <button
                        type="button"
                        onClick={() => setStep("sign_in")}
                        className="text-[10px] font-mono text-neutral-400 hover:text-luxury-gold uppercase font-bold tracking-wider transition-colors cursor-pointer flex items-center justify-center gap-1.5 mx-auto"
                      >
                        <ArrowLeft size={12} />
                        Back to sign in
                      </button>
                    </div>
                  </form>
                )}

                {/* Substep 2: OTP Verification */}
                {forgotSubStep === 2 && (
                  <div className="space-y-4">
                    <div className="p-4 bg-luxury-cream/40 border border-neutral-100 rounded-lg text-center flex flex-col items-center justify-center gap-1">
                      <ShieldCheck className="text-luxury-gold animate-pulse" size={22} />
                      <p className="text-[11px] font-medium leading-relaxed text-luxury-black">
                        Recovery security code was sent to:
                      </p>
                      <span className="text-[11px] font-mono font-bold text-luxury-gold tracking-wide">
                        {forgotTargetType === "email" ? email : `${countryCode} ${phone}`}
                      </span>
                    </div>

                    <OtpInput
                      length={6}
                      value={otpCode}
                      onChange={(val) => setOtpCode(val)}
                      onComplete={(completedCode) => {
                        setOtpCode(completedCode);
                      }}
                      disabled={isLoading}
                    />

                    <button
                      type="button"
                      onClick={() => handleForgotPassSubmit()}
                      disabled={isLoading || otpCode.length < 6}
                      className="w-full py-4 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black font-mono font-bold text-xs tracking-[0.2em] uppercase transition-all duration-300 rounded-lg flex items-center justify-center gap-2 cursor-pointer shadow-md disabled:bg-neutral-50 disabled:text-neutral-300"
                    >
                      {isLoading ? "VERIFYING..." : "CONFIRM CODE"}
                      {!isLoading && <ArrowRight size={13} />}
                    </button>

                    <div className="flex justify-between items-center text-[10px] font-mono text-neutral-400 pt-2">
                      <button
                        type="button"
                        onClick={() => setForgotSubStep(1)}
                        className="hover:text-luxury-black font-bold uppercase transition-colors cursor-pointer"
                      >
                        Change Input
                      </button>
                      <button
                        type="button"
                        disabled={resendCooldown > 0 || isLoading}
                        onClick={() => handleForgotPassSubmit()}
                        className="text-luxury-gold hover:text-luxury-black font-bold uppercase transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {resendCooldown > 0 ? `Resend (${resendCooldown}s)` : "Resend Code"}
                      </button>
                    </div>
                  </div>
                )}

                {/* Substep 3: Create New Password */}
                {forgotSubStep === 3 && (
                  <form onSubmit={(e) => handleForgotPassSubmit(e)} className="space-y-4">
                    <div>
                      <label className="block text-[9px] tracking-[0.2em] font-bold uppercase text-neutral-400 mb-1.5 font-mono">
                        New Security Password
                      </label>
                      <div className="relative">
                        <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-300" size={14} />
                        <input
                          type={showPassword ? "text" : "password"}
                          value={password}
                          onChange={(e) => setPassword(e.target.value)}
                          placeholder="Min. 6 characters"
                          className="w-full pl-10 pr-10 py-3 text-xs bg-luxury-gray-light border border-neutral-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-luxury-gold focus:border-luxury-gold focus:bg-white transition-all placeholder-neutral-300"
                          required
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3.5 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-luxury-black cursor-pointer"
                        >
                          {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                      </div>

                      {/* Password strength visualizer */}
                      {password && (
                        <div className="mt-2.5 space-y-1.5">
                          <div className="flex items-center justify-between text-[9px] font-mono">
                            <span className="text-neutral-400">Password Strength:</span>
                            <span className={`font-bold uppercase ${pStrength.text}`}>{pStrength.label}</span>
                          </div>
                          <div className="h-[3px] w-full bg-gray-100 rounded-full overflow-hidden">
                            <div
                              className={`h-full transition-all duration-350 ${pStrength.color}`}
                              style={{ width: `${pStrength.score}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    <div>
                      <label className="block text-[9px] tracking-[0.2em] font-bold uppercase text-neutral-400 mb-1.5 font-mono">
                        Confirm New Password
                      </label>
                      <div className="relative">
                        <Lock className="absolute left-3.5 top-1/2 -translate-y-1/2 text-neutral-300" size={14} />
                        <input
                          type={showPassword ? "text" : "password"}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          placeholder="Confirm security password"
                          className="w-full pl-10 pr-4 py-3 text-xs bg-luxury-gray-light border border-neutral-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-luxury-gold focus:border-luxury-gold focus:bg-white transition-all placeholder-neutral-300"
                          required
                        />
                      </div>
                    </div>

                    <div className="pt-2">
                      <button
                        type="submit"
                        disabled={isLoading || password.length < 6 || password !== confirmPassword}
                        className="w-full py-4 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black font-mono font-bold text-xs tracking-[0.2em] uppercase transition-all duration-300 rounded-lg flex items-center justify-center gap-2 cursor-pointer shadow-md disabled:bg-neutral-50 disabled:text-neutral-300"
                      >
                        {isLoading ? "SAVING CHANGES..." : "RESET PASSWORD"}
                        {!isLoading && <ChevronRight size={13} />}
                      </button>
                    </div>
                  </form>
                )}

                {/* Substep 4: Success confirmation */}
                {forgotSubStep === 4 && (
                  <div className="text-center space-y-6 py-2">
                    <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto border border-emerald-100">
                      <CheckCircle size={28} />
                    </div>
                    <div>
                      <h3 className="font-serif text-lg font-bold text-luxury-black tracking-wide uppercase">
                        Password Restored
                      </h3>
                      <p className="text-[11px] text-neutral-500 mt-2 leading-relaxed">
                        Your account security password has been successfully updated. You may now sign in using your new credentials.
                      </p>
                    </div>
                    <button
                      onClick={() => {
                        setError(null);
                        setStep("sign_in");
                        setForgotSubStep(1);
                      }}
                      className="w-full py-4 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black font-mono font-bold text-xs tracking-[0.2em] uppercase transition-all duration-300 rounded-lg flex items-center justify-center gap-2 cursor-pointer shadow-md"
                    >
                      SIGN IN NOW
                      <ChevronRight size={13} />
                    </button>
                  </div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

        </div>

      </div>
    </div>
  );
};
