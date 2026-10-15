// الشريط اللي فوق في المتجر: الشعار، البحث، المفضلة (في الكمبيوتر)، والسلة.

import { texts } from "@/texts";
import Link from "next/link";
import { Logo } from "../Logo";
import { HeartIcon, SearchIcon } from "../Icons";
import { CartButton } from "./CartButton";

export function StoreHeader() {
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-bg/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
        <Link href="/" aria-label={texts.header.home}>
          <Logo compact />
        </Link>
        <form action="/search/" className="relative mx-auto hidden max-w-md flex-1 sm:block">
          <SearchIcon className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-muted" />
          <input name="q" type="search" placeholder={texts.header.searchPlaceholder} className="input rounded-full bg-surface pr-9" />
        </form>
        <div className="ms-auto flex items-center gap-1 sm:ms-0">
          <Link href="/search/" className="grid size-11 place-items-center rounded-full hover:bg-surface sm:hidden" aria-label={texts.header.search}>
            <SearchIcon className="size-6" />
          </Link>
          <Link href="/favorites/" className="hidden size-11 place-items-center rounded-full hover:bg-surface sm:grid" aria-label={texts.header.favorites}>
            <HeartIcon className="size-6" />
          </Link>
          <CartButton />
        </div>
      </div>
    </header>
  );
}
