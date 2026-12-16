'use client';

import Image from 'next/image';
import { motion } from 'framer-motion';

const ITEMS = [
  { src: '/banner-model.jpeg', label: 'Clothing', alt: 'Clothing' },
  { src: '/banner-slipper.jpeg', label: 'Slippers', alt: 'Slippers' },
  { src: '/banner-bags.jpeg', label: 'Bags', alt: 'Bags' },
];

export default function BannerCategoryScroll() {
  return (
    <section className="w-full bg-white px-3 py-6 sm:px-6 lg:px-11" aria-label="Shop categories">
      <div className="grid grid-cols-1 gap-4 sm:flex sm:overflow-x-auto sm:snap-x sm:snap-mandatory sm:pb-2 sm:[-ms-overflow-style:none] sm:[scrollbar-width:none] sm:[&::-webkit-scrollbar]:hidden">
        {ITEMS.map((item) => (
          <div key={item.label} className="sm:min-w-[42%] sm:snap-start sm:shrink-0 lg:min-w-[32%]">
            <div className="relative aspect-[4/5] w-full overflow-hidden rounded-2xl bg-zinc-100">
              <Image
                src={item.src}
                alt={item.alt}
                fill
                className="object-cover object-center"
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 42vw, 32vw"
              />
              <div className="absolute inset-0 bg-black/20" />
              <div className="absolute inset-0 flex items-center justify-center">
                <motion.p
                  initial={{ opacity: 0, y: 16 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.4 }}
                  transition={{ duration: 0.5, ease: 'easeOut' }}
                  className="text-center text-xl font-semibold uppercase tracking-[0.2em] text-white sm:text-3xl"
                >
                  {item.label}
                </motion.p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
