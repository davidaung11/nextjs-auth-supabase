import { NextResponse } from "next/server";
import { COOKIE_NAME } from "@/lib/session";

export async function GET(req: Request) {
  const res = NextResponse.redirect(new URL("/", req.url)); // ⬅️ go to HOME
  res.cookies.set({
    name: COOKIE_NAME,
    value: "",
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 0, // delete cookie
  });
  return res;
}
