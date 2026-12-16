'use client';

import { useEffect, useState } from 'react';
import Cookies from 'js-cookie';

export const CONSENT_COOKIE = 'cookie_consent';
export const CONSENT_EVENT = 'cookie-consent-changed';

export type ConsentFlag = 'necessary' | 'analytics' | 'marketing' | 'preferences';

export const hasConsent = (flag: ConsentFlag): boolean => {
  try {
    const raw = Cookies.get(CONSENT_COOKIE);
    if (!raw) return false;
    return JSON.parse(raw)?.[flag] === true;
  } catch {
    return false;
  }
};

/**
 * Tracks a consent flag and re-renders whenever the cookie consent modal
 * records a decision, so trackers can start (or stay off) without a reload.
 */
export const useConsent = (flag: ConsentFlag): boolean => {
  const [granted, setGranted] = useState(false);

  useEffect(() => {
    const sync = () => setGranted(hasConsent(flag));
    sync();

    window.addEventListener(CONSENT_EVENT, sync);
    return () => window.removeEventListener(CONSENT_EVENT, sync);
  }, [flag]);

  return granted;
};
