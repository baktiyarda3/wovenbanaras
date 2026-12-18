import React, { useState, useEffect } from "react";
import { useApp } from "../../../core/providers/AppContext";
import { 
  Award, 
  Gift, 
  Wallet, 
  Share2, 
  Clipboard, 
  Check, 
  ChevronRight, 
  RefreshCw, 
  AlertCircle, 
  TrendingUp, 
  Clock, 
  Tag,
  Sparkles,
  Coins,
  Ticket,
  Play,
  RotateCw
} from "lucide-react";
import { loyaltyService } from "../../../core/services/loyaltyService";
import { CustomerPoints, PointsHistoryItem, RewardHistory, Referral, VipLevel } from "../../../types";

export const LoyaltyTab: React.FC = () => {
  const { user, addNotification, loyaltySettings } = useApp();

  const [loading, setLoading] = useState<boolean>(true);
  const [redeeming, setRedeeming] = useState<string | null>(null);
  const [copyCode, setCopyCode] = useState<string | null>(null);
  const [referralCopied, setReferralCopied] = useState<boolean>(false);

  // Live Data States
  const [wallet, setWallet] = useState<CustomerPoints | null>(null);
  const [history, setHistory] = useState<PointsHistoryItem[]>([]);
  const [rewards, setRewards] = useState<RewardHistory[]>([]);
  const [referrals, setReferrals] = useState<Referral[]>([]);
  const [vipLevels, setVipLevels] = useState<VipLevel[]>([]);

  // Interactive Lottery Rewards States
  const [scratchState, setScratchState] = useState<"idle" | "bought" | "scratching" | "scratched">("idle");
  const [scratchPrize, setScratchPrize] = useState<{ type: "points" | "coupon"; value: number; label: string; code?: string } | null>(null);
  const [buyingScratch, setBuyingScratch] = useState<boolean>(false);

  const [drawState, setDrawState] = useState<"idle" | "spinning" | "drawn">("idle");
  const [drawPrize, setDrawPrize] = useState<{ type: "points" | "coupon"; value: number; label: string; code?: string } | null>(null);
  const [buyingDraw, setBuyingDraw] = useState<boolean>(false);
  const [spinRotation, setSpinRotation] = useState<number>(0);

  const [showWinnerPopup, setShowWinnerPopup] = useState<boolean>(false);
  const [latestWinnerPrize, setLatestWinnerPrize] = useState<string>("");

  // Pagination for Point Logs
  const [lastVisible, setLastVisible] = useState<any>(undefined);
  const [hasMoreHistory, setHasMoreHistory] = useState<boolean>(false);

  // Code input for applying a friend's referral code if not already done
  const [applyCode, setApplyCode] = useState<string>("");
  const [applying, setApplying] = useState<boolean>(false);

  const fetchLoyaltyData = async () => {
    if (!user) return;
    setLoading(true);
    try {
      // 1. Fetch wallet points balance
      const walletData = await loyaltyService.getCustomerPoints(user.uid);
      setWallet(walletData);

      // 2. Fetch VIP Tiers configs
      const tiers = await loyaltyService.getVipLevels();
      setVipLevels(tiers);

      // 3. Fetch first page of points history
      const hist = await loyaltyService.getPointsHistory(user.uid);
      setHistory(hist);
      setLastVisible(null);
      setHasMoreHistory(false);

      // 4. Fetch reward vouchers history
      const rewardHistory = await loyaltyService.getRewardHistory(user.uid);
      setRewards(rewardHistory);

      // 5. Fetch referrals initiated
      const referralList = await loyaltyService.getReferrals(user.uid);
      setReferrals(referralList);

    } catch (err) {
      console.error("Error fetching customer loyalty details:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (loyaltySettings?.lotteryRewardsEnabled !== false) {
      fetchLoyaltyData();
    }
  }, [user, loyaltySettings?.lotteryRewardsEnabled]);

  // Load more points history
  const handleLoadMoreHistory = async () => {
    if (!user || !lastVisible) return;
    try {
      const nextHist = await loyaltyService.getPointsHistory(user.uid);
      setHistory(nextHist);
      setLastVisible(null);
      setHasMoreHistory(false);
    } catch (err) {
      console.error(err);
    }
  };

  // Redeem Reward Voucher
  const handleRedeem = async (pointsCost: number, type: RewardHistory["rewardType"], val: number, giftName?: string) => {
    if (!user || !wallet) return;
    
    if ((wallet.availablePoints || wallet.currentPoints || 0) < pointsCost) {
      addNotification("Insufficient Points", "You do not have enough points for this redemption.", "system");
      return;
    }

    if (window.confirm(`Are you sure you want to redeem ${pointsCost} points for this luxury reward?`)) {
      setRedeeming(type);
      try {
        const code = await loyaltyService.redeemPoints(user.uid, pointsCost, `Redeemed reward: ${type}`);
        addNotification("Reward Claimed! 🎟️", `Successfully redeemed. Use code ${code} at checkout.`, "system");
        
        // Refresh local values
        await fetchLoyaltyData();
      } catch (err: any) {
        alert(err.message || "Failed to redeem points.");
      } finally {
        setRedeeming(null);
      }
    }
  };

  // Apply a Referrer Code
  const handleApplyReferral = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!applyCode.trim()) return;

    setApplying(true);
    try {
      await loyaltyService.applyReferralCode(user.uid, user.email, applyCode.trim().toUpperCase());
      addNotification("Code Applied! 🌸", "Welcome bonus points have been awarded successfully.", "system");
      setApplyCode("");
      await fetchLoyaltyData();
    } catch (err: any) {
      alert(err.message || "Invalid or already used referral code.");
    } finally {
      setApplying(false);
    }
  };

  // Copy Referral Code
  const handleCopyReferral = () => {
    if (!wallet) return;
    navigator.clipboard.writeText(wallet.referralCode);
    setReferralCopied(true);
    addNotification("Referral Code Copied", "Share it with friends to earn points!", "system");
    setTimeout(() => setReferralCopied(false), 2000);
  };

  // Copy Reward Code
  const handleCopyRewardCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopyCode(code);
    addNotification("Voucher Copied!", "Discount code is ready to apply at checkout.", "system");
    setTimeout(() => setCopyCode(null), 2000);
  };

  const handleBuyScratch = async () => {
    if (!user || !wallet) return;
    const cost = 150;
    if (wallet.availablePoints < cost) {
      addNotification("Insufficient Points", "You need at least 150 points to buy a scratch card.", "system");
      return;
    }

    setBuyingScratch(true);
    try {
      const res = await loyaltyService.playScratchCard();
      setScratchPrize(res.prize);
      setScratchState("bought");
      await fetchLoyaltyData();
    } catch (err: any) {
      console.error(err);
      addNotification("Error", err?.message || "Failed to purchase scratch card. Please try again.", "system");
    } finally {
      setBuyingScratch(false);
    }
  };

  const handleScratchReveal = () => {
    if (scratchState !== "bought" || !scratchPrize) return;
    setScratchState("scratching");
    
    setTimeout(async () => {
      setScratchState("scratched");
      setLatestWinnerPrize(scratchPrize.label + (scratchPrize.code ? ` (Code: ${scratchPrize.code})` : ""));
      setShowWinnerPopup(true);
      addNotification("Congratulations! 🎉", `You scratched and won: ${scratchPrize.label}`, "system");
    }, 1500);
  };

  const handlePlayLuckyDraw = async () => {
    if (!user || !wallet) return;
    const cost = 100;
    if (wallet.availablePoints < cost) {
      addNotification("Insufficient Points", "You need at least 100 points to enter the lucky draw.", "system");
      return;
    }

    setBuyingDraw(true);
    try {
      const res = await loyaltyService.playLuckyDraw();
      const totalSegments = res.totalSegments || 6;
      const prizeIdx = res.prizeIndex ?? 0;
      const segmentDeg = 360 / totalSegments;
      const targetDeg = 1800 + (360 - (prizeIdx * segmentDeg)) - (segmentDeg / 2);

      setSpinRotation(targetDeg);
      setDrawState("spinning");
      setDrawPrize(res.prize);

      setTimeout(async () => {
        setDrawState("drawn");
        setLatestWinnerPrize(res.prize.label + (res.prize.code ? ` (Code: ${res.prize.code})` : ""));
        setShowWinnerPopup(true);
        addNotification("Couture Fortune! 👑", `Lucky draw results are in. You won: ${res.prize.label}`, "system");
        await fetchLoyaltyData();
      }, 3000);
    } catch (err: any) {
      console.error(err);
      addNotification("Error", err?.message || "Failed to draw. Please try again.", "system");
    } finally {
      setBuyingDraw(false);
    }
  };

  if (!user) {
    return (
      <div className="p-8 text-center text-luxury-gray-dark border border-dashed border-luxury-gray-dark">
        <p className="text-xs font-mono uppercase">Please sign in to access your Loyalty benefits.</p>
      </div>
    );
  }

  if (loyaltySettings?.lotteryRewardsEnabled === false) {
    return null;
  }

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-3">
        <RefreshCw className="animate-spin text-luxury-black" size={24} />
        <span className="text-[10px] font-mono uppercase tracking-widest text-luxury-gray-dark">Fetching Loyalty Wallet...</span>
      </div>
    );
  }

  // Calculate VIP details
  const currentTierConfig = vipLevels.find(t => t.name.toLowerCase() === (wallet?.vipTier || "bronze").toLowerCase());
  const nextTierIndex = vipLevels.findIndex(t => t.name.toLowerCase() === (wallet?.vipTier || "bronze").toLowerCase()) + 1;
  const nextTierConfig = nextTierIndex < vipLevels.length ? vipLevels[nextTierIndex] : null;

  const pointsToNextTier = nextTierConfig && wallet
    ? Math.max(0, nextTierConfig.minSpending - wallet.vipProgressSpent)
    : 0;

  const progressPercent = nextTierConfig && wallet
    ? Math.min(100, (wallet.vipProgressSpent / nextTierConfig.minSpending) * 100)
    : 100;

  return (
    <div className="space-y-8 animate-fadeIn font-sans text-luxury-black bg-white">
      {/* TITLE BOARD */}
      <div className="pb-4 border-b border-luxury-gray-light">
        <h3 className="text-xs font-serif tracking-[0.25em] text-luxury-black font-bold uppercase flex items-center gap-2">
          <span>WOVEN BANARAS LOYALTY BOARD</span>
        </h3>
        <p className="text-[10px] text-luxury-gray-dark mt-1">Review points history, claimed couture rewards, membership status, and referrals progress.</p>
      </div>

      {/* CORE STATS GRID */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* WALLET POINTS BALANCE */}
        <div className="bg-luxury-black text-white p-6 border border-luxury-gray-dark flex flex-col justify-between aspect-[1.6/1]">
          <div className="flex justify-between items-start">
            <span className="text-[9px] tracking-[0.2em] text-gray-400 font-bold uppercase font-mono">AVAILABLE COINS</span>
            <Award className="text-amber-400" size={18} />
          </div>
          <div>
            <h4 className="text-3xl font-mono font-light text-amber-400">{wallet?.availablePoints.toLocaleString() || 0}</h4>
            <span className="text-[8px] text-gray-400 uppercase tracking-widest mt-1 block">Active Loyalty Points</span>
          </div>
        </div>

        {/* VIP STATUS CARD */}
        <div className="border border-luxury-gray-light p-6 flex flex-col justify-between bg-white aspect-[1.6/1]">
          <div className="flex justify-between items-start">
            <span className="text-[9px] tracking-[0.2em] text-luxury-gray-dark font-bold uppercase font-mono">VIP CLASSIFICATION</span>
            <span className="text-[9px] font-bold text-white tracking-widest uppercase bg-luxury-black px-2 py-0.5 font-mono">
              {wallet?.vipTier || "BRONZE"}
            </span>
          </div>
          <div>
            {currentTierConfig && (
              <span className="text-[10px] text-luxury-black block font-mono font-medium">
                ✨ {currentTierConfig.pointMultiplier}x Point Multiplier active
              </span>
            )}
            <span className="text-[8px] text-luxury-gray-dark uppercase tracking-widest mt-1 block">Lifetime spend: ₹{wallet?.vipProgressSpent.toLocaleString() || 0}</span>
          </div>
        </div>

        {/* MILESTONE PROGRESS */}
        <div className="border border-luxury-gray-light p-6 flex flex-col justify-between bg-white aspect-[1.6/1]">
          <div className="flex justify-between items-start">
            <span className="text-[9px] tracking-[0.2em] text-luxury-gray-dark font-bold uppercase font-mono">NEXT TIER PROGRESS</span>
            <TrendingUp size={16} className="text-luxury-black" />
          </div>
          <div>
            <div className="w-full bg-luxury-gray-light h-1.5 rounded-none overflow-hidden mb-2">
              <div 
                className="bg-luxury-black h-full transition-all duration-500" 
                style={{ width: `${progressPercent}%` }} 
              />
            </div>
            {nextTierConfig ? (
              <span className="text-[8px] text-luxury-gray-dark uppercase tracking-wider block font-mono">
                Spend ₹{pointsToNextTier.toLocaleString()} more to unlock {nextTierConfig.name} VIP
              </span>
            ) : (
              <span className="text-[8px] text-luxury-gray-dark uppercase tracking-wider block font-mono">
                Ultimate Elite Tier Reached! 👑
              </span>
            )}
          </div>
        </div>
      </div>

      {/* COUTURE FORTUNE ARENA */}
      <div className="space-y-6 pt-4">
        {/* REWARD BANNER */}
        <div className="relative bg-gradient-to-r from-stone-950 via-amber-950 to-stone-950 border border-amber-600/30 p-6 rounded-none text-white overflow-hidden shadow-md">
          {/* Subtle gold lines and sparkles in background */}
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <Sparkles size={120} className="text-amber-500 animate-pulse" />
          </div>
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1 max-w-xl">
              <div className="flex items-center gap-1.5 text-amber-400">
                <Sparkles size={12} className="animate-spin duration-3000" />
                <span className="text-[8px] font-bold tracking-[0.3em] uppercase font-mono">BANARAS COUTURE FORTUNE</span>
              </div>
              <h4 className="text-lg font-serif tracking-wider font-semibold text-amber-100">THE GOLDEN LOTTERY & REWARDS ARENA</h4>
              <p className="text-[10px] text-gray-300 leading-relaxed font-sans">
                Exchange your available points for exclusive scratch cards or enter the golden lucky draw. Instantly win luxury voucher discounts or massive bonus points credited directly to your profile.
              </p>
            </div>
            <div className="flex items-center gap-3">
              <div className="bg-amber-500/10 border border-amber-500/25 px-4 py-3 text-center">
                <span className="block text-[8px] font-mono tracking-widest text-gray-400 uppercase">SCRATCH CARD</span>
                <span className="text-xs font-bold font-mono text-amber-400">150 COINS</span>
              </div>
              <div className="bg-amber-500/10 border border-amber-500/25 px-4 py-3 text-center">
                <span className="block text-[8px] font-mono tracking-widest text-gray-400 uppercase">LUCKY DRAW</span>
                <span className="text-xs font-bold font-mono text-amber-400">100 COINS</span>
              </div>
            </div>
          </div>
        </div>

        {/* GAMES BENTO GRID */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {/* GAME 1: COUTURE SCRATCH CARD */}
          <div className="border border-luxury-gray-light bg-luxury-cream/10 p-6 flex flex-col justify-between space-y-6 relative overflow-hidden">
            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <span className="text-[9px] tracking-widest text-luxury-gold uppercase font-bold font-mono">GAME CHANNELS</span>
                <Ticket size={14} className="text-luxury-gold" />
              </div>
              <h5 className="font-serif text-sm font-semibold tracking-wider text-luxury-black">BANARASI FOIL SCRATCH CARD</h5>
              <p className="text-[10px] text-luxury-gray-dark leading-relaxed">
                Spend 150 loyalty points to buy a custom handloom card. Scratch the protective gold coating to unlock luxury rewards.
              </p>
            </div>

            {/* Scratch Arena Interactive Area */}
            <div className="flex items-center justify-center py-4">
              {scratchState === "idle" ? (
                <div className="border border-dashed border-luxury-gold/50 bg-amber-500/5 hover:bg-amber-500/10 p-8 text-center transition-all w-full max-w-[280px] h-[160px] flex flex-col items-center justify-center space-y-3">
                  <Coins className="text-luxury-gold animate-bounce" size={24} />
                  <p className="text-[9px] font-mono uppercase tracking-widest text-luxury-black font-semibold">Buy Custom Scratch Card</p>
                  <button
                    onClick={handleBuyScratch}
                    disabled={buyingScratch}
                    className="px-4 py-1.5 bg-luxury-black hover:bg-luxury-gold hover:text-luxury-black text-white text-[9px] font-mono uppercase tracking-widest transition-all cursor-pointer"
                  >
                    {buyingScratch ? "ISSUING CARD..." : "SPEND 150 COINS"}
                  </button>
                </div>
              ) : scratchState === "bought" ? (
                <div 
                  onClick={handleScratchReveal}
                  className="w-full max-w-[280px] h-[160px] bg-gradient-to-br from-amber-400 via-amber-500 to-amber-600 rounded-none cursor-pointer flex flex-col items-center justify-center p-4 shadow-lg text-center relative overflow-hidden group select-none animate-pulse hover:animate-none border border-amber-300"
                >
                  <div className="absolute inset-0 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(255,255,255,0.25),rgba(0,0,0,0))]" />
                  <Sparkles size={20} className="text-white mb-2 animate-spin duration-3000" />
                  <p className="text-xs font-serif font-bold text-luxury-black tracking-[0.2em] uppercase">✨ SCRATCH ME ✨</p>
                  <p className="text-[8px] font-mono text-luxury-black/70 uppercase tracking-widest mt-1">Tap card to scratch & reveal prize</p>
                </div>
              ) : scratchState === "scratching" ? (
                <div className="w-full max-w-[280px] h-[160px] bg-amber-50 border border-amber-200 flex flex-col items-center justify-center p-4 text-center">
                  <RefreshCw size={24} className="text-luxury-gold animate-spin mb-2" />
                  <p className="text-[9px] font-mono uppercase tracking-[0.25em] text-luxury-gold animate-pulse font-semibold">Peeling Gold Coating...</p>
                </div>
              ) : (
                <div className="w-full max-w-[280px] h-[160px] bg-white border-2 border-luxury-gold p-4 flex flex-col items-center justify-center text-center relative overflow-hidden">
                  <div className="absolute top-0 left-0 bg-luxury-gold text-luxury-black font-mono text-[7px] font-bold px-2 py-0.5 uppercase tracking-widest">REVEALED</div>
                  <Award size={28} className="text-luxury-gold mb-2" />
                  <p className="text-[10px] font-serif font-bold text-luxury-black uppercase tracking-widest">{scratchPrize?.label}</p>
                  {scratchPrize?.code && (
                    <span className="font-mono text-[9px] tracking-widest text-luxury-gold mt-1 bg-luxury-cream/40 px-2 py-1 border border-luxury-gold/20 block">{scratchPrize.code}</span>
                  )}
                  <button
                    onClick={() => setScratchState("idle")}
                    className="mt-3 text-[8px] font-mono uppercase tracking-widest text-luxury-black hover:text-luxury-gold underline cursor-pointer"
                  >
                    Play Again
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* GAME 2: LUCKY DRAW WHEEL */}
          <div className="border border-luxury-gray-light bg-luxury-cream/10 p-6 flex flex-col justify-between space-y-6 relative overflow-hidden">
            <div className="space-y-1">
              <div className="flex justify-between items-center">
                <span className="text-[9px] tracking-widest text-luxury-gold uppercase font-bold font-mono">ROYAL CHANNELS</span>
                <RotateCw size={14} className="text-luxury-gold" />
              </div>
              <h5 className="font-serif text-sm font-semibold tracking-wider text-luxury-black">GOLDEN LUCKY SPIN DRAW</h5>
              <p className="text-[10px] text-luxury-gray-dark leading-relaxed">
                Spend 100 points to trigger the golden wheel. Win up to 1,000 golden coins or premium couture vouchers instantly!
              </p>
            </div>

            {/* Lucky Spin Wheel UI */}
            <div className="flex flex-col items-center justify-center space-y-4">
              {drawState === "idle" ? (
                <div className="flex flex-col items-center justify-center space-y-3 py-4 w-full max-w-[280px]">
                  {/* Static decorative mini wheel */}
                  <div className="w-24 h-24 rounded-full border-4 border-luxury-gold/40 flex items-center justify-center bg-amber-50/5 relative animate-pulse">
                    <div className="absolute w-full h-0.5 bg-luxury-gold/20 rotate-0" />
                    <div className="absolute w-full h-0.5 bg-luxury-gold/20 rotate-45" />
                    <div className="absolute w-full h-0.5 bg-luxury-gold/20 rotate-90" />
                    <div className="absolute w-full h-0.5 bg-luxury-gold/20 rotate-135" />
                    <div className="w-6 h-6 rounded-full bg-luxury-gold flex items-center justify-center text-[8px] font-mono font-bold text-luxury-black">100</div>
                  </div>
                  <button
                    onClick={handlePlayLuckyDraw}
                    disabled={buyingDraw}
                    className="px-4 py-1.5 bg-luxury-black hover:bg-luxury-gold hover:text-luxury-black text-white text-[9px] font-mono uppercase tracking-widest transition-all cursor-pointer mt-1"
                  >
                    {buyingDraw ? "PREPARING DRAW..." : "ENTER DRAW FOR 100 COINS"}
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center space-y-4 py-2 w-full">
                  <div className="relative">
                    {/* The pointer at the top */}
                    <div className="absolute -top-2 left-1/2 -translate-x-1/2 w-0 h-0 border-l-[8px] border-l-transparent border-r-[8px] border-r-transparent border-t-[12px] border-t-amber-500 z-20 shadow-md" />
                    
                    {/* The Wheel */}
                    <div 
                      className="w-28 h-28 rounded-full border-4 border-luxury-black bg-gradient-to-r from-amber-100 to-amber-50 relative shadow-lg flex items-center justify-center overflow-hidden transition-transform ease-out duration-[3000ms]"
                      style={{ transform: `rotate(${spinRotation}deg)` }}
                    >
                      {/* Inner sections */}
                      <div className="absolute inset-0 bg-[conic-gradient(from_0deg,#d97706_0deg_60deg,#1c1917_60deg_120deg,#f59e0b_120deg_180deg,#292524_180deg_240deg,#fbbf24_240deg_300deg,#44403c_300deg_360deg)] opacity-20" />
                      <div className="absolute w-full h-0.5 bg-luxury-black/30" style={{ transform: 'rotate(0deg)' }} />
                      <div className="absolute w-full h-0.5 bg-luxury-black/30" style={{ transform: 'rotate(60deg)' }} />
                      <div className="absolute w-full h-0.5 bg-luxury-black/30" style={{ transform: 'rotate(120deg)' }} />
                      
                      {/* Center Pin */}
                      <div className="w-8 h-8 rounded-full bg-luxury-black border border-luxury-gold flex items-center justify-center z-10 shadow-md">
                        <Sparkles size={10} className="text-luxury-gold animate-pulse" />
                      </div>
                    </div>
                  </div>

                  <div className="text-center">
                    {drawState === "spinning" ? (
                      <p className="text-[9px] font-mono uppercase tracking-[0.25em] text-luxury-gold animate-pulse font-semibold">Spinning Golden Wheel...</p>
                    ) : (
                      <div className="space-y-1">
                        <span className="text-[7px] font-mono tracking-widest text-gray-400 uppercase block">WINNING RESULT</span>
                        <p className="text-[10px] font-serif font-bold text-luxury-black uppercase tracking-wider">{drawPrize?.label}</p>
                        {drawPrize?.code && (
                          <span className="font-mono text-[8px] tracking-widest text-luxury-gold mt-1 bg-luxury-cream/40 px-2 py-0.5 border border-luxury-gold/20 inline-block">{drawPrize.code}</span>
                        )}
                        <button
                          onClick={() => setDrawState("idle")}
                          className="block mx-auto mt-2 text-[8px] font-mono uppercase tracking-widest text-luxury-black hover:text-luxury-gold underline cursor-pointer"
                        >
                          Spin Again
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* WINNER CONGRATULATIONS POPUP */}
      {showWinnerPopup && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-luxury-black/75 backdrop-blur-sm animate-fadeIn">
          <div className="bg-white border-2 border-luxury-gold p-8 max-w-sm w-full text-center relative shadow-2xl space-y-6">
            <div className="absolute -top-10 left-1/2 -translate-x-1/2 bg-luxury-black text-luxury-gold w-16 h-16 rounded-full border border-luxury-gold flex items-center justify-center shadow-lg animate-bounce">
              <Sparkles size={24} />
            </div>
            
            <div className="space-y-2 pt-4">
              <span className="text-[9px] tracking-[0.3em] text-luxury-gold font-bold uppercase block">COUTURE FORTUNE WINNER</span>
              <h4 className="font-serif text-xl font-bold tracking-widest text-luxury-black">CONGRATULATIONS!</h4>
              <p className="text-xs text-gray-400">Your luxury Banaras fortune has been revealed and successfully credited.</p>
            </div>

            <div className="bg-luxury-cream/30 border border-luxury-gold/30 py-4 px-6 rounded-none">
              <span className="text-[7px] font-mono tracking-widest text-gray-400 block uppercase mb-1">YOU WON</span>
              <p className="font-serif text-sm font-bold text-luxury-black uppercase tracking-widest">{latestWinnerPrize}</p>
            </div>

            <p className="text-[9px] text-gray-400 leading-relaxed italic">
              Voucher codes are saved under your claimed ledger history and can be applied at checkout. Points are instantly added to your Available Coins.
            </p>

            <button
              onClick={() => {
                setShowWinnerPopup(false);
                setScratchState("idle");
                setDrawState("idle");
              }}
              className="w-full py-3 bg-luxury-black hover:bg-luxury-gold hover:text-luxury-black text-white text-[10px] tracking-widest font-bold uppercase transition-all cursor-pointer"
            >
              CLAIM AND DISMISS
            </button>
          </div>
        </div>
      )}

      {/* REWARD REDEMPTIONS MARKETPLACE */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-luxury-gray-light">
          <Gift size={14} className="text-luxury-black" />
          <span className="text-[10px] font-bold tracking-widest text-luxury-black uppercase">REDEEM POINTS FOR COUTURE CODES</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {/* OFFER 1: ₹150 Off Saree */}
          <div className="border border-luxury-gray-light p-4 flex flex-col justify-between bg-white space-y-4">
            <div>
              <span className="text-[8px] font-mono bg-luxury-gray-light px-2 py-0.5 text-luxury-black font-semibold">COUPON CODE</span>
              <h4 className="text-sm font-serif font-semibold mt-1">₹150 Off Couture Drapery</h4>
              <p className="text-[10px] text-luxury-gray-dark mt-1 font-light">Claim ₹150 flat discount voucher code applicable to any luxury saree.</p>
            </div>
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs font-mono font-semibold text-luxury-black">300 Points</span>
              <button
                onClick={() => handleRedeem(300, "discount_amount", 150)}
                disabled={redeeming !== null || (wallet?.availablePoints || 0) < 300}
                className="px-3 py-1.5 bg-luxury-black text-white hover:bg-opacity-80 transition-all text-[8px] font-mono uppercase tracking-widest disabled:opacity-40"
              >
                {redeeming === "discount_amount" ? "Redeeming..." : "Redeem"}
              </button>
            </div>
          </div>

          {/* OFFER 2: ₹500 Off Saree */}
          <div className="border border-luxury-gray-light p-4 flex flex-col justify-between bg-white space-y-4">
            <div>
              <span className="text-[8px] font-mono bg-luxury-gray-light px-2 py-0.5 text-luxury-black font-semibold">PREMIUM COUPON</span>
              <h4 className="text-sm font-serif font-semibold mt-1">₹500 Off Premium Banarasi</h4>
              <p className="text-[10px] text-luxury-gray-dark mt-1 font-light">Flat ₹500 discount code. Absolute luxury, zero purchase limits.</p>
            </div>
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs font-mono font-semibold text-luxury-black">1000 Points</span>
              <button
                onClick={() => handleRedeem(1000, "discount_amount", 500)}
                disabled={redeeming !== null || (wallet?.availablePoints || 0) < 1000}
                className="px-3 py-1.5 bg-luxury-black text-white hover:bg-opacity-80 transition-all text-[8px] font-mono uppercase tracking-widest disabled:opacity-40"
              >
                {redeeming === "discount_amount" ? "Redeeming..." : "Redeem"}
              </button>
            </div>
          </div>

          {/* OFFER 3: Free Shipping / Stitching */}
          <div className="border border-luxury-gray-light p-4 flex flex-col justify-between bg-white space-y-4">
            <div>
              <span className="text-[8px] font-mono bg-luxury-gray-light px-2 py-0.5 text-luxury-black font-semibold">COUTURE PERK</span>
              <h4 className="text-sm font-serif font-semibold mt-1">Free Premium Shipping</h4>
              <p className="text-[10px] text-luxury-gray-dark mt-1 font-light">Exquisite shipping coordinates courier handling with zero fees.</p>
            </div>
            <div className="flex items-center justify-between pt-2">
              <span className="text-xs font-mono font-semibold text-luxury-black">200 Points</span>
              <button
                onClick={() => handleRedeem(200, "free_shipping", 0)}
                disabled={redeeming !== null || (wallet?.availablePoints || 0) < 200}
                className="px-3 py-1.5 bg-luxury-black text-white hover:bg-opacity-80 transition-all text-[8px] font-mono uppercase tracking-widest disabled:opacity-40"
              >
                {redeeming === "free_shipping" ? "Redeeming..." : "Redeem"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ACTIVE REWARD CODES */}
      {rewards.filter(r => r.status === "active").length > 0 && (
        <div className="border border-luxury-gray-light p-5 space-y-3 bg-luxury-gray-light/10">
          <div className="flex items-center gap-2 pb-1.5 border-b border-luxury-gray-light">
            <Tag size={13} className="text-luxury-black" />
            <span className="text-[10px] font-bold tracking-widest text-luxury-black uppercase">MY ACTIVE COUPONS VOUCHERS</span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {rewards.filter(r => r.status === "active").map((r) => (
              <div key={r.id} className="bg-white p-3 border border-luxury-gray-light flex justify-between items-center">
                <div>
                  <span className="text-[8px] uppercase font-mono tracking-widest text-luxury-gray-dark block">
                    Claimed {new Date(r.createdAt).toLocaleDateString()}
                  </span>
                  <span className="text-xs font-semibold block capitalize">{r.rewardType.replace("_", " ")}</span>
                </div>
                <button
                  onClick={() => handleCopyRewardCode(r.code)}
                  className="flex items-center gap-1 bg-luxury-black text-white px-2.5 py-1 text-[9px] font-mono hover:opacity-85"
                >
                  {copyCode === r.code ? (
                    <>
                      <Check size={11} className="text-green-400" />
                      COPIED
                    </>
                  ) : (
                    <>
                      <Clipboard size={11} />
                      {r.code}
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* REFERRAL SHARING NETWORK */}
      <div className="p-6 border border-luxury-gray-light bg-luxury-gray-light/30 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-7 space-y-2">
          <div className="flex items-center gap-2">
            <Share2 size={14} className="text-luxury-black" />
            <span className="text-[10px] font-bold tracking-widest uppercase text-luxury-black font-mono">WOVEN BANARAS INVITATIONS</span>
          </div>
          <p className="text-xs text-luxury-gray-dark font-light leading-relaxed">
            Invite friends to shop at Woven Banaras. Once they register and complete their first successful saree order, they'll receive welcome bonus credits, and you'll receive 1,500 loyalty points instantly.
          </p>
          <div className="flex items-center gap-1.5 text-[10px] text-luxury-black font-semibold uppercase">
            <span>SUCCESFUL INVITES:</span>
            <span className="font-mono text-luxury-black font-bold text-xs">{referrals.filter(r => r.status === "purchased" || r.status === "rewarded").length} Referred customers</span>
          </div>
        </div>

        <div className="md:col-span-5 bg-white p-4 border border-luxury-gray-light space-y-3">
          <span className="text-[8px] tracking-widest text-luxury-gray-dark font-bold uppercase font-mono block">YOUR INVITE CODE</span>
          <div className="flex border border-luxury-gray-dark overflow-hidden">
            <div className="bg-white px-3 py-2 text-xs font-mono font-bold text-luxury-black flex-1 select-all select-none">
              {wallet?.referralCode || "LOOM-XXXX-XXXX"}
            </div>
            <button
              onClick={handleCopyReferral}
              className="bg-luxury-black hover:opacity-90 text-white px-3.5 flex items-center justify-center border-l border-luxury-gray-dark cursor-pointer"
            >
              {referralCopied ? <Check size={13} className="text-green-400" /> : <Clipboard size={13} />}
            </button>
          </div>
        </div>
      </div>

      {/* ENTER CODE PANEL (IF NEVER PREVIOUSLY REFERRED) */}
      {referrals.length === 0 && (
        <form onSubmit={handleApplyReferral} className="p-4 border border-luxury-gray-light bg-white space-y-3 max-w-md">
          <label className="text-[9px] tracking-widest text-luxury-gray-dark uppercase font-bold block">WERE YOU REFERRED BY A FRIEND?</label>
          <div className="flex gap-2">
            <input
              type="text"
              required
              value={applyCode}
              onChange={e => setApplyCode(e.target.value)}
              placeholder="LOOM-XXXX-XXXX"
              className="flex-1 border border-luxury-gray-dark px-3 py-1.5 text-xs focus:outline-none focus:border-luxury-black uppercase font-mono"
            />
            <button
              type="submit"
              disabled={applying}
              className="bg-luxury-black text-white px-4 py-1.5 text-[9px] font-mono uppercase tracking-widest hover:opacity-85 disabled:opacity-50"
            >
              {applying ? "APPLYING..." : "SUBMIT"}
            </button>
          </div>
        </form>
      )}

      {/* POINTS LEDGER / HISTORY TRANSACTION LOGS */}
      <div className="space-y-4">
        <div className="flex items-center gap-2 pb-2 border-b border-luxury-gray-light">
          <Clock size={14} className="text-luxury-black" />
          <span className="text-[10px] font-bold tracking-widest text-luxury-black uppercase">POINTS LEDGER TRANSACTIONS</span>
        </div>

        <div className="border border-luxury-gray-light bg-white overflow-hidden">
          {history.length > 0 ? (
            <div className="divide-y divide-luxury-gray-light">
              {history.map((log) => (
                <div key={log.id} className="p-4 flex items-center justify-between text-xs hover:bg-luxury-gray-light/20 transition-all">
                  <div className="space-y-1">
                    <span className="text-[8px] font-mono text-luxury-gray-dark block uppercase">
                      {new Date(log.createdAt).toLocaleDateString()} at {new Date(log.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <p className="font-medium text-luxury-black leading-tight">{log.description}</p>
                  </div>
                  <span className={`font-mono font-bold text-sm ${log.type === "earn" ? "text-green-600" : "text-red-500"}`}>
                    {log.type === "earn" ? `+${log.points}` : `-${log.points}`}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="p-8 text-center text-luxury-gray-dark italic text-xs">
              No transactions logged in this ledger yet.
            </div>
          )}
        </div>

        {hasMoreHistory && (
          <div className="flex justify-center pt-2">
            <button
              onClick={handleLoadMoreHistory}
              className="px-4 py-2 border border-luxury-gray-dark text-[9px] font-mono uppercase tracking-widest text-luxury-black hover:bg-luxury-gray-light transition-all"
            >
              Load Older Ledger Entries
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
