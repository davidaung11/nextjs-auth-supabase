
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { readToken, currentUser } from "@/lib/session";
import { rest, supabaseAdmin } from "@/lib/supabase";

type Todo = { id: string; title: string; done: boolean; created_at: string };

type ProfileBrief = {
  id: string;
  email?: string | null;
  display_name?: string | null;
};

type MemberRow = {
  user_id: string;
  role: "owner" | "editor" | "viewer";
  profiles?: ProfileBrief | null; // from JOIN; may be null due to RLS
};

export default async function ListDetailPage(props: { params: Promise<{ id: string }> }) {
  // Next 15 dynamic params must be awaited
  const { id } = await props.params;

  const token = await readToken();
  if (!token) redirect("/login");

  const me = await currentUser();
  if (!me) redirect("/login");

  const { url: baseUrl, headers: baseHeaders } = rest(token);

  // Load list meta, todos, and members (RLS applies automatically)
  const [listRes, todosRes, membersRes] = await Promise.all([
    fetch(`${baseUrl}/lists?select=id,name,owner_id&id=eq.${id}&limit=1`, {
      headers: baseHeaders,
      cache: "no-store",
    }),
    fetch(
      `${baseUrl}/todos?select=id,title,done,created_at&list_id=eq.${id}&order=created_at.desc`,
      { headers: baseHeaders, cache: "no-store" }
    ),
    fetch(
      `${baseUrl}/list_members?select=user_id,role,profiles:profiles(id,email,display_name)&list_id=eq.${id}&order=created_at.asc`,
      { headers: baseHeaders, cache: "no-store" }
    ),
  ]);

  const listRows = (await listRes.json().catch(() => [])) as Array<{
    id: string;
    name: string;
    owner_id: string;
  }>;
  if (!Array.isArray(listRows) || listRows.length === 0) notFound();
  const list = listRows[0];

  const todos = (await todosRes.json().catch(() => [])) as Todo[];
  const members = (await membersRes.json().catch(() => [])) as MemberRow[];

  const meRow = members.find((m) => m.user_id === me.id);
  const isOwner = list.owner_id === me.id;
  const canWrite = isOwner || meRow?.role === "editor";

  // If owner, enrich member emails with admin client (bypasses RLS).
  // Non-owners keep the RLS-safe fields from the JOIN.
  let membersResolved = members as (MemberRow & { profiles?: ProfileBrief | null })[];
  if (isOwner && members.length) {
    const admin = supabaseAdmin();
    const ids = members.map((m) => m.user_id);
    const { data: profs } = await admin
      .from("profiles")
      .select("id,email,display_name")
      .in("id", ids);

    const map = new Map<string, ProfileBrief>((profs ?? []).map((p) => [p.id, p]));
    membersResolved = members.map((m) => ({
      ...m,
      profiles: map.get(m.user_id) ?? m.profiles ?? null,
    }));
  }

  // ===== Server actions =====
  async function addTodo(formData: FormData) {
    "use server";
    if (!canWrite) return;
    const title = String(formData.get("title") ?? "").trim();
    if (!title) return;

    const t = await readToken();
    if (!t) redirect("/login");
    const { url, headers } = rest(t);

    const res = await fetch(`${url}/todos`, {
      method: "POST",
      headers,
      body: JSON.stringify([{ list_id: id, title }]),
    });
    if (!res.ok) return;

    revalidatePath(`/lists/${id}`);
  }

  async function toggleTodo(formData: FormData) {
    "use server";
    if (!canWrite) return;
    const todoId = String(formData.get("id") ?? "");
    const done = formData.get("done") === "true";

    const t = await readToken();
    if (!t) redirect("/login");
    const { url, headers } = rest(t);

    const res = await fetch(`${url}/todos?id=eq.${todoId}`, {
      method: "PATCH",
      headers,
      body: JSON.stringify({ done }),
    });
    if (!res.ok) return;

    revalidatePath(`/lists/${id}`);
  }

  async function deleteTodo(formData: FormData) {
    "use server";
    if (!canWrite) return;
    const todoId = String(formData.get("id") ?? "");

    const t = await readToken();
    if (!t) redirect("/login");
    const { url, headers } = rest(t);

    const res = await fetch(`${url}/todos?id=eq.${todoId}`, {
      method: "DELETE",
      headers,
    });
    if (!res.ok) return;

    revalidatePath(`/lists/${id}`);
  }

  async function inviteMember(formData: FormData) {
    "use server";
    if (!isOwner) return; // only owners can invite

    const email = String(formData.get("email") ?? "").trim().toLowerCase();
    const role = (String(formData.get("role") ?? "viewer") as "viewer" | "editor" | "owner");
    if (!email) return;

    const t = await readToken();
    const me2 = await currentUser();
    if (!t || !me2) redirect("/login");
    const { url, headers } = rest(t);

    // Check owner via REST (so RLS enforces it)
    const ownerCheck = await fetch(
      `${url}/lists?select=id&limit=1&id=eq.${id}&owner_id=eq.${me2.id}`,
      { headers, cache: "no-store" }
    );
    const ownerRows = (await ownerCheck.json().catch(() => [])) as Array<{ id: string }>;
    if (!ownerRows.length) return;

    // Find invited user's id with admin (profiles table is private to others)
    const admin = supabaseAdmin();
    const { data: profile, error } = await admin
      .from("profiles")
      .select("id")
      .eq("email", email)
      .maybeSingle();
    if (error || !profile?.id) return;

    // Insert membership with user JWT (RLS applies; owner-only policy)
    const ins = await fetch(`${url}/list_members`, {
      method: "POST",
      headers,
      body: JSON.stringify([{ list_id: id, user_id: profile.id, role }]),
    });
    if (!ins.ok) return;

    revalidatePath(`/lists/${id}`);
  }

  // ===== UI =====
  return (
    <main className="mx-auto max-w-3xl p-6 space-y-8">
      <header className="flex items-center justify-between">
        <div className="space-y-1">
          <Link href="/lists" className="text-sm underline">
            ← Back to lists
          </Link>
          <h1 className="text-2xl font-semibold">{list.name}</h1>
        </div>

        <a
          href="/api/logout"
          className="inline-flex items-center rounded-md border border-blue-600 px-3 py-1.5 text-sm font-medium text-blue-600 hover:bg-blue-50"
        >
          Log out
        </a>
      </header>

      {canWrite && (
        <form action={addTodo} className="flex gap-2">
          <input
            name="title"
            placeholder="New to-do"
            className="flex-1 rounded-md border px-3 py-2"
          />
          <button className="rounded-md bg-blue-600 px-3 py-2 text-white hover:bg-blue-700">
            Add
          </button>
        </form>
      )}

      <ul className="space-y-2">
        {todos.map((t) => (
          <li key={t.id} className="flex items-center justify-between rounded-md border p-3">
            {canWrite ? (
              <form action={toggleTodo} className="flex items-center gap-2">
                <input type="hidden" name="id" value={t.id} />
                <input type="hidden" name="done" value={(!t.done).toString()} />
                <button className="rounded-md border px-2 py-1 text-sm hover:bg-blue-50">
                  {t.done ? "Mark as undone" : "Mark as done"}
                </button>
              </form>
            ) : (
              <span className="text-xs rounded-full border px-2 py-1">
                {meRow?.role ?? "viewer"}
              </span>
            )}

            <div className="flex-1 px-3">
              <span className={t.done ? "line-through text-gray-500" : ""}>{t.title}</span>
            </div>

            {canWrite && (
              <form action={deleteTodo}>
                <input type="hidden" name="id" value={t.id} />
                <button className="text-sm text-red-600 underline">Delete</button>
              </form>
            )}
          </li>
        ))}
        {todos.length === 0 && <p className="text-sm text-gray-500">No items yet.</p>}
      </ul>

      <section className="rounded-md border p-4 space-y-3">
        <h2 className="font-medium">Members</h2>

        <ul className="space-y-1">
          {membersResolved.map((m) => {
            const roleLabel = m.user_id === list.owner_id ? "owner" : m.role;
            const label = m.profiles?.display_name ?? m.profiles?.email ?? m.user_id;

            return (
              <li key={m.user_id} className="flex items-center gap-2 text-sm">
                <span className="truncate">{label}</span>
                <span className="text-xs text-gray-500">({roleLabel})</span>
              </li>
            );
          })}
        </ul>

        {isOwner && (
          <>
            <h3 className="pt-3 font-medium">Invite a member</h3>
            <form action={inviteMember} className="flex flex-wrap items-center gap-2">
              <input
                name="email"
                type="email"
                placeholder="user@example.com"
                className="border p-2 rounded flex-1 min-w-[220px]"
              />
              <select name="role" className="border p-2 rounded">
                <option value="viewer">viewer</option>
                <option value="editor">editor</option>
              </select>
              <button className="rounded-md bg-blue-600 px-3 py-2 text-white hover:bg-blue-700">
                Invite
              </button>
            </form>
            <p className="text-xs text-gray-500">
              Only the owner can invite. RLS enforces this.
            </p>
          </>
        )}
      </section>
    </main>
  );
}
