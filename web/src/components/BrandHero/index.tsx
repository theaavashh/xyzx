'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:9999';

interface BrandHeroData {
  eyebrow?: string | null;
  title: string;
  subtitle?: string | null;
  description?: string | null;
  buttonText?: string | null;
  buttonLink?: string | null;
  image: string;
  imageAlt?: string | null;
  isActive: boolean;
}

export default function BrandHero() {
  const [data, setData] = useState<BrandHeroData | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/api/v1/public/brand-hero/active`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (active && json?.data) {
          setData(json.data);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!data?.image || !data?.title) return null;

  return (
    <main className="min-h-screen w-full bg-[#928d79]">
      <div className="grid min-h-screen grid-cols-1 lg:grid-cols-[49%_51%]">
        <section className="relative h-[48svh] min-h-[600px] overflow-hidden lg:h-screen">
          <Image
            src={data.image}
            alt={data.imageAlt || data.title}
            fill
            priority
            className="object-cover"
          />
        </section>

        <section className="flex min-h-[52svh] items-center justify-center bg-[#928d79] px-6 py-16 text-center text-[#f8f6ef] sm:px-10 lg:min-h-screen lg:px-16">
          <div className="w-full max-w-[700px]">
            <div className="mb-10 leading-none sm:mb-14 lg:mb-[62px]">
              {data.eyebrow && (
                <span className="block font-sans text-md bound-regular font-medium tracking-[1.6px] sm:text-sm sm:tracking-[2px]">
                  {data.eyebrow}
                </span>
              )}

              <h2 className="mt-5 bound-regular text-lg tracking-tighter sm:text-xl">
                {data.title}
              </h2>

              {data.subtitle && (
                <strong className="mt-3 block text-lg font-semibold sm:text-sm lg:text-base">
                  {data.subtitle}
                </strong>
              )}
            </div>

            {data.description && (
              <p className="mx-auto mt-[22px] whitespace-pre-line text-[18px] leading-[1.45] sm:mt-8 sm:text-[22px] lg:text-[clamp(20px,1.6vw,28px)] lg:leading-[1.55]">
                {data.description}
              </p>
            )}

            {data.buttonText && (
              <Link
                href={data.buttonLink || '#'}
                className="mt-9 inline-block border-b border-white pb-1.5 font-sans text-[13px] font-bold text-white transition-opacity hover:opacity-70 sm:mt-14 sm:text-sm lg:mt-[77px] lg:text-base"
              >
                {data.buttonText}
              </Link>
            )}
          </div>
        </section>
      </div>
    </main>
  );
}
