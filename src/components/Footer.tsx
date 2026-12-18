/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from "react";
import { useApp } from "../core/providers/AppContext";
import { cmsService } from "../core/services/cmsService";
import {
  Sparkles,
  Send,
  ShieldCheck,
  Award,
  Instagram,
  Facebook,
  Twitter,
  Youtube,
  MessageCircle,
  Globe,
  Phone,
  Mail,
  MapPin,
  Clock,
  ChevronDown,
  ChevronUp,
  CreditCard,
  Lock,
  CheckCircle2,
  ExternalLink,
  Crown,
  Feather,
  Flower2,
  Gem,
  Layers
} from "lucide-react";

// Loading Skeleton for Footer
const FooterSkeleton: React.FC = () => (
  <div className="w-full bg-[#0d0d0d] text-white border-t border-white/10 py-12 px-4 sm:px-8 lg:px-12 animate-pulse">
    <div className="max-w-7xl mx-auto space-y-8">
      <div className="h-6 bg-white/10 rounded w-1/4"></div>
      <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
        <div className="space-y-3">
          <div className="h-4 bg-white/10 rounded w-3/4"></div>
          <div className="h-3 bg-white/10 rounded w-full"></div>
          <div className="h-3 bg-white/10 rounded w-5/6"></div>
        </div>
        <div className="space-y-2">
          <div className="h-4 bg-white/10 rounded w-1/2"></div>
          <div className="h-3 bg-white/10 rounded w-2/3"></div>
          <div className="h-3 bg-white/10 rounded w-1/2"></div>
        </div>
        <div className="space-y-2">
          <div className="h-4 bg-white/10 rounded w-1/2"></div>
          <div className="h-3 bg-white/10 rounded w-2/3"></div>
          <div className="h-3 bg-white/10 rounded w-1/2"></div>
        </div>
        <div className="space-y-3">
          <div className="h-4 bg-white/10 rounded w-1/2"></div>
          <div className="h-8 bg-white/10 rounded w-full"></div>
        </div>
      </div>
      <div className="h-4 bg-white/10 rounded w-1/3 pt-4"></div>
    </div>
  </div>
);

