
import Link from "next/link";
import { redirect } from "next/navigation";
import { readToken } from "@/lib/session";

export default async function HomePage() {
  const token = await readToken();
  if (token) redirect("/lists");

  return (
    <div className="min-h-screen bg-sky-200 position-relative flex items-center justify-center p-4">
      <main className="mx-auto w-full max-w-xl p-8 text-center space-y-6">
        <h1 className="text-4xl font-semibold">✅ Todo List</h1>
        <p className="text-gray-700">
          Welcome! Please log in or create an account to manage your lists.
        </p>
        <div className="flex items-center justify-center gap-3">
          <Link
            href="/login"
            className="rounded-xl bg-gray-600 px-7 py-5 text-white shadow hover:brightness-95"
          >
            Log in
          </Link>
          <Link
            href="/register"
            className="rounded-xl bg-white px-5 py-3 text-black-800 "
          >
            Register
          </Link>
        </div>
      </main>
    </div>
  );
}
