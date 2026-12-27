# Study Buddy — Mentor & Student Web App

A responsive Next.js application inspired by the uploaded 7-page Study Buddy presentation:
- lavender / purple visual identity
- student login and mentor login
- student dashboard, weekly task planner, Pomodoro focus timer, stress & mood check-in, relaxation corner
- mentor dashboard, student list, task assignment and progress view

## Stack
- Next.js 14 (App Router) + React
- CSS (responsive, custom styling)
- Supabase Auth + Postgres + Row Level Security
- Vercel deployment

## 1. Requirements
Install Node.js 18.17+ and Git. Create a free Supabase project at https://supabase.com.

## 2. Configure Supabase
1. Open your Supabase project.
2. Go to **SQL Editor**.
3. Run all SQL from `supabase/schema.sql`.
4. Go to **Project Settings → API**.
5. Copy the Project URL and the `anon` / publishable key.

## 3. Run locally
```bash
npm install
cp .env.example .env.local
```
Put your Supabase values in `.env.local`:
```env
NEXT_PUBLIC_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY
```
Then:
```bash
npm run dev
```
Open http://localhost:3000.

## 4. Create accounts
Use **Create account** on the login screen and select Student or Mentor.
For a classroom demo this allows role selection at registration. **Before a public/production launch, do not allow anyone to self-register as a mentor.** Restrict mentor creation to an administrator/invite flow and validate mentor role server-side. The database trigger assigns the initial role from signup metadata; do not expose a way for a user to edit their role.

If Supabase email confirmation is enabled, verify the signup email before logging in.

## 5. Deploy to Vercel
1. Push this project to a GitHub repository.
2. Sign in at https://vercel.com and choose **Add New → Project**.
3. Import the GitHub repository.
4. Framework preset: Next.js (usually detected automatically).
5. Add Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_ANON_KEY`
6. Click **Deploy**.
7. After deployment, test student and mentor accounts.

## 6. Important production notes
- Never put a Supabase `service_role` key in browser code or any `NEXT_PUBLIC_` variable.
- RLS policies in `supabase/schema.sql` protect the database, but this starter is a project prototype, not a fully audited production system.
- Public mentor self-registration is suitable only for a controlled demo. For a real rollout, implement admin-created mentor accounts / invitation links and server-validated role assignment.
- The Smart Study Assistant in this starter is a basic planner experience, not an AI model integration.
- Focus timer runs in the browser; completed session count is currently session-local. Add a `focus_sessions` table if you need cross-device history.
- Relaxation corner provides breathing/stretching guidance; it does not stream music.
