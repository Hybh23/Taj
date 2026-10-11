import { SignJWT, jwtVerify } from "jose";

// تسجيل دخول الأدمن: ننشئ «تذكرة» موقعة نحطها في الكوكيز، ونتأكد منها مع كل طلب.
// الملف هذا يستعمله proxy.ts كمان، فما نستوردش فيه Prisma ولا أي حاجة ثقيلة.
export const SESSION_COOKIE = "taj_admin";
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7;

export type AdminSession = { sub: string; role: "OWNER" | "STAFF"; name: string };

function key() {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) throw new Error("SESSION_SECRET لازم يكون 32 حرف على الأقل");
  return new TextEncoder().encode(secret);
}

export async function signSession(s: AdminSession): Promise<string> {
  return new SignJWT({ role: s.role, name: s.name })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(s.sub)
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(key());
}

export async function verifySession(token: string | undefined): Promise<AdminSession | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    if (!payload.sub) return null;
    return { sub: payload.sub, role: payload.role as AdminSession["role"], name: String(payload.name ?? "") };
  } catch {
    return null;
  }
}

export const sessionCookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: MAX_AGE_SECONDS,
};
