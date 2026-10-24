"use client";

import { fill, texts } from "@/texts";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { LogoHero } from "../Logo";

import type { BannerDTO } from "@/lib/types";

const INTERVAL = 5000;

/**
 * الشرائح اللي فوق في الصفحة الرئيسية. تتحرك يمين ويسار بروحها أو باليد.
 * الأولى دايماً الشعار، والباقي إعلانات نضيفها من «الإعلانات» في لوحة التحكم.
 */
export function HeroCarousel({ banners }: { banners: BannerDTO[] }) {
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const total = banners.length + 1;

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.index));
      },
      { root: el, threshold: 0.6 },
    );
    el.querySelectorAll("[data-index]").forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [total]);

  const go = (i: number) => {
    const el = track.current;
    if (!el) return;
    // الصفحة عربية (RTL)، فالتمرير لليسار يكون بالسالب.
    // ما نستعملش scrollIntoView لأنه يحرك الصفحة كلها لفوق.
    const dir = getComputedStyle(el).direction === "rtl" ? -1 : 1;
    el.scrollTo({ left: dir * i * el.clientWidth, behavior: "smooth" });
  };

  useEffect(() => {
    if (total < 2 || paused) return;
    const t = setTimeout(() => go((active + 1) % total), INTERVAL);
    return () => clearTimeout(t);
  }, [active, paused, total]);

  return (
    <section
      className="relative overflow-hidden rounded-3xl"
      onPointerEnter={() => setPaused(true)}
      onPointerLeave={() => setPaused(false)}
      onTouchStart={() => setPaused(true)}
      aria-roledescription="carousel"
    >
      <div ref={track} className="no-scrollbar flex aspect-[16/9] snap-x snap-mandatory overflow-x-auto sm:aspect-[21/8]">
        <div data-index={0} className="w-full shrink-0 snap-start">
          <LogoHero />
        </div>
        {banners.map((b, i) => {
          const body = (
            <div className="relative h-full w-full" style={{ backgroundColor: b.bgColor }}>
              {b.image && <img src={b.image} alt={b.title} className="absolute inset-0 h-full w-full object-cover" />}
              {(b.title || b.subtitle) && (
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/55 to-transparent p-5 text-white sm:p-8">
                  {b.title && <p className="text-xl font-black sm:text-3xl">{b.title}</p>}
                  {b.subtitle && <p className="mt-1 text-sm font-medium opacity-90 sm:text-base">{b.subtitle}</p>}
                </div>
              )}
            </div>
          );
          return (
            <div key={b.id} data-index={i + 1} className="w-full shrink-0 snap-start">
              {b.link ? (
                <Link href={b.link} className="block h-full">
                  {body}
                </Link>
              ) : (
                body
              )}
            </div>
          );
        })}
      </div>
      {total > 1 && (
        <div className="absolute inset-x-0 bottom-3 flex justify-center gap-1.5">
          {Array.from({ length: total }, (_, i) => (
            <button
              key={i}
              onClick={() => go(i)}
              aria-label={fill(texts.carousel.slide, { n: i + 1 })}
              // النقطة صغيرة في الشكل، والـ after يكبّر مساحة اللمس لفوق ولتحت
              className={`relative h-1.5 rounded-full transition-[width,background-color] duration-200 ease-out after:absolute after:-inset-x-1 after:-inset-y-5 after:content-[''] ${i === active ? "w-6 bg-white" : "w-1.5 bg-white/60"} shadow`}
            />
          ))}
        </div>
      )}
    </section>
  );
}
