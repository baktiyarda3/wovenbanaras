import React, { useEffect, useState } from "react";
import { 
  ShieldCheck, 
  ShieldAlert, 
  Terminal, 
  Loader2, 
  Mail, 
  CheckCircle, 
  AlertCircle, 
  RefreshCw, 
  Search, 
  Info, 
  Play, 
  Key, 
  Globe, 
  Server, 
  Activity,
  ChevronRight,
  X
} from "lucide-react";
import { apiFetch, reportAPI } from "../../core/services/apiClient";

interface OtpLog {
  id: string;
  email: string;
  provider: string;
  status: "success" | "failed";
  timestamp: string;
  responseTime?: number;
  error?: string;
  isTest?: boolean;
  diagnostics?: {
    provider?: string;
    senderAddress?: string;
    senderName?: string;
    senderDomain?: string;
    networkStatus?: string;
    statusCode?: number;
    exactProviderError?: string;
    rawResponseBody?: any;
    envCheck?: {
      resendApiKeyConfigured?: boolean;
      smtpHostConfigured?: boolean;
      smtpUserConfigured?: boolean;
      smtpPassConfigured?: boolean;
      fromEnvVars?: Record<string, boolean>;
    };
  };
}

export const DiagnosticsView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<"health" | "auth_logs" | "test_runner">("auth_logs");

  // System status state
  const [status, setStatus] = useState<{
    auth: "checking" | "connected" | "error";
    database: "checking" | "connected" | "error";
    error: string | null;
  }>({ auth: "checking", database: "checking", error: null });

  // Logs state
  const [logs, setLogs] = useState<OtpLog[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [logFilter, setLogFilter] = useState<"all" | "failed" | "success">("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedLog, setSelectedLog] = useState<OtpLog | null>(null);

  // Test Runner state
  const [testEmail, setTestEmail] = useState("admin@wovenbanaras.com");
  const [testing, setTesting] = useState(false);
  const [testResult, setTestResult] = useState<any>(null);

  const fetchLogs = async () => {
    setLoadingLogs(true);
    try {
      const data = await apiFetch("/api/otp/logs");
      setLogs(Array.isArray(data) ? data : []);
    } catch (err) {
      console.error("Error loading diagnostic logs:", err);
      setLogs([]);
    } finally {
      setLoadingLogs(false);
    }
  };

  useEffect(() => {
    async function checkInfrastructure() {
      try {
        const diag = await reportAPI.getDiagnostics();
        const dbStatus: "connected" | "error" = diag?.database?.status === "connected" ? "connected" : "error";
        const authStatus: "connected" | "error" = diag?.authEngine?.status === "connected" ? "connected" : "error";
        setStatus({
          auth: authStatus,
          database: dbStatus,
          error: diag?.database?.error || null,
        });
      } catch (e: any) {
        setStatus({
          auth: "error",
          database: "error",
          error: e instanceof Error ? e.message : String(e),
        });
      }
    }
    checkInfrastructure();
    fetchLogs();
  }, []);

  const runDiagnosticTest = async () => {
    if (!testEmail || !testEmail.includes("@")) return;
    setTesting(true);
    setTestResult(null);

    try {
      const config = await apiFetch("/api/otp/settings").catch(() => ({
        provider: "smtp",
        senderName: "Woven Banaras",
        senderAddress: "noreply@wovenbanaras.com",
        emailSubject: "Diagnostic System Verification Test",
        emailTemplate: "Diagnostic Verification Code: {otp}",
      }));

      const token = localStorage.getItem("accessToken");
      const res = await fetch("/api/otp/test-email", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ config, targetEmail: testEmail }),
      });

      const data = await res.json();
      setTestResult({
        status: res.status,
        ok: res.ok,
        data,
      });
      fetchLogs();
    } catch (err: any) {
      setTestResult({
        status: 500,
        ok: false,
        data: { error: err.message || "Failed to execute diagnostic ping." },
      });
    } finally {
      setTesting(false);
    }
  };

  const isHealthy = status.auth === "connected" && status.database === "connected";

  const filteredLogs = logs.filter(log => {
    if (logFilter === "failed" && log.status !== "failed") return false;
    if (logFilter === "success" && log.status !== "success") return false;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      const matchEmail = log.email?.toLowerCase().includes(term);
      const matchError = log.error?.toLowerCase().includes(term);
      const matchProvider = log.provider?.toLowerCase().includes(term);
      return matchEmail || matchError || matchProvider;
    }
    return true;
  });

  const totalLogs = logs.length;
  const failedCount = logs.filter(l => l.status === "failed").length;
  const successCount = logs.filter(l => l.status === "success").length;
  const successRate = totalLogs > 0 ? Math.round((successCount / totalLogs) * 100) : 100;

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-luxury-border/60 pb-5">
        <div>
          <h1 className="text-xl font-serif font-bold tracking-widest text-luxury-black uppercase flex items-center gap-2.5">
            <ShieldCheck className="text-luxury-gold" size={22} />
            System Diagnostics & Authentication Logs
          </h1>
          <p className="text-xs text-gray-500 font-medium mt-1">
            Real-time delivery verification, exact provider exception inspection, and infrastructure health monitoring.
          </p>
        </div>

        {/* Tab Controls */}
        <div className="flex items-center gap-1 bg-gray-100/80 p-1 rounded-lg self-start sm:self-auto border border-gray-200/60">
          <button
            onClick={() => setActiveTab("auth_logs")}
            className={`px-4 py-2 text-xs font-mono font-bold uppercase rounded transition-all flex items-center gap-2 ${
              activeTab === "auth_logs"
                ? "bg-luxury-black text-white shadow-sm"
                : "text-gray-600 hover:text-luxury-black"
            }`}
          >
            <Mail size={13} />
            Authentication Logs ({failedCount > 0 ? `${failedCount} Failures` : "Clean"})
          </button>
          <button
            onClick={() => setActiveTab("health")}
            className={`px-4 py-2 text-xs font-mono font-bold uppercase rounded transition-all flex items-center gap-2 ${
              activeTab === "health"
                ? "bg-luxury-black text-white shadow-sm"
                : "text-gray-600 hover:text-luxury-black"
            }`}
          >
            <Activity size={13} />
            System Health
          </button>
          <button
            onClick={() => setActiveTab("test_runner")}
            className={`px-4 py-2 text-xs font-mono font-bold uppercase rounded transition-all flex items-center gap-2 ${
              activeTab === "test_runner"
                ? "bg-luxury-black text-white shadow-sm"
                : "text-gray-600 hover:text-luxury-black"
            }`}
          >
            <Play size={13} />
            Diagnostic Runner
          </button>
        </div>
      </div>

      {/* TAB 1: AUTHENTICATION LOGS */}
      {activeTab === "auth_logs" && (
        <div className="space-y-6 animate-fade-in">
          {/* Summary Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase text-gray-400 tracking-wider">Total Dispatches</span>
                <p className="text-2xl font-serif font-bold text-luxury-black mt-1">{totalLogs}</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-gray-50 flex items-center justify-center text-luxury-gold">
                <Mail size={18} />
              </div>
            </div>

            <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase text-gray-400 tracking-wider">Success Rate</span>
                <p className={`text-2xl font-serif font-bold mt-1 ${successRate < 80 ? "text-amber-600" : "text-emerald-600"}`}>{successRate}%</p>
              </div>
              <div className="w-10 h-10 rounded-full bg-emerald-50 flex items-center justify-center text-emerald-600">
                <CheckCircle size={18} />
              </div>
            </div>

            <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase text-gray-400 tracking-wider">Failed Deliveries</span>
                <p className={`text-2xl font-serif font-bold mt-1 ${failedCount > 0 ? "text-red-600" : "text-gray-400"}`}>{failedCount}</p>
              </div>
              <div className={`w-10 h-10 rounded-full flex items-center justify-center ${failedCount > 0 ? "bg-red-50 text-red-600" : "bg-gray-50 text-gray-400"}`}>
                <AlertCircle size={18} />
              </div>
            </div>

            <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm flex items-center justify-between">
              <div>
                <span className="text-[10px] font-mono font-bold uppercase text-gray-400 tracking-wider">Active Router</span>
                <p className="text-sm font-mono font-bold uppercase text-luxury-black mt-1">
                  {logs[0]?.provider || "SMTP / Resend"}
                </p>
              </div>
              <div className="w-10 h-10 rounded-full bg-luxury-gold/10 flex items-center justify-center text-luxury-gold">
                <Server size={18} />
              </div>
            </div>
          </div>

          {/* Filter & Search Bar */}
          <div className="bg-white border border-gray-100 rounded-xl p-4 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="relative w-full sm:w-80">
              <Search size={14} className="absolute left-3 top-3 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search recipient, provider, error..."
                className="w-full bg-gray-50 border border-gray-150 rounded-lg pl-9 pr-3 py-2 text-xs font-mono focus:ring-1 focus:ring-luxury-gold focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
              <span className="text-[10px] font-mono font-bold uppercase text-gray-400">Filter:</span>
              <button
                onClick={() => setLogFilter("all")}
                className={`px-3 py-1.5 rounded text-xs font-mono font-bold uppercase transition-all ${
                  logFilter === "all" ? "bg-luxury-black text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                All ({totalLogs})
              </button>
              <button
                onClick={() => setLogFilter("failed")}
                className={`px-3 py-1.5 rounded text-xs font-mono font-bold uppercase transition-all ${
                  logFilter === "failed" ? "bg-red-600 text-white" : "bg-red-50 text-red-600 hover:bg-red-100"
                }`}
              >
                Failed ({failedCount})
              </button>
              <button
                onClick={() => setLogFilter("success")}
                className={`px-3 py-1.5 rounded text-xs font-mono font-bold uppercase transition-all ${
                  logFilter === "success" ? "bg-emerald-600 text-white" : "bg-emerald-50 text-emerald-600 hover:bg-emerald-100"
                }`}
              >
                Success ({successCount})
              </button>
              <button
                onClick={fetchLogs}
                disabled={loadingLogs}
                className="p-2 border border-gray-200 rounded text-gray-600 hover:text-luxury-black hover:bg-gray-50 transition-colors ml-2"
                title="Refresh Logs"
              >
                <RefreshCw size={14} className={loadingLogs ? "animate-spin" : ""} />
              </button>
            </div>
          </div>

          {/* Logs Data Table */}
          <div className="bg-white border border-gray-100 rounded-xl shadow-sm overflow-hidden">
            {loadingLogs ? (
              <div className="p-12 text-center text-gray-400 font-mono text-xs flex flex-col items-center gap-3">
                <Loader2 className="animate-spin text-luxury-gold" size={24} />
                <span>Loading delivery audit logs...</span>
              </div>
            ) : filteredLogs.length === 0 ? (
              <div className="p-12 text-center text-gray-400 font-mono text-xs uppercase">
                No matching authentication transmission logs found.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-xs font-mono">
                  <thead>
                    <tr className="bg-gray-50/70 text-gray-400 text-[10px] uppercase tracking-wider border-b border-gray-100">
                      <th className="py-3.5 px-4 font-bold">Recipient</th>
                      <th className="py-3.5 px-4 font-bold">Provider</th>
                      <th className="py-3.5 px-4 font-bold">Status</th>
                      <th className="py-3.5 px-4 font-bold">Latency</th>
                      <th className="py-3.5 px-4 font-bold">Timestamp</th>
                      <th className="py-3.5 px-4 font-bold">Exact Provider Exception</th>
                      <th className="py-3.5 px-4 font-bold text-right">Details</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-50">
                    {filteredLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-gray-50/50 transition-colors">
                        <td className="py-3 px-4 font-bold text-luxury-black">{log.email}</td>
                        <td className="py-3 px-4 font-bold uppercase text-gray-600">
                          <span className="bg-gray-100 px-2 py-0.5 rounded text-[10px]">{log.provider || "SMTP"}</span>
                        </td>
                        <td className="py-3 px-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase inline-flex items-center gap-1 ${
                            log.status === "success" 
                              ? "bg-emerald-50 text-emerald-800 border border-emerald-100" 
                              : "bg-red-50 text-red-800 border border-red-100"
                          }`}>
                            {log.status === "success" ? <CheckCircle size={10} /> : <AlertCircle size={10} />}
                            {log.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-gray-500">{log.responseTime ? `${log.responseTime}ms` : "N/A"}</td>
                        <td className="py-3 px-4 text-gray-400 text-[11px]">
                          {log.timestamp ? new Date(log.timestamp).toLocaleString() : "N/A"}
                        </td>
                        <td className="py-3 px-4 max-w-md">
                          {log.error && log.status === "failed" ? (
                            <span className="text-red-600 font-sans font-medium text-[11px] block truncate" title={log.error}>
                              {log.error}
                            </span>
                          ) : (
                            <span className="text-emerald-700 text-[10px] font-medium font-sans">Delivered cleanly</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-right">
                          <button
                            onClick={() => setSelectedLog(log)}
                            className="text-luxury-black hover:text-luxury-gold text-[10px] font-bold uppercase bg-gray-50 hover:bg-luxury-black hover:text-white px-2.5 py-1 rounded transition-all border border-gray-200"
                          >
                            Inspect
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: SYSTEM HEALTH */}
      {activeTab === "health" && (
        <div className="space-y-6 animate-fade-in">
          <div className={`p-8 rounded-xl space-y-4 text-center border ${isHealthy ? "bg-emerald-50/40 border-emerald-100" : "bg-red-50/40 border-red-100"}`}>
            <div className="flex justify-center">
              {status.auth === "checking" || status.database === "checking" ? (
                <Loader2 size={48} className="text-gray-400 animate-spin" />
              ) : isHealthy ? (
                <ShieldCheck size={48} className="text-emerald-600" />
              ) : (
                <ShieldAlert size={48} className="text-red-600" />
              )}
            </div>
            <h2 className={`text-lg font-serif font-bold tracking-wide ${isHealthy ? "text-emerald-800" : "text-red-800"}`}>
              {isHealthy ? "MySQL Database & Authentication Fully Operational" : "Infrastructure Handshake Exception"}
            </h2>
            {status.error && (
              <p className="text-xs text-gray-600 max-w-lg mx-auto leading-relaxed font-mono bg-white p-3 rounded border border-red-200">
                Error: {status.error}
              </p>
            )}
          </div>

          <div className="bg-slate-900 border border-slate-800 rounded-xl shadow-lg overflow-hidden">
            <div className="bg-slate-800/80 px-4 py-2.5 border-b border-slate-700 flex items-center justify-between text-slate-300">
              <span className="text-[10px] tracking-wider uppercase font-mono font-bold flex items-center gap-2">
                <Terminal size={12} />
                <span>Diagnostic Logs & System Signals</span>
              </span>
            </div>
            <div className="p-4 h-48 font-mono text-[11px] text-slate-300 space-y-2 bg-slate-950 overflow-y-auto leading-relaxed">
              <div>[SYSTEM] Express JWT Auth Engine: {status.auth.toUpperCase()}</div>
              <div>[SYSTEM] MySQL + Prisma Connection: {status.database.toUpperCase()}</div>
              <div>[SYSTEM] Email OTP Log Vault: ACTIVE</div>
              <div>[SYSTEM] Current Timestamp: {new Date().toISOString()}</div>
              {status.error && <div className="text-red-400">[ERROR] {status.error}</div>}
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: DIAGNOSTIC TEST RUNNER */}
      {activeTab === "test_runner" && (
        <div className="max-w-2xl mx-auto bg-white border border-gray-100 rounded-xl p-6 shadow-sm space-y-6 animate-fade-in">
          <div className="border-b border-gray-100 pb-4">
            <h3 className="font-serif font-bold text-sm tracking-widest text-luxury-black uppercase flex items-center gap-2">
              <Play size={16} className="text-luxury-gold" />
              Live Diagnostic Verification Ping
            </h3>
            <p className="text-xs text-gray-500 mt-1">
              Dispatch a test OTP email payload to verify Resend API keys, SMTP credentials, verified domains, and network status live.
            </p>
          </div>

          <div className="space-y-4">
            <div className="flex flex-col gap-1.5">
              <label className="text-[10px] uppercase tracking-wider text-gray-400 font-bold font-mono">Target Email Address</label>
              <div className="flex gap-3">
                <input
                  type="email"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  placeholder="e.g. admin@wovenbanaras.com"
                  className="flex-1 bg-gray-50 border border-gray-150 rounded px-3.5 py-2.5 text-xs font-mono focus:ring-1 focus:ring-luxury-gold focus:outline-none"
                />
                <button
                  onClick={runDiagnosticTest}
                  disabled={testing || !testEmail}
                  className="bg-luxury-black text-white hover:bg-luxury-gold hover:text-luxury-black px-5 py-2.5 text-xs font-mono font-bold uppercase rounded transition-all shadow flex items-center gap-2"
                >
                  {testing ? <Loader2 className="animate-spin" size={13} /> : <Play size={13} />}
                  Run Test Ping
                </button>
              </div>
            </div>

            {testResult && (
              <div className="border border-gray-200 rounded-lg p-5 bg-gray-50/70 space-y-4 font-mono text-xs text-left animate-fade-in">
                <div className="flex items-center justify-between border-b border-gray-200 pb-3">
                  <span className="text-gray-500 uppercase tracking-widest text-[9px] font-bold">
                    Test Ping Outcome
                  </span>
                  <span className={`px-2.5 py-1 rounded text-[10px] font-bold uppercase ${
                    testResult.ok 
                      ? "bg-emerald-100 text-emerald-800 border border-emerald-200" 
                      : "bg-red-100 text-red-800 border border-red-200"
                  }`}>
                    {testResult.ok ? "200 SUCCESS" : `FAIL (${testResult.status})`}
                  </span>
                </div>

                {testResult.data?.error && (
                  <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded text-xs leading-relaxed space-y-1">
                    <span className="block font-bold text-[10px] uppercase text-red-800">Exact Error Message</span>
                    <p>{testResult.data.error}</p>
                  </div>
                )}

                {testResult.data?.diagnostics && (
                  <div className="bg-white p-3 border border-gray-200 rounded text-[11px] space-y-2">
                    <span className="block font-bold uppercase text-gray-500 text-[9px]">Environment & Provider Breakdown</span>
                    <div className="grid grid-cols-2 gap-2 text-[10px]">
                      <div>Provider: <span className="font-bold uppercase">{testResult.data.diagnostics.provider}</span></div>
                      <div>Sender Email: <span className="font-bold">{testResult.data.diagnostics.senderAddress}</span></div>
                      <div>Sender Domain: <span className="font-bold">{testResult.data.diagnostics.senderDomain}</span></div>
                      <div>HTTP Code: <span className="font-bold">{testResult.data.diagnostics.statusCode || "N/A"}</span></div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* INSPECTION MODAL */}
      {selectedLog && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in">
          <div className="bg-white border border-gray-100 rounded-xl shadow-2xl max-w-2xl w-full overflow-hidden flex flex-col max-h-[90vh]">
            <div className="bg-luxury-black text-white px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Info size={16} className="text-luxury-gold" />
                <h3 className="font-serif font-bold text-sm tracking-widest uppercase">
                  Diagnostic Inspection Payload
                </h3>
              </div>
              <button
                onClick={() => setSelectedLog(null)}
                className="text-gray-400 hover:text-white p-1 rounded-full transition-colors"
              >
                <X size={18} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5 font-mono text-xs">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 bg-gray-50 p-4 rounded-lg border border-gray-100">
                <div>
                  <span className="block text-[9px] uppercase font-bold text-gray-400">Recipient</span>
                  <span className="font-bold text-luxury-black">{selectedLog.email}</span>
                </div>
                <div>
                  <span className="block text-[9px] uppercase font-bold text-gray-400">Provider</span>
                  <span className="font-bold uppercase text-gray-700">{selectedLog.provider}</span>
                </div>
                <div>
                  <span className="block text-[9px] uppercase font-bold text-gray-400">Status</span>
                  <span className={`font-bold uppercase ${selectedLog.status === "success" ? "text-emerald-600" : "text-red-600"}`}>
                    {selectedLog.status}
                  </span>
                </div>
              </div>

              {selectedLog.error && (
                <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-lg space-y-1">
                  <span className="block text-[9px] uppercase font-bold text-red-500">Exact Exception Message</span>
                  <p className="font-bold leading-relaxed">{selectedLog.error}</p>
                </div>
              )}

              {selectedLog.diagnostics && (
                <div className="space-y-3">
                  <span className="block text-[10px] uppercase font-bold text-gray-400 border-b border-gray-100 pb-1">
                    Environment & Network Diagnostics
                  </span>

                  <div className="grid grid-cols-2 gap-3 bg-gray-50/70 p-3 rounded border border-gray-100 text-[11px]">
                    <div>
                      <span className="text-gray-400 block text-[9px]">Sender Address</span>
                      <span className="font-bold">{selectedLog.diagnostics.senderAddress || "N/A"}</span>
                    </div>
                    <div>
                      <span className="text-gray-400 block text-[9px]">Extracted Domain</span>
                      <span className="font-bold">{selectedLog.diagnostics.senderDomain || "N/A"}</span>
                    </div>
                    <div>
                      <span className="text-gray-400 block text-[9px]">Resend Key Present</span>
                      <span className="font-bold">{selectedLog.diagnostics.envCheck?.resendApiKeyConfigured ? "YES" : "NO"}</span>
                    </div>
                    <div>
                      <span className="text-gray-400 block text-[9px]">SMTP Host Present</span>
                      <span className="font-bold">{selectedLog.diagnostics.envCheck?.smtpHostConfigured ? "YES" : "NO"}</span>
                    </div>
                  </div>

                  {selectedLog.diagnostics.rawResponseBody && (
                    <div>
                      <span className="block text-[9px] uppercase font-bold text-gray-400 mb-1">
                        Raw Provider Response Payload
                      </span>
                      <pre className="bg-slate-950 text-slate-300 p-3.5 rounded text-[10px] overflow-x-auto max-h-48 leading-relaxed">
                        {typeof selectedLog.diagnostics.rawResponseBody === "object"
                          ? JSON.stringify(selectedLog.diagnostics.rawResponseBody, null, 2)
                          : selectedLog.diagnostics.rawResponseBody}
                      </pre>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="bg-gray-50 px-6 py-3 border-t border-gray-100 flex justify-end">
              <button
                onClick={() => setSelectedLog(null)}
                className="bg-luxury-black text-white px-5 py-2 text-xs font-mono font-bold uppercase rounded hover:bg-luxury-gold hover:text-luxury-black transition-all"
              >
                Close Payload
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
