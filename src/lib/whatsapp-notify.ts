import "server-only";

/**
 * رسالة واتساب تجي لرقم المحل مع كل طلب جديد. مؤقتاً عن طريق CallMeBot.
 * (المفروض نحولها لحساب واتساب بزنس الرسمي متاع خالي.)
 *
 * باش نفعّلها:
 * 1. من رقم المحل نبعث "I allow callmebot to send me messages" للرقم المكتوب هني:
 *    https://www.callmebot.com/blog/free-api-whatsapp-messages/
 * 2. يوصلني مفتاح، نحطه هو والرقم في .env (CALLMEBOT_PHONE و CALLMEBOT_APIKEY).
 * لو ما حطيتهمش، الإشعار ما يتبعثش والطلب يكمل عادي.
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

