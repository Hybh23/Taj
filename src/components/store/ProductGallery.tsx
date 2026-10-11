"use client";

// صور المنتج في صفحته: صورة كبيرة وتحتها الصور الصغيرة.

import { useState } from "react";
import { ProductImage } from "./ProductCard";

export function ProductGallery({ images, alt }: { images: string[]; alt: string }) {
  const [i, setI] = useState(0);
  return (
    <div className="space-y-3">
      <div className="aspect-square overflow-hidden rounded-3xl border border-line">
        <ProductImage src={images[i] ?? null} alt={alt} />
      </div>
      {images.length > 1 && (
        <div className="no-scrollbar flex gap-2 overflow-x-auto">
          {images.map((src, idx) => (
            <button
              key={src}
              onClick={() => setI(idx)}
              className={`size-16 shrink-0 overflow-hidden rounded-xl border-2 ${idx === i ? "border-brand" : "border-transparent"}`}
            >
              <img src={src} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
