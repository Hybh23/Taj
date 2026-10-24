// service worker: شغلته الوحيدة يستقبل إشعارات الطلبات الجديدة ويوريها، حتى لو الموقع مسكّر.
// ما يخزنش صفحات ولا يتدخل في التحميل (ما فيهوش fetch)، فما يقدرش يخرب الموقع.
// يتسجل بس لما الأدمن يفعّل الإشعارات من الإعدادات. الرسالة تجي من supabase/functions/notify-new-order.

self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));

self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch {}
  event.waitUntil(
    self.registration.showNotification(data.title || "تاج الذهبية", {
      body: data.body || "",
      icon: "/icons/icon-192.png",
      // نفس الطلب ما يتكررش، وطلب جديد يرن حتى لو فيه إشعار قبله
      tag: data.tag,
      renotify: Boolean(data.tag),
      lang: "ar",
      dir: "rtl",
      data: { url: data.url || "/admin/" },
    }),
  );
});

// الضغط على الإشعار يفتح الطلب. لو اللوحة مفتوحة قبل نستعملوها بدل ما نفتحوا وحدة جديدة
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = new URL(event.notification.data?.url || "/admin/", self.location.origin).href;
  event.waitUntil(
    (async () => {
      const wins = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
      const admin = wins.find((w) => new URL(w.url).pathname.startsWith("/admin"));
      if (admin) {
        await admin.focus();
        return admin.navigate(url);
      }
      return self.clients.openWindow(url);
    })(),
  );
});
