"use client";

// شريط «نزّل التطبيق» فوق في المتجر.
// أندرويد (Chrome): الزر يفتح نافذة التثبيت متاع المتصفح.
// آيفون: ما فيش نافذة تثبيت، فالزر يفتح خطوات «إضافة إلى الشاشة الرئيسية».
// ما يطلعش لو التطبيق مفتوح من الأيقونة، ولا لو الزبون سكّره (نرجعوه بعد شهر).

import { texts } from "@/texts";
import { useEffect, useState } from "react";
import { AddSquareIcon, CloseIcon, ShareIcon } from "../Icons";
import { BrandMark } from "../BrandMark";

type InstallPrompt = Event & { prompt: () => Promise<void> };
const T = texts.install;
const HIDE_KEY = "taj.install-hidden-until";
const MONTH = 30 * 24 * 3600 * 1000;

function hiddenByUser() {
  try {
    return Number(localStorage.getItem(HIDE_KEY) ?? 0) > Date.now();
  } catch {
    return false;
  }
}

function standalone() {
  return window.matchMedia("(display-mode: standalone)").matches || (navigator as { standalone?: boolean }).standalone === true;
}

// iPadOS يقول على روحه Mac، فنفرقوه باللمس
function isIOS() {
  return /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

export function InstallBar() {
  const [mode, setMode] = useState<"none" | "prompt" | "ios">("none");
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);
  const [sheet, setSheet] = useState(false);

  useEffect(() => {
    if (standalone() || hiddenByUser()) return;
    // نستنوا لين الصفحة تتحمل باش ما نبدلوش الشكل وهو يرسم
    const t = isIOS() ? setTimeout(() => setMode("ios"), 0) : undefined;
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallPrompt);
      setMode("prompt");
    };
    const onInstalled = () => setMode("none");
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      clearTimeout(t);
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (mode === "none") return null;

  const close = () => {
    try {
      localStorage.setItem(HIDE_KEY, String(Date.now() + MONTH));
    } catch {}
    setMode("none");
  };

  const install = async () => {
    if (mode === "ios") return setSheet(true);
    await prompt?.prompt();
    setMode("none");
  };

  return (
    <>
      <div className="border-b border-line bg-brand-soft">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-2">
          <button type="button" onClick={close} aria-label={T.close} className="-ms-2 grid size-9 shrink-0 place-items-center rounded-full text-muted">
            <CloseIcon className="size-4" />
          </button>
          <BrandMark className="size-9 shrink-0" />
          <div className="min-w-0 flex-1 leading-tight">
            <p className="text-sm font-black">{T.title}</p>
            <p className="truncate text-xs text-muted">{T.subtitle}</p>
          </div>
          <button type="button" onClick={install} className="btn-primary shrink-0 px-5 py-2 text-sm">
            {T.button}
          </button>
        </div>
      </div>

      {sheet && (
        <div className="fixed inset-0 z-50 flex items-end bg-black/40" onClick={() => setSheet(false)} role="dialog" aria-modal="true" aria-label={T.iosTitle}>
          <div className="w-full rounded-t-3xl bg-bg p-5 pb-8" onClick={(e) => e.stopPropagation()}>
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-line" />
            <h2 className="mb-4 text-lg font-black">{T.iosTitle}</h2>
            <ol className="space-y-3 text-sm">
              <Step n={1} icon={<ShareIcon className="size-5 text-[#007aff]" />}>{T.iosStep1}</Step>
              <Step n={2} icon={<AddSquareIcon className="size-5" />}>{T.iosStep2}</Step>
              <Step n={3}>{T.iosStep3}</Step>
            </ol>
            <button type="button" onClick={() => setSheet(false)} className="btn-ghost mt-5 w-full">{T.ok}</button>
          </div>
        </div>
      )}
    </>
  );
}

function Step({ n, icon, children }: { n: number; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="flex items-center gap-3 rounded-xl bg-surface p-3">
      <span className="grid size-7 shrink-0 place-items-center rounded-full bg-brand font-black text-white">{n}</span>
      <span className="flex-1 font-bold">{children}</span>
      {icon}
    </li>
  );
}