export const Footer: React.FC = () => {
  const { cmsFooter, navigateTo } = useApp();
  const [newsletterEmail, setNewsletterEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Footer sections synchronized via MySQL CMS API

  // Accordion state for mobile view
  const [openAccordions, setOpenAccordions] = useState<Record<string, boolean>>({
    general: cmsFooter?.mobileConfig?.accordionDefaultOpen ?? false,
    collections: cmsFooter?.mobileConfig?.accordionDefaultOpen ?? false,
    weaver: cmsFooter?.mobileConfig?.accordionDefaultOpen ?? false,
    privilege: cmsFooter?.mobileConfig?.accordionDefaultOpen ?? false,
    navigation: cmsFooter?.mobileConfig?.accordionDefaultOpen ?? false,
    contact: cmsFooter?.mobileConfig?.accordionDefaultOpen ?? false
  });

  const toggleAccordion = (key: string) => {
    setOpenAccordions(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // If cmsFooter is loading/null, show skeleton loader
  if (!cmsFooter) {
    return <FooterSkeleton />;
  }

  // If footer disabled in CMS, return null immediately
  if (cmsFooter.enabled === false) {
    return null;
  }

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;

    try {
      setSubmitting(true);
      if (cmsFooter.newsletterSection?.connectFirebase !== false) {
        await cmsService.addNewsletterSubscriber(newsletterEmail, "footer_privilege_club");
      }
      setSubscribed(true);
      setNewsletterEmail("");
    } catch (err) {
      console.error("Newsletter signup error:", err);
      setSubscribed(true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLinkClick = (title: string, url: string, openNewTab?: boolean) => {
    cmsService.trackFooterClick(title, url);

    if (openNewTab || url.startsWith("http")) {
      window.open(url, "_blank", "noopener,noreferrer");
    } else {
      navigateTo(url as any);
    }
  };

  // Icon mapper helper for collections links
  const getCollectionIcon = (iconName?: string) => {
    switch (iconName?.toLowerCase()) {
      case "crown":
        return <Crown size={14} className="shrink-0" />;
      case "feather":
        return <Feather size={14} className="shrink-0" />;
      case "flower2":
        return <Flower2 size={14} className="shrink-0" />;
      case "gem":
        return <Gem size={14} className="shrink-0" />;
      default:
        return <Sparkles size={14} className="shrink-0" />;
    }
  };

  // Section Ordering from CMS
  const sectionOrders = cmsFooter.sectionOrders || [];
  const sortedSections = [...sectionOrders]
    .filter(s => s.enabled !== false)
    .sort((a, b) => (a.order || 0) - (b.order || 0));

  // Dynamic Theme Colors directly from CMS
  const bgColor = cmsFooter.backgroundColor || "#0d0d0d";
  const textColor = cmsFooter.textColor || "#ffffff";
  const accentColor = cmsFooter.accentColor || "#c5a059";

  return (
    <footer
      className="w-full relative transition-colors duration-300 border-t border-white/10 font-sans"
      style={{ backgroundColor: bgColor, color: textColor }}
      id="storefront-master-footer"
    >
      {/* Handloom Banner Section */}
      {cmsFooter.handloomBanner?.enabled !== false && cmsFooter.handloomBanner?.text && (
        <div
          className="w-full py-3.5 px-4 text-center text-xs tracking-[0.25em] font-serif uppercase flex items-center justify-center gap-2.5 border-b border-white/10"
          style={{
            backgroundColor: cmsFooter.handloomBanner.backgroundColor || "#1a1815",
            color: cmsFooter.handloomBanner.textColor || accentColor
          }}
        >
          <ShieldCheck size={16} className="shrink-0" style={{ color: cmsFooter.handloomBanner.textColor || accentColor }} />
          <span className="font-medium">{cmsFooter.handloomBanner.text}</span>
        </div>
      )}

      <div className="w-[min(1600px,96vw)] mx-auto pt-14 pb-12 px-6">
        <div className="flex flex-col gap-12 lg:gap-16">
          {sortedSections.map(section => {
            switch (section.id) {
              case "general":
                return (
                  <div key={section.id} className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 lg:gap-12 pb-8 border-b border-white/10">
                    {/* Brand Info */}
                    <div className="flex flex-col gap-4 lg:col-span-2">
                      {cmsFooter.logoUrl ? (
                        <img
                          src={cmsFooter.logoUrl}
                          alt={cmsFooter.storeName || "Store Logo"}
                          className="h-10 object-contain w-auto self-start"
                        />
                      ) : (
                        cmsFooter.storeName && (
                          <h2 className="text-sm sm:text-base lg:text-lg font-serif tracking-[0.15em] sm:tracking-[0.25em] font-bold break-words" style={{ color: textColor }}>
                            {cmsFooter.storeName.toUpperCase()}
                          </h2>
                        )
                      )}

                      {cmsFooter.storeDescription && (
                        <p className="text-xs text-gray-300 font-light leading-relaxed max-w-xl">
                          {cmsFooter.storeDescription}
                        </p>
                      )}

                      <div className="flex items-center gap-2 text-xs font-serif mt-2" style={{ color: accentColor }}>
                        <Sparkles size={13} className="animate-spin-slow" />
                        <span className="tracking-[0.2em] uppercase font-medium">HERITAGE SILK MARK GUILD REGISTERED</span>
                      </div>
                    </div>

                    {/* Contact details snippet */}
                    {cmsFooter.contactInfo?.enabled !== false && (
                      <div className="flex flex-col gap-3 lg:col-span-2">
                        <h3 className="text-xs font-serif tracking-[0.2em] uppercase font-bold" style={{ color: accentColor }}>
                          THE BOUTIQUE CONCIERGE
                        </h3>
                        <div className="text-xs text-gray-300 font-light flex flex-col gap-2.5">
                          {cmsFooter.contactInfo?.address && (
                            <div className="flex items-start gap-2.5">
                              <MapPin size={14} className="shrink-0 mt-0.5" style={{ color: accentColor }} />
                              <span>{cmsFooter.contactInfo.address}</span>
                            </div>
                          )}
                          {cmsFooter.contactInfo?.phone && (
                            <div className="flex items-center gap-2.5">
                              <Phone size={14} className="shrink-0" style={{ color: accentColor }} />
                              <span>{cmsFooter.contactInfo.phone}</span>
                            </div>
                          )}
                          {cmsFooter.contactInfo?.email && (
                            <div className="flex items-center gap-2.5">
                              <Mail size={14} className="shrink-0" style={{ color: accentColor }} />
                              <span>{cmsFooter.contactInfo.email}</span>
                            </div>
                          )}
                          {cmsFooter.contactInfo?.businessHours && (
                            <div className="flex items-center gap-2.5">
                              <Clock size={14} className="shrink-0" style={{ color: accentColor }} />
                              <span>{cmsFooter.contactInfo.businessHours}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );

              case "collections":
                if (cmsFooter.collectionsSection?.enabled === false) return null;
                const collectionsLinks = (cmsFooter.collectionsSection?.links || [])
                  .filter(l => l.visible !== false)
                  .sort((a, b) => (a.order || 0) - (b.order || 0));

                if (collectionsLinks.length === 0 && !cmsFooter.collectionsSection?.title) return null;

                return (
                  <div key={section.id} className="flex flex-col gap-4 pb-8 border-b border-white/10">
                    <div className="flex items-center justify-between cursor-pointer md:cursor-default" onClick={() => toggleAccordion("collections")}>
                      {cmsFooter.collectionsSection?.title && (
                        <h3 className="text-xs font-serif tracking-[0.2em] uppercase font-bold" style={{ color: accentColor }}>
                          {cmsFooter.collectionsSection.title}
                        </h3>
                      )}
                      <button className="md:hidden text-gray-400">
                        {openAccordions.collections ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </button>
                    </div>

                    <div className={`md:block ${openAccordions.collections ? "block" : "hidden md:block"}`}>
                      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 pt-2">
                        {collectionsLinks.map(link => (
                          <button
                            key={link.id}
                            type="button"
                            onClick={() => handleLinkClick(link.title, link.url, link.openNewTab)}
                            className="flex items-center gap-2.5 p-3 rounded-lg border border-white/10 bg-white/5 hover:bg-white/10 transition-all text-left group cursor-pointer"
                          >
                            <span style={{ color: accentColor }}>{getCollectionIcon(link.icon)}</span>
                            <span className="text-xs text-gray-200 group-hover:text-white transition-colors font-medium">
                              {link.title}
                            </span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>
                );

              case "weaver":
                if (cmsFooter.weaverSection?.enabled === false) return null;
                const cards = (cmsFooter.weaverSection?.cards || []).sort((a, b) => (a.order || 0) - (b.order || 0));
                if (cards.length === 0 && !cmsFooter.weaverSection?.title) return null;

                return (
                  <div key={section.id} className="flex flex-col gap-4 pb-8 border-b border-white/10">
                    <div className="flex items-center justify-between cursor-pointer md:cursor-default" onClick={() => toggleAccordion("weaver")}>
                      {cmsFooter.weaverSection?.title && (
                        <h3 className="text-xs font-serif tracking-[0.2em] uppercase font-bold" style={{ color: accentColor }}>
                          {cmsFooter.weaverSection.title}
                        </h3>
                      )}
                      <button className="md:hidden text-gray-400">
                        {openAccordions.weaver ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                      </button>
                    </div>

                    <div className={`md:block ${openAccordions.weaver ? "block" : "hidden md:block"}`}>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
                        {cards.map(card => (
                          <div key={card.id} className="flex flex-col gap-2 p-4 rounded-xl border border-white/10 bg-white/5 backdrop-blur-sm">
                            {card.image && (
                              <img src={card.image} alt={card.title} className="w-full h-32 object-cover rounded-lg mb-2 border border-white/10" />
                            )}
                            {card.title && (
                              <h4 className="text-xs font-serif font-bold tracking-wider" style={{ color: textColor }}>
                                {card.title}
                              </h4>
                            )}
                            {card.description && (
                              <p className="text-[11px] text-gray-400 font-light leading-relaxed">
                                {card.description}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                );

              case "privilege":
              case "newsletter":
                if (cmsFooter.newsletterSection?.enabled === false && cmsFooter.privilegeClub?.enabled === false) return null;
                return (
                  <div key={section.id} className="grid grid-cols-1 md:grid-cols-2 gap-8 lg:gap-12 pb-8 border-b border-white/10">
                    {/* Newsletter */}
                    {cmsFooter.newsletterSection?.enabled !== false && (
                      <div className="flex flex-col gap-4">
                        {cmsFooter.newsletterSection?.heading && (
                          <h3 className="text-xs font-serif tracking-[0.2em] uppercase font-bold" style={{ color: accentColor }}>
                            {cmsFooter.newsletterSection.heading}
                          </h3>
                        )}
                        {cmsFooter.newsletterSection?.description && (
                          <p className="text-xs text-gray-300 font-light leading-relaxed">
                            {cmsFooter.newsletterSection.description}
                          </p>
                        )}

                        {!subscribed ? (
                          <form onSubmit={handleSubscribe} className="flex border-b border-white/30 py-2 mt-1">
                            <input
                              type="email"
                              placeholder={cmsFooter.newsletterSection?.placeholder || "Enter Email Address"}
                              value={newsletterEmail}
                              onChange={e => setNewsletterEmail(e.target.value)}
                              required
                              className="bg-transparent text-white text-xs tracking-wider outline-none flex-grow placeholder:text-gray-500 font-sans uppercase"
                            />
                            <button
                              type="submit"
                              disabled={submitting}
                              className="hover:opacity-80 transition-opacity pl-3 font-bold text-xs uppercase tracking-widest flex items-center gap-1 cursor-pointer"
                              style={{ color: accentColor }}
                            >
                              <span>{cmsFooter.newsletterSection?.buttonText || "Subscribe"}</span>
                              <Send size={13} />
                            </button>
                          </form>
                        ) : (
                          <div className="p-3 border rounded bg-white/5 border-white/20">
                            <p className="text-[11px] font-serif tracking-widest text-center uppercase font-bold animate-pulse" style={{ color: accentColor }}>
                              {cmsFooter.newsletterSection?.successMessage || "Subscribed Successfully"}
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    {/* Privilege Club Consultation */}
                    {cmsFooter.privilegeClub?.enabled !== false && (
                      <div className="flex flex-col gap-4 p-5 rounded-xl border border-white/10 bg-white/5">
                        {cmsFooter.privilegeClub?.heading && (
                          <h3 className="text-xs font-serif tracking-[0.2em] uppercase font-bold" style={{ color: accentColor }}>
                            {cmsFooter.privilegeClub.heading}
                          </h3>
                        )}
                        {cmsFooter.privilegeClub?.description && (
                          <p className="text-xs text-gray-300 font-light leading-relaxed">
                            {cmsFooter.privilegeClub.description}
                          </p>
                        )}
                        {cmsFooter.privilegeClub?.ctaButton && (
                          <button
                            type="button"
                            onClick={() => handleLinkClick("Privilege Suite", cmsFooter.privilegeClub?.ctaLink || "contact")}
                            className="mt-2 py-2.5 px-4 text-xs font-serif font-bold uppercase tracking-[0.2em] transition-all rounded text-center cursor-pointer"
                            style={{ backgroundColor: accentColor, color: bgColor }}
                          >
                            {cmsFooter.privilegeClub.ctaButton}
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                );

              case "navigation":
                const navLinks = (cmsFooter.footerNavLinks || [])
                  .filter(n => n.visible !== false)
                  .sort((a, b) => (a.order || 0) - (b.order || 0));

                if (navLinks.length === 0) return null;

                const grouped = {
                  "About": navLinks.filter(n => n.group === "About"),
                  "Customer Care": navLinks.filter(n => n.group === "Customer Care"),
                  "Legal": navLinks.filter(n => n.group === "Legal"),
                  "Explore": navLinks.filter(n => n.group === "Explore")
                };

                return (
                  <div key={section.id} className="grid grid-cols-2 md:grid-cols-4 gap-8 pb-8 border-b border-white/10">
                    {Object.entries(grouped).map(([groupName, items]) => {
                      if (items.length === 0) return null;
                      return (
                        <div key={groupName} className="flex flex-col gap-3">
                          <h4 className="text-xs font-serif tracking-[0.2em] uppercase font-bold" style={{ color: accentColor }}>
                            {groupName}
                          </h4>
                          <ul className="text-xs text-gray-300 flex flex-col gap-2 font-light">
                            {items.map(item => (
                              <li key={item.id}>
                                <button
                                  type="button"
                                  onClick={() => handleLinkClick(item.label, item.url, item.openNewTab)}
                                  className="hover:underline transition-all text-left cursor-pointer flex items-center gap-1 group"
                                >
                                  <span>{item.label}</span>
                                  {item.openNewTab && <ExternalLink size={10} className="opacity-0 group-hover:opacity-100 transition-opacity" />}
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      );
                    })}
                  </div>
                );

              case "social":
                if (cmsFooter.socialMedia?.enabled === false) return null;
                const socials = [
                  { key: "instagram", label: "Instagram", url: cmsFooter.socialMedia?.instagram, icon: Instagram },
                  { key: "facebook", label: "Facebook", url: cmsFooter.socialMedia?.facebook, icon: Facebook },
                  { key: "youtube", label: "YouTube", url: cmsFooter.socialMedia?.youtube, icon: Youtube },
                  { key: "twitter", label: "X / Twitter", url: cmsFooter.socialMedia?.twitter, icon: Twitter },
                  { key: "whatsapp", label: "WhatsApp", url: cmsFooter.socialMedia?.whatsapp, icon: MessageCircle }
                ].filter(s => !!s.url);

                if (socials.length === 0) return null;

                return (
                  <div key={section.id} className="flex flex-col md:flex-row items-center justify-between gap-4 pb-8 border-b border-white/10">
                    <span className="text-xs font-serif tracking-[0.2em] uppercase font-bold" style={{ color: accentColor }}>
                      CONNECT WITH US
                    </span>

                    <div className="flex items-center gap-4 flex-wrap">
                      {socials.map(soc => {
                        const Icon = soc.icon;
                        return (
                          <a
                            key={soc.key}
                            href={soc.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            onClick={() => cmsService.trackFooterClick(`Social:${soc.label}`, soc.url!)}
                            className="p-2.5 rounded-full border border-white/20 hover:border-white text-gray-300 hover:text-white transition-all hover:scale-105"
                            title={soc.label}
                          >
                            <Icon size={16} />
                          </a>
                        );
                      })}
                    </div>
                  </div>
                );

              case "payment":
                if (cmsFooter.paymentIcons?.enabled === false) return null;
                const activePayments = cmsFooter.paymentIcons || {};
                const badges = [
                  { key: "upi", name: "UPI" },
                  { key: "visa", name: "VISA" },
                  { key: "mastercard", name: "MASTERCARD" },
                  { key: "rupay", name: "RUPAY" },
                  { key: "gpay", name: "GPAY" },
                  { key: "phonepe", name: "PHONEPE" },
                  { key: "cod", name: "COD AVAILABLE" }
                ].filter(b => (activePayments as any)?.[b.key] !== false);

                return (
                  <div key={section.id} className="flex flex-col sm:flex-row items-center justify-between gap-4 pb-6">
                    <div className="flex items-center gap-2 text-[10px] tracking-widest uppercase font-mono text-gray-400">
                      <Lock size={12} style={{ color: accentColor }} />
                      <span>256-BIT ENCRYPTED CHECKOUT</span>
                    </div>

                    <div className="flex items-center gap-2 flex-wrap">
                      {badges.map(b => (
                        <span
                          key={b.key}
                          className="px-2.5 py-1 border border-white/20 rounded text-[9px] font-bold font-mono tracking-widest text-gray-300 bg-white/5"
                        >
                          {b.name}
                        </span>
                      ))}
                    </div>
                  </div>
                );

              default:
                return null;
            }
          })}
        </div>

        {/* Copyright Bar */}
        {cmsFooter.copyrightText && (
          <div className="w-full border-t border-white/10 mt-8 pt-8 flex flex-col sm:flex-row justify-between items-center gap-4 text-[10px] text-gray-400 tracking-[0.2em] uppercase">
            <p>{cmsFooter.copyrightText}</p>

            <div className="flex items-center gap-4">
              <button
                onClick={() => handleLinkClick("Privacy Policy", "privacy-policy")}
                className="hover:text-white transition-colors cursor-pointer"
              >
                PRIVACY POLICY
              </button>
              <span>•</span>
              <button
                onClick={() => handleLinkClick("Terms", "terms-conditions")}
                className="hover:text-white transition-colors cursor-pointer"
              >
                TERMS OF USE
              </button>
              <span>•</span>
              <button
                onClick={() => handleLinkClick("Shipping", "shipping-policy")}
                className="hover:text-white transition-colors cursor-pointer"
              >
                SHIPPING POLICY
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Optional Sticky Mobile Newsletter Bar */}
      {cmsFooter.mobileConfig?.stickyNewsletter && !subscribed && (
        <div className="sm:hidden fixed bottom-0 left-0 right-0 z-40 p-3 bg-black/90 backdrop-blur-md border-t border-white/20 flex items-center justify-between gap-2">
          <span className="text-[10px] uppercase font-serif tracking-widest text-luxury-gold truncate">
            {cmsFooter.newsletterSection?.heading || "NEWSLETTER"}
          </span>
          <form onSubmit={handleSubscribe} className="flex items-center gap-2">
            <input
              type="email"
              required
              placeholder="EMAIL"
              value={newsletterEmail}
              onChange={e => setNewsletterEmail(e.target.value)}
              className="px-2 py-1 bg-white/10 text-white text-[10px] rounded border border-white/20 outline-none w-32 font-mono"
            />
            <button type="submit" className="px-2.5 py-1 bg-luxury-gold text-black font-bold text-[10px] rounded uppercase">
              JOIN
            </button>
          </form>
        </div>
      )}
    </footer>
  );
};
