"use client";

// صور المنتج في صفحته: الزبون يقلّبهم بصبعه (زي الإنستغرام)، وتحتهم نقاط وصور صغيرة.
// الضغط على الصورة يفتحها على الشاشة كاملة، ويقدر يقلّب هناك كمان.
// الصورة الأولى هي «الرئيسية» اللي يختارها خالي من لوحة التحكم.

import { useCallback, useEffect, useRef, useState } from "react";
import { fill, texts } from "@/texts";
import { ProductImage } from "./ProductCard";
import { ChevronLeft, CloseIcon } from "../Icons";

const T = texts.productPage;

/** شريط صور يتسحب يمين ويسار، ويقول أي صورة باينة توا */
function useSwipeTrack(count: number, onChange: (i: number) => void) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || count < 2) return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) onChange(Number((e.target as HTMLElement).dataset.index));
      },
      { root: el, threshold: 0.6 },
    );
    el.querySelectorAll("[data-index]").forEach((s) => io.observe(s));
    return () => io.disconnect();
  }, [count, onChange]);

  const go = useCallback((i: number, smooth = true) => {
    const el = ref.current;
    if (!el) return;
    // الصفحة عربية (RTL)، فالتمرير لليسار بالسالب
    const dir = getComputedStyle(el).direction === "rtl" ? -1 : 1;
    el.scrollTo({ left: dir * i * el.clientWidth, behavior: smooth ? "smooth" : "instant" });
  }, []);

  return { ref, go };
}

function Arrows({ i, total, go, dark }: { i: number; total: number; go: (i: number) => void; dark?: boolean }) {
  const cls = `absolute top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full shadow transition disabled:opacity-0 ${dark ? "bg-white/15 text-white" : "bg-white/90 text-ink"}`;
  return (
    // الأسهم للكمبيوتر بس، الموبايل يسحب بصبعه
    <div className="pointer-events-none absolute inset-0 hidden sm:block [&>button]:pointer-events-auto">
      <button onClick={() => go(i - 1)} disabled={i === 0} aria-label={T.prevPhoto} className={`${cls} right-3`}>
        <ChevronLeft className="size-5 rotate-180" />
      </button>
      <button onClick={() => go(i + 1)} disabled={i === total - 1} aria-label={T.nextPhoto} className={`${cls} left-3`}>
        <ChevronLeft className="size-5" />
      </button>
    </div>
  );
}

function Dots({ i, total, dark }: { i: number; total: number; dark?: boolean }) {
  return (
    <div className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center gap-1.5" aria-hidden>
      {Array.from({ length: total }, (_, k) => (
        <span
          key={k}
          className={`h-1.5 rounded-full transition-[width,background-color] duration-200 ${k === i ? `w-5 ${dark ? "bg-white" : "bg-ink"}` : `w-1.5 ${dark ? "bg-white/40" : "bg-ink/25"}`}`}
        />
      ))}
    </div>
  );
}

export function ProductGallery({ images, alt }: { images: string[]; alt: string }) {
  const [i, setI] = useState(0);
  const [full, setFull] = useState(false);
  const total = images.length;
  const { ref, go } = useSwipeTrack(total, setI);

  if (total === 0)
    return (
      <div className="aspect-square overflow-hidden rounded-3xl border border-line">
        <ProductImage src={null} alt={alt} />
      </div>
    );

  return (
    <div className="space-y-3">
      <div className="relative">
        <div
          ref={ref}
          className="no-scrollbar flex aspect-square snap-x snap-mandatory overflow-x-auto overscroll-x-contain rounded-3xl border border-line"
        >
          {images.map((src, idx) => (
            <button
              key={src}
              data-index={idx}
              onClick={() => setFull(true)}
              aria-label={T.openPhoto}
              className="h-full w-full shrink-0 snap-center cursor-zoom-in"
            >
              <ProductImage src={src} alt={idx === 0 ? alt : ""} />
            </button>
          ))}
        </div>
        {total > 1 && (
          <>
            <span dir="ltr" className="absolute top-3 left-3 rounded-full bg-black/55 px-2.5 py-1 text-xs font-bold text-white tabular-nums" aria-live="polite">
              {i + 1} / {total}
            </span>
            <Dots i={i} total={total} />
            <Arrows i={i} total={total} go={go} />
          </>
        )}
      </div>

      {total > 1 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {images.map((src, idx) => (
            <button
              key={src}
              onClick={() => go(idx)}
              aria-label={fill(T.photo, { n: idx + 1, total })}
              aria-current={idx === i}
              className={`size-16 shrink-0 overflow-hidden rounded-xl border-2 transition ${idx === i ? "border-brand" : "border-transparent opacity-70"}`}
            >
              <img src={src} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {full && (
        <FullScreen
          images={images}
          start={i}
          onClose={(last) => {
            setFull(false);
            // نرجعوا للصورة اللي وقف عليها الزبون في الشاشة الكاملة
            go(last, false);
          }}
        />
      )}
    </div>
  );
}

function FullScreen({ images, start, onClose }: { images: string[]; start: number; onClose: (i: number) => void }) {
  const [i, setI] = useState(start);
  // Escape يحتاج آخر صورة من غير ما نعاودوا نركبوا المستمع كل مرة
  const last = useRef(start);
  const onChange = useCallback((n: number) => {
    last.current = n;
    setI(n);
  }, []);
  const { ref, go } = useSwipeTrack(images.length, onChange);

  useEffect(() => {
    go(start, false);
    // الصفحة اللي تحت ما تتحركش وهي مفتوحة
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose(last.current);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
    // نخدموا مرة وحدة لما تتفتح
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="fixed inset-0 z-[100] bg-black" role="dialog" aria-modal>
      <div ref={ref} className="no-scrollbar flex h-full snap-x snap-mandatory overflow-x-auto overscroll-contain">
        {images.map((src, idx) => (
          <div key={src} data-index={idx} className="grid h-full w-full shrink-0 snap-center place-items-center p-2">
            <img src={src} alt="" className="max-h-full max-w-full object-contain" />
          </div>
        ))}
      </div>
      <button
        onClick={() => onClose(i)}
        aria-label={T.closePhoto}
        className="absolute top-[max(1rem,env(safe-area-inset-top))] right-4 grid size-11 place-items-center rounded-full bg-white/15 text-white"
        autoFocus
      >
        <CloseIcon className="size-6" />
      </button>
      {images.length > 1 && (
        <>
          <span dir="ltr" className="absolute top-[max(1.6rem,calc(env(safe-area-inset-top)+0.6rem))] left-4 text-sm font-bold text-white tabular-nums">
            {i + 1} / {images.length}
          </span>
          <Dots i={i} total={images.length} dark />
          <Arrows i={i} total={images.length} go={go} dark />
        </>
      )}
    </div>
  );
}
