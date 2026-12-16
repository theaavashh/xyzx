'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:9999';

interface CategoryCard {
  id: string;
  title: string;
  buttonText: string;
  image: string;
  link: string;
}

export default function CategoryCards() {
  const [cards, setCards] = useState<CategoryCard[]>([]);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/api/v1/public/category-cards/active`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const data = Array.isArray(json?.data) ? json.data : [];
        if (active) setCards(data);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (cards.length === 0) return null;

  return (
    <section className="w-full bg-white px-3 py-3 sm:px-6 lg:px-11">
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {cards.map((category) => (
          <Link
            key={category.id}
            href={category.link || '#'}
            className="group relative block aspect-[0.74] overflow-hidden"
          >
            <Image
              src={category.image}
              alt={category.title}
              fill
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
              sizes="(max-width: 640px) 100vw, 33vw"
            />

            <div className="absolute inset-0 bg-gradient-to-t from-black/30 via-transparent to-transparent" />

            <div className="absolute bottom-4 left-4 right-4 sm:bottom-5 sm:left-4 lg:bottom-4 lg:left-4">
              <h2 className="bound-regular text-[25px] leading-none text-white sm:text-[19px] lg:text-[25px]">
                {category.title}
              </h2>

              <span className="mt-3 inline-block bg-white px-3 py-1.5 font-sans text-[10px] font-bold tracking-[-0.1px] text-[#222] transition-colors duration-200 group-hover:bg-[#928d79] group-hover:text-white sm:mt-2 sm:px-2.5 sm:py-1.5 sm:text-[9px] lg:mt-3 lg:px-3 lg:text-[10px]">
                {category.buttonText}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
