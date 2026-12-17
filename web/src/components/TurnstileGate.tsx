'use client';

import { useEffect, useState } from 'react';
import Turnstile from '@/components/ui/Turnstile';

const STORAGE_KEY = 'cf_turnstile_verified';
const TURNSTILE_SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:9999';

export default function TurnstileGate() {
  const [ready, setReady] = useState(false);
  const [verified, setVerified] = useState(true); // default true to avoid flash when no key / already verified
  const [error, setError] = useState('');

  useEffect(() => {
    if (!TURNSTILE_SITE_KEY) {
      setVerified(true);
      setReady(true);
      return;
    }

    try {
      const alreadyVerified = sessionStorage.getItem(STORAGE_KEY) === '1';
      setVerified(alreadyVerified);
    } catch {
      setVerified(false);
    }
    setReady(true);
  }, []);

  const handleVerify = async (token: string) => {
    if (!token) return;
    setError('');

    try {
      const res = await fetch(`${API_BASE}/api/v1/turnstile/verify`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        setError(data?.message || 'Verification failed. Please try again.');
        setVerified(false);
        return;
      }

      try {
        sessionStorage.setItem(STORAGE_KEY, '1');
      } catch {
        // ignore storage errors
      }
      setVerified(true);
    } catch {
      setError('Network error during verification. Please try again.');
    }
  };

  if (!ready || !TURNSTILE_SITE_KEY || verified) return null;

  return (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center bg-white/95 backdrop-blur-sm px-4"
      aria-modal="true"
      role="dialog"
    >
      <div className="w-full max-w-md rounded-2xl border border-black/10 bg-white p-8 shadow-sm text-center">
        <p className="text-xs font-medium tracking-[0.2em] text-zinc-500 uppercase mb-3">
          Security Check
        </p>
        <h2 className="text-2xl font-semibold text-zinc-900 mb-2">
          Verify you&apos;re human
        </h2>
        <p className="text-sm text-zinc-600 mb-6">
          Please complete the check below to continue to RaphArch.
        </p>

        <div className="flex justify-center min-h-[65px]">
          <Turnstile
            siteKey={TURNSTILE_SITE_KEY}
            onVerify={handleVerify}
            onExpire={() => {
              setVerified(false);
              setError('Verification expired. Please try again.');
            }}
            onError={() => {
              setError('Verification failed. Please refresh and try again.');
            }}
            theme="light"
          />
        </div>

        {error && <p className="mt-4 text-sm text-red-500">{error}</p>}

        <p className="mt-6 text-xs text-zinc-500">
          Protected by Cloudflare Turnstile.
        </p>
      </div>
    </div>
  );
}
