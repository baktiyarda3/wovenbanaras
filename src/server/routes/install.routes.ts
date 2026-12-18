import { Router, Request, Response } from 'express';
import { prisma, reloadPrismaClient } from '../prisma';
import mysql from 'mysql2/promise';
import bcrypt from 'bcryptjs';
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

const router = Router();
const INSTALL_LOCK_FILE = path.join(process.cwd(), '.installed');

// Helper to sanitize error messages (prevent leaking passwords/URIs)
function sanitizeErrorMessage(error: any): string {
  let msg = typeof error === 'string' ? error : error?.message || 'An unknown error occurred';
  // Strip out any passwords from mysql:// URLs or credentials
  msg = msg.replace(/mysql:\/\/[^@]+@/g, 'mysql://****:****@');
  msg = msg.replace(/password:?\s*['"]?[^'"]+['"]?/gi, 'password: ****');
  return msg;
}

// Helper to check if installation is completed
async function checkIsInstalled(): Promise<boolean> {
  if (fs.existsSync(INSTALL_LOCK_FILE)) {
    return true;
  }
  try {
    const settingsRow = await prisma.settings.findFirst({ where: { deletedAt: null } });
    const json = (settingsRow?.settingsJson as Record<string, any> | null) || null;
    if (json?.isInstalled) {
      return true;
    }
  } catch (e) {
    // If table doesn't exist or DB is unavailable yet, it's not installed
  }
  return false;
}

// Helper to build MySQL connection string
function buildDatabaseUrl(host: string, port: string | number, dbName: string, user: string, pass: string): string {
  const encodedUser = encodeURIComponent(user);
  const encodedPass = encodeURIComponent(pass);
  const cleanHost = host.trim();
  const cleanPort = port || 3306;
  const cleanDb = dbName.trim();
  return `mysql://${encodedUser}:${encodedPass}@${cleanHost}:${cleanPort}/${cleanDb}`;
}

// Helper to safely write or update .env file
function updateEnvFile(key: string, value: string): boolean {
  try {
    const envPath = path.join(process.cwd(), '.env');
    let envContent = '';
    if (fs.existsSync(envPath)) {
      envContent = fs.readFileSync(envPath, 'utf8');
    }

    const regex = new RegExp(`^${key}=.*$`, 'm');
    if (regex.test(envContent)) {
      envContent = envContent.replace(regex, `${key}="${value}"`);
    } else {
      envContent += `\n${key}="${value}"\n`;
    }

    fs.writeFileSync(envPath, envContent, 'utf8');
    return true;
  } catch (e) {
    console.warn('Could not write to .env file:', e);
    return false;
  }
}

