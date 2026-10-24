"use client";

// كرت «إشعارات الطلبات الجديدة» في الإعدادات. كل موبايل يفعّلها بروحه (الاشتراك مربوط بالمتصفح)

import { useCallback, useEffect, useState } from "react";
import { fill, texts } from "@/texts";
import { currentSubscription, disablePush, enablePush, isIosBrowser, pushStatus, pushSupported, testPush } from "@/lib/push";

const T = texts.admin.settings.push;
type State = "loading" | "unsupported" | "ios" | "denied" | "off" | "on";

export function PushNotifications() {
  const [state, setState] = useState<State>("loading");
  const [devices, setDevices] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const refresh = useCallback(async () => {
    if (!pushSupported()) return setState(isIosBrowser() ? "ios" : "unsupported");
    if (Notification.permission === "denied") setState("denied");
    else setState((await currentSubscription()) && Notification.permission === "granted" ? "on" : "off");
    pushStatus().then((s) => setDevices(s.devices), () => {});
  }, []);

  useEffect(() => {
    // نقروا حالة المتصفح بعد أول رسم بس (مش متوفرة وقت البناء)
    // eslint-disable-next-line react-hooks/set-state-in-effect
    refresh().catch(() => setState("off"));
  }, [refresh]);

  const run = (fn: () => Promise<string>) => async () => {
    setBusy(true);
    setMsg(null);
    try {
      setMsg({ ok: true, text: await fn() });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : String(e) });
    }
    setBusy(false);
    await refresh().catch(() => {});
  };

  const enable = run(async () => (await enablePush(), T.enabled));
  const disable = run(async () => (await disablePush(), T.disabled));
  const test = run(async () => {
    const r = await testPush();
    if (r.sent + r.failed === 0) throw new Error(T.testNoDevices);
    return T.testSent;
  });

  return (
    <section className="card p-4">
      <h2 className="font-black">{T.title}</h2>
      <p className="mb-3 text-sm text-muted">{T.help}</p>

      {state === "unsupported" && <p className="text-sm">{T.unsupported}</p>}
      {state === "ios" && <p className="text-sm">{T.iosHint}</p>}
      {state === "denied" && <p className="text-sm text-danger">{T.denied}</p>}
      {state === "off" && (
        <button onClick={enable} disabled={busy} className="btn-primary">{T.enable}</button>
      )}
      {state === "on" && (
        <div className="space-y-3">
          <p className="text-sm font-bold text-brand">{T.on}</p>
          <div className="flex flex-wrap gap-2">
            <button onClick={test} disabled={busy} className="btn-primary">{T.test}</button>
            <button onClick={disable} disabled={busy} className="btn-ghost">{T.disable}</button>
          </div>
        </div>
      )}

      {devices !== null && state !== "loading" && (
        <p className="mt-3 text-xs text-muted">{fill(T.devices, { count: devices })}</p>
      )}
      {msg && (
        <p role="status" className={`mt-3 text-sm ${msg.ok ? "text-ink" : "text-danger"}`}>{msg.text}</p>
      )}
    </section>
  );
}
