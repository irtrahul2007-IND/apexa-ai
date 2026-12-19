import React, { createContext, useContext, useEffect, useState } from 'react';
import { isSupabaseConfigured, supabase } from '../lib/supabaseClient';
import type { SiteBranding } from '../types';

const DEFAULT_BRANDING: SiteBranding = {
  id: 1,
  app_name: 'Apexa AI',
  tagline: 'Your Syllabus-Trained Study Companion',
  logo_url: null,
  gta_bg_url: null,
  announcement_ticker: 'Welcome to Apexa AI — Your Syllabus-Trained Study Companion!',
};

interface BrandingContextValue {
  branding: SiteBranding;
  refreshBranding: () => Promise<void>;
}

const BrandingContext = createContext<BrandingContextValue | undefined>(undefined);

export const BrandingProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [branding, setBranding] = useState<SiteBranding>(DEFAULT_BRANDING);

  const refreshBranding = async () => {
    if (!isSupabaseConfigured) return;
    try {
      const { data, error } = await supabase
        .from('site_branding')
        .select('*')
        .eq('id', 1)
        .maybeSingle();
      if (!error && data) {
        setBranding(data as SiteBranding);
      }
    } catch {
      // Keep default branding if offline or unconfigured
    }
  };

  useEffect(() => {
    refreshBranding();
  }, []);

  useEffect(() => {
    document.title = `${branding.app_name} — ${branding.tagline}`;
    if (branding.logo_url) {
      const icon = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
      const appleIcon = document.querySelector<HTMLLinkElement>('link[rel="apple-touch-icon"]');
      if (icon) icon.href = branding.logo_url;
      if (appleIcon) appleIcon.href = branding.logo_url;
    }
  }, [branding]);

  return (
    <BrandingContext.Provider value={{ branding, refreshBranding }}>
      {children}
    </BrandingContext.Provider>
  );
};

export function useBranding() {
  const ctx = useContext(BrandingContext);
  if (!ctx) throw new Error('useBranding must be used within BrandingProvider');
  return ctx;
}
