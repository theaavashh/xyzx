'use client';

import { memo, useEffect, useState } from 'react';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:9999';

function ShortDescription() {
  const [description, setDescription] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch(`${API_BASE}/api/v1/short-description`)
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        const value = json?.data?.description?.trim();
        if (active && value) {
          setDescription(value);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  if (!description) return null;

  return (
    <section className="py-12 md:py-16 px-6 bg-gray-100">
      <div className="max-w-3xl mx-auto text-center">
        <p className="mt-4 text-md md:text-base leading-relaxed text-zinc-600 font-light text-justify">
          {description}
        </p>
      </div>
    </section>
  );
}

export default memo(ShortDescription);
