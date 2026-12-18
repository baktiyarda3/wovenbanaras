import express from "express";
import path from "path";
import crypto from "crypto";
import nodemailer from "nodemailer";
import dotenv from "dotenv";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

import authRoutes from "./src/server/routes/auth.routes";
import userRoutes from "./src/server/routes/user.routes";
import productRoutes from "./src/server/routes/product.routes";
import categoryRoutes from "./src/server/routes/category.routes";
import cartRoutes from "./src/server/routes/cart.routes";
import wishlistRoutes from "./src/server/routes/wishlist.routes";
import orderRoutes from "./src/server/routes/order.routes";
import reviewRoutes from "./src/server/routes/review.routes";
import couponRoutes from "./src/server/routes/coupon.routes";
import giftCardRoutes from "./src/server/routes/giftCard.routes";
import supportRoutes from "./src/server/routes/support.routes";
import cmsRoutes from "./src/server/routes/cms.routes";
import adminRoutes from "./src/server/routes/admin.routes";
import mediaRoutes from "./src/server/routes/media.routes";
import uploadRoutes from "./src/server/routes/upload.routes";
import paymentRoutes from "./src/server/routes/payment.routes";
import installRoutes from "./src/server/routes/install.routes";
import shippingRoutes from "./src/server/routes/shipping.routes";
import inventoryRoutes from "./src/server/routes/inventory.routes";
import loyaltyRoutes from "./src/server/routes/loyalty.routes";
import interactionRoutes from "./src/server/routes/interaction.routes";
import searchRoutes from "./src/server/routes/search.routes";
import seoRoutes from "./src/server/routes/seo.routes";
import notificationRoutes from "./src/server/routes/notification.routes";
import backupRoutes from "./src/server/routes/backup.routes";
import marketingRoutes from "./src/server/routes/marketing.routes";
import reportRoutes from "./src/server/routes/report.routes";

import { rateLimiter } from "./src/server/middlewares/rateLimit.middleware";
import { errorHandler } from "./src/server/middlewares/errorHandler.middleware";
import { requireAdmin } from "./src/server/middlewares/auth.middleware";
import { prisma, isDbConnectionError } from "./src/server/prisma";
import { signVerificationProof } from "./src/server/utils/jwt";

// Initialize environment variables
dotenv.config({ override: true });

let aiClient: GoogleGenAI | null = null;

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === "") {
    throw new Error(
      "GEMINI_API_KEY is not configured on this server. Please configure GEMINI_API_KEY in environment secrets."
    );
  }
  if (!aiClient) {
    aiClient = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    });
  }
  return aiClient;
}

const __filename_resolved =
  typeof __filename !== "undefined" ? __filename : fileURLToPath(import.meta.url);
const __dirname_resolved =
  typeof __dirname !== "undefined" ? __dirname : path.dirname(__filename_resolved);

