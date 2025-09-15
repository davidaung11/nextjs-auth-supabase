import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { readToken, currentUser } from "@/lib/session";
import { rest } from "@/lib/supabase";
import { revalidatePath } from "next/cache";

type OwnedRow = { id: string; name: string; created_at?: string };
type SharedRow = {
  list_id: string;
  role: string;
  lists: { id: string; name: string } | null;
};

export default async function ListsPage() {
  const token = await readToken();
  if (!token) redirect("/login");

  const me = await currentUser();
  if (!me) redirect("/login");

  const { url, headers } = rest(token);

  // Fetch both in parallel
  const [ownedRes, sharedRes] = await Promise.all([
    fetch(
      `${url}/lists?select=id,name,created_at&owner_id=eq.${me.id}&order=created_at.desc`,
      { headers, cache: "no-store" }
    ),
    fetch(
      `${url}/list_members?select=list_id,role,lists:lists(id,name,owner_id,created_at)&user_id=eq.${me.id}&order=created_at.desc`,
      { headers, cache: "no-store" }
    ),
  ]);

  const ownedJson = await ownedRes.json().catch(() => null);
  const sharedJson = await sharedRes.json().catch(() => null);

  // Ensure arrays (fall back to empty if API returned an error object)
  const owned: OwnedRow[] = Array.isArray(ownedJson) ? ownedJson : [];
  const shared: { id: string; name: string; role: string }[] = Array.isArray(sharedJson)
    ? (sharedJson as SharedRow[]).map((r) => ({
        id: r.lists?.id ?? r.list_id,
        name: r.lists?.name ?? "Shared list",
        role: r.role,
      }))
    : [];

  return (
    <main className="max-w-2xl mx-auto p-6 space-y-8">
      <header className="flex items-center justify-between">
        <h1 className="text-2xl font-semibold">Your Lists</h1>
        <a href="/api/logout" className="text-sm underline">
          Log out
        </a>
      </header>

      <form
        action={async (formData: FormData) => {
          "use server";
          const name = (formData.get("name") as string)?.trim();
          if (!name) return;

          const t = await readToken();
          const me2 = await currentUser();
          if (!t || !me2) redirect("/login");

          const { url: postUrl, headers: postHeaders } = rest(t);
          const res = await fetch(`${postUrl}/lists`, {
            method: "POST",
            headers: postHeaders,
            body: JSON.stringify([{ name, owner_id: me2.id }]),
          });
          if (!res.ok) throw new Error(await res.text());

          // ✅ ensure the new list appears immediately
          revalidatePath("/lists");
        }}
        className="flex gap-2"
      >
        <input name="name" placeholder="New list name" className="flex-1 border p-2 rounded" />
        <button className="rounded bg-black text-white px-3">Create</button>
      </form>

      <section>
        <h2 className="font-medium mb-2">Owned</h2>
        <ul className="space-y-2">
          {owned.map((l) => (
            <li key={l.id}>
              <Link href={`/lists/${l.id}`} className="block border rounded p-3 hover:bg-gray-50">
                {l.name}
              </Link>
            </li>
          ))}
          {owned.length === 0 && <p className="text-sm text-gray-500">No lists yet.</p>}
        </ul>
      </section>

      <section>
        <h2 className="font-medium mb-2">Shared with you</h2>
        <ul className="space-y-2">
          {shared.map((l) => (
            <li key={l.id}>
              <Link href={`/lists/${l.id}`} className="block border rounded p-3 hover:bg-gray-50">
                {l.name} <span className="text-xs text-gray-500">({l.role})</span>
              </Link>
            </li>
          ))}
          {shared.length === 0 && (
            <p className="text-sm text-gray-500">Nothing shared with you yet.</p>
          )}
        </ul>
      </section>
    </main>
  );
}
