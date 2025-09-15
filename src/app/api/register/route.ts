import { NextResponse } from "next/server";
import { supabaseAdmin } from "@/lib/supabase";
import { hashPassword } from "@/lib/bcrypt";
import { signUserJWT } from "@/lib/jwt";
import { setToken } from "@/lib/session";
import { randomUUID } from "crypto";

export const runtime = "nodejs";

type Body = { email?: string; password?: string; displayName?: string };

async function readBody(req: Request): Promise<Body> {
  const ct = req.headers.get("content-type") || "";
  try {
    if (ct.includes("application/json")) {
      return await req.json();
    }
    if (ct.includes("form")) {
      const fd = await req.formData();
      return {
        email: String(fd.get("email") ?? ""),
        password: String(fd.get("password") ?? ""),
        displayName: fd.get("displayName") ? String(fd.get("displayName")) : undefined,
      };
    }
  } catch {
    // fallthrough to empty object
  }
  return {};
}

export async function POST(req: Request) {
  const { email, password, displayName } = await readBody(req);

  const normalizedEmail =
    typeof email === "string" ? email.toLowerCase().trim() : "";

  if (!normalizedEmail || typeof password !== "string") {
    return NextResponse.json(
      { error: "Email and password are required" },
      { status: 400 }
    );
  }

  const admin = supabaseAdmin();

  // prevent duplicate email
  const { data: existing, error: findErr } = await admin
    .from("profiles")
    .select("id")
    .eq("email", normalizedEmail)
    .maybeSingle();

  if (findErr) return NextResponse.json({ error: findErr.message }, { status: 500 });
  if (existing) return NextResponse.json({ error: "Email already registered" }, { status: 409 });

  const id = randomUUID();
  const password_hash = await hashPassword(password);

  const { data, error } = await admin
    .from("profiles")
    .insert([{
      id,
      email: normalizedEmail,
      display_name: typeof displayName === "string" ? displayName.trim() : null,
      password_hash,
    }])
    .select("id,email,display_name")
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const token = await signUserJWT({ sub: data.id, email: data.email });
  await setToken(token);

  // Return JSON so your client can router.push("/lists")
  return NextResponse.json({ ok: true });
}
