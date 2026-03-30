import { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const API_URL = process.env.REACT_APP_BACKEND_URL + '/api';
const FALLBACK_LOGO = "https://customer-assets.emergentagent.com/job_growth-machine-5/artifacts/0ntbl5nr_IMG_2665.jpeg";

const BrandingContext = createContext({
  logoUrl: FALLBACK_LOGO,
  companyName: 'SWAVE',
  tagline: 'Growth Operating System',
  refreshBranding: () => {}
});

export const useBranding = () => useContext(BrandingContext);

export const BrandingProvider = ({ children }) => {
  const [branding, setBranding] = useState({
    logoUrl: FALLBACK_LOGO,
    companyName: 'SWAVE',
    tagline: 'Growth Operating System'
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
      setBranding({
        logoUrl,
        companyName: data.company_name || 'SWAVE',
        tagline: data.tagline || 'Growth Operating System'
      });
    } catch {
      // Keep defaults
    }
  };

  useEffect(() => { loadBranding(); }, []);

  return (
    <BrandingContext.Provider value={{ ...branding, refreshBranding: loadBranding }}>
      {children}
    </BrandingContext.Provider>
  );
};
