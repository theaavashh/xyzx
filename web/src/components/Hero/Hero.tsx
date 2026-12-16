'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import Link from 'next/link';
import { HeroImage } from './HeroImage';
import { HeroContent } from './HeroContent';
import { HeroProgress } from './HeroProgress';
import { fetchHeroSlides } from './utils/api';
import type { Slide } from './types';

const slideVariants = {
  enter: {
    opacity: 0,
    scale: 1.05,
  },
  center: {
    opacity: 1,
    scale: 1,
    transition: {
      duration: 1.5,
      ease: [0.25, 0.1, 0.25, 1] as [number, number, number, number],
    },
  },
  exit: {
    opacity: 0,
    scale: 1,
    transition: {
      duration: 1.5,
      ease: [0.25, 0.1, 0.25, 1] as [number, number, number, number],
    },
  },
};

const HARDCODED_SLIDES: Slide[] = [
  {
    title: 'Dress in Style',
    subtitle: 'Summer Wear',
    image: '/tops-collection-desktop.jpeg',
    imageMobile: '/top-collection-mobile.jpeg',
    alt: 'RaphArch summer collection banner',
  },
];

export default function Hero({
  autoPlayInterval = 2000,
}: {
  autoPlayInterval?: number;
}) {
  const [loadedSlides, setLoadedSlides] = useState<Slide[]>(HARDCODED_SLIDES);
  const [current, setCurrent] = useState(0);
  const slides = loadedSlides;
  const [isAnimating, setIsAnimating] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const autoPlayRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const touchStartRef = useRef<number | null>(null);

  useEffect(() => {
    // Temporarily using hardcoded hero slide data.
    setLoadedSlides(HARDCODED_SLIDES);
  }, []);

  const totalSlides = slides.length;

  const goTo = useCallback(
    (index: number) => {
      if (isAnimating) return;
      setIsAnimating(true);
      setCurrent((index + totalSlides) % totalSlides);
      setTimeout(() => setIsAnimating(false), 1600);
    },
    [isAnimating, current, totalSlides],
  );

  const next = useCallback(() => {
    goTo(current + 1);
  }, [current, goTo]);

  const prev = useCallback(() => {
    goTo(current - 1);
  }, [current, goTo]);

  useEffect(() => {
    if (isPaused || totalSlides <= 1) return;
    autoPlayRef.current = setInterval(next, autoPlayInterval);
    return () => {
      if (autoPlayRef.current) clearInterval(autoPlayRef.current);
    };
  }, [isPaused, next, autoPlayInterval, totalSlides]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight' || e.key === 'ArrowDown') next();
      if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') prev();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [next, prev]);

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartRef.current = e.touches[0].clientY;
  }, []);

  const handleTouchEnd = useCallback(
    (e: React.TouchEvent) => {
      if (touchStartRef.current === null) return;
      const diff = touchStartRef.current - e.changedTouches[0].clientY;
      if (Math.abs(diff) > 50) {
        if (diff > 0) next();
        else prev();
      }
      touchStartRef.current = null;
    },
    [next, prev],
  );

  if (totalSlides === 0) return null;

  return (
    <section
              className="relative w-full aspect-[4/5] sm:aspect-[4/3] lg:aspect-[16/7] overflow-hidden bg-black"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      role="region"
      aria-label="Hero carousel"
      aria-roledescription="carousel"
    >
      <AnimatePresence initial={false}>
        <motion.div
          key={current}
          variants={slideVariants}
          initial="enter"
          animate="center"
          exit="exit"
          className="absolute inset-0 will-change-[opacity]"
        >
          <HeroImage
            src={slides[current].image}
            srcMobile={slides[current].imageMobile}
            alt={slides[current].alt}
            priority={current === 0}
          />
        </motion.div>
      </AnimatePresence>

    

     

    </section>
  );
}
