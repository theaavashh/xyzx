'use client';

import { useEffect } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { GA_TRACKING_ID } from '@/lib/analytics';
import { useConsent } from '@/lib/cookieConsent';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

const LOADER_ID = 'ga-gtag-loader';

/**
 * Loads gtag.js behind the cookie consent "analytics" flag and reports a
 * page_view for every client-side route change — Next.js never reloads the
 * document, so without this GA would only ever see the first page of a visit.
 *
 * `send_page_view: false` turns off gtag's automatic hit so the initial load
 * and each navigation are each counted exactly once.
 */
export default function GoogleAnalytics() {
  const enabled = useConsent('analytics');
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString();

  // A missing or placeholder measurement ID means there is nowhere to report.
  const configured = Boolean(GA_TRACKING_ID) && GA_TRACKING_ID !== 'G-XXXXXXXXXX';

  // Declared before the page view effect so the stub exists when it runs.
  useEffect(() => {
    if (!enabled || !configured) return;

    if (typeof window.gtag !== 'function') {
      window.dataLayer = window.dataLayer || [];
      window.gtag = (...args: unknown[]) => {
        window.dataLayer?.push(args);
      };
    }

    if (!document.getElementById(LOADER_ID)) {
      const script = document.createElement('script');
      script.id = LOADER_ID;
      script.async = true;
      script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_TRACKING_ID}`;
      document.head.appendChild(script);
    }

    window.gtag('js', new Date());
    window.gtag('config', GA_TRACKING_ID, { send_page_view: false });
  }, [enabled, configured]);

  // Covers the landing page and every subsequent route change.
  useEffect(() => {
    if (!enabled || !configured || typeof window.gtag !== 'function') return;

    const query = search ? `?${search}` : '';
    window.gtag('event', 'page_view', {
      page_path: `${pathname}${query}`,
      page_location: window.location.href,
      page_title: document.title,
    });
  }, [enabled, configured, pathname, search]);

  return null;
}
