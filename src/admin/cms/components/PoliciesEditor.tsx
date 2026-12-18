/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from "react";
import { useApp } from "../../../core/providers/AppContext";
import { Info, Plus, Trash2, Check, AlertCircle, FileText, ArrowUp, ArrowDown } from "lucide-react";
import { CMSActionBar } from "./CMSActionBar";
import { useAutoSave } from "../hooks/useAutoSave";

export const PoliciesEditor: React.FC = () => {
  const { cmsPolicies, updateCMSPolicies } = useApp();

  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState("");

  // Simple Tab inside policies view
  const [subTab, setSubTab] = useState<"about" | "contact" | "policies" | "faqs">("about");

  // About Us state
  const [aboutUs, setAboutUs] = useState(cmsPolicies.aboutUs || "");

  // Contact Us states
  const [email, setEmail] = useState(cmsPolicies.contactUs.email || "");
  const [phone, setPhone] = useState(cmsPolicies.contactUs.phone || "");
  const [address, setAddress] = useState(cmsPolicies.contactUs.address || "");
  const [supportHours, setSupportHours] = useState((cmsPolicies.contactUs as any).supportHours || "");

  // Standard policies
  const [privacyPolicy, setPrivacyPolicy] = useState(cmsPolicies.privacyPolicy || "");
  const [returnPolicy, setReturnPolicy] = useState(cmsPolicies.returnPolicy || "");
  const [shippingPolicy, setShippingPolicy] = useState(cmsPolicies.shippingPolicy || "");
  const [termsConditions, setTermsConditions] = useState(cmsPolicies.termsAndConditions || "");

  // FAQs states
  const [faqs, setFaqs] = useState<any[]>((cmsPolicies as any).faq || (cmsPolicies as any).faqs || []);

  const handleUpdateFaq = (idx: number, updatedFields: any) => {
    setFaqs(prev => prev.map((faq, i) => i === idx ? { ...faq, ...updatedFields } : faq));
  };

  const handleAddFaq = () => {
    const nextOrder = faqs.length > 0 ? Math.max(...faqs.map(f => f.order)) + 1 : 1;
    setFaqs(prev => [...prev, { question: "New Question Topic?", answer: "New Answer narrative.", order: nextOrder }]);
  };

  const handleRemoveFaq = (idx: number) => {
    setFaqs(prev => prev.filter((_, i) => i !== idx));
  };

  const handleMoveFaq = (idx: number, direction: "up" | "down") => {
    if (direction === "up" && idx === 0) return;
    if (direction === "down" && idx === faqs.length - 1) return;

    const swapIdx = direction === "up" ? idx - 1 : idx + 1;
    const copy = [...faqs];
    const temp = copy[idx];
    copy[idx] = copy[swapIdx];
    copy[swapIdx] = temp;

    // Recalculate ordering
    const reordered = copy.map((faq, i) => ({ ...faq, order: i + 1 }));
    setFaqs(reordered);
  };

  const currentPoliciesData = {
    aboutUs,
    contactUs: {
      email,
      phone,
      address,
      supportHours
    },
    privacyPolicy,
    returnPolicy,
    shippingPolicy,
    termsConditions,
    faqs: [...faqs].sort((a, b) => a.order - b.order)
  };

  const handleAction = async (statusOverride?: "draft" | "published" | "archived") => {
    setError("");
    setSuccess(false);

    // Validate fields
    if (!aboutUs.trim()) {
      setError("About Us brand narrative content cannot be blank.");
      return;
    }

    if (!email.trim() || !phone.trim() || !address.trim()) {
      setError("Contact information requires email, phone, and standard physical showroom address details.");
      return;
    }

    if (!privacyPolicy.trim() || !returnPolicy.trim() || !shippingPolicy.trim() || !termsConditions.trim()) {
      setError("All four operational policy copy blocks must be written and completed.");
      return;
    }

    for (const faq of faqs) {
      if (!faq.question.trim() || !faq.answer.trim()) {
        setError("All FAQ blocks require a non-empty question and answer statement.");
        return;
      }
    }

    try {
      setSaving(true);
      const dataToSave: any = { ...currentPoliciesData };
      if (statusOverride) {
        dataToSave.status = statusOverride;
      }
      await updateCMSPolicies(dataToSave);
      setSuccess(true);
      setTimeout(() => setSuccess(false), 3000);
    } catch (err: any) {
      setError(err?.message || "Failed to save corporate policies and info documents.");
    } finally {
      setSaving(false);
    }
  };

  const { autoSaveStatus } = useAutoSave(currentPoliciesData, async (data) => {
    if (!data.aboutUs) return;
    await updateCMSPolicies(data, { silent: true });
  });

  return (
    <div className="w-full flex flex-col gap-4 sm:gap-6 animate-fade-in" id="cms-policies-info-editor">
      {error && (
        <div className="p-3 sm:p-4 bg-red-50 border border-red-200 text-red-700 rounded-xl flex items-center gap-3 text-xs font-semibold">
          <AlertCircle size={16} className="text-red-500 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="p-3 sm:p-4 bg-green-50 border border-green-200 text-green-800 rounded-xl flex items-center gap-3 text-xs font-semibold font-sans">
          <Check size={16} className="text-green-600 shrink-0" />
          <span>POLICIES, FAQ AND ABOUT CONTENT PUBLISHED GLOBALLY!</span>
        </div>
      )}

      {/* Sub tabs inside policies view */}
      <div className="flex border-b border-gray-150 pb-2 mb-2 gap-2 overflow-x-auto no-scrollbar scroll-smooth snap-x">
        <button
          type="button"
          onClick={() => setSubTab("about")}
          className={`py-2 px-4 text-[10px] font-bold uppercase tracking-widest cursor-pointer rounded-lg transition-colors shrink-0 snap-start ${
            subTab === "about" ? "bg-luxury-black text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
          }`}
        >
          Our Story
        </button>
        <button
          type="button"
          onClick={() => setSubTab("contact")}
          className={`py-2 px-4 text-[10px] font-bold uppercase tracking-widest cursor-pointer rounded-lg transition-colors shrink-0 snap-start ${
            subTab === "contact" ? "bg-luxury-black text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
          }`}
        >
          Contact Us
        </button>
        <button
          type="button"
          onClick={() => setSubTab("policies")}
          className={`py-2 px-4 text-[10px] font-bold uppercase tracking-widest cursor-pointer rounded-lg transition-colors shrink-0 snap-start ${
            subTab === "policies" ? "bg-luxury-black text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
          }`}
        >
          Policies
        </button>
        <button
          type="button"
          onClick={() => setSubTab("faqs")}
          className={`py-2 px-4 text-[10px] font-bold uppercase tracking-widest cursor-pointer rounded-lg transition-colors shrink-0 snap-start ${
            subTab === "faqs" ? "bg-luxury-black text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
          }`}
        >
          Help & FAQs
        </button>
      </div>

      <div className="flex flex-col gap-4 sm:gap-6">
        {/* SUB VIEW 1: ABOUT US */}
        {subTab === "about" && (
          <section className="bg-white p-4 sm:p-6 border border-luxury-border/60 rounded-xl shadow-sm flex flex-col gap-4">
            <h4 className="text-xs font-serif tracking-[0.2em] text-luxury-black font-bold uppercase flex items-center gap-2 pb-3 border-b border-gray-100">
              <Info size={14} className="text-luxury-gold" />
              <span>I. ABOUT US STORY & ESSENCE COPIES</span>
            </h4>

            <div>
              <label className="text-[9px] tracking-widest text-gray-400 uppercase font-semibold block mb-1.5">BRAND STORY DESCRIPTION (LONG TEXT) *</label>
              <textarea
                value={aboutUs}
                onChange={e => setAboutUs(e.target.value)}
                rows={12}
                placeholder="Type the full descriptive story representing the legacy of drapes, traditional looms, and modern fittings..."
                className="w-full border border-luxury-border px-3 py-2.5 text-xs focus:outline-none focus:border-luxury-gold bg-gray-50 leading-relaxed font-sans rounded-xl sm:rounded-none"
              />
            </div>
          </section>
        )}

        {/* SUB VIEW 2: CONTACT US */}
        {subTab === "contact" && (
          <section className="bg-white p-4 sm:p-6 border border-luxury-border/60 rounded-xl shadow-sm flex flex-col gap-4">
            <h4 className="text-xs font-serif tracking-[0.2em] text-luxury-black font-bold uppercase flex items-center gap-2 pb-3 border-b border-gray-100">
              <Info size={14} className="text-luxury-gold" />
              <span>II. SHOWROOM CONTACT INFORMATION DETAILS</span>
            </h4>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
              <div>
                <label className="text-[9px] tracking-widest text-gray-400 uppercase font-semibold block mb-1.5">CONCIERGE INQUIRY EMAIL *</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  placeholder="concierge@wovenbanaras.com"
                  className="w-full border border-luxury-border px-3 py-2.5 text-xs focus:outline-none focus:border-luxury-gold bg-gray-50 rounded-xl sm:rounded-none"
                />
              </div>

              <div>
                <label className="text-[9px] tracking-widest text-gray-400 uppercase font-semibold block mb-1.5">CONCIERGE DIRECT PHONE *</label>
                <input
                  type="text"
                  required
                  value={phone}
                  onChange={e => setPhone(e.target.value)}
                  placeholder="+91 (0) 44 4567 8910"
                  className="w-full border border-luxury-border px-3 py-2.5 text-xs focus:outline-none focus:border-luxury-gold bg-gray-50 rounded-xl sm:rounded-none"
                />
              </div>

              <div className="md:col-span-2">
                <label className="text-[9px] tracking-widest text-gray-400 uppercase font-semibold block mb-1.5">PHYSICAL FLAGSHIP SHOWROOM ADDRESS *</label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={e => setAddress(e.target.value)}
                  placeholder="No. 12, Khader Nawaz Khan Road, Nungambakkam, Chennai, Tamil Nadu 600006"
                  className="w-full border border-luxury-border px-3 py-2.5 text-xs focus:outline-none focus:border-luxury-gold bg-gray-50 rounded-xl sm:rounded-none"
                />
              </div>

              <div className="md:col-span-2">
                <label className="text-[9px] tracking-widest text-gray-400 uppercase font-semibold block mb-1.5">SHOWROOM PATRON SERVICE HOURS</label>
                <input
                  type="text"
                  value={supportHours}
                  onChange={e => setSupportHours(e.target.value)}
                  placeholder="DAILY: 10:30 AM — 08:30 PM (IST)"
                  className="w-full border border-luxury-border px-3 py-2.5 text-xs focus:outline-none focus:border-luxury-gold bg-gray-50 uppercase tracking-wider font-semibold rounded-xl sm:rounded-none"
                />
              </div>
            </div>
          </section>
        )}

        {/* SUB VIEW 3: LEGAL POLICIES */}
        {subTab === "policies" && (
          <section className="bg-white p-4 sm:p-6 border border-luxury-border/60 rounded-xl shadow-sm flex flex-col gap-5">
            <h4 className="text-xs font-serif tracking-[0.2em] text-luxury-black font-bold uppercase flex items-center gap-2 pb-3 border-b border-gray-100">
              <FileText size={14} className="text-luxury-gold" />
              <span>III. LEGAL OPERATIONS AND COMPLIANCE COPIES</span>
            </h4>

            <div className="flex flex-col gap-5">
              <div>
                <label className="text-[9px] tracking-widest text-gray-400 uppercase font-bold block mb-1.5">PRIVACY COMPLIANCE POLICY *</label>
                <textarea
                  value={privacyPolicy}
                  onChange={e => setPrivacyPolicy(e.target.value)}
                  rows={6}
                  className="w-full border border-luxury-border px-3 py-2.5 text-xs focus:outline-none focus:border-luxury-gold bg-gray-50 font-sans rounded-xl sm:rounded-none"
                />
              </div>

              <div>
                <label className="text-[9px] tracking-widest text-gray-400 uppercase font-bold block mb-1.5">RETURN & EXCHANGE RULES *</label>
                <textarea
                  value={returnPolicy}
                  onChange={e => setReturnPolicy(e.target.value)}
                  rows={6}
                  className="w-full border border-luxury-border px-3 py-2.5 text-xs focus:outline-none focus:border-luxury-gold bg-gray-50 font-sans rounded-xl sm:rounded-none"
                />
              </div>

              <div>
                <label className="text-[9px] tracking-widest text-gray-400 uppercase font-bold block mb-1.5">SHIPPING, DISPATCH & DUTIES RULES *</label>
                <textarea
                  value={shippingPolicy}
                  onChange={e => setShippingPolicy(e.target.value)}
                  rows={6}
                  className="w-full border border-luxury-border px-3 py-2.5 text-xs focus:outline-none focus:border-luxury-gold bg-gray-50 font-sans rounded-xl sm:rounded-none"
                />
              </div>

              <div>
                <label className="text-[9px] tracking-widest text-gray-400 uppercase font-bold block mb-1.5">TERMS & CONDITIONS STATEMENT *</label>
                <textarea
                  value={termsConditions}
                  onChange={e => setTermsConditions(e.target.value)}
                  rows={6}
                  className="w-full border border-luxury-border px-3 py-2.5 text-xs focus:outline-none focus:border-luxury-gold bg-gray-50 font-sans rounded-xl sm:rounded-none"
                />
              </div>
            </div>
          </section>
        )}

        {/* SUB VIEW 4: FAQ BLOCKS */}
        {subTab === "faqs" && (
          <section className="bg-white p-4 sm:p-6 border border-luxury-border/60 rounded-xl shadow-sm flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 pb-3 border-b border-gray-100">
              <h4 className="text-xs font-serif tracking-[0.2em] text-luxury-black font-bold uppercase flex items-center gap-2">
                <FileText size={14} className="text-luxury-gold" />
                <span>IV. FREQUENTLY ASKED HELP TOPICS</span>
              </h4>
              <button
                type="button"
                onClick={handleAddFaq}
                className="w-full sm:w-auto py-2 sm:py-1.5 px-4 sm:px-3 bg-luxury-black hover:bg-luxury-gold text-white hover:text-luxury-black rounded text-[10px] sm:text-[9px] tracking-widest font-bold uppercase transition-colors cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Plus size={12} />
                <span>ADD FAQ TOPIC</span>
              </button>
            </div>

            {faqs.length === 0 ? (
              <span className="text-xs text-gray-400 italic text-center py-6">No FAQ topics established.</span>
            ) : (
              <div className="flex flex-col gap-4 sm:gap-6">
                {faqs.map((faq, index) => (
                  <div
                    key={index}
                    className="p-4 sm:p-5 border border-luxury-border/40 bg-gray-50/50 rounded-xl flex flex-col gap-4 relative shadow-inner"
                  >
                    {/* Delete FAQ */}
                    <button
                      type="button"
                      onClick={() => handleRemoveFaq(index)}
                      className="absolute top-3 right-3 p-2 text-gray-400 hover:text-red-500 rounded-lg hover:bg-red-50 transition-colors"
                    >
                      <Trash2 size={14} />
                    </button>

                    {/* Meta info & Move */}
                    <div className="flex items-center gap-2">
                      <span className="text-[9px] font-bold text-luxury-gold uppercase px-2 py-0.5 bg-luxury-cream rounded font-mono">
                        TOPIC #{index + 1}
                      </span>
                      <div className="flex items-center gap-1 ml-2">
                        <button
                          type="button"
                          onClick={() => handleMoveFaq(index, "up")}
                          disabled={index === 0}
                          className="p-1.5 text-gray-400 hover:text-luxury-gold disabled:opacity-30 transition-colors"
                        >
                          <ArrowUp size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveFaq(index, "down")}
                          disabled={index === faqs.length - 1}
                          className="p-1.5 text-gray-400 hover:text-luxury-gold disabled:opacity-30 transition-colors"
                        >
                          <ArrowDown size={14} />
                        </button>
                      </div>
                    </div>

                    <div>
                      <label className="text-[8px] tracking-widest text-gray-400 uppercase font-bold block mb-1">QUESTION TOPIC *</label>
                      <input
                        type="text"
                        required
                        value={faq.question}
                        onChange={e => handleUpdateFaq(index, { question: e.target.value })}
                        placeholder="e.g. Can I request custom blouse stitching?"
                        className="w-full border border-luxury-border px-3 py-2 text-xs font-semibold focus:outline-none focus:border-luxury-gold bg-white rounded-lg sm:rounded-none"
                      />
                    </div>

                    <div>
                      <label className="text-[8px] tracking-widest text-gray-400 uppercase font-bold block mb-1">EXPLANATORY RESOLVING ANSWER *</label>
                      <textarea
                        required
                        value={faq.answer}
                        onChange={e => handleUpdateFaq(index, { answer: e.target.value })}
                        rows={4}
                        placeholder="Type answer details..."
                        className="w-full border border-luxury-border px-3 py-2 text-xs focus:outline-none focus:border-luxury-gold bg-white rounded-lg sm:rounded-none"
                      />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* Action Button */}
        <div className="px-1">
          <CMSActionBar
            status={cmsPolicies?.status || "published"}
            saving={saving}
            error={error}
            autoSaveStatus={autoSaveStatus}
            onSaveDraft={() => handleAction("draft")}
            onPublish={() => handleAction("published")}
            onUnpublish={() => handleAction("draft")}
            onDuplicate={() => {}}
            onRestore={() => {}}
            onDelete={() => {}}
          />
        </div>
      </div>
    </div>
  );
};
