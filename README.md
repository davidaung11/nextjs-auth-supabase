# Secure & Collaborative To-Do (Next.js + Supabase)

Build a secure web-based To-Do app where each user manages private lists and can invite collaborators with roles.

## Demo
- **Live (Vercel):** <YOUR_LINK_HERE>
- **Repo:** <YOUR_REPO_URL_HERE>

## Tech Stack
- Next.js (App Router, Server Actions)
- Supabase (Postgres + Row-Level Security)
- Auth: custom **JWT (jose)** + **bcrypt** password hashing
- UI: Tailwind CSS (+ optional shadcn/ui)
- TypeScript

---

## Features
- ✅ Register/Login/Logout (JWT cookie session)
- ✅ Private lists per user (RLS enforced)
- ✅ CRUD to-dos (add / toggle done / delete)
- ✅ Share lists by email (owner can invite)
- ✅ Roles: **owner**, **editor**, **viewer**
- ✅ Dashboard shows **Owned** and **Shared with you**

---