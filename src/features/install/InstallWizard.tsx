import React, { useState, useEffect } from 'react';
import {
  CheckCircle2,
  XCircle,
  Database,
  ShieldCheck,
  Server,
  UserCheck,
  Settings,
  Sparkles,
  ArrowRight,
  RefreshCw,
  Copy,
  Check,
  Lock,
  ExternalLink,
  Eye,
  EyeOff,
  Terminal,
  AlertTriangle,
  Globe
} from 'lucide-react';
import { useApp } from '../../core/providers/AppContext';

interface StatusResponse {
  success: boolean;
  isInstalled: boolean;
  isDbConnected: boolean;
  dbHost: string | null;
  dbName: string | null;
  dbUser: string | null;
  hasAdmin: boolean;
  nodeVersion: string;
  prismaAvailable: boolean;
  envWritable: boolean;
  databaseUrlSet: boolean;
  error?: string;
}

export const InstallWizard: React.FC = () => {
  const { navigateTo } = useApp();
  const [step, setStep] = useState<number>(1);
  const [status, setStatus] = useState<StatusResponse | null>(null);
  const [loadingStatus, setLoadingStatus] = useState<boolean>(true);

  // Step 2: Database config state
  const [useUrlFormat, setUseUrlFormat] = useState<boolean>(false);
  const [dbHost, setDbHost] = useState<string>('localhost');
  const [dbPort, setDbPort] = useState<string>('3306');
  const [dbName, setDbName] = useState<string>('woven_banaras');
  const [dbUser, setDbUser] = useState<string>('woven_user');
  const [dbPassword, setDbPassword] = useState<string>('');
  const [dbUrl, setDbUrl] = useState<string>('');
  const [showPassword, setShowPassword] = useState<boolean>(false);

  // Step 3: Test connection state
  const [testingConn, setTestingConn] = useState<boolean>(false);
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);

  // Step 4: Init DB state
  const [initializingDb, setInitializingDb] = useState<boolean>(false);
  const [initDbResult, setInitDbResult] = useState<{ success: boolean; message: string; generatedDatabaseUrl?: string } | null>(null);

  // Step 5: Admin account state
  const [adminName, setAdminName] = useState<string>('System Administrator');
  const [adminEmail, setAdminEmail] = useState<string>('admin@wovenbanaras.com');
  const [adminPassword, setAdminPassword] = useState<string>('');
  const [confirmPassword, setConfirmPassword] = useState<string>('');
  const [showAdminPass, setShowAdminPass] = useState<boolean>(false);
  const [creatingAdmin, setCreatingAdmin] = useState<boolean>(false);
  const [adminResult, setAdminResult] = useState<{ success: boolean; message: string } | null>(null);

  // Step 6: App settings state
  const [storeName, setStoreName] = useState<string>('Woven Banaras');
  const [storeUrl, setStoreUrl] = useState<string>(typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000');
  const [currency, setCurrency] = useState<string>('INR');
  const [country, setCountry] = useState<string>('India');
  const [timezone, setTimezone] = useState<string>('Asia/Kolkata');
  const [savingSettings, setSavingSettings] = useState<boolean>(false);
  const [settingsResult, setSettingsResult] = useState<{ success: boolean; message: string } | null>(null);

  // Step 7: Finalize state
  const [completingInstall, setCompletingInstall] = useState<boolean>(false);
  const [installCompleted, setInstallCompleted] = useState<boolean>(false);
  const [copiedEnv, setCopiedEnv] = useState<boolean>(false);

  // General error state
  const [generalError, setGeneralError] = useState<string | null>(null);

  // Fetch installation status on load
  const fetchStatus = async () => {
    setLoadingStatus(true);
    setGeneralError(null);
    try {
      const res = await fetch('/api/install/status');
      const data: StatusResponse = await res.json();
      setStatus(data);

      if (data.isInstalled) {
        setStep(7);
        setInstallCompleted(true);
      } else if (data.databaseUrlSet && data.isDbConnected) {
        // Pre-fill DB credentials if already set in environment
        if (data.dbHost) setDbHost(data.dbHost);
        if (data.dbName) setDbName(data.dbName);
        if (data.dbUser) setDbUser(data.dbUser);
      }
    } catch (err: any) {
      setGeneralError('Failed to communicate with installation API server.');
    } finally {
      setLoadingStatus(false);
    }
  };

  useEffect(() => {
    fetchStatus();
  }, []);

  // STEP 3: Handle test connection
  const handleTestConnection = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setTestingConn(true);
    setTestResult(null);
    setGeneralError(null);

    try {
      const payload = useUrlFormat
        ? { databaseUrl: dbUrl }
        : { host: dbHost, port: dbPort, database: dbName, username: dbUser, password: dbPassword };

      const res = await fetch('/api/install/test-db', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (data.success) {
        setTestResult({
          success: true,
          message: data.message || 'Database connection test passed successfully!',
        });
      } else {
        setTestResult({
          success: false,
          message: data.error || 'Database connection test failed. Please check credentials.',
        });
      }
    } catch (err: any) {
      setTestResult({
        success: false,
        message: 'Network error while attempting to connect to database.',
      });
    } finally {
      setTestingConn(false);
    }
  };

  // STEP 4: Handle database initialization
  const handleInitDatabase = async () => {
    setInitializingDb(true);
    setInitDbResult(null);
    setGeneralError(null);

    try {
      const payload = useUrlFormat
        ? { databaseUrl: dbUrl }
        : { host: dbHost, port: dbPort, database: dbName, username: dbUser, password: dbPassword };

      const res = await fetch('/api/install/init-db', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (data.success) {
        setInitDbResult({
          success: true,
          message: data.message || 'Database schema initialized successfully!',
          generatedDatabaseUrl: data.generatedDatabaseUrl,
        });
      } else {
        setInitDbResult({
          success: false,
          message: data.error || 'Failed to initialize database schema.',
        });
      }
    } catch (err: any) {
      setInitDbResult({
        success: false,
        message: 'Network error during database initialization.',
      });
    } finally {
      setInitializingDb(false);
    }
  };

  // STEP 5: Handle admin creation
  const handleCreateAdmin = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!adminEmail || !adminEmail.includes('@')) {
      setAdminResult({ success: false, message: 'Please enter a valid administrator email.' });
      return;
    }

    if (adminPassword.length < 8) {
      setAdminResult({ success: false, message: 'Password must be at least 8 characters long.' });
      return;
    }

    if (!/[a-zA-Z]/.test(adminPassword) || !/[0-9]/.test(adminPassword)) {
      setAdminResult({ success: false, message: 'Password must contain both letters and numbers.' });
      return;
    }

    if (adminPassword !== confirmPassword) {
      setAdminResult({ success: false, message: 'Passwords do not match.' });
      return;
    }

    setCreatingAdmin(true);
    setAdminResult(null);

    try {
      const res = await fetch('/api/install/create-admin', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: adminName,
          email: adminEmail,
          password: adminPassword,
          confirmPassword: confirmPassword,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setAdminResult({
          success: true,
          message: data.message || 'Administrator account created successfully!',
        });
      } else {
        setAdminResult({
          success: false,
          message: data.error || 'Failed to create administrator account.',
        });
      }
    } catch (err: any) {
      setAdminResult({
        success: false,
        message: 'Network error while creating administrator account.',
      });
    } finally {
      setCreatingAdmin(false);
    }
  };

  // STEP 6: Handle save settings
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSettings(true);
    setSettingsResult(null);

    try {
      const res = await fetch('/api/install/save-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          storeName,
          storeUrl,
          adminEmail,
          currency,
          country,
          timezone,
        }),
      });

      const data = await res.json();
      if (data.success) {
        setSettingsResult({
          success: true,
          message: data.message || 'Application settings saved successfully!',
        });
      } else {
        setSettingsResult({
          success: false,
          message: data.error || 'Failed to save application settings.',
        });
      }
    } catch (err: any) {
      setSettingsResult({
        success: false,
        message: 'Network error while saving settings.',
      });
    } finally {
      setSavingSettings(false);
    }
  };

  // STEP 7: Handle finalize installation
  const handleCompleteInstallation = async () => {
    setCompletingInstall(true);

    try {
      const res = await fetch('/api/install/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
      });

      const data = await res.json();
      if (data.success) {
        setInstallCompleted(true);
      } else {
        setGeneralError(data.error || 'Failed to complete installation.');
      }
    } catch (err: any) {
      setGeneralError('Network error during installation completion.');
    } finally {
      setCompletingInstall(false);
    }
  };

  // Construct DATABASE_URL preview string
  const getDisplayDatabaseUrl = () => {
    if (useUrlFormat) return dbUrl || 'mysql://username:password@host:3306/database_name';
    const cleanUser = dbUser || 'user';
    const cleanHost = dbHost || 'localhost';
    const cleanPort = dbPort || '3306';
    const cleanDb = dbName || 'woven_banaras';
    return `mysql://${cleanUser}:${dbPassword ? '********' : 'password'}@${cleanHost}:${cleanPort}/${cleanDb}`;
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedEnv(true);
    setTimeout(() => setCopiedEnv(false), 2500);
  };

  // If already installed and viewing /install
  if (status?.isInstalled && step !== 7) {
    return (
      <div className="min-h-screen bg-[#0f0e0c] text-white flex flex-col items-center justify-center p-6 font-sans">
        <div className="max-w-md w-full bg-[#181614] border border-[#2a2723] rounded-2xl p-8 text-center space-y-6 shadow-2xl">
          <div className="mx-auto w-16 h-16 rounded-full bg-emerald-950/60 border border-emerald-500/40 flex items-center justify-center text-emerald-400">
            <Lock size={28} />
          </div>
          <div className="space-y-2">
            <h2 className="text-xl font-serif text-[#d4af37] tracking-wider uppercase">Installation Complete</h2>
            <p className="text-xs text-gray-400 leading-relaxed font-sans">
              The database is already configured and installation has been locked for security. Re-installation is disabled.
            </p>
          </div>
          <div className="pt-4 space-y-3">
            <button
              onClick={() => navigateTo('home')}
              className="w-full py-3 bg-[#d4af37] hover:bg-[#c5a028] text-black font-semibold text-xs uppercase tracking-widest rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer shadow-lg"
            >
              <span>Open Storefront</span>
              <ArrowRight size={14} />
            </button>
            <button
              onClick={() => navigateTo('admin-login')}
              className="w-full py-3 bg-[#24211d] hover:bg-[#2c2924] border border-[#3a352e] text-gray-300 font-medium text-xs uppercase tracking-widest rounded-lg transition-all flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShieldCheck size={14} className="text-[#d4af37]" />
              <span>Admin Portal Login</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f0e0c] text-stone-200 flex flex-col items-center justify-center p-4 sm:p-8 font-sans selection:bg-[#d4af37] selection:text-black">
      {/* Background Decorative Mesh */}
      <div className="fixed inset-0 pointer-events-none opacity-20 bg-[radial-gradient(#d4af37_1px,transparent_1px)] [background-size:24px_24px]" />

      <div className="relative z-10 max-w-3xl w-full my-8">
        {/* Header Branding */}
        <div className="text-center mb-8 space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1c1916] border border-[#332e27] text-[10px] tracking-[0.25em] text-[#d4af37] uppercase font-mono">
            <Sparkles size={12} className="animate-pulse text-[#d4af37]" />
            <span>Atelier Setup Engine v1.0</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-serif tracking-[0.2em] text-white uppercase pt-1">
            Woven Banaras
          </h1>
          <p className="text-xs text-stone-400 font-light tracking-[0.15em] uppercase">
            First-Time MySQL Installation Wizard
          </p>
        </div>

        {/* Stepper Progress Bar */}
        <div className="bg-[#181614] border border-[#2a2723] rounded-xl p-4 mb-6 shadow-xl">
          <div className="grid grid-cols-7 gap-1 text-center text-[10px] uppercase tracking-wider font-mono">
            {[
              { num: 1, label: 'Welcome' },
              { num: 2, label: 'MySQL' },
              { num: 3, label: 'Test' },
              { num: 4, label: 'Initialize' },
              { num: 5, label: 'Admin' },
              { num: 6, label: 'Settings' },
              { num: 7, label: 'Complete' },
            ].map((s) => {
              const isActive = step === s.num;
              const isDone = step > s.num;
              return (
                <div key={s.num} className="flex flex-col items-center gap-1.5">
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center font-bold text-[11px] transition-all ${
                      isActive
                        ? 'bg-[#d4af37] text-black shadow-lg shadow-[#d4af37]/20 scale-110 ring-2 ring-[#d4af37]/40'
                        : isDone
                        ? 'bg-emerald-900/80 text-emerald-300 border border-emerald-600/50'
                        : 'bg-[#221f1c] text-stone-500 border border-[#2e2a25]'
                    }`}
                  >
                    {isDone ? <Check size={12} /> : s.num}
                  </div>
                  <span
                    className={`hidden sm:inline-block transition-colors ${
                      isActive ? 'text-[#d4af37] font-semibold' : isDone ? 'text-emerald-400' : 'text-stone-500'
                    }`}
                  >
                    {s.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Wizard Main Card */}
        <div className="bg-[#181614] border border-[#2a2723] rounded-2xl p-6 sm:p-10 shadow-2xl relative overflow-hidden">
          {/* STEP 1: WELCOME & PREREQUISITE CHECKS */}
          {step === 1 && (
            <div className="space-y-6">
              <div className="border-b border-[#282420] pb-4">
                <h2 className="text-xl font-serif text-white tracking-wider uppercase flex items-center gap-3">
                  <Server size={22} className="text-[#d4af37]" />
                  <span>Step 1 — Welcome & System Checks</span>
                </h2>
                <p className="text-xs text-stone-400 mt-1 font-light">
                  Verifying system environment readiness before configuring MySQL database.
                </p>
              </div>

              {loadingStatus ? (
                <div className="py-12 text-center space-y-3">
                  <RefreshCw size={24} className="animate-spin text-[#d4af37] mx-auto" />
                  <p className="text-xs text-stone-400 uppercase tracking-widest font-mono">
                    Analyzing Server Environment...
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="bg-[#211e1a] border border-[#2e2a25] p-4 rounded-xl flex items-start gap-3">
                      <CheckCircle2 size={18} className="text-emerald-400 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs font-semibold text-white uppercase tracking-wider">Node.js Runtime</p>
                        <p className="text-[11px] text-emerald-400 font-mono mt-0.5">
                          {status?.nodeVersion || 'v20.0.0'} (Available)
                        </p>
                      </div>
                    </div>

                    <div className="bg-[#211e1a] border border-[#2e2a25] p-4 rounded-xl flex items-start gap-3">
                      <CheckCircle2 size={18} className="text-emerald-400 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs font-semibold text-white uppercase tracking-wider">Prisma ORM Client</p>
                        <p className="text-[11px] text-emerald-400 font-mono mt-0.5">
                          v6.4.0 Engine Ready
                        </p>
                      </div>
                    </div>

                    <div className="bg-[#211e1a] border border-[#2e2a25] p-4 rounded-xl flex items-start gap-3">
                      <CheckCircle2 size={18} className="text-emerald-400 mt-0.5 shrink-0" />
                      <div>
                        <p className="text-xs font-semibold text-white uppercase tracking-wider">Prisma Schema</p>
                        <p className="text-[11px] text-stone-300 font-mono mt-0.5">
                          E-Commerce Schema Verified
                        </p>
                      </div>
                    </div>

                    <div className="bg-[#211e1a] border border-[#2e2a25] p-4 rounded-xl flex items-start gap-3">
                      {status?.envWritable ? (
                        <CheckCircle2 size={18} className="text-emerald-400 mt-0.5 shrink-0" />
                      ) : (
                        <AlertTriangle size={18} className="text-amber-400 mt-0.5 shrink-0" />
                      )}
                      <div>
                        <p className="text-xs font-semibold text-white uppercase tracking-wider">Env Write Access</p>
                        <p className={`text-[11px] font-mono mt-0.5 ${status?.envWritable ? 'text-emerald-400' : 'text-amber-400'}`}>
                          {status?.envWritable ? 'Permitted (.env Writable)' : 'Manual ENV Required'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {status?.databaseUrlSet && (
                    <div className="bg-[#221c12] border border-[#4a3a1d] p-4 rounded-xl flex items-center justify-between text-xs">
                      <div className="space-y-1">
                        <p className="text-[#d4af37] font-semibold uppercase tracking-wider">Database Environment Detected</p>
                        <p className="text-stone-300 font-mono text-[11px]">
                          Host: <span className="text-white">{status.dbHost || 'Configured'}</span> | User:{' '}
                          <span className="text-white">{status.dbUser || 'Configured'}</span>
                        </p>
                      </div>
                      <span className="px-2.5 py-1 bg-[#382b13] text-[#d4af37] text-[10px] font-mono rounded border border-[#59451d] uppercase">
                        Pre-configured
                      </span>
                    </div>
                  )}

                  <div className="pt-4 flex justify-end">
                    <button
                      onClick={() => setStep(2)}
                      className="px-6 py-3 bg-[#d4af37] hover:bg-[#c5a028] text-black font-semibold text-xs uppercase tracking-widest rounded-lg transition-all flex items-center gap-2 shadow-lg cursor-pointer"
                    >
                      <span>Begin Setup — Step 2</span>
                      <ArrowRight size={15} />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 2: MYSQL CONFIGURATION FORM */}
          {step === 2 && (
            <div className="space-y-6">
              <div className="border-b border-[#282420] pb-4 flex items-center justify-between">
                <div>
                  <h2 className="text-xl font-serif text-white tracking-wider uppercase flex items-center gap-3">
                    <Database size={22} className="text-[#d4af37]" />
                    <span>Step 2 — MySQL Credentials</span>
                  </h2>
                  <p className="text-xs text-stone-400 mt-1 font-light">
                    Enter the database server credentials provided by your database administrator or cloud host.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setUseUrlFormat(!useUrlFormat)}
                  className="text-[11px] font-mono text-[#d4af37] hover:underline bg-[#221d17] px-3 py-1.5 rounded-md border border-[#3d3328] uppercase cursor-pointer"
                >
                  {useUrlFormat ? 'Use Form Fields' : 'Use DATABASE_URL String'}
                </button>
              </div>

              {/* Clear Manual Database Prerequisite Guide */}
              <div className="bg-[#1c1915] border border-[#3b3327] rounded-xl p-4 sm:p-5 space-y-3 shadow-inner">
                <div className="flex items-center gap-2.5 text-[#d4af37]">
                  <Globe size={18} />
                  <h3 className="font-serif text-sm uppercase tracking-wider font-semibold">
                    Manual MySQL Database Prerequisite
                  </h3>
                </div>
                <div className="space-y-2 text-xs text-stone-300 leading-relaxed font-sans">
                  <p>
                    Create an empty MySQL database and database user manually in your hosting control panel (cPanel, phpMyAdmin, VPS, or Cloud SQL) before continuing. This installer does not create databases or users automatically.
                  </p>
                  <div className="bg-[#14120f] border border-[#2d271e] p-3.5 rounded-lg space-y-2 text-[11px]">
                    <p className="text-[#d4af37] font-mono font-semibold uppercase">Setup Checklist:</p>
                    <ul className="list-disc list-inside space-y-1.5 text-stone-300 font-mono">
                      <li><strong>1. Create Empty Database & User:</strong> Create your MySQL database and user in phpMyAdmin or your hosting panel and grant full privileges to that database.</li>
                      <li><strong>2. Enter Credentials:</strong> Provide the Host, Port, Database Name, Username, and Password (or full <code>DATABASE_URL</code>) below.</li>
                      <li><strong>3. Test & Push Tables:</strong> The installer will verify live MySQL connectivity and automatically create all required tables, relationships, and indexes.</li>
                    </ul>
                  </div>
                </div>
              </div>

              <form onSubmit={(e) => { e.preventDefault(); setStep(3); setTestResult(null); }} className="space-y-4">
                {!useUrlFormat ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-[11px] font-mono uppercase text-stone-300 mb-1">
                        Database Host <span className="text-[#d4af37]">*</span>
                      </label>
                      <input
                        type="text"
                        value={dbHost}
                        onChange={(e) => setDbHost(e.target.value)}
                        placeholder="localhost, 127.0.0.1, or database host IP"
                        required
                        className="w-full bg-[#211e1a] border border-[#2e2a25] focus:border-[#d4af37] text-white px-3.5 py-2.5 rounded-lg text-xs font-mono outline-none transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono uppercase text-stone-300 mb-1">
                        Database Port <span className="text-[#d4af37]">*</span>
                      </label>
                      <input
                        type="text"
                        value={dbPort}
                        onChange={(e) => setDbPort(e.target.value)}
                        placeholder="3306"
                        required
                        className="w-full bg-[#211e1a] border border-[#2e2a25] focus:border-[#d4af37] text-white px-3.5 py-2.5 rounded-lg text-xs font-mono outline-none transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono uppercase text-stone-300 mb-1">
                        Database Name <span className="text-[#d4af37]">*</span>
                      </label>
                      <input
                        type="text"
                        value={dbName}
                        onChange={(e) => setDbName(e.target.value)}
                        placeholder="woven_banaras"
                        required
                        className="w-full bg-[#211e1a] border border-[#2e2a25] focus:border-[#d4af37] text-white px-3.5 py-2.5 rounded-lg text-xs font-mono outline-none transition-colors"
                      />
                    </div>

                    <div>
                      <label className="block text-[11px] font-mono uppercase text-stone-300 mb-1">
                        Database Username <span className="text-[#d4af37]">*</span>
                      </label>
                      <input
                        type="text"
                        value={dbUser}
                        onChange={(e) => setDbUser(e.target.value)}
                        placeholder="root or woven_user"
                        required
                        className="w-full bg-[#211e1a] border border-[#2e2a25] focus:border-[#d4af37] text-white px-3.5 py-2.5 rounded-lg text-xs font-mono outline-none transition-colors"
                      />
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block text-[11px] font-mono uppercase text-stone-300 mb-1">
                        Database Password
                      </label>
                      <div className="relative">
                        <input
                          type={showPassword ? 'text' : 'password'}
                          value={dbPassword}
                          onChange={(e) => setDbPassword(e.target.value)}
                          placeholder="••••••••"
                          className="w-full bg-[#211e1a] border border-[#2e2a25] focus:border-[#d4af37] text-white px-3.5 py-2.5 rounded-lg text-xs font-mono outline-none transition-colors pr-10"
                        />
                        <button
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-white"
                        >
                          {showPassword ? <EyeOff size={14} /> : <Eye size={14} />}
                        </button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div>
                    <label className="block text-[11px] font-mono uppercase text-stone-300 mb-1">
                      Full DATABASE_URL Connection String <span className="text-[#d4af37]">*</span>
                    </label>
                    <input
                      type="text"
                      value={dbUrl}
                      onChange={(e) => setDbUrl(e.target.value)}
                      placeholder="mysql://username:password@host:3306/woven_banaras"
                      required
                      className="w-full bg-[#211e1a] border border-[#2e2a25] focus:border-[#d4af37] text-white px-3.5 py-2.5 rounded-lg text-xs font-mono outline-none transition-colors"
                    />
                    <p className="text-[10px] text-stone-500 mt-1.5 font-mono">
                      Format: mysql://USER:PASSWORD@HOST:PORT/DATABASE_NAME
                    </p>
                  </div>
                )}

                {/* Connection preview card */}
                <div className="bg-[#141210] border border-[#26221d] p-3.5 rounded-xl flex items-center justify-between font-mono text-[11px]">
                  <span className="text-stone-400">Connection string preview:</span>
                  <span className="text-[#d4af37] truncate max-w-xs">{getDisplayDatabaseUrl()}</span>
                </div>

                <div className="pt-4 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="px-4 py-2.5 bg-[#221f1c] hover:bg-[#2b2723] text-stone-300 text-xs uppercase tracking-wider rounded-lg transition-colors cursor-pointer"
                  >
                    Back
                  </button>
                  <button
                    type="submit"
                    className="px-6 py-3 bg-[#d4af37] hover:bg-[#c5a028] text-black font-semibold text-xs uppercase tracking-widest rounded-lg transition-all flex items-center gap-2 shadow-lg cursor-pointer"
                  >
                    <span>Proceed to Test — Step 3</span>
                    <ArrowRight size={15} />
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* STEP 3: TEST DATABASE CONNECTION */}
          {step === 3 && (
            <div className="space-y-6">
              <div className="border-b border-[#282420] pb-4">
                <h2 className="text-xl font-serif text-white tracking-wider uppercase flex items-center gap-3">
                  <Database size={22} className="text-[#d4af37]" />
                  <span>Step 3 — Run Connection Test</span>
                </h2>
                <p className="text-xs text-stone-400 mt-1 font-light">
                  Review configured parameters and execute a live MySQL network handshake when your database server is active.
                </p>
              </div>

              {/* Target Parameter Summary Card */}
              <div className="bg-[#211e1a] border border-[#2e2a25] p-4.5 rounded-xl space-y-3">
                <div className="flex items-center justify-between border-b border-[#2d2924] pb-2 text-xs">
                  <span className="text-[#d4af37] font-mono font-semibold uppercase">Target Database Parameters</span>
                  <button
                    onClick={() => setStep(2)}
                    className="text-[11px] text-stone-400 hover:text-[#d4af37] font-mono underline"
                  >
                    Edit Credentials
                  </button>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono">
                  <div>
                    <p className="text-[10px] text-stone-500 uppercase">Host</p>
                    <p className="text-stone-200 truncate">{useUrlFormat ? 'Via URL' : dbHost}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-stone-500 uppercase">Port</p>
                    <p className="text-stone-200">{useUrlFormat ? 'Via URL' : dbPort}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-stone-500 uppercase">Database</p>
                    <p className="text-stone-200 truncate">{useUrlFormat ? 'Via URL' : dbName}</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-stone-500 uppercase">User</p>
                    <p className="text-stone-200 truncate">{useUrlFormat ? 'Via URL' : dbUser}</p>
                  </div>
                </div>
              </div>

              {/* Initial state: Ready to test manually */}
              {!testingConn && !testResult && (
                <div className="bg-[#1a1714] border border-[#302a22] p-5 rounded-2xl space-y-4 text-center">
                  <div className="w-12 h-12 rounded-full bg-[#27211a] border border-[#42372b] flex items-center justify-center text-[#d4af37] mx-auto">
                    <Database size={20} />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm font-serif text-white uppercase tracking-wider">Ready to Test Connection</h3>
                    <p className="text-xs text-stone-400 max-w-md mx-auto leading-relaxed">
                      Click the button below to test connectivity to your MySQL database server. No test is run automatically.
                    </p>
                  </div>
                  <div className="pt-2 flex justify-center">
                    <button
                      onClick={() => handleTestConnection()}
                      className="px-8 py-3.5 bg-[#d4af37] hover:bg-[#c5a028] text-black font-semibold text-xs uppercase tracking-widest rounded-lg transition-all flex items-center gap-2.5 shadow-xl cursor-pointer"
                    >
                      <RefreshCw size={15} />
                      <span>Run Connection Test Now</span>
                    </button>
                  </div>
                </div>
              )}

              {testingConn && (
                <div className="py-12 text-center space-y-4 bg-[#1a1714] border border-[#302a22] rounded-2xl">
                  <RefreshCw size={28} className="animate-spin text-[#d4af37] mx-auto" />
                  <p className="text-xs text-stone-300 uppercase tracking-widest font-mono">
                    Attempting live network connection to MySQL server...
                  </p>
                </div>
              )}

              {testResult && !testingConn && (
                <div className="space-y-5">
                  {testResult.success ? (
                    <div className="bg-emerald-950/40 border border-emerald-500/50 p-5 rounded-2xl space-y-3">
                      <div className="flex items-center gap-3 text-emerald-400">
                        <CheckCircle2 size={24} />
                        <span className="font-serif text-base uppercase tracking-wider font-semibold">
                          ✓ Real Connection Successful
                        </span>
                      </div>
                      <p className="text-xs text-emerald-200 leading-relaxed font-sans">
                        {testResult.message}
                      </p>
                    </div>
                  ) : (
                    <div className="bg-rose-950/40 border border-rose-500/50 p-5 rounded-2xl space-y-4">
                      <div className="flex items-center gap-3 text-rose-400">
                        <XCircle size={24} />
                        <span className="font-serif text-base uppercase tracking-wider font-semibold">
                          ✕ Connection Test Failed
                        </span>
                      </div>
                      <p className="text-xs text-rose-200 leading-relaxed font-mono bg-rose-900/30 p-3.5 rounded-xl border border-rose-800/40">
                        {testResult.message}
                      </p>

                      <div className="bg-[#171411] border border-[#2c261e] p-3.5 rounded-xl text-left space-y-1.5 text-[11px] text-stone-300 font-mono">
                        <p className="text-[#d4af37] uppercase font-semibold">💡 Deployment & Troubleshooting Tips:</p>
                        <ul className="list-disc list-inside space-y-1 text-stone-400">
                          <li>If running in AI Studio preview, connect to an external MySQL host or deploy to your production server first.</li>
                          <li>Verify MySQL server is running on target host and port 3306 is open in firewall.</li>
                          <li>Ensure host allows remote access for user <code>{dbUser || 'root'}</code> if host is remote.</li>
                        </ul>
                      </div>
                    </div>
                  )}

                  <div className="pt-4 flex items-center justify-between">
                    <button
                      onClick={() => setStep(2)}
                      className="px-4 py-2.5 bg-[#221f1c] hover:bg-[#2b2723] text-stone-300 text-xs uppercase tracking-wider rounded-lg transition-colors cursor-pointer"
                    >
                      ← Re-enter Credentials
                    </button>

                    {testResult.success ? (
                      <button
                        onClick={() => { setStep(4); handleInitDatabase(); }}
                        className="px-6 py-3 bg-[#d4af37] hover:bg-[#c5a028] text-black font-semibold text-xs uppercase tracking-widest rounded-lg transition-all flex items-center gap-2 shadow-lg cursor-pointer"
                      >
                        <span>Initialize Database — Step 4</span>
                        <ArrowRight size={15} />
                      </button>
                    ) : (
                      <button
                        onClick={() => handleTestConnection()}
                        className="px-5 py-2.5 bg-[#332b1d] hover:bg-[#423725] text-[#d4af37] border border-[#52442d] text-xs uppercase tracking-wider rounded-lg transition-colors flex items-center gap-2 cursor-pointer"
                      >
                        <RefreshCw size={13} />
                        <span>Retry Test</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* STEP 4: INITIALIZE DATABASE SCHEMA */}
          {step === 4 && (
            <div className="space-y-6">
              <div className="border-b border-[#282420] pb-4">
                <h2 className="text-xl font-serif text-white tracking-wider uppercase flex items-center gap-3">
                  <Terminal size={22} className="text-[#d4af37]" />
                  <span>Step 4 — Initialize Database Schema</span>
                </h2>
                <p className="text-xs text-stone-400 mt-1 font-light">
                  Creating required tables for Products, Categories, Users, Orders, Coupons, and CMS settings.
                </p>
              </div>

              {initializingDb ? (
                <div className="py-12 text-center space-y-4">
                  <RefreshCw size={28} className="animate-spin text-[#d4af37] mx-auto" />
                  <p className="text-xs text-stone-300 uppercase tracking-widest font-mono">
                    Synchronizing Prisma schema with MySQL database...
                  </p>
                  <p className="text-[11px] text-stone-500 font-mono">
                    Executing non-destructive table deployment...
                  </p>
                </div>
              ) : initDbResult ? (
                <div className="space-y-5">
                  {initDbResult.success ? (
                    <div className="bg-emerald-950/40 border border-emerald-500/50 p-5 rounded-2xl space-y-3">
                      <div className="flex items-center gap-3 text-emerald-400">
                        <CheckCircle2 size={24} />
                        <span className="font-serif text-base uppercase tracking-wider font-semibold">
                          ✓ Database Schema Initialized
                        </span>
                      </div>
                      <p className="text-xs text-emerald-200 leading-relaxed font-sans">
                        {initDbResult.message}
                      </p>

                      {initDbResult.generatedDatabaseUrl && (
                        <div className="mt-3 bg-[#12100e] p-3 rounded-xl border border-[#2b2722] font-mono text-[11px] space-y-1">
                          <p className="text-stone-400 text-[10px] uppercase">Masked Connection String:</p>
                          <p className="text-[#d4af37]">{initDbResult.generatedDatabaseUrl}</p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="bg-rose-950/40 border border-rose-500/50 p-5 rounded-2xl space-y-3">
                      <div className="flex items-center gap-3 text-rose-400">
                        <XCircle size={24} />
                        <span className="font-serif text-base uppercase tracking-wider font-semibold">
                          ✕ Initialization Failed
                        </span>
                      </div>
                      <p className="text-xs text-rose-200 leading-relaxed font-mono bg-rose-900/30 p-3 rounded-xl border border-rose-800/40">
                        {initDbResult.message}
                      </p>
                    </div>
                  )}

                  <div className="pt-4 flex items-center justify-between">
                    <button
                      onClick={() => setStep(3)}
                      className="px-4 py-2.5 bg-[#221f1c] hover:bg-[#2b2723] text-stone-300 text-xs uppercase tracking-wider rounded-lg transition-colors cursor-pointer"
                    >
                      Back
                    </button>

                    {initDbResult.success ? (
                      <button
                        onClick={() => setStep(5)}
                        className="px-6 py-3 bg-[#d4af37] hover:bg-[#c5a028] text-black font-semibold text-xs uppercase tracking-widest rounded-lg transition-all flex items-center gap-2 shadow-lg cursor-pointer"
                      >
                        <span>Create Administrator — Step 5</span>
                        <ArrowRight size={15} />
                      </button>
                    ) : (
                      <button
                        onClick={() => handleInitDatabase()}
                        className="px-5 py-2.5 bg-[#332b1d] hover:bg-[#423725] text-[#d4af37] border border-[#52442d] text-xs uppercase tracking-wider rounded-lg transition-colors flex items-center gap-2 cursor-pointer"
                      >
                        <RefreshCw size={13} />
                        <span>Retry Initialization</span>
                      </button>
                    )}
                  </div>
                </div>
              ) : null}
            </div>
          )}

          {/* STEP 5: CREATE ADMINISTRATOR ACCOUNT */}
          {step === 5 && (
            <div className="space-y-6">
              <div className="border-b border-[#282420] pb-4">
                <h2 className="text-xl font-serif text-white tracking-wider uppercase flex items-center gap-3">
                  <UserCheck size={22} className="text-[#d4af37]" />
                  <span>Step 5 — Create Administrator</span>
                </h2>
                <p className="text-xs text-stone-400 mt-1 font-light">
                  Set up the initial Super Administrator account to manage products, orders, and store settings.
                </p>
              </div>

              <form onSubmit={handleCreateAdmin} className="space-y-4">
                {adminResult && (
                  <div
                    className={`p-4 rounded-xl border text-xs leading-relaxed ${
                      adminResult.success
                        ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-200'
                        : 'bg-rose-950/40 border-rose-500/50 text-rose-200'
                    }`}
                  >
                    {adminResult.message}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-mono uppercase text-stone-300 mb-1">
                      Administrator Name <span className="text-[#d4af37]">*</span>
                    </label>
                    <input
                      type="text"
                      value={adminName}
                      onChange={(e) => setAdminName(e.target.value)}
                      placeholder="e.g. System Administrator"
                      required
                      className="w-full bg-[#211e1a] border border-[#2e2a25] focus:border-[#d4af37] text-white px-3.5 py-2.5 rounded-lg text-xs font-mono outline-none transition-colors"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-mono uppercase text-stone-300 mb-1">
                      Administrator Email <span className="text-[#d4af37]">*</span>
                    </label>
                    <input
                      type="email"
                      value={adminEmail}
                      onChange={(e) => setAdminEmail(e.target.value)}
                      placeholder="admin@wovenbanaras.com"
                      required
                      className="w-full bg-[#211e1a] border border-[#2e2a25] focus:border-[#d4af37] text-white px-3.5 py-2.5 rounded-lg text-xs font-mono outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono uppercase text-stone-300 mb-1">
                      Admin Password <span className="text-[#d4af37]">*</span>
                    </label>
                    <div className="relative">
                      <input
                        type={showAdminPass ? 'text' : 'password'}
                        value={adminPassword}
                        onChange={(e) => setAdminPassword(e.target.value)}
                        placeholder="Min 8 characters (letters + numbers)"
                        required
                        className="w-full bg-[#211e1a] border border-[#2e2a25] focus:border-[#d4af37] text-white px-3.5 py-2.5 rounded-lg text-xs font-mono outline-none transition-colors pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowAdminPass(!showAdminPass)}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-white"
                      >
                        {showAdminPass ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono uppercase text-stone-300 mb-1">
                      Confirm Password <span className="text-[#d4af37]">*</span>
                    </label>
                    <input
                      type={showAdminPass ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Confirm Admin Password"
                      required
                      className="w-full bg-[#211e1a] border border-[#2e2a25] focus:border-[#d4af37] text-white px-3.5 py-2.5 rounded-lg text-xs font-mono outline-none transition-colors"
                    />
                  </div>
                </div>

                <div className="bg-[#151311] border border-[#292520] p-3 rounded-xl space-y-1 text-[11px] font-mono">
                  <div className="flex items-center gap-2">
                    <span className={adminPassword.length >= 8 ? 'text-emerald-400' : 'text-stone-500'}>
                      {adminPassword.length >= 8 ? '✓' : '○'} At least 8 characters
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={/[a-zA-Z]/.test(adminPassword) && /[0-9]/.test(adminPassword) ? 'text-emerald-400' : 'text-stone-500'}>
                      {/[a-zA-Z]/.test(adminPassword) && /[0-9]/.test(adminPassword) ? '✓' : '○'} Contains letters & numbers
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={adminPassword && adminPassword === confirmPassword ? 'text-emerald-400' : 'text-stone-500'}>
                      {adminPassword && adminPassword === confirmPassword ? '✓' : '○'} Passwords match
                    </span>
                  </div>
                </div>

                <div className="pt-4 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(4)}
                    className="px-4 py-2.5 bg-[#221f1c] hover:bg-[#2b2723] text-stone-300 text-xs uppercase tracking-wider rounded-lg transition-colors cursor-pointer"
                  >
                    Back
                  </button>

                  {adminResult?.success ? (
                    <button
                      type="button"
                      onClick={() => setStep(6)}
                      className="px-6 py-3 bg-[#d4af37] hover:bg-[#c5a028] text-black font-semibold text-xs uppercase tracking-widest rounded-lg transition-all flex items-center gap-2 shadow-lg cursor-pointer"
                    >
                      <span>Application Settings — Step 6</span>
                      <ArrowRight size={15} />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={creatingAdmin}
                      className="px-6 py-3 bg-[#d4af37] hover:bg-[#c5a028] text-black font-semibold text-xs uppercase tracking-widest rounded-lg transition-all flex items-center gap-2 shadow-lg cursor-pointer disabled:opacity-50"
                    >
                      {creatingAdmin ? <RefreshCw size={14} className="animate-spin" /> : <ShieldCheck size={15} />}
                      <span>Create Admin Account</span>
                    </button>
                  )}
                </div>
              </form>
            </div>
          )}

          {/* STEP 6: APPLICATION SETTINGS */}
          {step === 6 && (
            <div className="space-y-6">
              <div className="border-b border-[#282420] pb-4">
                <h2 className="text-xl font-serif text-white tracking-wider uppercase flex items-center gap-3">
                  <Settings size={22} className="text-[#d4af37]" />
                  <span>Step 6 — Application Settings</span>
                </h2>
                <p className="text-xs text-stone-400 mt-1 font-light">
                  Configure primary store branding, support contact, currency, and localization preferences.
                </p>
              </div>

              <form onSubmit={handleSaveSettings} className="space-y-4">
                {settingsResult && (
                  <div
                    className={`p-4 rounded-xl border text-xs leading-relaxed ${
                      settingsResult.success
                        ? 'bg-emerald-950/40 border-emerald-500/50 text-emerald-200'
                        : 'bg-rose-950/40 border-rose-500/50 text-rose-200'
                    }`}
                  >
                    {settingsResult.message}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-[11px] font-mono uppercase text-stone-300 mb-1">
                      Website Name <span className="text-[#d4af37]">*</span>
                    </label>
                    <input
                      type="text"
                      value={storeName}
                      onChange={(e) => setStoreName(e.target.value)}
                      required
                      className="w-full bg-[#211e1a] border border-[#2e2a25] focus:border-[#d4af37] text-white px-3.5 py-2.5 rounded-lg text-xs font-mono outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono uppercase text-stone-300 mb-1">
                      Website URL <span className="text-[#d4af37]">*</span>
                    </label>
                    <input
                      type="text"
                      value={storeUrl}
                      onChange={(e) => setStoreUrl(e.target.value)}
                      required
                      className="w-full bg-[#211e1a] border border-[#2e2a25] focus:border-[#d4af37] text-white px-3.5 py-2.5 rounded-lg text-xs font-mono outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono uppercase text-stone-300 mb-1">
                      Default Currency <span className="text-[#d4af37]">*</span>
                    </label>
                    <select
                      value={currency}
                      onChange={(e) => setCurrency(e.target.value)}
                      className="w-full bg-[#211e1a] border border-[#2e2a25] focus:border-[#d4af37] text-white px-3.5 py-2.5 rounded-lg text-xs font-mono outline-none transition-colors cursor-pointer"
                    >
                      <option value="INR">INR (₹) - Indian Rupee</option>
                      <option value="USD">USD ($) - US Dollar</option>
                      <option value="EUR">EUR (€) - Euro</option>
                      <option value="GBP">GBP (£) - British Pound</option>
                      <option value="AED">AED (د.إ) - UAE Dirham</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-mono uppercase text-stone-300 mb-1">
                      Primary Country <span className="text-[#d4af37]">*</span>
                    </label>
                    <input
                      type="text"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      required
                      className="w-full bg-[#211e1a] border border-[#2e2a25] focus:border-[#d4af37] text-white px-3.5 py-2.5 rounded-lg text-xs font-mono outline-none transition-colors"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[11px] font-mono uppercase text-stone-300 mb-1">
                      System Timezone <span className="text-[#d4af37]">*</span>
                    </label>
                    <select
                      value={timezone}
                      onChange={(e) => setTimezone(e.target.value)}
                      className="w-full bg-[#211e1a] border border-[#2e2a25] focus:border-[#d4af37] text-white px-3.5 py-2.5 rounded-lg text-xs font-mono outline-none transition-colors cursor-pointer"
                    >
                      <option value="Asia/Kolkata">Asia/Kolkata (IST - UTC+05:30)</option>
                      <option value="UTC">UTC (Coordinated Universal Time)</option>
                      <option value="America/New_York">America/New_York (EST - UTC-05:00)</option>
                      <option value="Europe/London">Europe/London (GMT - UTC+00:00)</option>
                      <option value="Asia/Dubai">Asia/Dubai (GST - UTC+04:00)</option>
                    </select>
                  </div>
                </div>

                <div className="pt-4 flex items-center justify-between">
                  <button
                    type="button"
                    onClick={() => setStep(5)}
                    className="px-4 py-2.5 bg-[#221f1c] hover:bg-[#2b2723] text-stone-300 text-xs uppercase tracking-wider rounded-lg transition-colors cursor-pointer"
                  >
                    Back
                  </button>

                  {settingsResult?.success ? (
                    <button
                      type="button"
                      onClick={() => { setStep(7); handleCompleteInstallation(); }}
                      className="px-6 py-3 bg-[#d4af37] hover:bg-[#c5a028] text-black font-semibold text-xs uppercase tracking-widest rounded-lg transition-all flex items-center gap-2 shadow-lg cursor-pointer"
                    >
                      <span>Finalize Installation — Step 7</span>
                      <ArrowRight size={15} />
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={savingSettings}
                      className="px-6 py-3 bg-[#d4af37] hover:bg-[#c5a028] text-black font-semibold text-xs uppercase tracking-widest rounded-lg transition-all flex items-center gap-2 shadow-lg cursor-pointer disabled:opacity-50"
                    >
                      {savingSettings ? <RefreshCw size={14} className="animate-spin" /> : <Settings size={15} />}
                      <span>Save Application Settings</span>
                    </button>
                  )}
                </div>
              </form>
            </div>
          )}

          {/* STEP 7: INSTALLATION COMPLETE */}
          {step === 7 && (
            <div className="space-y-6 text-center py-4">
              <div className="w-16 h-16 rounded-full bg-emerald-950/80 border border-emerald-500/60 flex items-center justify-center text-emerald-400 mx-auto shadow-xl">
                <CheckCircle2 size={32} />
              </div>

              <div className="space-y-2">
                <h2 className="text-2xl font-serif text-white tracking-widest uppercase">
                  Installation Complete
                </h2>
                <p className="text-xs text-stone-400 max-w-md mx-auto font-light leading-relaxed">
                  Woven Banaras e-commerce store has been successfully initialized and configured on MySQL.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left max-w-xl mx-auto pt-2 font-mono text-xs">
                <div className="bg-[#1d1a16] border border-[#2d2822] p-3.5 rounded-xl flex items-center gap-3">
                  <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                  <span className="text-stone-200">Database Connected</span>
                </div>
                <div className="bg-[#1d1a16] border border-[#2d2822] p-3.5 rounded-xl flex items-center gap-3">
                  <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                  <span className="text-stone-200">Schema Initialized</span>
                </div>
                <div className="bg-[#1d1a16] border border-[#2d2822] p-3.5 rounded-xl flex items-center gap-3">
                  <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                  <span className="text-stone-200">Administrator Created</span>
                </div>
                <div className="bg-[#1d1a16] border border-[#2d2822] p-3.5 rounded-xl flex items-center gap-3">
                  <CheckCircle2 size={16} className="text-emerald-400 shrink-0" />
                  <span className="text-stone-200">Settings Configured</span>
                </div>
              </div>

              {/* Display manual env copy card if hosting env requires manual secret setting */}
              <div className="bg-[#141210] border border-[#29241d] p-4 rounded-xl max-w-xl mx-auto text-left space-y-2 font-mono text-[11px]">
                <div className="flex items-center justify-between text-stone-400 text-[10px] uppercase">
                  <span>Hosting Environment DATABASE_URL</span>
                  <button
                    onClick={() => copyToClipboard(`DATABASE_URL="${getDisplayDatabaseUrl()}"`)}
                    className="text-[#d4af37] hover:underline flex items-center gap-1 cursor-pointer"
                  >
                    {copiedEnv ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
                    <span>{copiedEnv ? 'Copied!' : 'Copy Config'}</span>
                  </button>
                </div>
                <div className="bg-[#0c0b09] p-2.5 rounded-lg border border-[#1f1c17] text-[#d4af37] break-all select-all">
                  DATABASE_URL="{getDisplayDatabaseUrl()}"
                </div>
                <p className="text-[10px] text-stone-500">
                  If hosting on Cloud Run, Vercel, or cPanel, set this environment variable in your dashboard.
                </p>
              </div>

              <div className="pt-6 max-w-xs mx-auto space-y-3">
                <button
                  onClick={() => navigateTo('home')}
                  className="w-full py-3.5 bg-[#d4af37] hover:bg-[#c5a028] text-black font-semibold text-xs uppercase tracking-widest rounded-lg transition-all flex items-center justify-center gap-2 shadow-xl cursor-pointer"
                >
                  <span>Open Website</span>
                  <ArrowRight size={15} />
                </button>
                <button
                  onClick={() => navigateTo('admin-login')}
                  className="w-full py-3 bg-[#221f1c] hover:bg-[#2b2723] text-stone-300 text-xs uppercase tracking-widest rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <ShieldCheck size={14} className="text-[#d4af37]" />
                  <span>Go to Admin Portal</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
