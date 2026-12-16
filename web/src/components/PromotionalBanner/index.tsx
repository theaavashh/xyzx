'use client';

import Image from 'next/image';

export default function PromotionalBanner() {
  return (
    <section className="relative w-full overflow-hidden">
      <div className="relative hidden w-full aspect-[1774/887] md:block">
        <Image
          src="/lower-banner-desktop.jpeg"
          alt="Promotional banner"
          fill
          className="object-cover"
          sizes="100vw"
          priority
          unoptimized
        />
      </div>
      <div className="relative block w-full aspect-[2/3] md:hidden">
        <Image
          src="/lower-banner-mobile.jpeg"
          alt="Promotional banner"
          fill
          className="object-cover"
          sizes="100vw"
          priority
          unoptimized
        />
      </div>
    </section>
  );
}
