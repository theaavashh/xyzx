'use client';

import { memo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import type { Category } from './types';

interface CategoryCardProps {
  category: Category;
  priority?: boolean;
}

function CategoryCardComponent({ category, priority }: CategoryCardProps) {
  return (
    <Link
      href={category.link}
      className="group block w-full cursor-pointer"
      aria-label={category.alt || category.title}
    >
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-neutral-100 md:h-[500px] md:aspect-auto">
        <div className="absolute -inset-2 overflow-hidden">
          <Image
            src={category.image}
            alt={category.alt || category.title}
            fill
            className="object-cover transition-all duration-700 ease-out scale-100 group-hover:scale-110"
            priority={priority}
            sizes="(max-width: 768px) 100vw, 50vw"
            quality={85}
          />
        </div>
      </div>

      <div className="pt-3 text-left">
        <h3 className="bound-regular text-base leading-tight text-zinc-900 md:text-lg lg:text-xl">
          {category.title}
        </h3>
        {category.subtitle && (
          <p className="mt-1 text-sm tracking-wide text-zinc-600">
            {category.subtitle}
          </p>
        )}
      </div>
    </Link>
  );
}

export const CategoryCard = memo(CategoryCardComponent);