// GET /api/install/status
router.get('/status', async (req: Request, res: Response) => {
  try {
    const isInstalled = await checkIsInstalled();
    const envDbUrl = process.env.DATABASE_URL || '';
    let isDbConnected = false;
    let dbHost = null;
    let dbName = null;
    let dbUser = null;
    let hasAdmin = false;

    if (envDbUrl) {
      try {
        const urlObj = new URL(envDbUrl);
        dbHost = urlObj.hostname;
        dbName = urlObj.pathname.replace(/^\//, '');
        dbUser = urlObj.username;

        // Try querying prisma to verify connection
        await prisma.$queryRaw`SELECT 1`;
        isDbConnected = true;

        const adminCount = await prisma.admin.count();
        hasAdmin = adminCount > 0;
      } catch (e) {
        isDbConnected = false;
      }
    }

    // Check environment write capability
    let envWritable = false;
    try {
      const testEnv = path.join(process.cwd(), '.env');
      if (fs.existsSync(testEnv)) {
        fs.accessSync(testEnv, fs.constants.W_OK);
        envWritable = true;
      } else {
        fs.accessSync(process.cwd(), fs.constants.W_OK);
        envWritable = true;
      }
    } catch (e) {
      envWritable = false;
    }

    return res.json({
      success: true,
      isInstalled,
      isDbConnected,
      dbHost,
      dbName,
      dbUser,
      hasAdmin,
      nodeVersion: process.version,
      prismaAvailable: true,
      envWritable,
      databaseUrlSet: !!envDbUrl,
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: sanitizeErrorMessage(error),
    });
  }
});

// POST /api/install/test-db
router.post('/test-db', async (req: Request, res: Response) => {
  try {
    const isInstalled = await checkIsInstalled();
    if (isInstalled) {
      return res.status(403).json({
        success: false,
        error: 'Application is already installed.',
      });
    }

    const { host, port, database, username, password, databaseUrl } = req.body;

    let targetHost = host || 'localhost';
    let targetPort = parseInt(port, 10) || 3306;
    let targetDb = database || '';
    let targetUser = username || 'root';
    let targetPass = password || '';

    if (databaseUrl && typeof databaseUrl === 'string' && databaseUrl.startsWith('mysql://')) {
      try {
        const url = new URL(databaseUrl);
        targetHost = url.hostname || 'localhost';
        targetPort = parseInt(url.port, 10) || 3306;
        targetDb = url.pathname.replace(/^\//, '');
        targetUser = decodeURIComponent(url.username || '');
        targetPass = decodeURIComponent(url.password || '');
      } catch (e) {
        return res.status(400).json({
          success: false,
          error: 'Invalid DATABASE_URL format. Must be mysql://username:password@host:port/database',
        });
      }
    }

    if (!targetHost || !targetUser || !targetDb) {
      return res.status(400).json({
        success: false,
        error: 'Database Host, Database Name, and Username are required. Please create the empty MySQL database and user manually first.',
      });
    }

    // Test connection directly against the manually created database using mysql2 driver
    try {
      const connection = await mysql.createConnection({
        host: targetHost,
        port: targetPort,
        user: targetUser,
        password: targetPass,
        database: targetDb,
        connectTimeout: 6000,
      });

      await connection.ping();
      await connection.end();

      return res.json({
        success: true,
        message: `Connected successfully to MySQL database '${targetDb}'.`,
        details: {
          host: targetHost,
          port: targetPort,
          database: targetDb,
          user: targetUser,
        },
      });
    } catch (dbErr: any) {
      let friendlyError = sanitizeErrorMessage(dbErr);

      if (dbErr.code === 'ECONNREFUSED') {
        friendlyError = `Could not connect to MySQL server at ${targetHost}:${targetPort}. Ensure your MySQL service is running and reachable from this server.`;
      } else if (dbErr.code === 'ER_ACCESS_DENIED_ERROR') {
        friendlyError = `Access denied for user '${targetUser}' on database '${targetDb}'. Verify the MySQL username, password, and database privileges.`;
      } else if (dbErr.code === 'ER_BAD_DB_ERROR') {
        friendlyError = `Database '${targetDb}' does not exist or user '${targetUser}' lacks access to it. Please create this empty MySQL database and grant privileges to '${targetUser}' in your hosting control panel or phpMyAdmin first.`;
      } else if (dbErr.code === 'ENOTFOUND') {
        friendlyError = `Host '${targetHost}' could not be resolved. Please check the database host address.`;
      }

      return res.status(400).json({
        success: false,
        error: friendlyError,
      });
    }
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: sanitizeErrorMessage(error),
    });
  }
});