const DEFAULT_EMAIL_OTP_SETTINGS = {
  enabled: false,
  expiryTime: 5,
  otpLength: 6,
  resendTimer: 60,
  maxAttempts: 5,
  developerMode: false,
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
  `,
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
  sesRegion: "us-east-1",
};

const app = express();
const PORT = 3000;

// Security Headers Middleware
app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("X-Frame-Options", "SAMEORIGIN");
  res.setHeader("X-XSS-Protection", "1; mode=block");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  if (process.env.NODE_ENV === "production") {
    res.setHeader("Strict-Transport-Security", "max-age=31536000; includeSubDomains");
  }
  next();
});

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));
app.use(express.static(path.join(process.cwd(), "public")));

// ==========================================
// HEALTH CHECK ENDPOINT
// ==========================================
app.get("/api/health", async (req, res) => {
  const checkDb = req.query.db === "true";
  if (checkDb) {
    try {
      await prisma.$queryRaw`SELECT 1`;
      return res.json({
        status: "ok",
        database: "connected",
        service: "Woven Banaras API Engine",
        timestamp: new Date().toISOString(),
        environment: process.env.NODE_ENV || "development",
        uptimeSeconds: Math.floor(process.uptime()),
      });
    } catch (error: any) {
      return res.status(503).json({
        status: "degraded",
        database: "disconnected",
        code: "DATABASE_UNAVAILABLE",
        error: error.message || "MySQL database unavailable",
        timestamp: new Date().toISOString(),
      });
    }
  }

  return res.json({
    status: "ok",
    service: "Woven Banaras API Engine",
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || "development",
    uptimeSeconds: Math.floor(process.uptime()),
  });
});

app.use("/api", rateLimiter);

// ==========================================
// MYSQL-BACKED OTP & DIAGNOSTICS ENDPOINTS
// ==========================================

// 1. GET EMAIL OTP SETTINGS (ADMIN ONLY)
app.get("/api/otp/settings", requireAdmin, async (_req, res) => {
  try {
    const cfg = await prisma.storeConfig.findUnique({
      where: { key: "email_otp_settings" },
    });
    if (cfg && cfg.value && typeof cfg.value === "object") {
      return res.json({ ...DEFAULT_EMAIL_OTP_SETTINGS, ...(cfg.value as any) });
    }
    return res.json(DEFAULT_EMAIL_OTP_SETTINGS);
  } catch (error: any) {
    console.error("Error loading email OTP settings:", error);
    if (isDbConnectionError(error)) {
      return res.status(503).json({ success: false, code: "DATABASE_UNAVAILABLE", error: error.message });
    }
    return res.status(500).json({ error: error.message || "Failed to load Email OTP settings." });
  }
});

// 2. SAVE EMAIL OTP SETTINGS (ADMIN ONLY)
app.post("/api/otp/settings", requireAdmin, async (req, res) => {
  try {
    const existing = await prisma.storeConfig.findUnique({
      where: { key: "email_otp_settings" },
    });
    const merged = existing
      ? { ...(existing.value as any), ...(req.body || {}) }
      : { ...DEFAULT_EMAIL_OTP_SETTINGS, ...(req.body || {}) };

    await prisma.storeConfig.upsert({
      where: { key: "email_otp_settings" },
      update: { value: merged, category: "auth" },
      create: { key: "email_otp_settings", category: "auth", value: merged },
    });

    return res.json({ success: true, message: "Email OTP settings saved successfully." });
  } catch (error: any) {
    console.error("Error saving email OTP settings:", error);
    if (isDbConnectionError(error)) {
      return res.status(503).json({ success: false, code: "DATABASE_UNAVAILABLE", error: error.message });
    }
    return res.status(500).json({ error: error.message || "Failed to save Email OTP settings." });
  }
});

// 3. GENERATE & DISPATCH EMAIL OTP
app.post("/api/otp/send-email", async (req, res) => {
  const { email } = req.body;
  if (!email || typeof email !== "string" || !email.includes("@")) {
    return res.status(400).json({ error: "Please enter a valid email address." });
  }

  const sanitizedEmail = email.trim().toLowerCase();
  const startTime = Date.now();
  const rawIp = req.ip || req.headers["x-forwarded-for"] || req.socket.remoteAddress || "";
  const clientIpStr = typeof rawIp === "string" ? rawIp : String(rawIp);

  try {
    const [authCfg, settingsCfg] = await Promise.all([
      prisma.storeConfig.findUnique({ where: { key: "auth_settings" } }),
      prisma.storeConfig.findUnique({ where: { key: "email_otp_settings" } }),
    ]);

    const authSettings = (authCfg?.value as any) || {};
    if (Array.isArray(authSettings.blockedEmails) && authSettings.blockedEmails.includes(sanitizedEmail)) {
      return res.status(403).json({
        error: "This email address is temporarily blocked from access. Please contact administrator.",
      });
    }
    if (
      Array.isArray(authSettings.blockedIps) &&
      authSettings.blockedIps.some((ip: string) => ip && clientIpStr.includes(ip))
    ) {
      return res.status(403).json({
        error: "Access denied. Your IP address has been flagged for security violations.",
      });
    }

    const settings = settingsCfg?.value
      ? { ...DEFAULT_EMAIL_OTP_SETTINGS, ...(settingsCfg.value as any) }
      : { ...DEFAULT_EMAIL_OTP_SETTINGS, enabled: authSettings.emailOtp ?? false };

    if (!settings.enabled && authSettings.emailOtp !== true) {
      return res.status(403).json({ error: "Email OTP authentication is currently disabled." });
    }

    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

    const [latestOtp, dispatchesLastHour] = await Promise.all([
      prisma.otpVerification.findFirst({
        where: { identifier: sanitizedEmail, channel: "EMAIL" },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.notificationHistory.count({
        where: {
          channel: "EMAIL_OTP",
          recipient: sanitizedEmail,
          createdAt: { gte: oneHourAgo },
        },
      }),
    ]);

    if (latestOtp) {
      const secondsSinceLast = (now.getTime() - latestOtp.updatedAt.getTime()) / 1000;
      const cooldown = Number(settings.resendTimer || 60);
      if (secondsSinceLast < cooldown) {
        return res.status(429).json({
          error: `Please wait ${Math.ceil(cooldown - secondsSinceLast)} seconds before requesting another code.`,
        });
      }
    }

    if (dispatchesLastHour >= 10) {
      return res.status(429).json({
        error: "Maximum request frequency exceeded. Please try again in an hour.",
      });
    }

    const length = Number(settings.otpLength || 6) === 4 ? 4 : 6;
    const otpCode =
      length === 4
        ? String(crypto.randomInt(1000, 9999))
        : String(crypto.randomInt(100000, 999999));

    const expiryMinutes = Number(settings.expiryTime || 5);
    const expiresAt = new Date(now.getTime() + expiryMinutes * 60 * 1000);
    const maxAttempts = Number(settings.maxAttempts || 5);

    let mailSent = false;
    let errorDetail: string | null = null;

    const activeProvider = settings.provider || process.env.EMAIL_PROVIDER || "smtp";
    const senderAddress =
      settings.senderAddress || process.env.SENDER_EMAIL || process.env.SMTP_USER || "noreply@wovenbanaras.com";
    const senderName = settings.senderName || process.env.SENDER_NAME || "Woven Banaras";
    const resendApiKey = settings.resendApiKey || settings.apiKey || process.env.RESEND_API_KEY;
    const smtpHost = settings.smtpHost || process.env.SMTP_HOST;
    const smtpPort = settings.smtpPort || process.env.SMTP_PORT || "587";
    const smtpUser = settings.smtpUser || process.env.SMTP_USER;
    const smtpPass = settings.smtpPass || process.env.SMTP_PASS;
    const senderDomain = senderAddress.includes("@") ? senderAddress.split("@")[1] : "invalid";

    const diagnostics: any = {
      provider: activeProvider,
      senderAddress,
      senderName,
      senderDomain,
      envCheck: {
        resendApiKeyConfigured: !!resendApiKey,
        smtpHostConfigured: !!smtpHost,
        smtpUserConfigured: !!smtpUser,
        smtpPassConfigured: !!smtpPass,
        fromEnvVars: {
          RESEND_API_KEY: !!process.env.RESEND_API_KEY,
          SMTP_HOST: !!process.env.SMTP_HOST,
          SENDER_EMAIL: !!process.env.SENDER_EMAIL,
        },
      },
      networkStatus: "pending",
      statusCode: null,
      exactProviderError: null,
      rawResponseBody: null,
    };

    try {
      if (activeProvider === "smtp") {
        if (!smtpHost || !smtpUser || !smtpPass) {
          diagnostics.exactProviderError = `SMTP Credentials Missing: Host (${!!smtpHost}), User (${!!smtpUser}), Password (${!!smtpPass}). Check Admin -> Settings -> Authentication or environment variables.`;
          throw new Error(diagnostics.exactProviderError);
        }
        try {
          const transporter = nodemailer.createTransport({
            host: smtpHost,
            port: parseInt(String(smtpPort), 10),
            secure:
              settings.smtpSecure !== undefined
                ? Boolean(settings.smtpSecure)
                : process.env.SMTP_SECURE === "true",
            auth: { user: smtpUser, pass: smtpPass },
            connectionTimeout: 10000,
          });
          const info = await transporter.sendMail({
            from: `"${senderName}" <${senderAddress}>`,
            to: sanitizedEmail,
            subject: settings.emailSubject || "Your Woven Banaras Verification Code",
            html: (settings.emailTemplate || "Your OTP code is: {otp}").replace("{otp}", otpCode),
          });
          mailSent = true;
          diagnostics.networkStatus = "200_OK";
          diagnostics.statusCode = 200;
          diagnostics.rawResponseBody = info;
        } catch (smtpErr: any) {
          diagnostics.networkStatus = smtpErr.code || "SMTP_FAILED";
          diagnostics.statusCode = smtpErr.responseCode || 500;
          diagnostics.rawResponseBody = {
            code: smtpErr.code,
            command: smtpErr.command,
            response: smtpErr.response,
            message: smtpErr.message,
          };
          if (smtpErr.code === "EAUTH") {
            diagnostics.exactProviderError = `SMTP Authentication Error (EAUTH): Invalid SMTP username or password for '${smtpUser}'. (${smtpErr.message})`;
          } else if (
            smtpErr.code === "ENOTFOUND" ||
            smtpErr.code === "ETIMEDOUT" ||
            smtpErr.code === "ECONNREFUSED"
          ) {
            diagnostics.exactProviderError = `SMTP Network Error (${smtpErr.code}): Unable to reach server ${smtpHost}:${smtpPort}. (${smtpErr.message})`;
          } else {
            diagnostics.exactProviderError = `SMTP Exception (${smtpErr.code || "UNKNOWN"}): ${smtpErr.message || "Connection refused."}`;
          }
          throw new Error(diagnostics.exactProviderError);
        }
      } else if (activeProvider === "resend") {
        if (!resendApiKey || String(resendApiKey).trim() === "") {
          diagnostics.exactProviderError =
            "Resend API Key Missing: RESEND_API_KEY is not set in settings or environment variables.";
          throw new Error(diagnostics.exactProviderError);
        }
        const resp = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${String(resendApiKey).trim()}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            from: `"${senderName}" <${senderAddress}>`,
            to: [sanitizedEmail],
            subject: settings.emailSubject || "Your Woven Banaras Verification Code",
            html: (settings.emailTemplate || "Your OTP code is: {otp}").replace("{otp}", otpCode),
          }),
        });
        diagnostics.statusCode = resp.status;
        const bodyText = await resp.text();
        let bodyJson: any = null;
        try {
          bodyJson = JSON.parse(bodyText);
        } catch {}
        diagnostics.rawResponseBody = bodyJson || bodyText;
        if (resp.ok) {
          mailSent = true;
          diagnostics.networkStatus = "200_OK";
        } else {
          diagnostics.networkStatus = `HTTP_${resp.status}`;
          const resendMsg = bodyJson?.message || bodyText || `HTTP ${resp.status}`;
          const resendName = bodyJson?.name || "ResendError";
          diagnostics.exactProviderError = `Resend API Error (${resp.status} - ${resendName}): ${resendMsg}`;
          throw new Error(diagnostics.exactProviderError);
        }
      } else if (activeProvider === "sendgrid") {
        const apiKey = settings.sendgridApiKey || settings.apiKey || process.env.SENDGRID_API_KEY;
        if (!apiKey || String(apiKey).trim() === "") {
          diagnostics.exactProviderError = "SendGrid API Key Missing: SENDGRID_API_KEY is missing.";
          throw new Error(diagnostics.exactProviderError);
        }
        const resp = await fetch("https://api.sendgrid.com/v3/mail/send", {
          method: "POST",
          headers: {
            Authorization: `Bearer ${String(apiKey).trim()}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            personalizations: [{ to: [{ email: sanitizedEmail }] }],
            from: { email: senderAddress, name: senderName },
            subject: settings.emailSubject || "Your Woven Banaras Verification Code",
            content: [
              {
                type: "text/html",
                value: (settings.emailTemplate || "Your OTP code is: {otp}").replace("{otp}", otpCode),
              },
            ],
          }),
        });
        diagnostics.statusCode = resp.status;
        const bodyText = await resp.text();
        diagnostics.rawResponseBody = bodyText;
        if (resp.ok) {
          mailSent = true;
          diagnostics.networkStatus = "200_OK";
        } else {
          diagnostics.networkStatus = `HTTP_${resp.status}`;
          diagnostics.exactProviderError = `SendGrid Error (${resp.status}): ${bodyText || "SendGrid returned error."}`;
          throw new Error(diagnostics.exactProviderError);
        }
      } else if (activeProvider === "mailgun") {
        const mgApiKey = settings.mailgunApiKey || process.env.MAILGUN_API_KEY;
        const mgDomain = settings.mailgunDomain || process.env.MAILGUN_DOMAIN;
        if (!mgApiKey || !mgDomain) {
          diagnostics.exactProviderError = "Mailgun API Key or Domain Missing.";
          throw new Error(diagnostics.exactProviderError);
        }
        const authHeader = "Basic " + Buffer.from(`api:${mgApiKey}`).toString("base64");
        const form = new URLSearchParams();
        form.append("from", `"${senderName}" <${senderAddress}>`);
        form.append("to", sanitizedEmail);
        form.append("subject", settings.emailSubject || "Your Woven Banaras Verification Code");
        form.append("html", (settings.emailTemplate || "Your OTP code is: {otp}").replace("{otp}", otpCode));
        const resp = await fetch(`https://api.mailgun.net/v3/${mgDomain}/messages`, {
          method: "POST",
          headers: {
            Authorization: authHeader,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: form.toString(),
        });
        diagnostics.statusCode = resp.status;
        const bodyText = await resp.text();
        diagnostics.rawResponseBody = bodyText;
        if (resp.ok) {
          mailSent = true;
          diagnostics.networkStatus = "200_OK";
        } else {
          diagnostics.networkStatus = `HTTP_${resp.status}`;
          diagnostics.exactProviderError = `Mailgun Error (${resp.status}): ${bodyText}`;
          throw new Error(diagnostics.exactProviderError);
        }
      } else {
        diagnostics.exactProviderError = `Unsupported Email Provider: '${activeProvider}' is not recognized.`;
        throw new Error(diagnostics.exactProviderError);
      }
    } catch (err: any) {
      errorDetail = diagnostics.exactProviderError || err.message || "Email delivery failed.";
      console.error("[Email OTP Delivery Failed]", diagnostics);
    }

    const responseTime = Date.now() - startTime;
    try {
      await prisma.notificationHistory.create({
        data: {
          channel: "EMAIL_OTP",
          recipient: sanitizedEmail,
          title: settings.emailSubject || "Email OTP Verification",
          body: `OTP dispatch via ${activeProvider}`,
          status: mailSent ? "SENT" : "FAILED",
          errorMessage: errorDetail,
          metadata: { provider: activeProvider, responseTime, isTest: false, diagnostics },
        },
      });
    } catch (logErr) {
      console.error("Failed to write email OTP diagnostic log to database:", logErr);
    }

    if (!mailSent) {
      return res.status(500).json({
        success: false,
        error:
          "We were unable to deliver your verification code via email. Please check email provider configuration.",
        providerError: errorDetail,
        diagnostics,
      });
    }

    const hashedOtp = crypto.createHash("sha256").update(otpCode).digest("hex");
    if (latestOtp) {
      await prisma.otpVerification.update({
        where: { id: latestOtp.id },
        data: {
          hashedOtp,
          attempts: 0,
          maxAttempts,
          expiresAt,
          verifiedAt: null,
          ipAddress: clientIpStr,
        },
      });
    } else {
      await prisma.otpVerification.create({
        data: {
          identifier: sanitizedEmail,
          channel: "EMAIL",
          hashedOtp,
          purpose: "LOGIN",
          attempts: 0,
          maxAttempts,
          expiresAt,
          ipAddress: clientIpStr,
        },
      });
    }

    return res.json({
      success: true,
      message: "We've sent a verification code to your email address.",
    });
  } catch (error: any) {
    console.error("General error generating Email OTP:", error);
    if (isDbConnectionError(error)) {
      return res.status(503).json({ success: false, code: "DATABASE_UNAVAILABLE", error: error.message });
    }
    return res.status(500).json({ error: error.message || "Unable to dispatch verification code." });
  }
});

