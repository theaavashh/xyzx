'use client';

import { useEffect, useRef } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { META_PIXEL_ID } from '@/lib/analytics';
import { useConsent } from '@/lib/cookieConsent';

const SCRIPT_SRC = 'https://connect.facebook.net/en_US/fbevents.js';

interface MetaFbq {
  (...args: unknown[]): void;
  queue?: unknown[][];
  loaded?: boolean;
  version?: string;
  callMethod?: (...args: unknown[]) => void;
}

type PixelWindow = Window & { fbq?: MetaFbq; _fbq?: MetaFbq };

/**
 * Faithful port of Meta's loader, but injected imperatively so it only runs
 * after the visitor opts in. Calls made before fbevents.js arrives are queued;
 * once it installs `callMethod` they are dispatched instead.
 */
const ensurePixel = (): MetaFbq => {
  const g = window as PixelWindow;

  if (typeof g.fbq === 'function') return g.fbq;

  const stub = (...args: unknown[]) => {
    const current = (window as PixelWindow).fbq;
    if (current?.callMethod) current.callMethod(...args);
    else current?.queue?.push(args);
  };

  const fbq = stub as MetaFbq;
  fbq.queue = [];
  fbq.loaded = true;
  fbq.version = '2.0';
  g.fbq = fbq;
  g._fbq = fbq;

  const script = document.createElement('script');
  script.async = true;
  script.src = SCRIPT_SRC;
  const first = document.getElementsByTagName('script')[0];
  if (first?.parentNode) {
    first.parentNode.insertBefore(script, first);
  } else {
    document.head.appendChild(script);
  }

  return fbq;
};

/**
 * Meta Pixel, gated behind the cookie consent "marketing" flag. Page views are
 * sent manually on every client-side route change because a Next.js navigation
 * never reloads the document and Meta does not observe history changes.
 */
export default function MetaPixel() {
  const enabled = useConsent('marketing');
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString();
  const initialized = useRef(false);

  const configured = Boolean(META_PIXEL_ID);

  // Declared before the page view effect so the pixel exists when it runs.
  useEffect(() => {
    if (!enabled || !configured || initialized.current) return;

    const fbq = ensurePixel();
    // init once: Meta counts a second init as a duplicate pixel.
    initialized.current = true;
    fbq('init', META_PIXEL_ID);
  }, [enabled, configured]);

  // Covers the landing page and every subsequent route change.
  useEffect(() => {
    if (!enabled || !configured) return;
    const g = window as PixelWindow;
    if (typeof g.fbq !== 'function') return;

    g.fbq('track', 'PageView');
  }, [enabled, configured, pathname, search]);

  return null;
}
