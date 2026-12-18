import React, { useState, useEffect } from "react";
import { useApp } from "../../core/providers/AppContext";
import { ProductReview, SareeProduct } from "../../types";
import { 
  Star, 
  MessageSquare, 
  CheckCircle, 
  Image as ImageIcon, 
  ThumbsUp, 
  ThumbsDown,
  AlertTriangle, 
  Check, 
  X, 
  Upload,
  User,
  Lock,
  ChevronLeft,
  ChevronRight,
  Pin,
  Sparkles,
  Trash2,
  EyeOff
} from "lucide-react";
import { reviewAPI } from "../../core/services/apiClient";

interface ProductReviewsWidgetProps {
  productId: string;
  product: SareeProduct;
}

export const ProductReviewsWidget: React.FC<ProductReviewsWidgetProps> = ({ productId, product }) => {
  const { isReviewsEnabled, user, orders, addNotification } = useApp();

  // If reviews feature is disabled, render absolutely nothing
  if (!isReviewsEnabled) {
    return null;
  }

  // --- STATE DEFINITIONS ---
  const [allReviews, setAllReviews] = useState<ProductReview[]>([]);
  const [reviews, setReviews] = useState<ProductReview[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [visibleCount, setVisibleCount] = useState(5);
  const [hasMore, setHasMore] = useState(false);

  // Sorting & Filtering State
  const [sortBy, setSortBy] = useState<"recent" | "highest" | "lowest" | "helpful">("recent");
  const [starFilter, setStarFilter] = useState<number | null>(null);
  const [verifiedFilter, setVerifiedFilter] = useState(false);
  const [photosFilter, setPhotosFilter] = useState(false);

  // Form State
  const [showForm, setShowForm] = useState(false);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [title, setTitle] = useState("");
  const [text, setText] = useState("");
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [recommend, setRecommend] = useState(true);
  const [images, setImages] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  // Anti-Spam & Vote Verification States
  const [hasReviewed, setHasReviewed] = useState(false);
  const [userLikes, setUserLikes] = useState<Set<string>>(new Set());
  const [userDislikes, setUserDislikes] = useState<Set<string>>(new Set());

  // Compact Stats State
  const [stats, setStats] = useState({
    total: 0,
    average: 5.0,
    distribution: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 }
  });

  // Zoomed Image gallery state
  const [activeGallery, setActiveGallery] = useState<{ images: string[]; index: number } | null>(null);

  // Check if current user is verified purchaser
  const isVerifiedPurchaser = user && orders && orders.some(
    (order: any) => order.userId === user.uid && 
    order.items && order.items.some((item: any) => item.productId === productId || item.id === productId)
  );

  const applyFiltersAndSort = (source: ProductReview[], count: number) => {
    let filtered = [...source];
    if (starFilter !== null) {
      filtered = filtered.filter(r => r.rating === starFilter);
    }
    if (verifiedFilter) {
      filtered = filtered.filter(r => r.isVerifiedPurchase);
    }
    if (photosFilter) {
      filtered = filtered.filter(r => r.images && r.images.length > 0);
    }

    if (sortBy === "recent") {
      filtered.sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else if (sortBy === "highest") {
      filtered.sort((a, b) => b.rating - a.rating || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else if (sortBy === "lowest") {
      filtered.sort((a, b) => a.rating - b.rating || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    } else if (sortBy === "helpful") {
      filtered.sort((a, b) => b.helpfulCount - a.helpfulCount || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }

    setHasMore(filtered.length > count);
    setReviews(filtered.slice(0, count));
  };

  const loadProductReviews = async () => {
    try {
      setLoading(true);
      const data = await reviewAPI.getByProduct(productId);
      const rawList = Array.isArray(data?.reviews) ? data.reviews : [];
      const mapped: ProductReview[] = rawList.map((r: any) => ({
        id: r.id,
        productId: r.productId || productId,
        userId: r.userId || "",
        userName: r.userName || "Verified Patron",
        rating: Number(r.rating || 5),
        title: r.title || "",
        text: r.comment ?? r.text ?? "",
        images: Array.isArray(r.images) ? r.images : [],
        isVerifiedPurchase: Boolean(r.isVerifiedPurchase ?? r.verifiedPurchase),
        helpfulCount: Number(r.helpfulLikes ?? r.helpfulCount ?? 0),
        status: r.isApproved === false ? "rejected" : "approved",
        createdAt: r.createdAt || new Date().toISOString(),
        adminReply: r.adminReply || undefined,
        isAnonymous: Boolean(r.isAnonymous),
        recommend: r.recommend !== false,
        reported: Boolean(r.reported),
        pinned: Boolean(r.isPinned ?? r.pinned),
        featured: Boolean(r.isFeatured ?? r.featured),
      }));

      setAllReviews(mapped);
      applyFiltersAndSort(mapped, visibleCount);

      const summary = data?.summary;
      if (summary) {
        const dist = summary.breakdown || { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
        setStats({
          total: Number(summary.totalReviews || 0),
          average: Number(summary.averageRating || 0) || 5.0,
          distribution: {
            5: Number(dist[5] || 0),
            4: Number(dist[4] || 0),
            3: Number(dist[3] || 0),
            2: Number(dist[2] || 0),
            1: Number(dist[1] || 0),
          },
        });
        product.rating = Number(summary.averageRating || 0) || 5.0;
        product.reviewCount = Number(summary.totalReviews || 0);
      }

      if (user) {
        setHasReviewed(mapped.some(r => r.userId === user.uid));
        const likes = new Set<string>();
        const dislikes = new Set<string>();
        const votes = data?.userVotes || {};
        Object.entries(votes).forEach(([rid, vote]) => {
          if (vote === "like") likes.add(rid);
          if (vote === "dislike") dislikes.add(rid);
        });
        setUserLikes(likes);
        setUserDislikes(dislikes);
      } else {
        setHasReviewed(false);
        setUserLikes(new Set());
        setUserDislikes(new Set());
      }
    } catch (err) {
      console.error("Error loading product reviews:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchReviews = async (isLoadMore = false) => {
    if (isLoadMore) {
      setLoadingMore(true);
      const nextCount = visibleCount + 5;
      setVisibleCount(nextCount);
      applyFiltersAndSort(allReviews, nextCount);
      setLoadingMore(false);
      return;
    }
    await loadProductReviews();
  };

  useEffect(() => {
    setVisibleCount(5);
    applyFiltersAndSort(allReviews, 5);
  }, [sortBy, starFilter, verifiedFilter, photosFilter]);

  useEffect(() => {
    loadProductReviews();
  }, [productId, user]);

  // --- VOTE ACTIONS (Anti-Spam) ---
  const handleVote = async (reviewId: string, type: "like" | "dislike") => {
    if (!user) {
      addNotification("Authentication Required", "Please sign in to log your experience verification.", "system");
      return;
    }

    const hasLiked = userLikes.has(reviewId);
    const hasDisliked = userDislikes.has(reviewId);

    if (type === "like" && hasLiked) {
      addNotification("Already Voted", "You have already registered your helpfulness vote for this review.", "system");
      return;
    }
    if (type === "dislike" && hasDisliked) {
      addNotification("Already Voted", "You have already marked this review as unhelpful.", "system");
      return;
    }

    try {
      const res = await reviewAPI.vote(reviewId, type === "like" ? "LIKE" : "DISLIKE");
      const nextLikes = new Set(userLikes);
      const nextDislikes = new Set(userDislikes);
      nextLikes.delete(reviewId);
      nextDislikes.delete(reviewId);
      if (res?.userVote === "like") nextLikes.add(reviewId);
      if (res?.userVote === "dislike") nextDislikes.add(reviewId);
      setUserLikes(nextLikes);
      setUserDislikes(nextDislikes);

      const updatedHelpful = Number(res?.helpfulLikes ?? 0);
      setAllReviews(prev => prev.map(r => (r.id === reviewId ? { ...r, helpfulCount: updatedHelpful } : r)));
      setReviews(prev => prev.map(r => (r.id === reviewId ? { ...r, helpfulCount: updatedHelpful } : r)));
      addNotification(
        type === "like" ? "Helpfulness Logged" : "Feedback Saved",
        type === "like" ? "Thank you for validating this patron review." : "You flagged this feedback as unhelpful.",
        "system"
      );
    } catch (err) {
      console.error("Vote register exception:", err);
      addNotification("Action Blocked", "Your vote cannot be submitted at this time.", "system");
    }
  };

  // --- REPORT ACTION ---
  const handleReport = async (reviewId: string) => {
    if (!user) {
      addNotification("Authentication Required", "Please sign in to report a review.", "system");
      return;
    }
    try {
      await reviewAPI.report(reviewId);
      setAllReviews(prev => prev.map(r => (r.id === reviewId ? { ...r, reported: true } : r)));
      setReviews(prev => prev.map(r => (r.id === reviewId ? { ...r, reported: true } : r)));
      addNotification("Review Flagged", "Sent to Atelier curatorial desk for priority moderation.", "system");
    } catch (err) {
      console.error("Report review failed:", err);
    }
  };

  // --- PHOTO MANAGEMENT & SUBMISSION VALIDATIONS ---
  const handleImageUpload = (files: FileList | null) => {
    if (!files) return;
    
    const remainingSlots = 3 - images.length;
    if (remainingSlots <= 0) {
      addNotification("Limit Reached", "Atelier experience allows up to 3 high-resolution images.", "system");
      return;
    }

    const filesToProcess = Array.from(files).slice(0, remainingSlots);
    if (files.length > remainingSlots) {
      addNotification("Truncated Selection", "Only the first 3 images will be processed.", "system");
    }

    filesToProcess.forEach(file => {
      if (!file.type.startsWith("image/")) {
        addNotification("Invalid Format", "Only authentic photos are supported.", "system");
        return;
      }
      
      const reader = new FileReader();
      reader.onload = (e) => {
        if (e.target?.result && typeof e.target.result === "string") {
          setImages(prev => [...prev, e.target!.result as string].slice(0, 3));
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleImageUpload(e.dataTransfer.files);
    }
  };

  const removeImage = (idxToRemove: number) => {
    setImages(prev => prev.filter((_, idx) => idx !== idxToRemove));
  };

  // --- SUBMIT REVIEW FORM ---
  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      addNotification("Authentication Required", "Please log in to register your purchase experience.", "system");
      return;
    }
    if (hasReviewed) {
      addNotification("Review Exists", "One account can submit only ONE review per product.", "system");
      return;
    }
    if (!isVerifiedPurchaser) {
      addNotification("Access Denied", "Only verified owners of this product may submit a review.", "system");
      return;
    }
    if (!title.trim() || !text.trim()) {
      addNotification("Required Fields", "Please complete all fields to submit.", "system");
      return;
    }
    if (text.length > 500) {
      addNotification("Length Exceeded", "Reviews are limited to 500 characters of absolute precision.", "system");
      return;
    }

    try {
      setSubmitting(true);

      await reviewAPI.create({
        productId,
        rating,
        title: title.trim(),
        comment: text.trim(),
        images: images.slice(0, 3),
        isAnonymous,
        recommend,
      });

      addNotification("Review Registered", "Your drape experience has been published.", "system");

      // Reset State
      setTitle("");
      setText("");
      setImages([]);
      setRating(5);
      setIsAnonymous(false);
      setRecommend(true);
      setShowForm(false);
      setHasReviewed(true);

      await loadProductReviews();
    } catch (err: any) {
      console.error("Review save error:", err);
      addNotification("Submission Failed", err?.message || "We could not write your review. Please try again.", "system");
    } finally {
      setSubmitting(false);
    }
  };

  // --- ADMIN ACTIONS (IN-PLACE MODERATION) ---
  const isAdmin = user && user.role === "admin";

  const handleAdminStatusUpdate = async (reviewId: string, action: "pinned" | "featured" | "status", value: any) => {
    try {
      const payload: any = {};
      if (action === "pinned") payload.isPinned = Boolean(value);
      if (action === "featured") payload.isFeatured = Boolean(value);
      if (action === "status") payload.isApproved = value === "approved";

      await reviewAPI.moderate(reviewId, payload);
      addNotification("Atelier Updated", `The review has been updated.`, "system");
      await loadProductReviews();
    } catch (err) {
      console.error("Admin action failure:", err);
      addNotification("Moderation Error", "Unable to complete operation.", "system");
    }
  };

  const handleAdminDelete = async (reviewId: string) => {
    if (!window.confirm("Are you sure you want to permanently delete this patron review from the archive?")) return;
    try {
      await reviewAPI.delete(reviewId);
      addNotification("Record Purged", "The review has been permanently deleted.", "system");
      await loadProductReviews();
    } catch (err) {
      console.error("Delete review failure:", err);
    }
  };

  // --- GALLERY CONTROLS ---
  const openGallery = (reviewImages: string[], index: number) => {
    setActiveGallery({ images: reviewImages, index });
  };

  const nextImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!activeGallery) return;
    setActiveGallery(prev => prev ? {
      ...prev,
      index: (prev.index + 1) % prev.images.length
    } : null);
  };

  const prevImage = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!activeGallery) return;
    setActiveGallery(prev => prev ? {
      ...prev,
      index: (prev.index - 1 + prev.images.length) % prev.images.length
    } : null);
  };

  // Calculate percentages
  const recommendPercent = stats.total > 0
    ? Math.round((reviews.filter(r => r.recommend !== false).length / stats.total) * 100)
    : 100;

  return (
    <div className="max-w-7xl mx-auto px-4 md:px-8 py-12 border-t border-stone-200/50 bg-white">
      {/* HEADER TITLE */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <span className="text-[9px] tracking-[0.4em] text-amber-600 font-bold uppercase block mb-1">Authentic Heritage</span>
          <h2 className="text-xl font-serif text-stone-900 tracking-[0.1em] font-medium uppercase">
            Patron Reviews
          </h2>
        </div>

        {/* WRITE / CANCEL ACTION BUTTON */}
        <div className="flex gap-2">
          {isVerifiedPurchaser && !hasReviewed && (
            <button
              onClick={() => setShowForm(!showForm)}
              id="write-review-btn"
              className="px-5 h-9 border border-stone-900 text-stone-900 bg-white hover:bg-stone-900 hover:text-white transition-all text-[10px] tracking-widest font-semibold uppercase flex items-center gap-1.5"
            >
              {showForm ? <X size={12} /> : null}
              {showForm ? "Close Drawer" : "Write Review"}
            </button>
          )}
        </div>
      </div>

      {/* FORM DRAWER */}
      {showForm && isVerifiedPurchaser && !hasReviewed && (
        <form onSubmit={handleSubmitReview} className="mb-10 p-6 md:p-8 bg-stone-50 border border-stone-200/60 max-w-2xl mx-auto animate-fadeIn rounded-sm">
          <h3 className="font-serif text-sm text-stone-900 font-semibold uppercase tracking-wider mb-5 pb-2 border-b border-stone-200">
            Atelier Drape Feedback Registry
          </h3>
          
          <div className="space-y-5">
            {/* Rating */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[9px] uppercase tracking-wider text-stone-500 font-bold">Patron Rating *</label>
              <div className="flex items-center gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => setRating(star)}
                    onMouseEnter={() => setHoverRating(star)}
                    onMouseLeave={() => setHoverRating(0)}
                    className="p-0.5 focus:outline-none transition-transform active:scale-95"
                  >
                    <Star 
                      size={20} 
                      className={`transition-all duration-150 ${
                        star <= (hoverRating || rating) 
                          ? "text-amber-500 fill-amber-500 scale-105" 
                          : "text-stone-300"
                      }`}
                    />
                  </button>
                ))}
                <span className="text-[10px] font-serif italic text-stone-600 ml-3">
                  {rating === 5 ? "Exquisite Masterpiece" : rating === 4 ? "Beautiful Craftsmanship" : rating === 3 ? "Satisfactory Drape" : rating === 2 ? "Below Expectation" : "Dissatisfying"}
                </span>
              </div>
            </div>

            {/* Title */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[9px] uppercase tracking-wider text-stone-500 font-bold">Review Title *</label>
              <input
                type="text"
                required
                maxLength={80}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Summarize your drape evaluation (e.g., Exquisite zari luster, perfect weight)"
                className="w-full border border-stone-200 bg-white px-3.5 h-10 text-xs font-sans focus:border-stone-800 outline-none transition-colors rounded-sm"
              />
            </div>

            {/* Detailed text */}
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between items-center">
                <label className="text-[9px] uppercase tracking-wider text-stone-500 font-bold">Atelier Commentary *</label>
                <span className="text-[10px] font-mono text-stone-400">
                  {text.length}/500
                </span>
              </div>
              <textarea
                required
                rows={4}
                maxLength={500}
                value={text}
                onChange={(e) => setText(e.target.value)}
                placeholder="Describe your tactile feedback, drape behavior, authenticity feelings, and zari craftsmanship appreciation..."
                className="w-full border border-stone-200 bg-white p-3.5 text-xs font-sans focus:border-stone-800 outline-none transition-colors resize-none leading-relaxed rounded-sm"
              />
            </div>

            {/* Drag & Drop Image Uploader */}
            <div className="flex flex-col gap-1.5">
              <div className="flex justify-between items-center">
                <label className="text-[9px] uppercase tracking-wider text-stone-500 font-bold">Styling & Drape Gallery (Max 3)</label>
                <span className="text-[9px] font-mono text-stone-400">{images.length}/3 images</span>
              </div>
              <div 
                onDragEnter={handleDrag}
                onDragOver={handleDrag}
                onDragLeave={handleDrag}
                onDrop={handleDrop}
                className={`border border-dashed rounded p-5 flex flex-col items-center justify-center bg-white cursor-pointer transition-all ${
                  dragActive ? "border-amber-600 bg-amber-50/5" : "border-stone-200 hover:border-amber-500"
                }`}
                onClick={() => document.getElementById("file-upload")?.click()}
              >
                <input
                  type="file"
                  id="file-upload"
                  multiple
                  accept="image/*"
                  onChange={(e) => handleImageUpload(e.target.files)}
                  className="hidden"
                />
                <Upload size={18} className="text-amber-600 mb-1.5" />
                <p className="text-[11px] text-stone-700 font-medium">Drag drape photographs here or <span className="text-amber-600 underline">browse</span></p>
                <p className="text-[8px] text-stone-400 uppercase tracking-widest mt-0.5">High-definition formats (PNG, JPG) up to 5MB</p>
              </div>

              {images.length > 0 && (
                <div className="flex gap-2.5 mt-2.5">
                  {images.map((img, idx) => (
                    <div key={idx} className="h-14 w-14 border border-stone-200 relative group rounded overflow-hidden bg-stone-50 shrink-0">
                      <img src={img} className="w-full h-full object-cover" alt="Selected upload" />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          removeImage(idx);
                        }}
                        className="absolute top-0.5 right-0.5 bg-stone-900/80 hover:bg-stone-900 text-white rounded-full p-0.5 transition-colors"
                      >
                        <X size={8} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Checkbox fields */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1.5">
              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={isAnonymous}
                  onChange={(e) => setIsAnonymous(e.target.checked)}
                  className="h-3.5 w-3.5 mt-0.5 rounded border-stone-300 text-stone-900 focus:ring-stone-500"
                />
                <div>
                  <span className="text-[11px] font-semibold text-stone-900 block leading-tight">Anonymize Identity</span>
                  <span className="text-[8px] text-stone-400 block uppercase tracking-wide">Display review strictly under "Verified Patron"</span>
                </div>
              </label>

              <label className="flex items-start gap-2.5 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={recommend}
                  onChange={(e) => setRecommend(e.target.checked)}
                  className="h-3.5 w-3.5 mt-0.5 rounded border-stone-300 text-stone-900 focus:ring-stone-500"
                />
                <div>
                  <span className="text-[11px] font-semibold text-stone-900 block leading-tight">Recommend to Community</span>
                  <span className="text-[8px] text-stone-400 block uppercase tracking-wide">Mark as a recommended weave curation</span>
                </div>
              </label>
            </div>

            {/* Submit */}
            <div className="flex justify-end pt-3">
              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto px-8 h-10 bg-stone-900 text-white hover:bg-stone-800 disabled:bg-stone-300 font-semibold text-[10px] tracking-widest uppercase transition-all flex items-center justify-center gap-2 rounded-sm"
              >
                {submitting ? "Registering in Ledger..." : "Register Experience"}
              </button>
            </div>
          </div>
        </form>
      )}

      {/* VERIFIED PURCHASER WARNING PANEL (If not purchased yet) */}
      {!isVerifiedPurchaser && user && (
        <div className="mb-6 p-4 bg-amber-50/20 border border-amber-200/30 rounded-sm flex items-center gap-3 max-w-3xl mx-auto">
          <Lock size={14} className="text-amber-600 shrink-0" />
          <p className="text-[11px] text-amber-800/80 font-light tracking-wide leading-relaxed">
            Only patrons with a completed purchase of this specific masterpiece can submit comments. This protects our curation from unverified submissions and protects the integrity of our historical weavers.
          </p>
        </div>
      )}

      {/* REDESIGNED LUXURY COMPACT SUMMARY BLOCK (Reduced height by 70%) */}
      {stats.total > 0 && (
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 py-5 px-6 bg-stone-50 border border-stone-200/50 rounded-sm mb-6">
          {/* Main Average Box */}
          <div className="flex items-center gap-4 shrink-0 lg:pr-8 lg:border-r lg:border-stone-200/80">
            <span className="text-4xl font-mono font-bold text-stone-900 leading-none">{stats.average.toFixed(1)}</span>
            <div>
              <div className="flex text-amber-500 gap-0.5">
                {[...Array(5)].map((_, i) => (
                  <Star key={i} size={14} className={i < Math.round(stats.average) ? "fill-current" : "text-stone-200"} />
                ))}
              </div>
              <span className="text-[10px] font-mono text-stone-500 uppercase tracking-widest mt-1 block">
                Based on {stats.total} verified review{stats.total !== 1 ? "s" : ""}
              </span>
            </div>
          </div>

          {/* Compact Star Progress Bars */}
          <div className="grid grid-cols-2 sm:grid-cols-5 lg:flex lg:items-center gap-4 flex-grow lg:px-8">
            {[5, 4, 3, 2, 1].map((stars) => {
              const count = stats.distribution[stars as 5|4|3|2|1] || 0;
              const pct = stats.total > 0 ? Math.round((count / stats.total) * 100) : 0;
              return (
                <div key={stars} className="flex items-center gap-2 text-[10px] text-stone-500 font-mono select-none">
                  <span className="w-4 text-right font-medium">{stars}★</span>
                  <div className="w-16 h-1 bg-stone-200/60 rounded-full overflow-hidden shrink-0">
                    <div 
                      className="h-full bg-stone-900 rounded-full transition-all duration-500" 
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-7 text-stone-400 font-mono text-right">{pct}%</span>
                </div>
              );
            })}
          </div>

          {/* Simple percentage flag */}
          {recommendPercent >= 70 && (
            <div className="shrink-0 lg:pl-8 lg:border-l lg:border-stone-200/80 hidden sm:flex items-center gap-1.5 text-[10px] font-bold text-stone-700 tracking-wider uppercase select-none">
              <CheckCircle size={12} className="text-stone-800" />
              <span>{recommendPercent}% Recommends</span>
            </div>
          )}
        </div>
      )}

      {/* SOPHISTICATED SORT & FILTER BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 py-3 px-4 border border-stone-200/60 rounded-sm mb-6 text-[10px] tracking-wider uppercase font-semibold text-stone-600 bg-white">
        
        {/* Left Side: Filter Buttons */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Star Filter Select */}
          <div className="flex items-center gap-1 border-r border-stone-200 pr-2.5 mr-0.5">
            <span className="text-stone-400 text-[9px] mr-1">Stars:</span>
            <button 
              onClick={() => setStarFilter(null)}
              className={`px-2 py-1 border transition-all ${
                starFilter === null 
                  ? "bg-stone-900 border-stone-900 text-white" 
                  : "border-stone-200 hover:border-stone-300 text-stone-600"
              }`}
            >
              All
            </button>
            {[5, 4, 3, 2, 1].map((s) => (
              <button
                key={s}
                onClick={() => setStarFilter(starFilter === s ? null : s)}
                className={`px-2 py-1 border transition-all flex items-center gap-0.5 ${
                  starFilter === s 
                    ? "bg-stone-900 border-stone-900 text-white" 
                    : "border-stone-200 hover:border-stone-300 text-stone-600"
                }`}
              >
                {s}★
              </button>
            ))}
          </div>

          {/* Verified Checkbox Pill */}
          <button
            onClick={() => setVerifiedFilter(!verifiedFilter)}
            className={`px-3 py-1 border transition-all rounded-full flex items-center gap-1 ${
              verifiedFilter 
                ? "bg-stone-900 border-stone-900 text-white" 
                : "border-stone-200 hover:border-stone-300 text-stone-600"
            }`}
          >
            <CheckCircle size={10} />
            <span>Verified Purchase</span>
          </button>

          {/* Photos Only Checkbox Pill */}
          <button
            onClick={() => setPhotosFilter(!photosFilter)}
            className={`px-3 py-1 border transition-all rounded-full flex items-center gap-1 ${
              photosFilter 
                ? "bg-stone-900 border-stone-900 text-white" 
                : "border-stone-200 hover:border-stone-300 text-stone-600"
            }`}
          >
            <ImageIcon size={10} />
            <span>With Photos</span>
          </button>
        </div>

        {/* Right Side: Sorting Dropdown */}
        <div className="flex items-center gap-2.5 self-end sm:self-auto shrink-0 font-sans">
          <span className="text-stone-400 font-semibold uppercase text-[9px] font-sans">Sort By:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
            className="border-none bg-transparent outline-none focus:ring-0 text-stone-900 font-bold uppercase text-[10px] cursor-pointer py-1 pr-6"
          >
            <option value="recent">Most Recent</option>
            <option value="highest">Highest Rating</option>
            <option value="lowest">Lowest Rating</option>
            <option value="helpful">Most Helpful</option>
          </select>
        </div>
      </div>

      {/* REVIEW CARDS LIST */}
      {loading ? (
        <div className="py-12 text-center text-[10px] text-stone-400 font-mono tracking-widest uppercase">
          Cataloging historical reviews...
        </div>
      ) : reviews.length === 0 ? (
        <div className="py-16 text-center border border-dashed border-stone-200/80 bg-stone-50/50 rounded-sm">
          <MessageSquare size={28} className="text-stone-300 mx-auto mb-2.5" />
          <p className="font-serif italic text-stone-800 text-xs">No reviews matching the active filters</p>
          <p className="text-[9px] text-stone-400 uppercase tracking-widest mt-1">Refine your criteria or write a drape registry post</p>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((review) => {
            const hasVotedThisReview = userLikes.has(review.id) || userDislikes.has(review.id);
            const isLiked = userLikes.has(review.id);
            const isDisliked = userDislikes.has(review.id);

            return (
              <div 
                key={review.id} 
                className={`p-5 md:p-6 bg-white border border-stone-100 rounded-sm shadow-sm transition-all relative ${
                  review.pinned ? "border-amber-500/40 bg-amber-50/5" : "hover:border-stone-200"
                }`}
              >
                {/* PINNED / FEATURED BADGE OVERLAY */}
                {review.pinned && (
                  <div className="absolute top-0 right-5 -translate-y-1/2 bg-amber-500 text-white text-[8px] font-bold tracking-widest uppercase px-2 py-0.5 rounded-sm flex items-center gap-1 shadow-sm">
                    <Pin size={8} className="fill-current" />
                    <span>Pinned</span>
                  </div>
                )}

                {/* Header: User Info & Verification & Admin Tools */}
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 mb-3">
                  <div className="flex items-center gap-2.5">
                    {/* Circle Avatar */}
                    <div className="h-8 w-8 rounded-full bg-stone-100 flex items-center justify-center text-stone-800 border border-stone-200/50 text-[11px] font-semibold uppercase">
                      {review.isAnonymous ? "P" : (review.userName ? review.userName.charAt(0) : "P")}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[11px] font-semibold text-stone-900">
                          {review.isAnonymous ? "Verified Patron" : review.userName}
                        </span>
                        {review.isVerifiedPurchase && (
                          <span className="text-[8px] text-emerald-700 bg-emerald-50 border border-emerald-200/40 px-1.5 py-0.5 rounded-sm font-semibold uppercase shrink-0">
                            Verified
                          </span>
                        )}
                      </div>
                      <span className="text-[9px] font-mono text-stone-400 block mt-0.5 uppercase tracking-wider">
                        {new Date(review.createdAt).toLocaleDateString("en-US", { day: "numeric", month: "short", year: "numeric" })}
                      </span>
                    </div>
                  </div>

                  {/* Stars / Metadata flags */}
                  <div className="flex items-center gap-2 self-start sm:self-auto">
                    <div className="flex text-amber-500">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} size={11} className={i < review.rating ? "fill-current" : "text-stone-200"} />
                      ))}
                    </div>
                  </div>
                </div>

                {/* Content: Title & Text */}
                <div className="mt-2.5 sm:pl-10">
                  <h4 className="text-xs font-bold text-stone-900 uppercase tracking-wider mb-1">
                    {review.title}
                  </h4>
                  <p className="text-[11px] text-stone-600 leading-relaxed font-light mb-3 whitespace-pre-line">
                    {review.text}
                  </p>

                  {/* Attachment Thumbnails with Swipable Fullscreen capability */}
                  {review.images && review.images.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-3">
                      {review.images.map((img, index) => (
                        <button
                          key={index}
                          onClick={() => openGallery(review.images!, index)}
                          className="h-14 w-14 border border-stone-200 rounded overflow-hidden hover:opacity-90 active:scale-95 transition-all bg-stone-50 shrink-0"
                        >
                          <img 
                            src={img} 
                            loading="lazy"
                            className="w-full h-full object-cover" 
                            alt={`Tactile preview ${index}`} 
                          />
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Footer Action buttons (Like / Dislike / Report) */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-3 mt-3 text-[9px] uppercase font-bold tracking-wider text-stone-400">
                    <div className="flex items-center gap-4">
                      {/* LIKE BUTTON */}
                      <button
                        onClick={() => handleVote(review.id, "like")}
                        disabled={hasVotedThisReview}
                        title={hasVotedThisReview ? "Already Voted" : "Helpful"}
                        className={`flex items-center gap-1.5 transition-colors py-1 px-2 rounded-sm ${
                          isLiked 
                            ? "text-amber-600 bg-amber-50/20" 
                            : hasVotedThisReview 
                            ? "opacity-60 cursor-not-allowed" 
                            : "hover:text-stone-950 hover:bg-stone-50"
                        }`}
                      >
                        <ThumbsUp size={11} />
                        <span>Helpful ({review.helpfulCount})</span>
                      </button>

                      {/* DISLIKE BUTTON */}
                      <button
                        onClick={() => handleVote(review.id, "dislike")}
                        disabled={hasVotedThisReview}
                        title={hasVotedThisReview ? "Already Voted" : "Unhelpful"}
                        className={`flex items-center gap-1.5 transition-colors py-1 px-2 rounded-sm ${
                          isDisliked 
                            ? "text-red-600 bg-red-50/20" 
                            : hasVotedThisReview 
                            ? "opacity-60 cursor-not-allowed" 
                            : "hover:text-stone-950 hover:bg-stone-50"
                        }`}
                      >
                        <ThumbsDown size={11} />
                        <span>Unhelpful</span>
                      </button>
                    </div>

                    {/* REPORT */}
                    {!review.reported ? (
                      <button
                        onClick={() => handleReport(review.id)}
                        className="flex items-center gap-1 text-stone-300 hover:text-red-500 transition-colors py-1 px-2"
                      >
                        <AlertTriangle size={11} />
                        <span>Report</span>
                      </button>
                    ) : (
                      <span className="text-red-500 font-semibold px-2">Flagged for Moderation</span>
                    )}
                  </div>

                  {/* Signature Artisan Reply */}
                  {review.adminReply && (
                    <div className="mt-3.5 p-4 bg-stone-50 border-l-2 border-stone-800 text-[10px] text-stone-700 leading-relaxed rounded-r-sm">
                      <span className="block font-serif font-bold text-stone-900 uppercase tracking-widest mb-1 select-none">
                        Atelier Signature Response
                      </span>
                      <p className="font-light italic">"{review.adminReply}"</p>
                    </div>
                  )}

                  {/* IN-LINE ADMIN MODERATION BAR */}
                  {isAdmin && (
                    <div className="mt-4 p-3 bg-stone-900 text-white rounded flex flex-wrap items-center justify-between gap-2.5">
                      <span className="text-[9px] tracking-widest uppercase font-mono text-stone-400">Atelier Controls:</span>
                      <div className="flex flex-wrap items-center gap-2 text-[8px] font-semibold uppercase tracking-widest">
                        {/* Pin Control */}
                        <button
                          onClick={() => handleAdminStatusUpdate(review.id, "pinned", !review.pinned)}
                          className={`px-2.5 py-1 rounded transition-colors flex items-center gap-1 ${
                            review.pinned ? "bg-amber-500 text-white" : "bg-stone-800 text-stone-300 hover:bg-stone-700"
                          }`}
                        >
                          <Pin size={10} />
                          <span>{review.pinned ? "Unpin" : "Pin"}</span>
                        </button>

                        {/* Feature Control */}
                        <button
                          onClick={() => handleAdminStatusUpdate(review.id, "featured", !review.featured)}
                          className={`px-2.5 py-1 rounded transition-colors flex items-center gap-1 ${
                            review.featured ? "bg-emerald-600 text-white" : "bg-stone-800 text-stone-300 hover:bg-stone-700"
                          }`}
                        >
                          <Sparkles size={10} />
                          <span>{review.featured ? "Featured" : "Feature"}</span>
                        </button>

                        {/* Hide Control */}
                        <button
                          onClick={() => handleAdminStatusUpdate(review.id, "status", review.status === "rejected" ? "approved" : "rejected")}
                          className="px-2.5 py-1 bg-stone-800 text-stone-300 hover:bg-stone-700 rounded transition-colors flex items-center gap-1"
                        >
                          <EyeOff size={10} />
                          <span>{review.status === "rejected" ? "Approve" : "Reject"}</span>
                        </button>

                        {/* Force Delete */}
                        <button
                          onClick={() => handleAdminDelete(review.id)}
                          className="px-2.5 py-1 bg-red-600 hover:bg-red-700 text-white rounded transition-colors flex items-center gap-1"
                        >
                          <Trash2 size={10} />
                          <span>Delete</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* LOAD MORE ACTION BLOCK */}
      {hasMore && reviews.length > 0 && (
        <div className="mt-8 text-center">
          <button
            onClick={() => fetchReviews(true)}
            disabled={loadingMore}
            className="px-8 h-10 border border-stone-200 hover:border-stone-900 hover:bg-stone-50 transition-all text-[10px] tracking-widest font-semibold uppercase rounded-sm inline-flex items-center justify-center gap-2 text-stone-800"
          >
            {loadingMore ? "Fetching ledger..." : "Load More Reviews"}
          </button>
        </div>
      )}

      {/* SWIPABLE FULLSCREEN GALLERY MODAL */}
      {activeGallery && (
        <div 
          className="fixed inset-0 z-[110] bg-stone-950/95 flex items-center justify-center p-4 select-none" 
          onClick={() => setActiveGallery(null)}
        >
          {/* Close button */}
          <button 
            className="absolute top-4 right-4 text-stone-400 hover:text-white p-2 bg-stone-900/50 rounded-full transition-colors"
            onClick={() => setActiveGallery(null)}
          >
            <X size={20} />
          </button>

          {/* Previous Arrow */}
          {activeGallery.images.length > 1 && (
            <button
              onClick={prevImage}
              className="absolute left-4 p-3 rounded-full bg-stone-900/60 hover:bg-stone-900 text-white hover:text-amber-500 transition-all scale-100 hover:scale-105 active:scale-95 shadow-md"
            >
              <ChevronLeft size={20} />
            </button>
          )}

          {/* Zoomed Image */}
          <div className="relative max-h-full max-w-full flex flex-col items-center justify-center">
            <img 
              src={activeGallery.images[activeGallery.index]} 
              className="max-h-[80vh] max-w-full object-contain shadow-2xl rounded animate-scaleIn select-none" 
              alt={`Patron upload ${activeGallery.index + 1}`} 
              onClick={(e) => e.stopPropagation()}
            />
            {/* Pagination Bullet Display */}
            {activeGallery.images.length > 1 && (
              <div className="mt-4 flex gap-1.5">
                {activeGallery.images.map((_, idx) => (
                  <div 
                    key={idx}
                    className={`h-1.5 w-1.5 rounded-full transition-all ${
                      idx === activeGallery.index ? "bg-amber-500 w-3" : "bg-stone-600"
                    }`}
                  />
                ))}
              </div>
            )}
          </div>

          {/* Next Arrow */}
          {activeGallery.images.length > 1 && (
            <button
              onClick={nextImage}
              className="absolute right-4 p-3 rounded-full bg-stone-900/60 hover:bg-stone-900 text-white hover:text-amber-500 transition-all scale-100 hover:scale-105 active:scale-95 shadow-md"
            >
              <ChevronRight size={20} />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
