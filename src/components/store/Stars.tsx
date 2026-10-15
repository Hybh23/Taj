// نجوم التقييم: للعرض، ولاختيار التقييم في صفحة الطلب.

import { fill, texts } from "@/texts";
import { StarIcon } from "../Icons";

export function Stars({ value, className = "size-4" }: { value: number; className?: string }) {
  return (
    <span className="inline-flex text-[#E8A33D]" role="img" aria-label={fill(texts.orderPage.stars, { n: value })}>
      {[1, 2, 3, 4, 5].map((n) => (
        <StarIcon key={n} filled={n <= Math.round(value)} className={className} />
      ))}
    </span>
  );
}

export function StarPicker({ value, onChange }: { value: number; onChange: (n: number) => void }) {
  return (
    <div className="flex text-[#E8A33D]" role="radiogroup">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={value === n}
          aria-label={fill(texts.orderPage.stars, { n })}
          onClick={() => onChange(n)}
          className="grid size-11 place-items-center transition active:scale-90"
        >
          <StarIcon filled={n <= value} className="size-7" />
        </button>
      ))}
    </div>
  );
}
