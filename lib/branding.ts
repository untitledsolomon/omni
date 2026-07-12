export interface BrandingConfig {
  appName: string;
  logo: string;
  primaryColor: string;
  secondaryColor: string;
  footerText: string;
  favicon: string;
}

export const defaultBranding: BrandingConfig = {
  appName: 'OMNI',
  logo: '/omni-logo.svg',
  primaryColor: '#00d4ff',
  secondaryColor: '#0a1628',
  footerText: 'OMNI Geospatial Intelligence',
  favicon: '/favicon.ico',
};

export function getBranding(): BrandingConfig {
  if (typeof window === 'undefined') return defaultBranding;
  try {
    const stored = localStorage.getItem('omni_branding');
    if (stored) return { ...defaultBranding, ...JSON.parse(stored) };
  } catch {}
  return defaultBranding;
}

export function setBranding(config: Partial<BrandingConfig>): BrandingConfig {
  const current = getBranding();
  const updated = { ...current, ...config };
  if (typeof window !== 'undefined') {
    localStorage.setItem('omni_branding', JSON.stringify(updated));
  }
  return updated;
}

export function resetBranding(): BrandingConfig {
  if (typeof window !== 'undefined') {
    localStorage.removeItem('omni_branding');
  }
  return defaultBranding;
}
