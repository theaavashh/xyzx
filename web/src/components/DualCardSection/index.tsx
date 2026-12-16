"use client";

import { memo } from 'react';
import { useDualCardSections } from './hooks';
import { DualCardGrid } from './components';
import { DualCardSkeleton } from './skeleton/DualCardSkeleton';

export default memo(function DualCardSection() {
  const { data, isLoading } = useDualCardSections();
  const section = data?.[0];

  if (isLoading) return <DualCardSkeleton />;
  if (!section || !section.isActive || !section.cards?.length) return null;

  return (
    <section className="py-8 bg-[#F7F6F3]">
      <div className="mx-auto w-full max-w-[1400px] px-3 sm:px-4">
        <DualCardGrid cards={section.cards} />
      </div>
    </section>
  );
});

