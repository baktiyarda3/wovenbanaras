import { useState, useEffect } from 'react';
import { seoAPI } from '../../../core/services/apiClient';
import { 
  GlobalSeoSettings, 
  PageSeo, 
  ProductSeo, 
  CategorySeo, 
  RedirectRule 
} from '../../../types';

export const useSeo = () => {
  const [globalSeo, setGlobalSeo] = useState<GlobalSeoSettings | null>(null);
  const [pageSeo, setPageSeo] = useState<PageSeo[]>([]);
  const [productSeo, setProductSeo] = useState<ProductSeo[]>([]);
  const [categorySeo, setCategorySeo] = useState<CategorySeo[]>([]);
  const [redirects, setRedirects] = useState<RedirectRule[]>([]);
  
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;

    const loadData = async () => {
      try {
        setLoading(true);
        const [globalRes, pagesRes, productsRes, categoriesRes, redirectsRes] = await Promise.all([
          seoAPI.getGlobal(),
          seoAPI.getPages(),
          seoAPI.getProducts(),
          seoAPI.getCategories(),
          seoAPI.getRedirects(),
        ]);

        if (mounted) {
          setGlobalSeo({
            id: 'global',
            siteTitle: 'Woven Banaras Atelier',
            metaDescription: 'The Curated Luxury Saree House',
            keywords: 'saree, silk, luxury, wovenbanaras',
            canonicalUrl: 'https://wovenbanaras.atelier',
            robotsIndex: true,
            robotsFollow: true,
            authorName: 'Woven Banaras',
            themeColor: '#000000',
            ogImage: '',
            twitterImage: '',
            favicon: '',
            appleTouchIcon: '',
            robotsTxt: 'User-agent: *\nAllow: /',
            sitemapXml: '',
            ...(globalRes || {}),
          } as GlobalSeoSettings);

          setPageSeo(Array.isArray(pagesRes) ? pagesRes : []);
          setProductSeo(Array.isArray(productsRes) ? productsRes : []);
          setCategorySeo(Array.isArray(categoriesRes) ? categoriesRes : []);
          setRedirects(Array.isArray(redirectsRes) ? redirectsRes : []);
          setLoading(false);
        }
      } catch (err: any) {
        if (mounted) {
          setError(err.message);
          setLoading(false);
        }
      }
    };

    loadData();

    return () => {
      mounted = false;
    };
  }, []);

  const saveGlobalSeo = async (data: GlobalSeoSettings) => {
    const saved = await seoAPI.saveGlobal(data);
    setGlobalSeo(saved || data);
  };

  const savePageSeo = async (data: PageSeo) => {
    await seoAPI.savePage(data.id, data);
    setPageSeo(prev => {
      const exists = prev.some(p => p.id === data.id);
      return exists ? prev.map(p => (p.id === data.id ? data : p)) : [...prev, data];
    });
  };

  const deletePageSeo = async (id: string) => {
    await seoAPI.deletePage(id);
    setPageSeo(prev => prev.filter(p => p.id !== id));
  };

  const saveProductSeo = async (data: ProductSeo) => {
    await seoAPI.saveProduct(data.id, data);
    setProductSeo(prev => {
      const exists = prev.some(p => p.id === data.id);
      return exists ? prev.map(p => (p.id === data.id ? data : p)) : [...prev, data];
    });
  };

  const saveCategorySeo = async (data: CategorySeo) => {
    await seoAPI.saveCategory(data.id, data);
    setCategorySeo(prev => {
      const exists = prev.some(c => c.id === data.id);
      return exists ? prev.map(c => (c.id === data.id ? data : c)) : [...prev, data];
    });
  };

  const saveRedirect = async (data: RedirectRule) => {
    const saved = await seoAPI.createRedirect(data);
    const merged = saved || data;
    setRedirects(prev => {
      const exists = prev.some(r => r.id === merged.id || r.sourceUrl === merged.sourceUrl);
      return exists ? prev.map(r => (r.id === merged.id || r.sourceUrl === merged.sourceUrl ? merged : r)) : [merged, ...prev];
    });
  };

  const deleteRedirect = async (id: string) => {
    await seoAPI.deleteRedirect(id);
    setRedirects(prev => prev.filter(r => r.id !== id));
  };

  return {
    globalSeo,
    pageSeo,
    productSeo,
    categorySeo,
    redirects,
    loading,
    error,
    saveGlobalSeo,
    savePageSeo,
    deletePageSeo,
    saveProductSeo,
    saveCategorySeo,
    saveRedirect,
    deleteRedirect
  };
};
