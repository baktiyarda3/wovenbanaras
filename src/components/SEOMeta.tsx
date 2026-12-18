import React, { useEffect, useState } from "react";
import { Helmet } from "react-helmet-async";
import { seoAPI } from "../core/services/apiClient";
import { GlobalSeoSettings } from "../types";

interface SEOMetaProps {
  pageId?: string; // "home", "about", etc.
  productId?: string;
  categoryId?: string;
  fallbackTitle?: string;
  fallbackDescription?: string;
  fallbackImage?: string;
}

export const SEOMeta: React.FC<SEOMetaProps> = ({ 
  pageId, 
  productId, 
  categoryId, 
  fallbackTitle, 
  fallbackDescription, 
  fallbackImage 
}) => {
  const [globalSeo, setGlobalSeo] = useState<GlobalSeoSettings | null>(null);
  const [specificSeo, setSpecificSeo] = useState<any>(null);

  useEffect(() => {
    const fetchSeo = async () => {
      try {
        const res = await seoAPI.resolveByEntity({ pageId, productId, categoryId });
        if (res?.globalSeo) {
          setGlobalSeo(res.globalSeo as GlobalSeoSettings);
        }
        setSpecificSeo(res?.specificSeo || null);
      } catch (err) {
        console.error("Failed to load SEO data:", err);
      }
    };
    fetchSeo();
  }, [pageId, productId, categoryId]);

  // Combine rules
  const siteTitle = globalSeo?.siteTitle || "Woven Banaras Atelier";
  const title = specificSeo?.metaTitle || specificSeo?.seoTitle || fallbackTitle || globalSeo?.siteTitle || "Woven Banaras Atelier";
  const finalTitle = title.includes(siteTitle) ? title : `${title} | ${siteTitle}`;
  
  const description = specificSeo?.metaDescription || specificSeo?.seoDescription || fallbackDescription || globalSeo?.metaDescription || "";
  const keywords = specificSeo?.keywords || globalSeo?.keywords || "";
  
  const ogTitle = specificSeo?.ogTitle || title;
  const ogDescription = specificSeo?.ogDescription || description;
  const ogImage = specificSeo?.ogImage || fallbackImage || globalSeo?.ogImage || "";
  
  const twitterTitle = specificSeo?.twitterTitle || title;
  const twitterDescription = specificSeo?.twitterDescription || description;
  const twitterImage = specificSeo?.twitterImage || ogImage;

  const canonicalUrl = specificSeo?.canonicalUrl || (globalSeo?.canonicalUrl ? `${globalSeo.canonicalUrl}${window.location.pathname}` : window.location.href);

  const robots = `${globalSeo?.robotsIndex === false ? 'noindex' : 'index'}, ${globalSeo?.robotsFollow === false ? 'nofollow' : 'follow'}`;

  return (
    <Helmet>
      {/* Primary Meta Tags */}
      <title>{finalTitle}</title>
      <meta name="title" content={finalTitle} />
      <meta name="description" content={description} />
      <meta name="keywords" content={keywords} />
      <meta name="author" content={globalSeo?.authorName || "Woven Banaras"} />
      <meta name="robots" content={robots} />
      <meta name="theme-color" content={globalSeo?.themeColor || "#000000"} />
      
      <link rel="canonical" href={canonicalUrl} />

      {/* Open Graph / Facebook */}
      <meta property="og:type" content="website" />
      <meta property="og:url" content={canonicalUrl} />
      <meta property="og:title" content={ogTitle} />
      <meta property="og:description" content={ogDescription} />
      {ogImage && <meta property="og:image" content={ogImage} />}

      {/* Twitter */}
      <meta property="twitter:card" content="summary_large_image" />
      <meta property="twitter:url" content={canonicalUrl} />
      <meta property="twitter:title" content={twitterTitle} />
      <meta property="twitter:description" content={twitterDescription} />
      {twitterImage && <meta property="twitter:image" content={twitterImage} />}

      {/* Icons */}
      {globalSeo?.favicon && <link rel="icon" href={globalSeo.favicon} />}
      {globalSeo?.appleTouchIcon && <link rel="apple-touch-icon" href={globalSeo.appleTouchIcon} />}

      {/* Structured Data */}
      {productId ? (
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org/",
            "@type": "Product",
            "name": finalTitle,
            "image": ogImage,
            "description": description,
            "brand": {
              "@type": "Brand",
              "name": globalSeo?.authorName || "Woven Banaras Atelier"
            }
          })}
        </script>
      ) : (
        <script type="application/ld+json">
          {JSON.stringify({
            "@context": "https://schema.org",
            "@type": "Organization",
            "name": globalSeo?.siteTitle || "Woven Banaras Atelier",
            "url": canonicalUrl,
            "logo": globalSeo?.ogImage
          })}
        </script>
      )}
    </Helmet>
  );
};
