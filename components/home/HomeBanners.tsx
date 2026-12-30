"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import type { Banner } from "@/lib/site-settings";
import WhatsAppIcon from "@/components/ui/WhatsAppIcon";

const INTERVAL_MS = 6000;

export default function HomeBanners({
  banners,
  whatsapp,
}: {
  banners: Banner[];
  whatsapp?: { href: string; label: string } | null;
}) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = banners.length;

  const go = useCallback(
    (i: number) => setIndex(((i % count) + count) % count),
    [count],
  );

  useEffect(() => {
    if (count < 2 || paused) return;
    const t = setInterval(() => setIndex((i) => (i + 1) % count), INTERVAL_MS);
    return () => clearInterval(t);
  }, [count, paused]);

  // if banners change (fewer than before), keep the index valid
  useEffect(() => {
    if (index >= count) setIndex(0);
  }, [count, index]);

  if (count === 0) return null;

  return (
    <section
      className="relative isolate overflow-hidden bg-[color:var(--green-900)]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      aria-roledescription="carousel"
      aria-label="Featured banners"
    >
      <div className="relative h-[420px] sm:h-[480px] lg:h-[560px]">
        {banners.map((b, i) => {
          const active = i === index;
          const hasButton = Boolean(b.buttonText && b.buttonLink);
          const hasText = b.heading || b.subheading || hasButton || whatsapp;
          return (
            <div
              key={b.id}
              aria-hidden={!active}
              className={`absolute inset-0 transition-opacity duration-700 ${
                active ? "opacity-100" : "pointer-events-none opacity-0"
              }`}
            >
              <picture>
                {b.mobileImageUrl && (
                  <source
                    media="(max-width: 767px)"
                    srcSet={b.mobileImageUrl}
                  />
                )}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={b.imageUrl}
                  alt={b.heading || ""}
                  className="absolute inset-0 h-full w-full object-cover"
                  loading={i === 0 ? "eager" : "lazy"}
                  fetchPriority={i === 0 ? "high" : undefined}
                />
              </picture>

              {hasText && (
                <>
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-black/10" />
                  <div className="relative mx-auto flex h-full max-w-6xl flex-col items-start justify-end px-6 pb-16 sm:justify-center sm:pb-0 lg:px-8">
                    {b.heading &&
                      (active ? (
                        <h1 className="font-display max-w-2xl text-3xl font-bold leading-tight text-white sm:text-5xl">
                          {b.heading}
                        </h1>
                      ) : (
                        <p className="font-display max-w-2xl text-3xl font-bold leading-tight text-white sm:text-5xl">
                          {b.heading}
                        </p>
                      ))}
                    {b.subheading && (
                      <p className="mt-3 max-w-xl text-base text-white/85 sm:text-lg">
                        {b.subheading}
                      </p>
                    )}
                    {(hasButton || whatsapp) && (
                      <div className="mt-6 flex flex-wrap items-center gap-3">
                        {hasButton && (
                          <Link
                            href={b.buttonLink}
                            tabIndex={active ? 0 : -1}
                            className="inline-flex rounded-full bg-green-600 px-6 py-3 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-green-500"
                          >
                            {b.buttonText}
                          </Link>
                        )}
                        {whatsapp && (
                          <a
                            href={whatsapp.href}
                            target="_blank"
                            rel="noopener noreferrer"
                            tabIndex={active ? 0 : -1}
                            className="inline-flex items-center gap-2.5 rounded-full bg-[#1ebe5d] px-6 py-3 text-sm font-semibold text-white shadow-lg shadow-black/25 ring-1 ring-white/25 transition-all hover:-translate-y-0.5 hover:bg-[#17a34f] hover:shadow-xl"
                          >
                            <WhatsAppIcon size={20} />
                            {whatsapp.label}
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          );
        })}
      </div>

      {count > 1 && (
        <>
          <button
            type="button"
            onClick={() => go(index - 1)}
            aria-label="Previous banner"
            className="absolute left-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/30 text-xl text-white transition-colors hover:bg-black/50 sm:flex"
          >
            ‹
          </button>
          <button
            type="button"
            onClick={() => go(index + 1)}
            aria-label="Next banner"
            className="absolute right-3 top-1/2 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/30 text-xl text-white transition-colors hover:bg-black/50 sm:flex"
          >
            ›
          </button>
          <div className="absolute inset-x-0 bottom-4 flex justify-center gap-2">
            {banners.map((b, i) => (
              <button
                key={b.id}
                type="button"
                onClick={() => go(i)}
                aria-label={`Go to banner ${i + 1}`}
                aria-current={i === index}
                className={`h-2.5 rounded-full transition-all ${
                  i === index
                    ? "w-7 bg-white"
                    : "w-2.5 bg-white/50 hover:bg-white/80"
                }`}
              />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
