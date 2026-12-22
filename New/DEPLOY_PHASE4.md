# Phase 4 Deployment Guide

## 1. Supabase Migrations (Apply in Order)

### Already Applied (Phase 1–3)
- `0001_auth_profiles.sql` — Auth + profiles schema
- `0002_profile_recommendations.sql` — Profile + recommendations schema

### NEW for Phase 4 (Apply These Now)
Run in **Supabase Dashboard → SQL Editor** in this exact order:

---

#### `0003_student_progress.sql`
```sql
-- Student Progress & Roadmap Tables
CREATE TABLE IF NOT EXISTS public.roadmaps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  target_role TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.roadmap_milestones (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  roadmap_id UUID NOT NULL REFERENCES public.roadmaps(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT,
  order_index INT NOT NULL DEFAULT 0,
  estimated_hours INT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

CREATE TABLE IF NOT EXISTS public.student_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  roadmap_id UUID REFERENCES public.roadmaps(id) ON DELETE SET NULL,
  milestone_id UUID REFERENCES public.roadmap_milestones(id) ON DELETE SET NULL,
  resource_id UUID REFERENCES public.resources(id) ON DELETE SET NULL,
  status TEXT NOT NULL DEFAULT 'not_started' CHECK (status IN ('not_started','in_progress','completed','skipped')),
  progress_pct INT NOT NULL DEFAULT 0 CHECK (progress_pct BETWEEN 0 AND 100),
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  time_spent_minutes INT DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE (user_id, milestone_id, resource_id)
);

-- Indexes
CREATE INDEX IF NOT EXISTS idx_student_progress_user ON public.student_progress(user_id);
CREATE INDEX IF NOT EXISTS idx_student_progress_roadmap ON public.student_progress(roadmap_id);
CREATE INDEX IF NOT EXISTS idx_roadmap_milestones_roadmap ON public.roadmap_milestones(roadmap_id);

-- RLS Policies
ALTER TABLE public.roadmaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roadmap_milestones ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.student_progress ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own roadmaps"
  ON public.roadmaps FOR ALL
  USING (auth.uid() = user_id);

CREATE POLICY "Users can view own roadmap milestones"
  ON public.roadmap_milestones FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.roadmaps r WHERE r.id = roadmap_milestones.roadmap_id AND r.user_id = auth.uid()));

CREATE POLICY "Users can manage own progress"
  ON public.student_progress FOR ALL
  USING (auth.uid() = user_id);

-- Updated_at triggers
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_roadmaps_updated_at
  BEFORE UPDATE ON public.roadmaps
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_roadmap_milestones_updated_at
  BEFORE UPDATE ON public.roadmap_milestones
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_student_progress_updated_at
  BEFORE UPDATE ON public.student_progress
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
```

---

#### `0004_resource_content_snippets.sql`
```sql
-- Mentor Content Snippets (for AI mentor context injection)
CREATE TABLE IF NOT EXISTS public.resource_content_snippets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  resource_id UUID NOT NULL REFERENCES public.resources(id) ON DELETE CASCADE,
  chunk_index INT NOT NULL,
  content TEXT NOT NULL,
  token_count INT,
  embedding VECTOR(1536), -- Requires pgvector extension
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Enable pgvector if not already
CREATE EXTENSION IF NOT EXISTS vector;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_resource_snippets_resource ON public.resource_content_snippets(resource_id);
CREATE INDEX IF NOT EXISTS idx_resource_snippets_embedding ON public.resource_content_snippets USING ivfflat (embedding vector_cosine_ops) WITH (lists = 100);

-- RLS
ALTER TABLE public.resource_content_snippets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can read snippets for resources they can access"
  ON public.resource_content_snippets FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.resources r
      WHERE r.id = resource_content_snippets.resource_id
      AND (r.is_public OR r.created_by = auth.uid())
    )
  );

-- Helper function to insert snippets (call from backend after resource creation)
CREATE OR REPLACE FUNCTION public.insert_resource_snippets(
  p_resource_id UUID,
  p_chunks TEXT[],
  p_embeddings VECTOR(1536)[]
) RETURNS VOID AS $$
DECLARE
  i INT;
BEGIN
  FOR i IN 1..array_length(p_chunks, 1) LOOP
    INSERT INTO public.resource_content_snippets (resource_id, chunk_index, content, embedding, token_count)
    VALUES (p_resource_id, i-1, p_chunks[i], p_embeddings[i], length(p_chunks[i]) / 4);
  END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
```

---

## 2. Backend Environment Variables

Set these in your backend host (Render, Fly.io, Railway, etc.):

