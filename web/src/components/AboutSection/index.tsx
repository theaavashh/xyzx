'use client';

import { memo, useState, useEffect } from 'react';
import { motion } from 'framer-motion';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:9999';

interface AboutData {
  quote: string;
  ctaText: string;
  ctaUrl: string;
  isActive: boolean;
}

async function fetchAboutSection(): Promise<AboutData | null> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/public/about/active`);
    if (!res.ok) return null;
    const json = await res.json();
    if (!json.success || !json.data) return null;
    return json.data;
  } catch {
    return null;
  }
}

function AboutSectionContent() {
  const [data, setData] = useState<AboutData | null>(null);

  useEffect(() => {
    fetchAboutSection().then(setData);
  }, []);

  const displayData = data || {
    quote: `Handcrafted in Nepal, Loved in Australia

Proudly Nepalese-owned, our brand brings the beauty of Nepalese craftsmanship to Australia. Every piece in our collection is carefully handcrafted in Nepal, celebrating the skills, creativity, and traditions of local artisans.

Made with passion, dedication, and attention to detail, our clothing represents more than just fashion — it tells a story of Nepalese heritage and craftsmanship. From the hands of talented makers in Nepal to our customers across Australia, we bring authentic handmade fashion closer to you.

Made in Nepal. Handcrafted with love. Proudly shared in Australia.`,
    ctaText: 'Our Story',
    ctaUrl: '/about',
    isActive: true,
  };

  if (!displayData.isActive) return null;

  return (
    <section className="bg-white px-6 py-10 md:py-10">
      <div className="mx-auto max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          className="flex flex-col items-center text-center"
        >
          <div className="mb-8 h-px w-12 bg-zinc-300" />
          <div className="max-w-3xl space-y-5 text-base font-light leading-relaxed text-zinc-700 md:text-lg">
            {displayData.quote.split(/\n\s*\n/).map((paragraph, index) => (
              <p key={index} className={index === 0 ? "text-xl font-medium leading-snug text-zinc-900 md:text-3xl" : ""}>
                {paragraph}
              </p>
            ))}
          </div>
          <a
            href={displayData.ctaUrl}
            className="mt-10 inline-flex items-center rounded-full bg-zinc-900 px-8 py-3 text-xs font-medium uppercase tracking-[0.2em] text-white transition-colors duration-300 hover:bg-zinc-700"
          >
            {displayData.ctaText}
          </a>
        </motion.div>
      </div>
    </section>
  );
}

export default memo(function AboutSection() {
  return <AboutSectionContent />;
});
