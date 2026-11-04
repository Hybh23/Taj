// الدخول للوحة التحكم باسم مستخدم بدل الإيميل.
// Supabase ما يعرفش يدخّل إلا بإيميل، فكل اسم مستخدم نحولوه لإيميل داخلي ما حد يشوفه:
//   khaled  ← khaled@users.tajaldahbia.ly
//   خالد    ← u-d8aed8a7d984d8af@users.tajaldahbia.ly  (العربي نكتبوه أرقام، لأن الإيميل ما يقبلش حروف عربية)
// الدومين هذا ما فيهوش بريد، فما يوصل لحتى حد شي. نفس الطريقة في supabase/functions/admin-users.

export const USERNAME_DOMAIN = "users.tajaldahbia.ly";

const LATIN = /^[a-z0-9][a-z0-9._-]{1,29}$/;
const ANY = /^[\p{L}\p{N}][\p{L}\p{N}._-]{1,29}$/u;

/** الشكل اللي نحفظوه: من غير فراغات، والإنجليزي حروف صغيرة */
export function normalizeUsername(raw: string) {
  return raw.trim().replace(/\s+/g, "_").toLowerCase();
}

export function isValidUsername(raw: string) {
  const u = normalizeUsername(raw);
  // العربي ياخذ مساحة أكبر في الإيميل، فنحدوه بـ 15 حرف
  return LATIN.test(u) || (ANY.test(u) && [...u].length <= 15);
}

const toHex = (s: string) => [...new TextEncoder().encode(s)].map((b) => b.toString(16).padStart(2, "0")).join("");
const fromHex = (h: string) => new TextDecoder().decode(Uint8Array.from(h.match(/../g) ?? [], (x) => parseInt(x, 16)));

/** اللي يكتبه في خانة الدخول: لو فيه @ فهو إيميل عادي (الحسابات القديمة)، ولا اسم مستخدم */
export function loginEmail(input: string) {
  const v = input.trim();
  if (v.includes("@")) return v.toLowerCase();
  const u = normalizeUsername(v);
  return `${LATIN.test(u) ? u : "u-" + toHex(u)}@${USERNAME_DOMAIN}`;
}

/** العكس: نوريوا اسم المستخدم في قائمة الحسابات بدل الإيميل الداخلي */
export function usernameOf(email: string): string | null {
  const [local, domain] = email.toLowerCase().split("@");
  if (domain !== USERNAME_DOMAIN || !local) return null;
  if (local.startsWith("u-") && /^[0-9a-f]+$/.test(local.slice(2))) {
    try {
      return fromHex(local.slice(2));
    } catch {
      return local;
    }
  }
  return local;
}
