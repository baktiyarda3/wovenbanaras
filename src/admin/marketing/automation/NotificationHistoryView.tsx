import React, { useState, useMemo } from "react";
import { Search, Filter, Mail, Smartphone, MessageSquare, CheckCircle2, XCircle, Clock, RefreshCw, Eye, ExternalLink, Bell } from "lucide-react";
import { motion, AnimatePresence } from "motion/react";
import { useApp } from "../../../core/providers/AppContext";
import { NotificationHistory, NotificationChannel } from "../../../types";

export const NotificationHistoryView: React.FC = () => {
  const { notificationHistory } = useApp();
  const [searchQuery, setSearchQuery] = useState("");
  const [channelFilter, setChannelFilter] = useState<NotificationChannel | "all">("all");
  const [statusFilter, setStatusFilter] = useState<NotificationHistory["status"] | "all">("all");

  const filteredHistory = useMemo(() => {
    return (notificationHistory || []).filter(h => {
      const matchesSearch = h.recipient.toLowerCase().includes(searchQuery.toLowerCase()) || 
                           (h.templateName?.toLowerCase() || "").includes(searchQuery.toLowerCase()) ||
                           h.orderId?.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           (h.title?.toLowerCase() || "").includes(searchQuery.toLowerCase());
      const matchesChannel = channelFilter === "all" || h.channel === channelFilter;
      const matchesStatus = statusFilter === "all" || h.status === statusFilter;
      return matchesSearch && matchesChannel && matchesStatus;
    });
  }, [notificationHistory, searchQuery, channelFilter, statusFilter]);

  const getStatusIcon = (status: NotificationHistory["status"]) => {
    switch (status) {
      case "delivered": return <CheckCircle2 className="text-green-500" size={14} />;
      case "opened": return <Eye className="text-luxury-gold" size={14} />;
      case "clicked": return <ExternalLink className="text-green-600" size={14} />;
      case "failed": return <XCircle className="text-red-500" size={14} />;
      case "sent": return <CheckCircle2 className="text-blue-500" size={14} />;
      case "queued": return <Clock className="text-luxury-gold" size={14} />;
    }
  };

  const getChannelIcon = (channel: NotificationChannel) => {
    switch (channel) {
      case "email": return <Mail size={12} />;
      case "sms": return <Smartphone size={12} />;
      case "whatsapp": return <MessageSquare size={12} />;
      case "push": return <Bell size={12} />;
    }
  };

  return (
    <div className="p-8 space-y-8">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h1 className="text-xl font-serif tracking-[0.2em] uppercase text-luxury-black">Dispatch History</h1>
          <p className="text-[10px] text-gray-500 tracking-widest uppercase mt-1">Real-time notification delivery logs</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={14} />
            <input
              type="text"
              placeholder="SEARCH RECIPIENT / TEMPLATE..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-4 py-2.5 bg-white border border-gray-100 text-[10px] tracking-widest focus:ring-1 focus:ring-luxury-gold w-64 uppercase font-bold"
            />
          </div>
          <select
            value={channelFilter}
            onChange={(e) => setChannelFilter(e.target.value as any)}
            className="px-4 py-2.5 bg-white border border-gray-100 text-[10px] font-bold tracking-widest uppercase focus:ring-1 focus:ring-luxury-gold outline-none"
          >
            <option value="all">All Channels</option>
            <option value="email">Email</option>
            <option value="sms">SMS</option>
            <option value="whatsapp">WhatsApp</option>
            <option value="push">Push Notification</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
            className="px-4 py-2.5 bg-white border border-gray-100 text-[10px] font-bold tracking-widest uppercase focus:ring-1 focus:ring-luxury-gold outline-none"
          >
            <option value="all">All Status</option>
            <option value="delivered">Delivered</option>
            <option value="opened">Opened</option>
            <option value="clicked">Clicked</option>
            <option value="sent">Sent</option>
            <option value="queued">Queued</option>
            <option value="failed">Failed</option>
          </select>
        </div>
      </div>

      <div className="bg-white border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-luxury-gray-light/50 border-b border-gray-100">
                <th className="px-6 py-4 text-[9px] font-bold tracking-[0.2em] uppercase text-gray-400">Recipient</th>
                <th className="px-6 py-4 text-[9px] font-bold tracking-[0.2em] uppercase text-gray-400">Channel</th>
                <th className="px-6 py-4 text-[9px] font-bold tracking-[0.2em] uppercase text-gray-400">Template</th>
                <th className="px-6 py-4 text-[9px] font-bold tracking-[0.2em] uppercase text-gray-400">Sent Time</th>
                <th className="px-6 py-4 text-[9px] font-bold tracking-[0.2em] uppercase text-gray-400">Status</th>
                <th className="px-6 py-4 text-[9px] font-bold tracking-[0.2em] uppercase text-gray-400">Reference</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {filteredHistory.map((log) => (
                <tr key={log.id} className="hover:bg-luxury-gray-light/20 transition-colors group">
                  <td className="px-6 py-4">
                    <p className="text-[12px] font-bold text-luxury-black">{log.recipient}</p>
                    {log.userId && <p className="text-[8px] text-gray-400 font-mono mt-0.5 uppercase">ID: {log.userId}</p>}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 bg-luxury-gray-light flex items-center justify-center rounded-full text-gray-500">
                        {getChannelIcon(log.channel)}
                      </div>
                      <span className="text-[10px] font-bold tracking-widest uppercase text-gray-600">{log.channel}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-[11px] font-medium text-luxury-black uppercase tracking-wider">{log.templateName || log.title}</p>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-[10px] text-gray-500">{new Date(log.sentTime).toLocaleString()}</p>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex flex-col gap-1">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(log.status)}
                        <span className="text-[10px] font-bold tracking-widest uppercase">
                          {log.status}
                        </span>
                      </div>
                      {log.failedReason && (
                        <p className="text-[9px] text-red-500 font-medium italic line-clamp-1">{log.failedReason}</p>
                      )}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    {log.orderId ? (
                      <div className="flex items-center gap-2 text-luxury-gold hover:text-luxury-black transition-colors cursor-pointer">
                        <span className="text-[10px] font-bold tracking-widest">ORDER #{log.orderId.slice(-6)}</span>
                        <ExternalLink size={10} />
                      </div>
                    ) : (
                      <span className="text-[10px] text-gray-300">N/A</span>
                    )}
                  </td>
                </tr>
              ))}

              {filteredHistory.length === 0 && (
                <tr>
                  <td colSpan={6} className="px-6 py-20 text-center">
                    <Clock className="mx-auto text-gray-200 mb-4" size={32} />
                    <p className="text-[11px] text-gray-400 tracking-[0.3em] uppercase">No dispatch history available</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