// 4. VERIFY EMAIL OTP
app.post("/api/otp/verify-email", async (req, res) => {
  const { email, code } = req.body;
  if (!email || !code) {
    return res.status(400).json({ error: "Missing required verification fields." });
  }

  const sanitizedEmail = String(email).trim().toLowerCase();
  const rawIp = req.ip || req.headers["x-forwarded-for"] || req.socket.remoteAddress || "";
  const clientIpStr = typeof rawIp === "string" ? rawIp : String(rawIp);

  try {
    const [authCfg, settingsCfg, otpSession] = await Promise.all([
      prisma.storeConfig.findUnique({ where: { key: "auth_settings" } }),
      prisma.storeConfig.findUnique({ where: { key: "email_otp_settings" } }),
      prisma.otpVerification.findFirst({
        where: { identifier: sanitizedEmail, channel: "EMAIL" },
        orderBy: { updatedAt: "desc" },
      }),
    ]);

    const authSettings = (authCfg?.value as any) || {};
    if (Array.isArray(authSettings.blockedEmails) && authSettings.blockedEmails.includes(sanitizedEmail)) {
      return res.status(403).json({
        error: "This email address is temporarily blocked from access. Please contact administrator.",
      });
    }
    if (
      Array.isArray(authSettings.blockedIps) &&
      authSettings.blockedIps.some((ip: string) => ip && clientIpStr.includes(ip))
    ) {
      return res.status(403).json({
        error: "Access denied. Your IP address has been flagged for security violations.",
      });
    }

    if (!otpSession) {
      return res.status(404).json({
        error: "No active verification session found. Please request a new code.",
      });
    }

    const now = new Date();
    if (now.getTime() > otpSession.expiresAt.getTime()) {
      await prisma.otpVerification.deleteMany({
        where: { identifier: sanitizedEmail, channel: "EMAIL" },
      });
      return res.status(410).json({
        error: "The verification code has expired. Please request a new code.",
      });
    }

    const maxAttempts = Number((settingsCfg?.value as any)?.maxAttempts || otpSession.maxAttempts || 5);
    if (otpSession.attempts >= maxAttempts) {
      await prisma.otpVerification.deleteMany({
        where: { identifier: sanitizedEmail, channel: "EMAIL" },
      });
      return res.status(403).json({
        error: "Too many incorrect attempts. Session locked for security. Please request a new code.",
      });
    }

    const hashedInput = crypto.createHash("sha256").update(String(code).trim()).digest("hex");
    if (otpSession.hashedOtp === hashedInput) {
      await prisma.otpVerification.deleteMany({
        where: { identifier: sanitizedEmail, channel: "EMAIL" },
      });
      const verificationProof = signVerificationProof({
        channel: "email",
        identifier: sanitizedEmail,
        purpose: "email_otp",
      });
      return res.json({
        success: true,
        message: "Identity successfully verified.",
        verificationProof,
      });
    }

    const newAttempts = otpSession.attempts + 1;
    const attemptsLeft = maxAttempts - newAttempts;
    if (attemptsLeft <= 0) {
      await prisma.otpVerification.deleteMany({
        where: { identifier: sanitizedEmail, channel: "EMAIL" },
      });
      return res.status(403).json({
        error: "Too many incorrect attempts. This session is now locked.",
      });
    }

    await prisma.otpVerification.update({
      where: { id: otpSession.id },
      data: { attempts: newAttempts },
    });

    return res.status(401).json({
      error: `Invalid verification code. Attempts remaining: ${attemptsLeft}.`,
    });
  } catch (error: any) {
    console.error("Verification error:", error);
    if (isDbConnectionError(error)) {
      return res.status(503).json({ success: false, code: "DATABASE_UNAVAILABLE", error: error.message });
    }
    return res.status(500).json({ error: error.message || "Failed to complete security handshake." });
  }
});

