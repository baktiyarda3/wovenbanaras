import React, { useState, useEffect } from "react";
import { 
  Award, 
  Settings, 
  Users, 
  Gift, 
  BarChart3, 
  Plus, 
  Trash2, 
  Save, 
  RefreshCw, 
  Check, 
  X, 
  TrendingUp, 
  ShieldCheck, 
  ShoppingBag,
  Percent,
  Truck,
  Heart
} from "lucide-react";
import { loyaltyService } from "../../core/services/loyaltyService";
import { userService } from "../../core/services/userService";
import { LoyaltySettings, VipLevel, RewardHistory, Referral, CustomerPoints } from "../../types";

export const LoyaltySettingsView: React.FC = () => {
  const [activeTab, setActiveTab] = useState<"settings" | "vip" | "rewards" | "referrals" | "reports">("settings");
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  
  // Data State
  const [settings, setSettings] = useState<LoyaltySettings | null>(null);
  const [vipLevels, setVipLevels] = useState<VipLevel[]>([]);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [customers, setCustomers] = useState<{ [uid: string]: string }>({});
  const [report, setReport] = useState<any>(null);

  // New Reward Modal / Form State (Prepopulated standard options)
  const [showAddRewardModal, setShowAddRewardModal] = useState(false);
  const [newReward, setNewReward] = useState({
    rewardType: "discount_amount" as RewardHistory["rewardType"],
    rewardValue: 500,
    pointsCost: 500,
    freeGiftName: ""
  });

  // Fetch initial data
  const loadData = async () => {
    setLoading(true);
    try {
      const settingsData = await loyaltyService.getLoyaltySettings();
      const vipData = await loyaltyService.getVipLevels();
      const reportData = await loyaltyService.getLoyaltyReport();
      const allCust = await userService.getAllCustomers();
      
      const custMap: { [uid: string]: string } = {};
      allCust.forEach(c => {
        custMap[c.uid] = c.name || c.email;
      });

      setSettings(settingsData);
      setVipLevels(vipData);
      setReport(reportData);
      setCustomers(custMap);
    } catch (err) {
      console.error("Error loading loyalty data:", err);
      alert("Failed to load loyalty settings.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleSaveSettings = async () => {
    if (!settings) return;
    setSaving(true);
    try {
      await loyaltyService.saveLoyaltySettings(settings);
      alert("Loyalty program settings updated successfully.");
      // Reload report
      const rep = await loyaltyService.getLoyaltyReport();
      setReport(rep);
    } catch (err) {
      console.error(err);
      alert("Failed to save settings.");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveVipLevels = async () => {
    setSaving(true);
    try {
      for (const level of vipLevels) {
        await loyaltyService.saveVipLevel(level);
      }
      alert("VIP Tiers configurations saved successfully.");
    } catch (err) {
      console.error(err);
      alert("Failed to save VIP levels.");
    } finally {
      setSaving(false);
    }
  };

  const handleUpdateRulePoints = (key: keyof LoyaltySettings["earningRules"], points: number) => {
    if (!settings) return;
    setSettings({
      ...settings,
      earningRules: {
        ...settings.earningRules,
        [key]: {
          ...settings.earningRules[key],
          points
        }
      }
    });
  };

  const handleToggleRule = (key: keyof LoyaltySettings["earningRules"]) => {
    if (!settings) return;
    setSettings({
      ...settings,
      earningRules: {
        ...settings.earningRules,
        [key]: {
          ...settings.earningRules[key],
          isEnabled: !settings.earningRules[key].isEnabled
        }
      }
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full min-h-[400px]">
        <div className="flex flex-col items-center gap-4">
          <RefreshCw className="animate-spin text-luxury-black" size={32} />
          <p className="text-sm font-mono uppercase tracking-widest text-luxury-gray-dark">Loading Loyalty Core...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-8 space-y-8 bg-white min-h-screen text-luxury-black font-sans antialiased">
      {/* HEADER SECTION */}
      <div className="flex flex-col md:flex-row md:items-center justify-between border-b border-luxury-gray-light pb-6 gap-4">
        <div>
          <span className="text-xs uppercase tracking-widest text-luxury-gray-dark font-mono">Administration Portal</span>
          <h1 className="text-3xl font-light tracking-tight mt-1 flex items-center gap-2">
            Loyalty, Rewards & Referrals <Award className="text-luxury-black" size={24} />
          </h1>
          <p className="text-sm text-luxury-gray-dark mt-2 max-w-xl">
            Configure boutique loyalty structures, adjust earning thresholds, design VIP customer tiers, and track customer referrals.
          </p>
        </div>
        
        {settings && (
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSettings({ ...settings, isEnabled: !settings.isEnabled })}
              className={`px-4 py-2 text-xs font-mono uppercase tracking-widest border transition-all ${
                settings.isEnabled 
                  ? "bg-emerald-50 text-emerald-700 border-emerald-300" 
                  : "bg-red-50 text-red-700 border-red-300"
              }`}
            >
              Loyalty Program: {settings.isEnabled ? "ACTIVE" : "DISABLED"}
            </button>
            <button
              onClick={loadData}
              className="p-2 border border-luxury-gray-dark text-luxury-black hover:bg-luxury-gray-light transition-all"
              title="Refresh Data"
            >
              <RefreshCw size={15} />
            </button>
          </div>
        )}
      </div>

      {/* RESPONSIVE TABS BAR */}
      <div className="flex overflow-x-auto scrollbar-none border-b border-luxury-gray-light pb-px gap-6">
        <button
          onClick={() => setActiveTab("settings")}
          className={`flex items-center gap-2 pb-4 text-xs font-mono uppercase tracking-widest transition-all whitespace-nowrap relative ${
            activeTab === "settings" ? "text-luxury-black font-semibold" : "text-luxury-gray-dark hover:text-luxury-black"
          }`}
        >
          <Settings size={14} />
          Points & Rules Settings
          {activeTab === "settings" && <span className="absolute bottom-0 left-0 w-full h-[2px] bg-luxury-black" />}
        </button>
        <button
          onClick={() => setActiveTab("vip")}
          className={`flex items-center gap-2 pb-4 text-xs font-mono uppercase tracking-widest transition-all whitespace-nowrap relative ${
            activeTab === "vip" ? "text-luxury-black font-semibold" : "text-luxury-gray-dark hover:text-luxury-black"
          }`}
        >
          <Award size={14} />
          VIP Tiers Setup
          {activeTab === "vip" && <span className="absolute bottom-0 left-0 w-full h-[2px] bg-luxury-black" />}
        </button>
        <button
          onClick={() => setActiveTab("reports")}
          className={`flex items-center gap-2 pb-4 text-xs font-mono uppercase tracking-widest transition-all whitespace-nowrap relative ${
            activeTab === "reports" ? "text-luxury-black font-semibold" : "text-luxury-gray-dark hover:text-luxury-black"
          }`}
        >
          <BarChart3 size={14} />
          Loyalty Analytics
          {activeTab === "reports" && <span className="absolute bottom-0 left-0 w-full h-[2px] bg-luxury-black" />}
        </button>
      </div>

      {/* TAB CONTENT: SETTINGS & EARNING RULES */}
      {activeTab === "settings" && settings && (
        <div className="space-y-8 animate-fadeIn">
          {/* GENERAL PARAMS */}
          <div className="bg-luxury-gray-light/30 p-6 border border-luxury-gray-light space-y-6">
            <h2 className="text-sm font-mono uppercase tracking-wider border-b border-luxury-gray-light pb-2">Earning & Redemption Multipliers</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <label className="text-xs font-mono uppercase text-luxury-gray-dark">Points per ₹100 Spent</label>
                <input
                  type="number"
                  value={settings.pointsPer100Spent}
                  onChange={(e) => setSettings({ ...settings, pointsPer100Spent: Number(e.target.value) })}
                  className="w-full bg-white border border-luxury-gray-dark p-3 text-sm focus:outline-none focus:ring-1 focus:ring-luxury-black"
                />
                <span className="text-[10px] text-luxury-gray-dark italic">E.g., 10 points per ₹100 spent converts 10% of order value to points.</span>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-mono uppercase text-luxury-gray-dark">Min Redeemable Points</label>
                <input
                  type="number"
                  value={settings.minRedeemablePoints}
                  onChange={(e) => setSettings({ ...settings, minRedeemablePoints: Number(e.target.value) })}
                  className="w-full bg-white border border-luxury-gray-dark p-3 text-sm focus:outline-none focus:ring-1 focus:ring-luxury-black"
                />
                <span className="text-[10px] text-luxury-gray-dark italic">Minimum points required before a customer can redeem points.</span>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-mono uppercase text-luxury-gray-dark">Max Points Per Order</label>
                <input
                  type="number"
                  value={settings.maxRedeemablePointsPerOrder}
                  onChange={(e) => setSettings({ ...settings, maxRedeemablePointsPerOrder: Number(e.target.value) })}
                  className="w-full bg-white border border-luxury-gray-dark p-3 text-sm focus:outline-none focus:ring-1 focus:ring-luxury-black"
                />
                <span className="text-[10px] text-luxury-gray-dark italic">Maximum points redeemable in a single purchase checkout.</span>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4">
              <div className="space-y-2">
                <label className="text-xs font-mono uppercase text-luxury-gray-dark">Point Expiry (Months)</label>
                <input
                  type="number"
                  value={settings.pointExpiryMonths}
                  onChange={(e) => setSettings({ ...settings, pointExpiryMonths: Number(e.target.value) })}
                  className="w-full bg-white border border-luxury-gray-dark p-3 text-sm focus:outline-none focus:ring-1 focus:ring-luxury-black"
                />
                <span className="text-[10px] text-luxury-gray-dark italic">Duration in months before customer points expire.</span>
              </div>

              <div className="space-y-2">
                <label className="text-xs font-mono uppercase text-luxury-gray-dark">New User Welcome Bonus</label>
                <input
                  type="number"
                  value={settings.welcomeBonus}
                  onChange={(e) => setSettings({ ...settings, welcomeBonus: Number(e.target.value) })}
                  className="w-full bg-white border border-luxury-gray-dark p-3 text-sm focus:outline-none focus:ring-1 focus:ring-luxury-black"
                />
              </div>

              <div className="space-y-2">
                <label className="text-xs font-mono uppercase text-luxury-gray-dark">Birthday Bonus Points</label>
                <input
                  type="number"
                  value={settings.birthdayBonus}
                  onChange={(e) => setSettings({ ...settings, birthdayBonus: Number(e.target.value) })}
                  className="w-full bg-white border border-luxury-gray-dark p-3 text-sm focus:outline-none focus:ring-1 focus:ring-luxury-black"
                />
              </div>
            </div>

            {/* REFERRAL TOGGLE */}
            <div className="border-t border-luxury-gray-light pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-sm font-semibold">Enable Customer Referral Program</h3>
                <p className="text-xs text-luxury-gray-dark">Allow existing loyal clients to refer friends to the store and receive reward incentives.</p>
              </div>
              <button
                onClick={() => setSettings({ ...settings, isReferralEnabled: !settings.isReferralEnabled })}
                className={`px-5 py-2 text-xs font-mono uppercase tracking-widest border transition-all ${
                  settings.isReferralEnabled ? "bg-luxury-black text-white" : "border-luxury-gray-dark hover:bg-luxury-gray-light"
                }`}
              >
                {settings.isReferralEnabled ? "Referrals: ENABLED" : "Referrals: DISABLED"}
              </button>
            </div>

            {/* LOTTERY REWARDS TOGGLE */}
            <div className="border-t border-luxury-gray-light pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
              <div className="space-y-1">
                <h3 className="text-sm font-semibold">Enable Lottery Rewards</h3>
                <p className="text-xs text-luxury-gray-dark">Allow customers to win points, scratch cards, and lucky draws via the storefront/profile.</p>
              </div>
              <button
                onClick={() => setSettings({ ...settings, lotteryRewardsEnabled: settings.lotteryRewardsEnabled !== false ? false : true })}
                className={`px-5 py-2 text-xs font-mono uppercase tracking-widest border transition-all ${
                  settings.lotteryRewardsEnabled !== false ? "bg-luxury-black text-white" : "border-luxury-gray-dark hover:bg-luxury-gray-light"
                }`}
              >
                {settings.lotteryRewardsEnabled !== false ? "Lottery Rewards: ON" : "Lottery Rewards: OFF"}
              </button>
            </div>
          </div>

          {/* DETAILED EARNING RULES */}
          <div className="border border-luxury-gray-light p-6 space-y-6">
            <h2 className="text-sm font-mono uppercase tracking-wider border-b border-luxury-gray-light pb-2">Points Earning Rules Configurations</h2>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              
              {/* RULE: Registration */}
              <div className="p-4 border border-luxury-gray-light bg-white flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="text-xs font-mono uppercase tracking-wider text-luxury-black font-semibold">New Account Signup</h4>
                    <p className="text-xs text-luxury-gray-dark mt-1">Points awarded instantly upon completing store account registration.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.earningRules.registration.isEnabled}
                    onChange={() => handleToggleRule("registration")}
                    className="w-4 h-4 accent-luxury-black cursor-pointer"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-luxury-gray-dark">Award Amount:</span>
                  <input
                    type="number"
                    value={settings.earningRules.registration.points}
                    disabled={!settings.earningRules.registration.isEnabled}
                    onChange={(e) => handleUpdateRulePoints("registration", Number(e.target.value))}
                    className="w-24 bg-white border border-luxury-gray-dark p-1 text-xs text-center disabled:bg-luxury-gray-light disabled:opacity-50"
                  />
                  <span className="text-xs font-mono">Points</span>
                </div>
              </div>

              {/* RULE: First Purchase */}
              <div className="p-4 border border-luxury-gray-light bg-white flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="text-xs font-mono uppercase tracking-wider text-luxury-black font-semibold">First Purchase Bonus</h4>
                    <p className="text-xs text-luxury-gray-dark mt-1">Special points awarded on first checkout purchase completion.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.earningRules.firstPurchase.isEnabled}
                    onChange={() => handleToggleRule("firstPurchase")}
                    className="w-4 h-4 accent-luxury-black cursor-pointer"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-luxury-gray-dark">Award Amount:</span>
                  <input
                    type="number"
                    value={settings.earningRules.firstPurchase.points}
                    disabled={!settings.earningRules.firstPurchase.isEnabled}
                    onChange={(e) => handleUpdateRulePoints("firstPurchase", Number(e.target.value))}
                    className="w-24 bg-white border border-luxury-gray-dark p-1 text-xs text-center disabled:bg-luxury-gray-light disabled:opacity-50"
                  />
                  <span className="text-xs font-mono">Points</span>
                </div>
              </div>

              {/* RULE: Product Review */}
              <div className="p-4 border border-luxury-gray-light bg-white flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="text-xs font-mono uppercase tracking-wider text-luxury-black font-semibold">Product Reviews</h4>
                    <p className="text-xs text-luxury-gray-dark mt-1">Incentivize customers to write authentic saree reviews.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.earningRules.productReview.isEnabled}
                    onChange={() => handleToggleRule("productReview")}
                    className="w-4 h-4 accent-luxury-black cursor-pointer"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-luxury-gray-dark">Award Amount:</span>
                  <input
                    type="number"
                    value={settings.earningRules.productReview.points}
                    disabled={!settings.earningRules.productReview.isEnabled}
                    onChange={(e) => handleUpdateRulePoints("productReview", Number(e.target.value))}
                    className="w-24 bg-white border border-luxury-gray-dark p-1 text-xs text-center disabled:bg-luxury-gray-light disabled:opacity-50"
                  />
                  <span className="text-xs font-mono">Points</span>
                </div>
              </div>

              {/* RULE: Referral Reward */}
              <div className="p-4 border border-luxury-gray-light bg-white flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h4 className="text-xs font-mono uppercase tracking-wider text-luxury-black font-semibold">Referrer Reward points</h4>
                    <p className="text-xs text-luxury-gray-dark mt-1">Points given to the referrer once the referred friend purchases.</p>
                  </div>
                  <input
                    type="checkbox"
                    checked={settings.earningRules.referralBonus.isEnabled}
                    onChange={() => handleToggleRule("referralBonus")}
                    className="w-4 h-4 accent-luxury-black cursor-pointer"
                  />
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-luxury-gray-dark">Award Amount:</span>
                  <input
                    type="number"
                    value={settings.earningRules.referralBonus.points}
                    disabled={!settings.earningRules.referralBonus.isEnabled}
                    onChange={(e) => handleUpdateRulePoints("referralBonus", Number(e.target.value))}
                    className="w-24 bg-white border border-luxury-gray-dark p-1 text-xs text-center disabled:bg-luxury-gray-light disabled:opacity-50"
                  />
                  <span className="text-xs font-mono">Points</span>
                </div>
              </div>

            </div>
          </div>

          <div className="flex justify-end pt-4">
            <button
              onClick={handleSaveSettings}
              disabled={saving}
              className="px-8 py-3 bg-luxury-black text-white text-xs font-mono uppercase tracking-widest hover:opacity-90 flex items-center gap-2 transition-all"
            >
              <Save size={14} />
              {saving ? "Saving Changes..." : "Save Rules Settings"}
            </button>
          </div>
        </div>
      )}

      {/* TAB CONTENT: VIP TIERS SETUP */}
      {activeTab === "vip" && (
        <div className="space-y-8 animate-fadeIn">
          <div className="bg-amber-50/50 p-4 border border-amber-200/60 text-xs text-amber-900 max-w-4xl space-y-1">
            <h4 className="font-semibold uppercase tracking-wider">VIP Tier Spend Progression rules</h4>
            <p>Customers progress tiers automatically based on lifetime completed spend. The loyalty point multipliers will scale accordingly.</p>
          </div>

          <div className="space-y-6">
            {vipLevels.map((lvl, idx) => (
              <div key={lvl.id} className="border border-luxury-gray-light p-6 space-y-4 bg-white shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between border-b border-luxury-gray-light pb-3 gap-2">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-3 rounded-full bg-luxury-black" />
                    <h3 className="font-semibold text-lg">{lvl.name} Tier</h3>
                  </div>
                  <span className="text-xs font-mono text-luxury-gray-dark uppercase">Tier #{idx + 1}</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="space-y-1">
                    <label className="text-xs font-mono uppercase text-luxury-gray-dark">Minimum Spending Threshold (₹)</label>
                    <input
                      type="number"
                      value={lvl.minSpending}
                      onChange={(e) => {
                        const next = [...vipLevels];
                        next[idx].minSpending = Number(e.target.value);
                        setVipLevels(next);
                      }}
                      className="w-full bg-white border border-luxury-gray-dark p-3 text-sm focus:outline-none focus:ring-1 focus:ring-luxury-black"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="text-xs font-mono uppercase text-luxury-gray-dark">Points Multiplier Factor</label>
                    <input
                      type="number"
                      step="0.1"
                      value={lvl.pointMultiplier}
                      onChange={(e) => {
                        const next = [...vipLevels];
                        next[idx].pointMultiplier = Number(e.target.value);
                        setVipLevels(next);
                      }}
                      className="w-full bg-white border border-luxury-gray-dark p-3 text-sm focus:outline-none focus:ring-1 focus:ring-luxury-black"
                    />
                  </div>

                  <div className="flex items-center gap-6 pt-4 sm:pt-6">
                    <label className="flex items-center gap-2 text-xs font-mono uppercase text-luxury-gray-dark cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={lvl.freeShipping}
                        onChange={(e) => {
                          const next = [...vipLevels];
                          next[idx].freeShipping = e.target.checked;
                          setVipLevels(next);
                        }}
                        className="w-4 h-4 accent-luxury-black cursor-pointer"
                      />
                      Free Shipping
                    </label>

                    <label className="flex items-center gap-2 text-xs font-mono uppercase text-luxury-gray-dark cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={lvl.earlySaleAccess}
                        onChange={(e) => {
                          const next = [...vipLevels];
                          next[idx].earlySaleAccess = e.target.checked;
                          setVipLevels(next);
                        }}
                        className="w-4 h-4 accent-luxury-black cursor-pointer"
                      />
                      Early Couture Access
                    </label>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-mono uppercase text-luxury-gray-dark">Exclusive Premium Benefits (comma separated)</label>
                  <input
                    type="text"
                    value={lvl.exclusiveBenefits.join(", ")}
                    onChange={(e) => {
                      const next = [...vipLevels];
                      next[idx].exclusiveBenefits = e.target.value.split(",").map(s => s.trim()).filter(Boolean);
                      setVipLevels(next);
                    }}
                    className="w-full bg-white border border-luxury-gray-dark p-3 text-sm focus:outline-none focus:ring-1 focus:ring-luxury-black"
                  />
                </div>
              </div>
            ))}
          </div>

          <div className="flex justify-end pt-4">
            <button
              onClick={handleSaveVipLevels}
              disabled={saving}
              className="px-8 py-3 bg-luxury-black text-white text-xs font-mono uppercase tracking-widest hover:opacity-90 flex items-center gap-2 transition-all"
            >
              <Save size={14} />
              {saving ? "Saving Tiers..." : "Save VIP configurations"}
            </button>
          </div>
        </div>
      )}

      {/* TAB CONTENT: ANALYTICS REPORTS */}
      {activeTab === "reports" && report && (
        <div className="space-y-8 animate-fadeIn">
          {/* STATS MATRIX */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <div className="border border-luxury-gray-light p-6 bg-white space-y-2">
              <span className="text-[10px] font-mono uppercase text-luxury-gray-dark tracking-widest">Lifetime Issued</span>
              <p className="text-3xl font-light font-mono tracking-tight">{report.pointsIssued?.toLocaleString() || 0}</p>
              <span className="text-[10px] text-emerald-600 block">🌸 Points Earned</span>
            </div>

            <div className="border border-luxury-gray-light p-6 bg-white space-y-2">
              <span className="text-[10px] font-mono uppercase text-luxury-gray-dark tracking-widest">Active Claims</span>
              <p className="text-3xl font-light font-mono tracking-tight">{report.pointsRedeemed?.toLocaleString() || 0}</p>
              <span className="text-[10px] text-amber-600 block">🎟️ Points Redeemed</span>
            </div>

            <div className="border border-luxury-gray-light p-6 bg-white space-y-2">
              <span className="text-[10px] font-mono uppercase text-luxury-gray-dark tracking-widest">Expired Balances</span>
              <p className="text-3xl font-light font-mono tracking-tight">{report.expiredPoints?.toLocaleString() || 0}</p>
              <span className="text-[10px] text-red-500 block">⚠️ Points Forfeited</span>
            </div>

            <div className="border border-luxury-gray-light p-6 bg-white space-y-2">
              <span className="text-[10px] font-mono uppercase text-luxury-gray-dark tracking-widest font-semibold text-luxury-black">Client Referrals</span>
              <p className="text-3xl font-light font-mono tracking-tight">{report.totalReferralsCount || 0}</p>
              <span className="text-[10px] text-luxury-black block">👑 Invites Completed</span>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* TOP POINT HOLDERS */}
            <div className="border border-luxury-gray-light p-6 space-y-4 bg-white">
              <h3 className="text-xs font-mono uppercase tracking-widest font-semibold border-b border-luxury-gray-light pb-2 flex items-center justify-between">
                <span>Top Customer Balances</span>
                <TrendingUp size={14} className="text-luxury-gray-dark" />
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-luxury-gray-light text-luxury-gray-dark font-mono uppercase">
                      <th className="pb-2">Client ID/Name</th>
                      <th className="pb-2 text-center">VIP Tier</th>
                      <th className="pb-2 text-right">Lifetime Spend</th>
                      <th className="pb-2 text-right">Avail. Points</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-luxury-gray-light">
                    {report.topCustomers && report.topCustomers.length > 0 ? (
                      report.topCustomers.map((c: CustomerPoints) => (
                        <tr key={c.userId} className="hover:bg-luxury-gray-light/30">
                          <td className="py-2.5 font-medium">{customers[c.userId] || c.userId.substring(0, 8)}</td>
                          <td className="py-2.5 text-center">
                            <span className="px-2 py-0.5 border border-luxury-gray-dark text-[10px] font-mono uppercase">
                              {c.vipTier}
                            </span>
                          </td>
                          <td className="py-2.5 text-right font-mono">₹{c.vipProgressSpent?.toLocaleString() || 0}</td>
                          <td className="py-2.5 text-right font-mono font-semibold">{c.availablePoints?.toLocaleString()}</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={4} className="py-4 text-center text-luxury-gray-dark italic">No balances recorded yet.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* MOST COMMON REDEMPTIONS */}
            <div className="border border-luxury-gray-light p-6 space-y-4 bg-white">
              <h3 className="text-xs font-mono uppercase tracking-widest font-semibold border-b border-luxury-gray-light pb-2">
                Reward Redemptions Count
              </h3>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-luxury-gray-light text-luxury-gray-dark font-mono uppercase">
                      <th className="pb-2">Reward Benefit Type</th>
                      <th className="pb-2 text-right">Total Claims Issued</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-luxury-gray-light">
                    {report.mostRedeemedRewards && report.mostRedeemedRewards.length > 0 ? (
                      report.mostRedeemedRewards.map((r: any) => (
                        <tr key={r.rewardType} className="hover:bg-luxury-gray-light/30">
                          <td className="py-3 font-medium capitalize">{r.rewardType.replace("_", " ")}</td>
                          <td className="py-3 text-right font-mono font-semibold">{r.count} Voucher(s)</td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={2} className="py-4 text-center text-luxury-gray-dark italic">No rewards redeemed yet.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
