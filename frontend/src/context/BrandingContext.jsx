import { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';
const FALLBACK_LOGO = "https://customer-assets.emergentagent.com/job_growth-machine-5/artifacts/0ntbl5nr_IMG_2665.jpeg";
const CACHE_KEY = 'swave_branding_cache';

// Read cached branding instantly (no async, no flash)
const getCachedBranding = () => {
  try {
    const cached = localStorage.getItem(CACHE_KEY);
    if (cached) return JSON.parse(cached);
  } catch {}
  return null;
};

const cached = getCachedBranding();

const BrandingContext = createContext({
  logoUrl: cached?.logoUrl || null,
  companyName: cached?.companyName || 'SWAVE',
  tagline: cached?.tagline || 'Growth Operating System',
  loaded: false,
  refreshBranding: () => {}
});

export const useBranding = () => useContext(BrandingContext);

export const BrandingProvider = ({ children }) => {
  const [branding, setBranding] = useState({
    logoUrl: cached?.logoUrl || null,
    companyName: cached?.companyName || 'SWAVE',
    tagline: cached?.tagline || 'Growth Operating System',
    loaded: !!cached
  });

  const loadBranding = async () => {
    try {
      const res = await axios.get(`${API_URL}/public/branding`);
      const data = res.data;
      let logoUrl = FALLBACK_LOGO;
      if (data.logo_url) {
        const base = data.logo_url.startsWith('/') ? `${API_URL.replace('/api', '')}${data.logo_url}` : data.logo_url;
        logoUrl = `${base}${base.includes('?') ? '&' : '?'}v=${Date.now()}`;
      }
      const newBranding = {
        logoUrl,
        companyName: data.company_name || 'SWAVE',
        tagline: data.tagline || 'Growth Operating System',
        loaded: true
      };
      setBranding(newBranding);
      // Cache for instant load next time (no flash)
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(newBranding)); } catch {}
    } catch {
      // If fetch fails and no cache, fall back
      if (!branding.logoUrl) {
        setBranding(prev => ({ ...prev, logoUrl: FALLBACK_LOGO, loaded: true }));
      }
    }
  };

  useEffect(() => { loadBranding(); }, []);

  return (
    <BrandingContext.Provider value={{ ...branding, refreshBranding: loadBranding }}>
      {children}
    </BrandingContext.Provider>
  );
};