// 4B. GENERATE & DISPATCH MOBILE SMS OTP (REAL PROVIDER ONLY)
app.post("/api/otp/send-mobile", async (req, res) => {
  const { phone } = req.body;
  if (!phone || typeof phone !== "string" || phone.replace(/\D/g, "").length < 8) {
    return res.status(400).json({ error: "Please enter a valid mobile number with country code." });
  }

  const sanitizedPhone = phone.trim().replace(/\s+/g, "");
  const digitsOnly = sanitizedPhone.replace(/\D/g, "");
  const rawIp = req.ip || req.headers["x-forwarded-for"] || req.socket.remoteAddress || "";
  const clientIpStr = typeof rawIp === "string" ? rawIp : String(rawIp);

  try {
    const authCfg = await prisma.storeConfig.findUnique({ where: { key: "auth_settings" } });
    const authSettings = (authCfg?.value as any) || {};

    if (authSettings.mobileOtp === false || authSettings.mobileOtpEnabled === false) {
      return res.status(403).json({ error: "Mobile OTP authentication is currently disabled." });
    }

    if (
      Array.isArray(authSettings.blockedPhones) &&
      authSettings.blockedPhones.some((p: string) => p && digitsOnly.includes(p.replace(/\D/g, "")))
    ) {
      return res.status(403).json({ error: "This mobile number is temporarily blocked." });
    }

    if (
      Array.isArray(authSettings.blockedIps) &&
      authSettings.blockedIps.some((ip: string) => ip && clientIpStr.includes(ip))
    ) {
      return res.status(403).json({ error: "Access denied. Your IP address has been flagged for security violations." });
    }

    const provider = String(authSettings.otpProvider || authSettings.smsProvider || process.env.SMS_PROVIDER || "").toLowerCase();
    const msg91Key = authSettings.msg91?.authKey || authSettings.msg91AuthKey || process.env.MSG91_AUTH_KEY;
    const msg91Template = authSettings.msg91?.templateId || authSettings.msg91TemplateId || process.env.MSG91_TEMPLATE_ID;
    const fast2smsKey = authSettings.fast2sms?.apiKey || authSettings.fast2smsApiKey || process.env.FAST2SMS_API_KEY;
    const twilioSid = authSettings.twilio?.accountSid || authSettings.twilioSid || process.env.TWILIO_ACCOUNT_SID;
    const twilioToken = authSettings.twilio?.authToken || authSettings.twilioToken || process.env.TWILIO_AUTH_TOKEN;
    const twilioFrom = authSettings.twilio?.phoneNumber || authSettings.twilioFrom || process.env.TWILIO_FROM_NUMBER;
    const customUrl = authSettings.custom?.baseUrl || authSettings.customSmsUrl || process.env.SMS_WEBHOOK_URL;
    let customHeaders = authSettings.custom?.headers || authSettings.customSmsHeaders || {};
    if (typeof customHeaders === "string") {
      try {
        customHeaders = JSON.parse(customHeaders);
      } catch {
        customHeaders = {};
      }
    }

    const hasValidProvider =
      (provider === "msg91" && msg91Key && msg91Template) ||
      (provider === "fast2sms" && fast2smsKey) ||
      (provider === "twilio" && twilioSid && twilioToken && twilioFrom) ||
      (provider === "custom" && customUrl);

    if (!hasValidProvider) {
      return res.status(503).json({
        success: false,
        code: "SMS_PROVIDER_NOT_CONFIGURED",
        error: "Mobile SMS OTP provider is not configured with live credentials on the server.",
      });
    }

    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
    const [existing, dispatchesLastHour] = await Promise.all([
      prisma.otpVerification.findFirst({
        where: { identifier: digitsOnly, channel: "SMS" },
        orderBy: { updatedAt: "desc" },
      }),
      prisma.notificationHistory.count({
        where: {
          channel: "SMS_OTP",
          recipient: digitsOnly,
          createdAt: { gte: oneHourAgo },
        },
      }),
    ]);

    const cooldown = Number(authSettings.resendTimer || 60);
    if (existing) {
      const secondsSinceLast = (now.getTime() - existing.updatedAt.getTime()) / 1000;
      if (secondsSinceLast < cooldown) {
        return res.status(429).json({
          error: `Please wait ${Math.ceil(cooldown - secondsSinceLast)} seconds before requesting another SMS code.`,
        });
      }
    }

    if (dispatchesLastHour >= 8) {
      return res.status(429).json({ error: "Maximum SMS OTP request limit reached. Try again later." });
    }

    const otpLength = Number(authSettings.otpLength || 6) === 4 ? 4 : 6;
    const otpCode =
      otpLength === 4 ? String(crypto.randomInt(1000, 9999)) : String(crypto.randomInt(100000, 999999));

    if (provider === "msg91") {
      const resp = await fetch("https://control.msg91.com/api/v5/otp", {
        method: "POST",
        headers: {
          authkey: String(msg91Key),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          template_id: msg91Template,
          mobile: digitsOnly,
          otp: otpCode,
        }),
      });
      if (!resp.ok) {
        const body = await resp.text();
        await prisma.notificationHistory.create({
          data: {
            channel: "SMS_OTP",
            recipient: digitsOnly,
            title: "SMS OTP Dispatch",
            body: `Failed via MSG91`,
            status: "FAILED",
            errorMessage: body,
            metadata: { provider: "msg91" },
          },
        });
        return res.status(502).json({ success: false, error: `MSG91 SMS delivery failed: ${body}` });
      }
    } else if (provider === "fast2sms") {
      const resp = await fetch("https://www.fast2sms.com/dev/bulkV2", {
        method: "POST",
        headers: {
          authorization: String(fast2smsKey),
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          route: "otp",
          variables_values: otpCode,
          numbers: digitsOnly.slice(-10),
        }),
      });
      if (!resp.ok) {
        const body = await resp.text();
        return res.status(502).json({ success: false, error: `Fast2SMS delivery failed: ${body}` });
      }
    } else if (provider === "twilio") {
      const authHeader = "Basic " + Buffer.from(`${twilioSid}:${twilioToken}`).toString("base64");
      const form = new URLSearchParams();
      form.append("To", sanitizedPhone.startsWith("+") ? sanitizedPhone : `+${digitsOnly}`);
      form.append("From", String(twilioFrom));
      form.append("Body", `Your Woven Banaras verification code is: ${otpCode}. Valid for 5 minutes.`);
      const resp = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`, {
        method: "POST",
        headers: {
          Authorization: authHeader,
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: form.toString(),
      });
      if (!resp.ok) {
        const body = await resp.text();
        return res.status(502).json({ success: false, error: `Twilio SMS delivery failed: ${body}` });
      }
    } else if (provider === "custom") {
      const resp = await fetch(String(customUrl), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(typeof customHeaders === "object" ? customHeaders : {}),
        },
        body: JSON.stringify({ phone: sanitizedPhone, otp: otpCode }),
      });
      if (!resp.ok) {
        const body = await resp.text();
        return res.status(502).json({ success: false, error: `Custom SMS webhook failed: ${body}` });
      }
    }

    const hashedOtp = crypto.createHash("sha256").update(otpCode).digest("hex");
    const expiryMinutes = Number(authSettings.otpExpiry || 5);
    const expiresAt = new Date(now.getTime() + expiryMinutes * 60 * 1000);
    const maxAttempts = Number(authSettings.maxAttempts || 5);

    if (existing) {
      await prisma.otpVerification.update({
        where: { id: existing.id },
        data: { hashedOtp, attempts: 0, maxAttempts, expiresAt, verifiedAt: null, ipAddress: clientIpStr },
      });
    } else {
      await prisma.otpVerification.create({
        data: {
          identifier: digitsOnly,
          channel: "SMS",
          hashedOtp,
          purpose: "LOGIN",
          attempts: 0,
          maxAttempts,
          expiresAt,
          ipAddress: clientIpStr,
        },
      });
    }

    await prisma.notificationHistory.create({
      data: {
        channel: "SMS_OTP",
        recipient: digitsOnly,
        title: "SMS OTP Dispatch",
        body: `Dispatched via ${provider.toUpperCase()}`,
        status: "SENT",
        metadata: { provider, phone: sanitizedPhone },
      },
    });

    return res.json({ success: true, provider, message: "Verification code dispatched to your mobile number." });
  } catch (error: any) {
    console.error("Error dispatching mobile OTP:", error);
    if (isDbConnectionError(error)) {
      return res.status(503).json({ success: false, code: "DATABASE_UNAVAILABLE", error: error.message });
    }
    return res.status(500).json({ error: error.message || "Unable to dispatch mobile OTP." });
  }
});

// 4C. VERIFY MOBILE SMS OTP
app.post("/api/otp/verify-mobile", async (req, res) => {
  const { phone, code } = req.body;
  if (!phone || !code) {
    return res.status(400).json({ error: "Missing phone or verification code." });
  }

  const sanitizedPhone = String(phone).trim().replace(/\s+/g, "");
  const digitsOnly = sanitizedPhone.replace(/\D/g, "");

  try {
    const otpSession = await prisma.otpVerification.findFirst({
      where: { identifier: digitsOnly, channel: "SMS" },
      orderBy: { updatedAt: "desc" },
    });

    if (!otpSession) {
      return res.status(404).json({
        error: "No active SMS verification session found. Please request a new code.",
      });
    }

    const now = new Date();
    if (now.getTime() > otpSession.expiresAt.getTime()) {
      await prisma.otpVerification.deleteMany({
        where: { identifier: digitsOnly, channel: "SMS" },
      });
      return res.status(410).json({ error: "The verification code has expired. Please request a new code." });
    }

    if (otpSession.attempts >= otpSession.maxAttempts) {
      await prisma.otpVerification.deleteMany({
        where: { identifier: digitsOnly, channel: "SMS" },
      });
      return res.status(403).json({ error: "Too many incorrect attempts. Please request a new code." });
    }

    const hashedInput = crypto.createHash("sha256").update(String(code).trim()).digest("hex");
    if (otpSession.hashedOtp === hashedInput) {
      await prisma.otpVerification.deleteMany({
        where: { identifier: digitsOnly, channel: "SMS" },
      });
      const verificationProof = signVerificationProof({
        channel: "mobile",
        identifier: sanitizedPhone,
        purpose: "mobile_otp",
      });
      return res.json({ success: true, message: "Mobile number verified.", verificationProof });
    }

    const newAttempts = otpSession.attempts + 1;
    const attemptsLeft = otpSession.maxAttempts - newAttempts;
    if (attemptsLeft <= 0) {
      await prisma.otpVerification.deleteMany({
        where: { identifier: digitsOnly, channel: "SMS" },
      });
      return res.status(403).json({ error: "Too many incorrect attempts. Please request a new code." });
    }

    await prisma.otpVerification.update({
      where: { id: otpSession.id },
      data: { attempts: newAttempts },
    });

    return res.status(401).json({
      error: `Invalid verification code. Attempts remaining: ${attemptsLeft}.`,
    });
  } catch (error: any) {
    console.error("Mobile verification error:", error);
    if (isDbConnectionError(error)) {
      return res.status(503).json({ success: false, code: "DATABASE_UNAVAILABLE", error: error.message });
    }
    return res.status(500).json({ error: error.message || "Failed to verify mobile code." });
  }
});

// 5. TEST EMAIL DISPATCH (ADMIN ONLY)
app.post("/api/otp/test-email", requireAdmin, async (req, res) => {
  const { config, targetEmail } = req.body;
  if (!config || !targetEmail) {
    return res.status(400).json({ error: "Missing configuration or target email address." });
  }

  const startTime = Date.now();
  let errorDetail: string | null = null;
  let sent = false;

  const activeProvider = config.provider || "smtp";
  const senderAddress = config.senderAddress || process.env.SENDER_EMAIL || "noreply@wovenbanaras.com";
  const senderName = config.senderName || "Woven Banaras";
  const senderDomain = senderAddress.includes("@") ? senderAddress.split("@")[1] : "invalid";

  const diagnostics: any = {
    provider: activeProvider,
    senderAddress,
    senderName,
    senderDomain,
    isTest: true,
    envCheck: {
      resendApiKeyConfigured: !!(config.resendApiKey || config.apiKey || process.env.RESEND_API_KEY),
      smtpHostConfigured: !!(config.smtpHost || process.env.SMTP_HOST),
      smtpUserConfigured: !!(config.smtpUser || process.env.SMTP_USER),
      smtpPassConfigured: !!(config.smtpPass || process.env.SMTP_PASS),
    },
    networkStatus: "pending",
    statusCode: null,
    exactProviderError: null,
    rawResponseBody: null,
  };

  try {
    const testOtp = "999888";
    if (activeProvider === "smtp") {
      const host = config.smtpHost || process.env.SMTP_HOST;
      const user = config.smtpUser || process.env.SMTP_USER;
      const pass = config.smtpPass || process.env.SMTP_PASS;
      const port = config.smtpPort || process.env.SMTP_PORT || "587";

      if (!host || !user || !pass) {
        diagnostics.exactProviderError = "SMTP Test Failed: Missing host, username, or password.";
        throw new Error(diagnostics.exactProviderError);
      }

      const transporter = nodemailer.createTransport({
        host,
        port: parseInt(String(port), 10),
        secure: config.smtpSecure !== undefined ? Boolean(config.smtpSecure) : false,
        auth: { user, pass },
        connectionTimeout: 10000,
      });

      const info = await transporter.sendMail({
        from: `"${senderName}" <${senderAddress}>`,
        to: targetEmail,
        subject: `[TEST] ${config.emailSubject || "Test Email Verification"}`,
        html: (config.emailTemplate || "Test OTP: {otp}").replace("{otp}", testOtp),
      });

      sent = true;
      diagnostics.networkStatus = "200_OK";
      diagnostics.statusCode = 200;
      diagnostics.rawResponseBody = info;
    } else if (activeProvider === "resend") {
      const apiKey = config.resendApiKey || config.apiKey || process.env.RESEND_API_KEY;
      if (!apiKey || String(apiKey).trim() === "") {
        diagnostics.exactProviderError = "Resend API Key Missing: Please provide a valid Resend API Key.";
        throw new Error(diagnostics.exactProviderError);
      }
      const resp = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${String(apiKey).trim()}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          from: `"${senderName}" <${senderAddress}>`,
          to: [targetEmail],
          subject: `[TEST] ${config.emailSubject || "Test Email Verification"}`,
          html: (config.emailTemplate || "Test OTP: {otp}").replace("{otp}", testOtp),
        }),
      });
      diagnostics.statusCode = resp.status;
      const bodyText = await resp.text();
      let bodyJson: any = null;
      try {
        bodyJson = JSON.parse(bodyText);
      } catch {}
      diagnostics.rawResponseBody = bodyJson || bodyText;
      if (resp.ok) {
        sent = true;
        diagnostics.networkStatus = "200_OK";
      } else {
        diagnostics.networkStatus = `HTTP_${resp.status}`;
        diagnostics.exactProviderError = `Resend API Error (${resp.status}): ${bodyJson?.message || bodyText}`;
        throw new Error(diagnostics.exactProviderError);
      }
    } else {
      diagnostics.exactProviderError = `Unsupported test provider: ${activeProvider}`;
      throw new Error(diagnostics.exactProviderError);
    }
  } catch (err: any) {
    errorDetail = diagnostics.exactProviderError || err.message || "Failed to deliver test email.";
  }

  const responseTime = Date.now() - startTime;
  try {
    await prisma.notificationHistory.create({
      data: {
        channel: "EMAIL_OTP_TEST",
        recipient: targetEmail,
        title: config.emailSubject || "Test Email Dispatch",
        body: `Test dispatch via ${activeProvider}`,
        status: sent ? "SENT" : "FAILED",
        errorMessage: sent ? null : errorDetail,
        metadata: { provider: activeProvider, responseTime, isTest: true, diagnostics },
      },
    });
  } catch (e) {
    console.error("Error logging test email:", e);
  }

  if (sent) {
    return res.json({
      success: true,
      message: `Test email successfully dispatched to ${targetEmail} via ${activeProvider.toUpperCase()}.`,
      diagnostics,
    });
  }
  return res.status(500).json({
    success: false,
    error: errorDetail || "Failed to dispatch test mail.",
    diagnostics,
  });
});

// 6. GET EMAIL OTP & AUTH LOGS (ADMIN ONLY)
app.get("/api/otp/logs", requireAdmin, async (_req, res) => {
  try {
    const rows = await prisma.notificationHistory.findMany({
      where: { channel: { in: ["EMAIL_OTP", "EMAIL_OTP_TEST", "SMS_OTP"] } },
      take: 50,
      orderBy: { createdAt: "desc" },
    });
    const logs = rows.map((row) => {
      const meta = (row.metadata as any) || {};
      return {
        id: row.id,
        email: row.recipient || "",
        recipient: row.recipient || "",
        channel: row.channel,
        provider: meta.provider || "smtp",
        status: row.status === "SENT" ? "success" : "failed",
        timestamp: row.createdAt.toISOString(),
        responseTime: meta.responseTime,
        error: row.errorMessage || (row.status === "SENT" ? "Delivered cleanly" : "Delivery failed"),
        isTest: Boolean(meta.isTest || row.channel === "EMAIL_OTP_TEST"),
        diagnostics: meta.diagnostics,
      };
    });
    return res.json(logs);
  } catch (error: any) {
    console.error("Error loading email logs:", error);
    if (isDbConnectionError(error)) {
      return res.status(503).json({ success: false, code: "DATABASE_UNAVAILABLE", error: error.message });
    }
    return res.status(500).json({ error: error.message || "Failed to load logs." });
  }
});

// 7. GENERATE AI PROMOTION CAMPAIGN (REAL GEMINI ONLY - NO FAKE FALLBACK)
app.post("/api/ai-promotions/generate", requireAdmin, async (req, res) => {
  const { product, campaignType } = req.body;
  if (!product || !campaignType) {
    return res.status(400).json({ error: "Missing product or campaign type details." });
  }

  try {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey.trim() === "") {
      return res.status(503).json({
        success: false,
        code: "GEMINI_NOT_CONFIGURED",
        error: "GEMINI_API_KEY is not configured on the server.",
      });
    }

    const prompt = `
      You are an elite luxury copywriter and branding expert for "Woven Banaras", a heritage brand specializing in authentic handloom Banarasi silk sarees.
      Generate a promotional campaign for:
      - Name: ${product.name}
      - SKU: ${product.sku}
      - Category: ${product.category || "Banarasi Saree"}
      - Price: ₹${product.price}
      - Fabric: ${product.fabric || "Pure Banarasi Silk"}
      - Weave: ${product.weave || "Traditional Handwoven"}
      - Description: ${product.description || "An exquisite piece of traditional Banarasi art."}
      - Campaign Type: ${campaignType}
    `;

    const response = await getGeminiClient().models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        systemInstruction:
          "You are a professional luxury copywriting AI representing Woven Banaras. Return ONLY a valid JSON object matching the requested schema.",
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            headline: { type: Type.STRING },
            subHeading: { type: Type.STRING },
            cta: { type: Type.STRING },
            shortCaption: { type: Type.STRING },
            longCaption: { type: Type.STRING },
            hashtags: { type: Type.ARRAY, items: { type: Type.STRING } },
            seoKeywords: { type: Type.ARRAY, items: { type: Type.STRING } },
            altText: { type: Type.STRING },
            offerBadge: { type: Type.STRING },
            luxuryTagline: { type: Type.STRING },
          },
          required: [
            "headline",
            "subHeading",
            "cta",
            "shortCaption",
            "longCaption",
            "hashtags",
            "seoKeywords",
            "altText",
            "offerBadge",
            "luxuryTagline",
          ],
        },
      },
    });

    const text = response.text;
    if (!text) {
      return res.status(502).json({ success: false, error: "Empty response returned from Gemini API." });
    }

    return res.json(JSON.parse(text.trim()));
  } catch (error: any) {
    console.error("Gemini promotion generation failed:", error);
    return res.status(502).json({
      success: false,
      error: error.message || "AI campaign generation failed.",
    });
  }
});

// ==========================================
// REST API ROUTES (MySQL + Prisma Backend)
// ==========================================
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/products", productRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/wishlist", wishlistRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/reviews", reviewRoutes);
app.use("/api/coupons", couponRoutes);
app.use("/api/gift-cards", giftCardRoutes);
app.use("/api/support", supportRoutes);
app.use("/api/cms", cmsRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/media", mediaRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/install", installRoutes);
app.use("/api/shipping", shippingRoutes);
app.use("/api/inventory", inventoryRoutes);
app.use("/api/loyalty", loyaltyRoutes);
app.use("/api/interactions", interactionRoutes);
app.use("/api/search", searchRoutes);
app.use("/api/seo", seoRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/backups", backupRoutes);
app.use("/api/marketing", marketingRoutes);
app.use("/api/reports", reportRoutes);

app.all("/api/*", (_req, res) => {
  res.status(404).json({ success: false, error: "API endpoint not found" });
});

app.use(errorHandler);

// ==========================================
// VITE DEV SERVER & PRODUCTION STATICS
// ==========================================
async function bootstrap() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        ...(process.env.DISABLE_HMR === "true" ? { hmr: false } : {}),
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on port ${PORT} in ${process.env.NODE_ENV || "development"} mode.`);
  });
}

bootstrap().catch((err) => {
  console.error("Bootstrap Error:", err);
  process.exit(1);
});