| Variable | Required | Description |
|----------|----------|-------------|
| `SUPABASE_URL` | ✅ | `https://your-project.supabase.co` |
| `SUPABASE_ANON_KEY` | ✅ | Project anon/public key |
| `GEMINI_API_KEY` | ✅ | Google AI Studio API key for mentor |
| `SUPABASE_SERVICE_ROLE_KEY` | ⚠️ Optional | For admin/server-only operations (keep secret) |
| `CORS_ORIGINS` | ✅ | Comma-separated list, **must include your Vercel frontend URL** (e.g., `https://your-app.vercel.app,http://localhost:5173`) |
| `PORT` | ⚠️ Optional | Default 3000 (Render/Fly set automatically) |
| `NODE_ENV` | ⚠️ Optional | `production` |

---

## 3. Frontend Environment Variables (Vercel)

Set in **Vercel Dashboard → Project → Settings → Environment Variables**:

| Variable | Required | Description |
|----------|----------|-------------|
| `VITE_SUPABASE_URL` | ✅ | Same as backend `SUPABASE_URL` |
| `VITE_SUPABASE_ANON_KEY` | ✅ | Same as backend `SUPABASE_ANON_KEY` |
| `VITE_API_BASE` | ✅ | Your backend URL, e.g., `https://your-backend.onrender.com` |

> **Note:** Prefix with `VITE_` so Vite exposes them to the browser.

---

## 4. Vercel Rewrites (`vercel.json`)

Create `vercel.json` in your frontend root:

```json
{
  "rewrites": [
    {
      "source": "/api/(.*)",
      "destination": "https://your-backend.onrender.com/api/$1"
    }
  ],
  "headers": [
    {
      "source": "/api/(.*)",
      "headers": [
        { "key": "Access-Control-Allow-Credentials", "value": "true" },
        { "key": "Access-Control-Allow-Origin", "value": "*" },
        { "key": "Access-Control-Allow-Methods", "value": "GET,POST,PUT,DELETE,OPTIONS" },
        { "key": "Access-Control-Allow-Headers", "value": "Content-Type,Authorization" }
      ]
    }
  ]
}
```

> Replace `https://your-backend.onrender.com` with your actual backend URL.

---

## 5. Deployment Order (Step-by-Step)

### Step 1: Apply New Migrations
1. Open **Supabase Dashboard → SQL Editor**
2. Run `0003_student_progress.sql` → confirm success
3. Run `0004_resource_content_snippets.sql` → confirm success
4. Verify tables exist in **Table Editor**: `roadmaps`, `roadmap_milestones`, `student_progress`, `resource_content_snippets`

### Step 2: Deploy Backend
1. Push backend code to GitHub/GitLab
2. Connect repo to **Render** (or Fly.io / Railway)
3. Set all **Backend Environment Variables** (Section 2)
4. Deploy → note the live URL (e.g., `https://digital-ace-api.onrender.com`)
5. Test health endpoint: `GET https://your-backend.onrender.com/health`

### Step 3: Deploy Frontend to Vercel
1. Push frontend code to GitHub/GitLab
2. Import project in **Vercel**
3. Set **Frontend Environment Variables** (Section 3) — use backend URL from Step 2 for `VITE_API_BASE`
4. Add `vercel.json` (Section 4) to repo root
5. Deploy → note the live URL (e.g., `https://digital-ace.vercel.app`)

### Step 4: Update CORS
1. Go back to **Backend host env vars**
2. Update `CORS_ORIGINS` to include your **actual Vercel URL**:
   ```
   CORS_ORIGINS=https://digital-ace.vercel.app,http://localhost:5173
   ```
3. Redeploy backend

### Step 5: End-to-End Smoke Test
Visit your Vercel URL and verify:

| Feature | Test |
|---------|------|
| **Auth** | Sign up → email confirm → sign in → sign out |
| **Profile** | Complete onboarding → save → reload persists |
| **Recommendations** | Get AI recommendations after profile |
| **Resources** | Browse, filter, view details |
| **Mentor** | Ask a question → get streaming response |
| **Roadmap** | Generate roadmap → view milestones |
| **Progress** | Mark milestone/resource complete → progress % updates |

---

## Quick Rollback Checklist
- Migrations are additive (no `DROP TABLE`) — safe to re-run
- Backend: redeploy previous commit if issues
- Frontend: Vercel instant rollback via **Deployments** tab
- Supabase: Point-in-time recovery in **Database → Backups**

---

## Support
- Backend logs: Render/Fly/Railway dashboard
- Frontend logs: Vercel **Functions** tab
- Database: Supabase **Logs → Database**
- Auth issues: Supabase **Authentication → Users**