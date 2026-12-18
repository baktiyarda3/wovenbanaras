import { cmsAPI, apiFetch } from "./apiClient";

// ==========================================
// SECRET ENCRYPTION & DECRYPTION UTILS
// ==========================================
export function encryptSecret(plainText: string): string {
  if (!plainText) return "";
  const salt = "OtpMgmtSalt2026";
  let cipherText = "";
  for (let i = 0; i < plainText.length; i++) {
    const charCode = plainText.charCodeAt(i);
    const saltChar = salt.charCodeAt(i % salt.length);
    const encryptedChar = charCode ^ saltChar;
    cipherText += String.fromCharCode(encryptedChar);
  }
  return "enc:" + btoa(unescape(encodeURIComponent(cipherText)));
}

export function decryptSecret(cipherText: string): string {
  if (!cipherText) return "";
  if (!cipherText.startsWith("enc:")) return cipherText;
  try {
    const cleanCipher = decodeURIComponent(escape(atob(cipherText.substring(4))));
    const salt = "OtpMgmtSalt2026";
    let plainText = "";
    for (let i = 0; i < cleanCipher.length; i++) {
      const charCode = cleanCipher.charCodeAt(i);
      const saltChar = salt.charCodeAt(i % salt.length);
      const decryptedChar = charCode ^ saltChar;
      plainText += String.fromCharCode(decryptedChar);
    }
    return plainText;
  } catch {
    return cipherText;
  }
}

export interface OtpLogEntry {
  id?: string;
  phone: string;
  provider: string;
  status: "success" | "failed";
  timestamp: string;
  responseTime: number;
  error?: string | null;
  response?: string | null;
}

export interface Msg91Config {
  enabled: boolean;
  authKey: string;
  templateId: string;
  senderId: string;
  route: string;
  country: string;
}

export interface Fast2SmsConfig {
  enabled: boolean;
  apiKey: string;
  senderId: string;
  route: string;
  language: string;
}

export interface TwilioConfig {
  enabled: boolean;
  accountSid: string;
  authToken: string;
  messagingServiceSid: string;
  phoneNumber: string;
}

export interface CustomApiConfig {
  enabled: boolean;
  baseUrl: string;
  headers: string;
  jsonBody: string;
  successField: string;
  failureField: string;
}

export interface OtpSettings {
  otpProvider: "msg91" | "fast2sms" | "twilio" | "custom";
  msg91?: Msg91Config;
  fast2sms?: Fast2SmsConfig;
  twilio?: TwilioConfig;
  custom?: CustomApiConfig;
  otpLength?: number;
  otpExpiry?: number;
  resendTimer?: number;
  maxAttempts?: number;
  blockedPhones?: string[];
  blockedIps?: string[];
}

export const OtpService = {
  generate6DigitOTP(): string {
    return Math.floor(100000 + Math.random() * 900000).toString();
  },

  async getSettings(): Promise<OtpSettings> {
    const data = await cmsAPI.getAdminConfig("auth_settings").catch(() => ({}));
    return {
      otpProvider:
        data?.otpProvider && ["msg91", "fast2sms", "twilio", "custom"].includes(data.otpProvider)
          ? data.otpProvider
          : "msg91",
      msg91: data?.msg91 || { enabled: false, authKey: "", templateId: "", senderId: "", route: "", country: "91" },
      fast2sms: data?.fast2sms || { enabled: false, apiKey: "", senderId: "", route: "otp", language: "english" },
      twilio: data?.twilio || { enabled: false, accountSid: "", authToken: "", messagingServiceSid: "", phoneNumber: "" },
      custom: data?.custom || { enabled: false, baseUrl: "", headers: "{}", jsonBody: "{}", successField: "", failureField: "" },
      otpLength: data?.otpLength || 6,
      otpExpiry: data?.otpExpiry || 5,
      resendTimer: data?.resendTimer || 60,
      maxAttempts: data?.maxAttempts || 3,
      blockedPhones: data?.blockedPhones || [],
      blockedIps: data?.blockedIps || [],
    };
  },

  async saveSettings(settings: Partial<OtpSettings>): Promise<OtpSettings> {
    const saved = await cmsAPI.saveConfig("auth_settings", settings, true);
    return saved;
  },

  async verifyOtp(
    phone: string,
    code: string
  ): Promise<{ success: boolean; provider: string; verificationProof?: string; error?: string }> {
    const sanitizedPhone = phone.trim().replace(/[^0-9+]/g, "");
    const res = await apiFetch("/api/otp/verify-mobile", {
      method: "POST",
      body: JSON.stringify({ phone: sanitizedPhone, code: code.trim() }),
    });
    return {
      success: true,
      provider: res?.provider || "server",
      verificationProof: res?.verificationProof,
    };
  },

  generateOTP(length: number = 6): string {
    if (length === 4) {
      return Math.floor(1000 + Math.random() * 9000).toString();
    }
    return Math.floor(100000 + Math.random() * 900000).toString();
  },

  async sendOtp(
    phone: string
  ): Promise<{ success: boolean; provider: string; responseTime: number; response?: any; error?: string }> {
    const startTime = Date.now();
    const sanitizedPhone = phone.trim().replace(/[^0-9+]/g, "");
    const res = await apiFetch("/api/otp/send-mobile", {
      method: "POST",
      body: JSON.stringify({ phone: sanitizedPhone }),
    });
    const responseTime = Date.now() - startTime;
    return {
      success: true,
      provider: res?.provider || "server",
      responseTime,
      response: res,
    };
  },
};
