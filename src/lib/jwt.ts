// lib/jwt.ts
import { SignJWT, jwtVerify, type JWTPayload } from "jose"; 

const ISSUER = "secure-todo";
const AUDIENCE = "authenticated";

const secret = new TextEncoder().encode(
  process.env.SUPABASE_JWT_SECRET!
);

export type UserJWT = {
  sub: string; // user id (uuid)
  email: string;
  role?: "authenticated" | "service_role" | "anon";
};

export async function signUserJWT(
  payload: UserJWT,
  expiresIn: string | number = "2h"
): Promise<string> {
  // PostgREST/Supabase RLS commonly expects role='authenticated'
  const claims: JWTPayload = {
    ...payload,
    role: payload.role ?? "authenticated",
    aud: AUDIENCE,
  };

  return await new SignJWT(claims)
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(payload.sub)
    .setIssuer(ISSUER)
    .setAudience(AUDIENCE)
    .setIssuedAt()
    .setExpirationTime(expiresIn)
    .sign(secret);
}

export async function verifyUserJWT(token: string): Promise<UserJWT & JWTPayload> {
  const { payload } = await jwtVerify(token, secret, {
    issuer: ISSUER,
    audience: AUDIENCE,
  });
  // payload will include sub/email/role if you signed them
  return payload as UserJWT & JWTPayload;
}
