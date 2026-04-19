import { useBranding } from '../context/BrandingContext';

const FALLBACK = "https://customer-assets.emergentagent.com/job_growth-machine-5/artifacts/0ntbl5nr_IMG_2665.jpeg";

export const AppLogo = ({ className = "h-8 w-8 object-contain", alt = "SWAVE", ...props }) => {
  const { logoUrl, loaded } = useBranding();

  // While branding is loading and no cached URL, render invisible placeholder to prevent layout shift
  if (!logoUrl && !loaded) {
    return <div className={className} aria-hidden="true" />;
  }

  return (
    <img
      src={logoUrl || FALLBACK}
      alt={alt}
      className={className}
      onError={(e) => { if (e.target.src !== FALLBACK) e.target.src = FALLBACK; }}
      {...props}
    />
  );
};

export default AppLogo;
