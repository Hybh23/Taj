import "server-only";

/**
 * إشعار واتساب لصاحب المحل بكل طلب جديد عن طريق CallMeBot (مجاني، ما يحتاجش حساب واتساب بزنس).
 * التفعيل: من رقم المحل ابعث "I allow callmebot to send me messages" للرقم المكتوب في الرابط هذا
 * https://www.callmebot.com/blog/free-api-whatsapp-messages/
 * وحط الرقم والمفتاح اللي يوصلك في CALLMEBOT_PHONE و CALLMEBOT_APIKEY.
 * لو ما تحطوش، الإشعار يتجاهل بهدوء والطلب يكمل عادي.
 */
export async function notifyOwnerWhatsApp(text: string): Promise<void> {
  const phone = process.env.CALLMEBOT_PHONE;
  const apikey = process.env.CALLMEBOT_APIKEY;
  if (!phone || !apikey) return;
  const url = new URL("https://api.callmebot.com/whatsapp.php");
  url.search = new URLSearchParams({ phone, text, apikey }).toString();
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) console.error("CallMeBot", res.status, await res.text());
  } catch (e) {
    console.error("CallMeBot failed", e);
  }
}

