"use client";

import { useCallback, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, EffectFade } from "swiper/modules";
import type { Swiper as SwiperType } from "swiper";
import "swiper/css";
import "swiper/css/effect-fade";

import type { HeroBanner } from "./types";
import { useHeroBanner } from "./hooks/useHeroBanner";
import { HeroSkeleton } from "./skeleton/HeroSkeleton";

const AUTOSLIDE_INTERVAL = 5000;

function HeroBannerSlide({ banner }: { banner: HeroBanner }) {
  const desktopSrc = banner.videoUrl || banner.largeImage;
  const mobileSrc = banner.smallImage || banner.largeImage;
  const hasMedia = !!desktopSrc;

  return (
    <div className="absolute inset-0 w-full h-full">
      {banner.videoUrl ? (
        <video
          src={banner.videoUrl}
          autoPlay
          muted
          loop
          playsInline
          className="absolute inset-0 w-full h-full object-cover"
        />
      ) : hasMedia ? (
        <picture>
          <source media="(min-width: 768px)" srcSet={desktopSrc} />
          <img
            src={mobileSrc}
            alt={banner.title || "Hero banner"}
            className="absolute inset-0 w-full h-full object-cover"
            decoding="async"
          />
        </picture>
      ) : (
        <div className="absolute inset-0 bg-white" />
      )}
    </div>
  );
}

export default function HeroSection() {
  const [current, setCurrent] = useState(0);
  const swiperRef = useRef<SwiperType | null>(null);
  const wheelLockRef = useRef(false);

  const { data: slidesData, isLoading } = useHeroBanner();
  const slides = slidesData || [];
  const slideCount = slides.length;

  const goTo = useCallback(
    (index: number) => {
      if (!swiperRef.current || slideCount === 0) return;
      if (swiperRef.current.params.loop) {
        swiperRef.current.slideToLoop(index);
      } else {
        swiperRef.current.slideTo(index);
      }
    },
    [slideCount],
  );

  const handleWheel = useCallback(
    (_e: React.WheelEvent<HTMLElement>) => {
      if (slideCount <= 1 || wheelLockRef.current || !swiperRef.current) return;
      wheelLockRef.current = true;
      swiperRef.current.slideNext();
      window.setTimeout(() => {
        wheelLockRef.current = false;
      }, 1400);
    },
    [slideCount],
  );

  if (isLoading || slideCount === 0) return <HeroSkeleton />;

  const activeSlide = slides[current] ?? slides[0];

  return (
    <section
      className="relative w-full h-[90vh] overflow-hidden bg-black"
      onMouseEnter={() => swiperRef.current?.autoplay?.stop()}
      onMouseLeave={() => swiperRef.current?.autoplay?.start()}
      onWheel={handleWheel}
    >
      <Swiper
        modules={[Autoplay, EffectFade]}
        className="absolute inset-0 h-full w-full"
        slidesPerView={1}
        effect="fade"
        fadeEffect={{ crossFade: true }}
        loop={slideCount > 1}
        speed={900}
        autoplay={
          slideCount > 1
            ? {
                delay: AUTOSLIDE_INTERVAL,
                disableOnInteraction: false,
              }
            : false
        }
        onSwiper={(swiper) => {
          swiperRef.current = swiper;
        }}
        onSlideChange={(swiper) => {
          setCurrent(swiper.realIndex);
        }}
      >
        {slides.map((banner) => (
          <SwiperSlide key={banner.id} className="!h-full">
            <HeroBannerSlide banner={banner} />
          </SwiperSlide>
        ))}
      </Swiper>

      {slideCount > 1 && (
        <div className="absolute bottom-6 right-6 z-30 flex items-center gap-1.5">
          {slides.map((banner, index) => (
            <button
              key={banner.id}
              type="button"
              onClick={() => goTo(index)}
              className={`w-2 h-2 lg:w-3 lg:h-3 rounded-full transition-all duration-300 ${
                index === current ? "bg-gray-900" : "bg-gray-400 hover:bg-gray-600"
              }`}
              aria-label={`Go to slide ${index + 1}`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