// POST /api/install/init-db
router.post('/init-db', async (req: Request, res: Response) => {
  try {
    const isInstalled = await checkIsInstalled();
    if (isInstalled) {
      return res.status(403).json({
        success: false,
        error: 'Application is already installed.',
      });
    }

    const { host, port, database, username, password, databaseUrl } = req.body;

    let dbUrl = databaseUrl;
    if (!dbUrl) {
      if (!host || !database || !username) {
        return res.status(400).json({
          success: false,
          error: 'Database connection parameters (host, database, username) are required.',
        });
      }
      dbUrl = buildDatabaseUrl(host, port || 3306, database, username, password || '');
    }

    // Verify the manually created MySQL database exists and is reachable before pushing schema
    const parsedUrl = new URL(dbUrl);
    const dbName = parsedUrl.pathname.replace(/^\//, '');
    if (!dbName) {
      return res.status(400).json({
        success: false,
        error: 'Database name is required in the connection URL.',
      });
    }

    try {
      const verifyConn = await mysql.createConnection({
        host: parsedUrl.hostname,
        port: parseInt(parsedUrl.port, 10) || 3306,
        user: decodeURIComponent(parsedUrl.username),
        password: decodeURIComponent(parsedUrl.password),
        database: dbName,
        connectTimeout: 6000,
      });
      await verifyConn.ping();
      await verifyConn.end();
    } catch (verifyErr: any) {
      const msg =
        verifyErr?.code === 'ER_BAD_DB_ERROR'
          ? `Database '${dbName}' does not exist yet. Create the empty database and user manually first before running table initialization.`
          : `Could not connect to database '${dbName}': ${sanitizeErrorMessage(verifyErr)}`;
      return res.status(400).json({
        success: false,
        error: msg,
      });
    }

    // Set process environment variable
    process.env.DATABASE_URL = dbUrl;

    // Save to .env file if writable
    const envUpdated = updateEnvFile('DATABASE_URL', dbUrl);

    // Synchronize Prisma schema with MySQL database
    try {
      execSync('npx prisma db push --skip-generate', {
        env: { ...process.env, DATABASE_URL: dbUrl },
        stdio: 'pipe',
        timeout: 60000,
      });
    } catch (prismaErr: any) {
      console.error('Prisma db push output:', prismaErr.stdout?.toString(), prismaErr.stderr?.toString());
      return res.status(500).json({
        success: false,
        error: `Database schema initialization failed: ${sanitizeErrorMessage(prismaErr.stderr?.toString() || prismaErr.message)}`,
      });
    }

    // Reinitialize live PrismaClient instance to use the new MySQL DATABASE_URL
    await reloadPrismaClient(dbUrl);

    return res.json({
      success: true,
      message: 'Database schema initialized successfully!',
      envSaved: envUpdated,
      generatedDatabaseUrl: dbUrl.replace(/mysql:\/\/[^@]+@/, 'mysql://****:****@'),
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: sanitizeErrorMessage(error),
    });
  }
});

// POST /api/install/create-admin
router.post('/create-admin', async (req: Request, res: Response) => {
  try {
    const isInstalled = await checkIsInstalled();
    if (isInstalled) {
      return res.status(403).json({
        success: false,
        error: 'Application is already installed.',
      });
    }

    const { name, firstName, lastName, email, password, confirmPassword } = req.body;

    if (!email || !email.includes('@')) {
      return res.status(400).json({
        success: false,
        error: 'Please enter a valid email address.',
      });
    }

    if (!password || password.length < 8) {
      return res.status(400).json({
        success: false,
        error: 'Password must be at least 8 characters long.',
      });
    }

    // Password strength check (contains letter & number)
    const hasLetter = /[a-zA-Z]/.test(password);
    const hasNumber = /[0-9]/.test(password);
    if (!hasLetter || !hasNumber) {
      return res.status(400).json({
        success: false,
        error: 'Password must contain both letters and numbers for security.',
      });
    }

    if (confirmPassword && password !== confirmPassword) {
      return res.status(400).json({
        success: false,
        error: 'Password and Confirm Password do not match.',
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Check if an admin already exists to prevent duplicate creation
    const existingAdminCount = await prisma.admin.count();
    if (existingAdminCount > 0) {
      return res.status(400).json({
        success: false,
        error: 'An administrator account already exists in the system.',
      });
    }

    // Derive names
    let fName = firstName?.trim();
    let lName = lastName?.trim();
    if (!fName) {
      const parts = (name || 'Admin User').trim().split(' ');
      fName = parts[0] || 'Admin';
      lName = parts.slice(1).join(' ') || 'User';
    }

    // Ensure SUPER_ADMIN Role exists
    let role = await prisma.role.findUnique({ where: { name: 'SUPER_ADMIN' } });
    if (!role) {
      role = await prisma.role.create({
        data: {
          name: 'SUPER_ADMIN',
          description: 'Full system administrative access',
        },
      });
    }

    // Hash password securely with bcrypt
    const passwordHash = await bcrypt.hash(password, 10);

    // Create Admin record
    const admin = await prisma.admin.create({
      data: {
        email: normalizedEmail,
        passwordHash,
        firstName: fName,
        lastName: lName || 'Administrator',
        roleId: role.id,
        isActive: true,
      },
    });

    // Also create corresponding User record for standard login if not existing
    const existingUser = await prisma.user.findUnique({ where: { email: normalizedEmail } });
    if (!existingUser) {
      await prisma.user.create({
        data: {
          email: normalizedEmail,
          passwordHash,
          firstName: fName,
          lastName: lName || 'Administrator',
          role: 'CUSTOMER',
          isActive: true,
          isEmailVerified: true,
        },
      });
    }

    return res.json({
      success: true,
      message: 'Administrator account created successfully!',
      admin: {
        id: admin.id,
        email: admin.email,
        name: `${admin.firstName} ${admin.lastName}`,
      },
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: sanitizeErrorMessage(error),
    });
  }
});

// POST /api/install/save-settings
router.post('/save-settings', async (req: Request, res: Response) => {
  try {
    const isInstalled = await checkIsInstalled();
    if (isInstalled) {
      return res.status(403).json({
        success: false,
        error: 'Application is already installed.',
      });
    }

    const { storeName, storeUrl, adminEmail, currency, country, timezone } = req.body;

    const generalSettings = {
      storeName: storeName || 'Woven Banaras',
      storeUrl: storeUrl || '',
      supportEmail: adminEmail || 'support@wovenbanarassarees.com',
      phoneNumber: '+91 98765 43210',
    };

    const localizationSettings = {
      defaultCurrency: currency || 'INR',
      currencySymbol: currency === 'USD' ? '$' : '₹',
      defaultCountry: country || 'India',
      timezone: timezone || 'Asia/Kolkata',
    };

    // Persist into relational Settings table
    const existingSettings = await prisma.settings.findFirst({ where: { deletedAt: null } });
    const mergedJson = {
      ...((existingSettings?.settingsJson as Record<string, any>) || {}),
      general: generalSettings,
      localization: localizationSettings,
    };

    if (existingSettings) {
      await prisma.settings.update({
        where: { id: existingSettings.id },
        data: {
          storeName: generalSettings.storeName,
          supportEmail: generalSettings.supportEmail,
          supportPhone: generalSettings.phoneNumber,
          currency: localizationSettings.defaultCurrency,
          settingsJson: mergedJson,
        },
      });
    } else {
      await prisma.settings.create({
        data: {
          storeName: generalSettings.storeName,
          supportEmail: generalSettings.supportEmail,
          supportPhone: generalSettings.phoneNumber,
          currency: localizationSettings.defaultCurrency,
          settingsJson: mergedJson,
        },
      });
    }

    // Ensure default StoreConfig entries exist for core storefront modules
    const defaultConfigs: Array<{ key: string; category: string; value: any }> = [
      {
        key: 'store_settings',
        category: 'settings',
        value: {
          general: generalSettings,
          localization: localizationSettings,
        },
      },
      {
        key: 'auth_settings',
        category: 'auth',
        value: {
          enableEmailLogin: true,
          enablePhoneLogin: true,
          enableEmailOtp: false,
          enableSmsOtp: false,
          requireVerification: false,
          updatedAt: new Date().toISOString(),
        },
      },
      {
        key: 'shipping_settings',
        category: 'shipping',
        value: {
          freeShippingThreshold: 2999,
          defaultShippingCost: 150,
          enableCod: true,
          codCharge: 0,
          defaultEstimatedDays: '3-5 business days',
        },
      },
      {
        key: 'loyalty_settings',
        category: 'loyalty',
        value: {
          enabled: true,
          pointsPerCurrencyUnit: 10,
          pointValueInCurrency: 1,
          minRedeemPoints: 100,
          referralBonusPoints: 250,
        },
      },
      {
        key: 'search_settings',
        category: 'search',
        value: {
          enabled: true,
          fuzzyMatch: true,
          maxSuggestions: 8,
          trackHistory: true,
        },
      },
    ];

    for (const cfg of defaultConfigs) {
      await prisma.storeConfig.upsert({
        where: { key: cfg.key },
        update: cfg.key === 'store_settings' ? { value: cfg.value } : {},
        create: {
          key: cfg.key,
          category: cfg.category,
          value: cfg.value,
        },
      });
    }

    return res.json({
      success: true,
      message: 'Application settings saved successfully!',
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: sanitizeErrorMessage(error),
    });
  }
});

// POST /api/install/complete
router.post('/complete', async (req: Request, res: Response) => {
  try {
    const alreadyInstalled = await checkIsInstalled();
    if (alreadyInstalled) {
      return res.status(403).json({
        success: false,
        error: 'Application is already installed.',
      });
    }

    const installedAt = new Date().toISOString();
    const existingSettings = await prisma.settings.findFirst({ where: { deletedAt: null } });
    const mergedJson = {
      ...((existingSettings?.settingsJson as Record<string, any>) || {}),
      isInstalled: true,
      installedAt,
    };

    if (existingSettings) {
      await prisma.settings.update({
        where: { id: existingSettings.id },
        data: { settingsJson: mergedJson },
      });
    } else {
      await prisma.settings.create({
        data: {
          storeName: 'Woven Banaras',
          supportEmail: 'support@wovenbanarassarees.com',
          settingsJson: mergedJson,
        },
      });
    }

    // Write installation lock file to disk
    try {
      fs.writeFileSync(INSTALL_LOCK_FILE, JSON.stringify({ isInstalled: true, installedAt }), 'utf8');
    } catch (e) {
      console.warn('Could not write .installed lock file:', e);
    }

    return res.json({
      success: true,
      message: 'Installation completed successfully! The application is now fully configured.',
    });
  } catch (error: any) {
    return res.status(500).json({
      success: false,
      error: sanitizeErrorMessage(error),
    });
  }
});

export default router;
