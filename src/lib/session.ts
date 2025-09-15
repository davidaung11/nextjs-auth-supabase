
import { cookies } from "next/headers";
import { verifyUserJWT } from "@/lib/jwt";

export const COOKIE_NAME = "token";

export async function readToken(): Promise<string | null> {
  const store = await cookies();
  return store.get(COOKIE_NAME)?.value ?? null;
}

export async function setToken(token: string, maxAgeDays = 7) {
  const store = await cookies();
  store.set({
    name: COOKIE_NAME,
    value: token,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: maxAgeDays * 24 * 60 * 60, // seconds
  });
}

export async function clearToken() {
  const store = await cookies();
  store.delete(COOKIE_NAME);
}

export async function currentUser() {
  const token = await readToken();
  if (!token) return null;
  try {
    const payload = await verifyUserJWT(token);
    return { id: payload.sub as string, email: payload.email as string };
  } catch {
    return null;
  }
}
