import React, { useState, useEffect } from "react";
import { useApp } from "../../core/providers/AppContext";
import { ProductReview, SareeProduct } from "../../types";
import { 
  Check, 
  X, 
  Trash2, 
  MessageSquare, 
  CornerDownRight, 
  AlertTriangle, 
  Star, 
  Package, 
  ExternalLink,
  ShieldAlert,
  SlidersHorizontal,
  Clock,
  ThumbsUp,
  User,
  Eye,
  EyeOff,
  Filter,
  Pin,
  Sparkles
} from "lucide-react";
import { reviewAPI } from "../../core/services/apiClient";

export const AdminReviewsView: React.FC = () => {
  const { products, addNotification, isReviewsEnabled } = useApp();
  
  const [reviews, setReviews] = useState<(ProductReview & { productName: string; productImg: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"pending" | "approved" | "rejected" | "reported">("pending");
  const [replyText, setReplyText] = useState<Record<string, string>>({});
  const [submittingReply, setSubmittingReply] = useState<Record<string, boolean>>({});
  const [deleteTarget, setDeleteTarget] = useState<any | null>(null);

  // Fetch reviews across all products
  const fetchAllReviews = async () => {
    try {
      setLoading(true);
      const raw = await reviewAPI.getAdminAll();
      const list = Array.isArray(raw) ? raw : [];

      const enriched = list.map((r: any) => {
        const matchingProduct = products.find(p => p.id === r.productId);
        const firstName = r.user?.firstName || "";
        const lastName = r.user?.lastName || "";
        const userName = `${firstName} ${lastName}`.trim() || r.user?.email || "Patron";
        return {
          id: r.id,
          productId: r.productId,
          userId: r.userId || "",
          userName,
          rating: Number(r.rating || 5),
          title: r.title || "",
          text: r.comment ?? r.text ?? "",
          images: Array.isArray(r.images) ? r.images : [],
          isVerifiedPurchase: Boolean(r.isVerifiedPurchase),
          helpfulCount: Number(r.helpfulLikes ?? r.helpfulCount ?? 0),
          status: r.isApproved ? "approved" : "pending",
          createdAt: r.createdAt || new Date().toISOString(),
          adminReply: r.adminReply || undefined,
          isAnonymous: Boolean(r.isAnonymous),
          recommend: r.recommend !== false,
          reported: Boolean(r.reported),
          pinned: Boolean(r.isPinned ?? r.pinned),
          featured: Boolean(r.isFeatured ?? r.featured),
          productName: r.product?.name || matchingProduct?.name || "Unknown Masterpiece",
          productImg: r.product?.images?.[0]?.url || matchingProduct?.images?.[0] || "",
        } as ProductReview & { productName: string; productImg: string };
      });

      enriched.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setReviews(enriched);
    } catch (err: any) {
      console.error("Error fetching all reviews: ", err);
      addNotification("Error Loading Reviews", err.message || "Failed to fetch review catalogue.", "system");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllReviews();
  }, [products]);

  // Action: Update Review Status
  const handleUpdateStatus = async (review: ProductReview, newStatus: "approved" | "rejected") => {
    try {
      const isApproved = newStatus === "approved";
      await reviewAPI.moderate(review.id, {
        isApproved,
        ...(isApproved ? { reported: false } : {}),
      });

      setReviews(prev => prev.map(r => r.id === review.id ? { ...r, status: newStatus, ...(isApproved ? { reported: false } : {}) } : r));
      addNotification("Review Updated", `Review status changed to ${newStatus}.`, "system");
    } catch (err: any) {
      console.error("Error updating review: ", err);
      addNotification("Update Failed", err.message || "Failed to update review status.", "system");
    }
  };

  // Action: Delete Review permanently
  const handleDelete = async (review: ProductReview) => {
    try {
      await reviewAPI.delete(review.id);
      setReviews(prev => prev.filter(r => r.id !== review.id));
      addNotification("Review Deleted", "Review removed from system permanently.", "system");
    } catch (err: any) {
      console.error("Error deleting review: ", err);
      addNotification("Deletion Failed", err.message || "Failed to delete review.", "system");
    }
  };

  // Action: Clear/Dismiss Report Flag
  const handleClearReport = async (review: ProductReview) => {
    try {
      await reviewAPI.moderate(review.id, { reported: false });
      setReviews(prev => prev.map(r => r.id === review.id ? { ...r, reported: false } : r));
      addNotification("Report Dismissed", "Cleared flagged reports for this review.", "system");
    } catch (err: any) {
      console.error("Error dismissing report: ", err);
    }
  };

  // Action: Toggle Pin Status
  const handleTogglePin = async (review: ProductReview) => {
    try {
      const nextValue = !review.pinned;
      await reviewAPI.moderate(review.id, { isPinned: nextValue });
      setReviews(prev => prev.map(r => r.id === review.id ? { ...r, pinned: nextValue } : r));
      addNotification("Curation Updated", nextValue ? "Review pinned to the top of the collection." : "Review unpinned.", "system");
    } catch (err: any) {
      console.error("Error toggling pin: ", err);
      addNotification("Action Failed", err.message || "Failed to update pinned state.", "system");
    }
  };

  // Action: Toggle Feature Status
  const handleToggleFeature = async (review: ProductReview) => {
    try {
      const nextValue = !review.featured;
      await reviewAPI.moderate(review.id, { isFeatured: nextValue });
      setReviews(prev => prev.map(r => r.id === review.id ? { ...r, featured: nextValue } : r));
      addNotification("Curation Updated", nextValue ? "Review marked as featured." : "Review unfeatured.", "system");
    } catch (err: any) {
      console.error("Error toggling feature: ", err);
      addNotification("Action Failed", err.message || "Failed to update featured state.", "system");
    }
  };

  // Action: Submit Owner Reply
  const handleReplySubmit = async (review: ProductReview) => {
    const text = replyText[review.id];
    if (!text || !text.trim()) return;

    try {
      setSubmittingReply(prev => ({ ...prev, [review.id]: true }));
      await reviewAPI.moderate(review.id, { adminReply: text.trim() });

      setReviews(prev => prev.map(r => r.id === review.id ? { ...r, adminReply: text.trim() } : r));
      setReplyText(prev => ({ ...prev, [review.id]: "" }));
      addNotification("Reply Posted", "Your artisan reply has been appended to the review.", "system");
    } catch (err: any) {
      console.error("Error posting reply: ", err);
      addNotification("Reply Failed", err.message || "Failed to submit reply.", "system");
    } finally {
      setSubmittingReply(prev => ({ ...prev, [review.id]: false }));
    }
  };

  // Filter reviews by tab
  const filteredReviews = reviews.filter((r) => {
    if (activeTab === "reported") return r.reported === true;
    return r.status === activeTab;
  });

  // Calculate counts for badges
  const pendingCount = reviews.filter(r => r.status === "pending").length;
  const approvedCount = reviews.filter(r => r.status === "approved").length;
  const rejectedCount = reviews.filter(r => r.status === "rejected").length;
  const reportedCount = reviews.filter(r => r.reported === true).length;

  return (
    <div className="w-full bg-luxury-cream/10 pb-24 px-4 sm:px-8 min-h-screen animate-fade-in font-sans">
      {/* Header */}
      <div className="max-w-7xl mx-auto py-10 border-b border-luxury-border/60 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-1.5 mb-1">
            <SlidersHorizontal size={13} className="text-luxury-gold" />
            <span className="text-[10px] tracking-[0.3em] text-luxury-gold font-bold uppercase">Store administration</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-serif text-luxury-black tracking-[0.15em] font-bold uppercase">Patron Reviews Curation</h2>
        </div>
        <div className="flex items-center gap-2">
          <span className={`text-[10px] tracking-widest font-bold uppercase px-3 py-1 border rounded-full ${
            isReviewsEnabled ? "bg-green-50 text-green-700 border-green-200" : "bg-red-50 text-red-700 border-red-200"
          }`}>
            Status: {isReviewsEnabled ? "SYSTEM ACTIVE" : "SYSTEM PAUSED"}
          </span>
          <button 
            onClick={fetchAllReviews}
            className="p-2 border border-luxury-border hover:border-luxury-black bg-white rounded transition-all text-xs font-bold tracking-wider uppercase px-4"
          >
            Refresh Catalogue
          </button>
        </div>
      </div>

      {/* Tabs Row */}
      <div className="max-w-7xl mx-auto mt-8 flex flex-wrap border-b border-gray-200 gap-1 sm:gap-2">
        <button
          onClick={() => setActiveTab("pending")}
          className={`px-5 py-4 text-xs font-bold uppercase tracking-widest border-b-2 transition-all relative ${
            activeTab === "pending" ? "border-luxury-black text-luxury-black font-semibold" : "border-transparent text-gray-400 hover:text-luxury-black"
          }`}
        >
          Pending Curation
          {pendingCount > 0 && (
            <span className="absolute -top-1 -right-1 h-5 min-w-5 px-1 bg-red-600 text-white rounded-full text-[9px] font-bold flex items-center justify-center border-2 border-white">
              {pendingCount}
            </span>
          )}
        </button>

        <button
          onClick={() => setActiveTab("approved")}
          className={`px-5 py-4 text-xs font-bold uppercase tracking-widest border-b-2 transition-all ${
            activeTab === "approved" ? "border-luxury-black text-luxury-black font-semibold" : "border-transparent text-gray-400 hover:text-luxury-black"
          }`}
        >
          Approved ({approvedCount})
        </button>

        <button
          onClick={() => setActiveTab("rejected")}
          className={`px-5 py-4 text-xs font-bold uppercase tracking-widest border-b-2 transition-all ${
            activeTab === "rejected" ? "border-luxury-black text-luxury-black font-semibold" : "border-transparent text-gray-400 hover:text-luxury-black"
          }`}
        >
          Rejected ({rejectedCount})
        </button>

        <button
          onClick={() => setActiveTab("reported")}
          className={`px-5 py-4 text-xs font-bold uppercase tracking-widest border-b-2 transition-all relative ${
            activeTab === "reported" ? "border-red-600 text-red-600 font-semibold" : "border-transparent text-gray-400 hover:text-red-600"
          }`}
        >
          Reported Flags
          {reportedCount > 0 && (
            <span className="absolute -top-1 -right-1 h-5 min-w-5 px-1 bg-red-600 text-white rounded-full text-[9px] font-bold flex items-center justify-center border-2 border-white animate-bounce">
              {reportedCount}
            </span>
          )}
        </button>
      </div>

      {/* Content area */}
      <div className="max-w-7xl mx-auto mt-8">
        {loading ? (
          <div className="py-20 text-center text-xs text-gray-400 font-mono tracking-widest uppercase">
            Sifting reviews matrix ledger...
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="py-16 text-center border border-dashed border-gray-200 bg-white">
            <MessageSquare size={36} className="text-gray-300 mx-auto mb-3" />
            <p className="font-serif italic text-luxury-black">No reviews found in this ledger division.</p>
            <p className="text-[10px] text-gray-400 uppercase tracking-widest mt-1">Excellent! All reviews are curated.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {filteredReviews.map((review) => (
              <div 
                key={review.id} 
                className={`p-6 bg-white border rounded shadow-sm transition-all ${
                  review.reported ? "border-red-200 hover:border-red-400" : "border-luxury-border/30 hover:border-luxury-gold/30"
                }`}
              >
                <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
                  {/* Column 1: Product info */}
                  <div className="lg:col-span-1 border-b lg:border-b-0 lg:border-r border-luxury-border/20 pb-4 lg:pb-0 pr-0 lg:pr-6 flex lg:flex-col items-center lg:items-start justify-between lg:justify-start gap-4">
                    <div className="flex items-center gap-3">
                      <div className="h-14 w-11 border border-luxury-border/20 bg-gray-50 flex-shrink-0 overflow-hidden">
                        {review.productImg ? (
                          <img src={review.productImg} alt={review.productName} className="w-full h-full object-cover" />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center text-[8px] text-gray-400 uppercase font-mono">No Img</div>
                        )}
                      </div>
                      <div>
                        <h4 className="text-xs font-serif font-bold text-luxury-black line-clamp-2 uppercase tracking-wide leading-tight">{review.productName}</h4>
                        <span className="text-[9px] font-mono text-gray-400 uppercase block mt-1">ID: {review.productId}</span>
                      </div>
                    </div>
                  </div>

                  {/* Column 2: Review Body Content */}
                  <div className="lg:col-span-2 space-y-3">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex text-luxury-gold">
                        {[...Array(5)].map((_, i) => (
                          <Star key={i} size={11} className={i < review.rating ? "fill-current" : "text-gray-200"} />
                        ))}
                      </div>
                      <span className="text-xs font-bold text-luxury-black uppercase tracking-wider">{review.title}</span>
                    </div>

                    <p className="text-xs text-gray-600 leading-relaxed font-light whitespace-pre-line">
                      {review.text}
                    </p>

                    {/* Attached Images preview */}
                    {review.images && review.images.length > 0 && (
                      <div className="flex flex-wrap gap-2 pt-1">
                        {review.images.map((img, index) => (
                          <a
                            key={index}
                            href={img}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="h-12 w-12 border border-luxury-border/30 rounded overflow-hidden hover:opacity-85 transition-opacity bg-gray-50 shrink-0 relative block"
                          >
                            <img src={img} className="w-full h-full object-cover" alt="Review attachment" />
                          </a>
                        ))}
                      </div>
                    )}

                    {/* Patron/User information */}
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[9px] uppercase tracking-wider font-semibold text-gray-400 pt-2 border-t border-gray-100">
                      <span className="flex items-center gap-1 text-luxury-black">
                        <User size={10} /> {review.isAnonymous ? "Anonymous Patron" : review.userName}
                      </span>
                      {review.isVerifiedPurchase && (
                        <span className="text-green-700 font-bold bg-green-50 px-1.5 py-0.5 rounded border border-green-100">Verified Purchaser</span>
                      )}
                      {review.recommend !== false && (
                        <span className="text-luxury-black bg-luxury-cream px-1.5 py-0.5 rounded border border-luxury-border">Recommends</span>
                      )}
                      <span className="flex items-center gap-1 font-mono">
                        <Clock size={10} /> {new Date(review.createdAt).toLocaleDateString()}
                      </span>
                      {review.helpfulCount > 0 && (
                        <span className="flex items-center gap-1 text-luxury-gold">
                          <ThumbsUp size={10} /> {review.helpfulCount} Helpful votes
                        </span>
                      )}
                    </div>

                    {/* Artisan Reply Thread / Input */}
                    <div className="mt-4 pt-3 border-t border-dashed border-gray-100">
                      {review.adminReply ? (
                        <div className="p-4 bg-luxury-gray-light border-l-2 border-luxury-gold/50 text-xs">
                          <div className="flex items-center justify-between mb-1">
                            <span className="font-serif font-bold text-luxury-black uppercase tracking-widest">Atelier Signature Response</span>
                            <button
                              onClick={() => {
                                setReplyText(prev => ({ ...prev, [review.id]: review.adminReply || "" }));
                              }}
                              className="text-[9px] text-luxury-gold uppercase tracking-widest font-bold underline hover:text-luxury-black"
                            >
                              Edit Reply
                            </button>
                          </div>
                          <p className="text-gray-600 font-light italic">"{review.adminReply}"</p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="flex items-start gap-2">
                            <CornerDownRight size={14} className="text-luxury-gold mt-2 shrink-0" />
                            <textarea
                              rows={2}
                              value={replyText[review.id] || ""}
                              onChange={(e) => setReplyText(prev => ({ ...prev, [review.id]: e.target.value }))}
                              placeholder="Type Atelier Signature reply..."
                              className="w-full border border-luxury-border bg-gray-50/50 p-2.5 text-xs outline-none focus:border-luxury-gold focus:bg-white transition-all resize-y"
                            />
                          </div>
                          <div className="flex justify-end">
                            <button
                              onClick={() => handleReplySubmit(review)}
                              disabled={submittingReply[review.id] || !replyText[review.id]?.trim()}
                              className="px-4 h-8 bg-luxury-black text-white hover:bg-luxury-gold hover:text-luxury-black disabled:bg-gray-200 disabled:text-gray-400 font-bold text-[9px] tracking-widest uppercase transition-all"
                            >
                              Post Atelier Reply
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Column 3: Curatorial actions */}
                  <div className="lg:col-span-1 border-t lg:border-t-0 lg:border-l border-luxury-border/20 pt-4 lg:pt-0 pl-0 lg:pl-6 flex flex-col justify-center gap-2">
                    {review.reported && (
                      <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded mb-2 flex items-start gap-2 text-xs">
                        <ShieldAlert size={16} className="shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold uppercase block text-[10px]">Patron Flags Reported</span>
                          <span className="text-[9px] font-light leading-snug">This review was flagged for moderation.</span>
                        </div>
                      </div>
                    )}

                    {review.status === "pending" && (
                      <>
                        <button
                          onClick={() => handleUpdateStatus(review, "approved")}
                          className="w-full h-10 bg-luxury-black text-white hover:bg-green-700 hover:text-white font-bold text-[10px] tracking-widest uppercase transition-all flex items-center justify-center gap-1.5"
                        >
                          <Check size={14} /> Approve & Publish
                        </button>
                        <button
                          onClick={() => handleUpdateStatus(review, "rejected")}
                          className="w-full h-10 border border-luxury-border hover:bg-red-50 hover:text-red-700 hover:border-red-200 text-luxury-black font-bold text-[10px] tracking-widest uppercase transition-all flex items-center justify-center gap-1.5"
                        >
                          <X size={14} /> Reject Review
                        </button>
                      </>
                    )}

                    {review.status === "approved" && (
                      <>
                        <button
                          onClick={() => handleTogglePin(review)}
                          className={`w-full h-10 border font-bold text-[10px] tracking-widest uppercase transition-all flex items-center justify-center gap-1.5 ${
                            review.pinned 
                              ? "bg-amber-500 text-white border-amber-500 hover:bg-amber-600" 
                              : "border-luxury-border text-luxury-black hover:border-amber-500 hover:text-amber-600 bg-white"
                          }`}
                        >
                          <Pin size={13} className={review.pinned ? "fill-current" : ""} />
                          <span>{review.pinned ? "Unpin Review" : "Pin Review"}</span>
                        </button>
                        <button
                          onClick={() => handleToggleFeature(review)}
                          className={`w-full h-10 border font-bold text-[10px] tracking-widest uppercase transition-all flex items-center justify-center gap-1.5 ${
                            review.featured 
                              ? "bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700" 
                              : "border-luxury-border text-luxury-black hover:border-emerald-600 hover:text-emerald-700 bg-white"
                          }`}
                        >
                          <Sparkles size={13} />
                          <span>{review.featured ? "Unfeature" : "Feature Review"}</span>
                        </button>
                        <button
                          onClick={() => handleUpdateStatus(review, "rejected")}
                          className="w-full h-10 border border-luxury-border hover:bg-red-50 hover:text-red-700 hover:border-red-200 text-luxury-black font-bold text-[10px] tracking-widest uppercase transition-all flex items-center justify-center gap-1.5"
                        >
                          <EyeOff size={14} /> Unpublish (Reject)
                        </button>
                      </>
                    )}

                    {review.status === "rejected" && (
                      <button
                        onClick={() => handleUpdateStatus(review, "approved")}
                        className="w-full h-10 border border-luxury-border hover:bg-green-50 hover:text-green-700 hover:border-green-200 text-luxury-black font-bold text-[10px] tracking-widest uppercase transition-all flex items-center justify-center gap-1.5"
                      >
                        <Eye size={14} /> Restore & Publish
                      </button>
                    )}

                    {review.reported && (
                      <button
                        onClick={() => handleClearReport(review)}
                        className="w-full h-10 border border-luxury-border hover:bg-green-50 hover:text-green-700 hover:border-green-200 text-luxury-black font-bold text-[10px] tracking-widest uppercase transition-all flex items-center justify-center gap-1.5"
                      >
                        <Check size={14} /> Dismiss Flag Reports
                      </button>
                    )}

                    <button
                      onClick={() => setDeleteTarget(review)}
                      className="w-full h-10 border border-red-200 text-red-600 hover:bg-red-600 hover:text-white hover:border-red-600 font-bold text-[10px] tracking-widest uppercase transition-all flex items-center justify-center gap-1.5"
                    >
                      <Trash2 size={14} /> Delete Permanently
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center z-[9999] p-4 animate-fade-in">
          <div className="bg-white border border-luxury-border/60 p-6 md:p-8 max-w-md w-full rounded shadow-2xl relative">
            <button 
              onClick={() => setDeleteTarget(null)}
              className="absolute top-4 right-4 text-gray-400 hover:text-luxury-black transition-colors"
            >
              <X size={18} />
            </button>
            
            <div className="flex flex-col items-center text-center">
              <div className="h-12 w-12 rounded-full bg-red-50 border border-red-100 flex items-center justify-center text-red-600 mb-4">
                <Trash2 size={22} />
              </div>
              
              <h3 className="text-base font-serif font-bold text-luxury-black tracking-widest uppercase mb-2">
                Irreversible Action
              </h3>
              
              <p className="text-xs text-gray-500 font-light leading-relaxed mb-6">
                Are you absolutely sure you want to permanently delete this patron review? This will erase it from the system ledger forever.
              </p>

              <div className="w-full p-3 bg-gray-50 border border-gray-100 text-[10px] uppercase tracking-wider font-mono text-gray-400 mb-6 flex flex-col gap-1 text-left">
                <div><span className="font-bold text-gray-600">Patron:</span> {deleteTarget.isAnonymous ? "Anonymous" : deleteTarget.userName}</div>
                <div><span className="font-bold text-gray-600">Product:</span> {deleteTarget.productName || "Unknown Product"}</div>
                <div><span className="font-bold text-gray-600">Rating:</span> {deleteTarget.rating} / 5 Stars</div>
              </div>

              <div className="flex flex-col sm:flex-row gap-2 w-full">
                <button
                  onClick={() => setDeleteTarget(null)}
                  className="flex-1 h-10 border border-luxury-border text-luxury-black hover:bg-gray-50 font-bold text-[10px] tracking-widest uppercase transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={async () => {
                    const target = deleteTarget;
                    setDeleteTarget(null);
                    await handleDelete(target);
                  }}
                  className="flex-1 h-10 bg-red-600 text-white hover:bg-red-700 font-bold text-[10px] tracking-widest uppercase transition-all"
                >
                  Confirm Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
