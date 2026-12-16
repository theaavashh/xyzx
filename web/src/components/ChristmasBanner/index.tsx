import Image from 'next/image';

export default function ChristmasBanner() {
  return (
    <section className="w-full bg-white px-3 py-3 sm:px-6 lg:px-11" aria-label="Christmas banner">
      <div className="relative w-full overflow-hidden aspect-[16/6] sm:aspect-[16/5] lg:aspect-[16/4]">
        <Image
          src="/christmas-banner.jpeg"
          alt="Christmas collection banner"
          fill
          className="object-cover object-center"
          sizes="100vw"
          priority={false}
        />
      </div>
    </section>
  );
}
