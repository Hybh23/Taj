"use client";

// زر «ثبّت التطبيق»: يطلع بس في المتصفحات اللي تسمح (Chrome في أندرويد مثلاً).
// في الآيفون ما يطلعش: هناك الزبون يضغط مشاركة ← «إضافة إلى الشاشة الرئيسية».

import { texts } from "@/texts";
import { useEffect, useState } from "react";

type InstallPrompt = Event & { prompt: () => Promise<void> };

export function InstallAppButton() {
  const [prompt, setPrompt] = useState<InstallPrompt | null>(null);

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setPrompt(e as InstallPrompt);
    };
    const onInstalled = () => setPrompt(null);
    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!prompt) return null;
  return (
    <button
      type="button"
      onClick={async () => {
        await prompt.prompt();
        setPrompt(null);
      }}
      className="btn-ghost mt-4"
    >
      {texts.footer.installApp}
    </button>
  );
}
