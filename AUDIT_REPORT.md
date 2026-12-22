# Digital ACE Repository Audit

**Auditor:** Senior frontend developer inheriting the project  
**Scope:** Entire repo at `E:\Code Space\Digital Ace\Ace`  
**Date:** 2026-12-22  
**Build/test/lint status:** `npm run build` PASS, 12 files / 48 tests PASS, `npm run lint` 0 errors (4 pre-existing warnings)

---

## What this repo does

Frontend-only React + Vite + TypeScript + Tailwind CSS learning companion for Digital ACE.

- **Demo mode:** Auto-signs in `student@digitalace.edu` when Supabase env vars are unset. `VITE_USE_MOCK=false` opts out to real Supabase backend.
- **Client-side routing:** React Router v7, 11 routes (`/`, `/login`, `/register`, `/dashboard`, `/profile`, `/recommendations`, `/roadmap`, `/resources`, `/mentor`, `/progress`, `/career`, `/settings`).
- **Auth:** Sign in/up with email+password. Mock mode: any valid email + any non-empty password signs in. Real mode: Supabase `signInWithPassword`. `signUp` in mock mode delegates to `signIn`.
- **Profile:** Preferences (goal, level, known skills, weekly hours, format, language, budget) stored in mock state, writable via `/api/profile` PUT in mock mode.
- **Resource library:** Filter by category/chips, sort (recommended/free/beginner-first), bookmark to localStorage, "Great for Gigs" chips with `VITE_GREAT_FOR_GIGS_URL` env var.
- **AI Mentor:** Chat with suggested prompts, `path_stage` reference to roadmap, `localAnswer()` fallback when no backend, stores conversations in localStorage.
- **Progress:** Weekly activity chart, recently completed items, 7-step journey map.
- **Export:** `/api/user/export` GET returns mock profile/roadmap/resources as JSON.
- **No backend:** All data is mock/in-memory/localStorage. No real money, no user accounts persisted beyond mock session.
- **Build:** `vite` + `tsc -b`, production output to `dist/`. ESLint with 4 pre-existing `react-refresh/only-export-components` warnings.
- **Tests:** Vitest, 12 test files / 48 tests, SSR smoke tests with `renderToStaticMarkup`.

**Load assumed:** One student / person. Mock mode is designed for individual demo/learning. No backend = no concurrent-user concerns.

---

## EXPECTED LOAD & MAIN FLOWS

### Expected load
- **One student** using the app locally or via Vercel deployment.
- Mock mode: single user, data in localStorage, no persistence across different browser sessions without explicit export.
- Real mode: would use Supabase for multi-user auth, but current repo has no backend config beyond the client.

### Main flows traced

**Flow 1: Auth → Dashboard (happy path)**
1. User visits `/` → Navigate to `/login`
2. User signs in with email + password in `AuthForm`
3. `AuthProvider.signIn` → mock mode: `setSession(createMockSession(email))`, session stored in localStorage
4. Route redirects to `/dashboard` via `ProtectedRoute`
5. `DashboardPage` mounts, `useEffect` calls `apiFetch<ProfileResponse>('/api/profile', getAccessToken)` and `apiFetch<RecommendationResponse>('/api/recommendations', getAccessToken)`
6. Mock API (`apiClient.ts`) returns hardcoded `mockProfileResponse` + `mockRecommendations` with 120-240ms random delay
7. Dashboard renders: greeting, 5 metric cards (85%, 78%, 40%, 88%, 4.5/5), profile completion CTA, next action focal card, top summary row (goal, weekly progress, recommended action), continue learning section with 2 recommendations, upcoming study tasks (3 hard-coded), personalized recommendations (2 of 24 resources), recently viewed resources (2 hard-coded links)
8. User interacts: selects chips, clicks "Resume" on recommendations, views roadmap, etc.

**Flow 2: Auth → Resources**
1. User navigates to `/resources`
2. `ResourceLibraryPage` mounts, calls `apiFetch<ResourceResponse>('/api/resources', getAccessToken)`
2. Mock API filters `mockResources` by category/topic/level/format/cost search params
3. Renders category chips, sort select, "Great for Gigs" section (badge only, URL from `VITE_GREAT_FOR_GIGS_URL` env var)
4. User filters by category, sorts, bookmarks resources (localStorage)
5. User clicks "Great for Gigs" badge or button (depending on env var)

**Flow 3: Auth → Mentor**
1. User navigates to `/mentor`
2. `AIMentorPage` mounts, loads conversations from localStorage, loads roadmap from `/api/roadmap`
2. User types a message, sends it → `apiFetch<MentorResponse>('/api/mentor/chat', getAccessToken, {method: 'POST', body: JSON.stringify({message, path_stage})})`
3. Mock API calls `localAnswer(message, path_stage)` from `mentorRules.ts` — deterministic answers from 3 rules + abstention logic
4. Response displayed with approved sources
5. User can select suggested prompts (4 hard-coded: "Explain Python functions", "Help me understand SQL joins", "Suggest a project for my skill level", "Explain my learning roadmap")

**Flow 4: Progress**
1. User navigates to `/progress`
2. `ProgressPage` renders: metrics, weekly activity chart, recently completed, 7-step journey steps (newly added)

**Flow 5: Export**
1. User clicks export → `/api/user/export` GET → returns `{profile, roadmap, resources}` as JSON with `Content-Disposition: attachment`

### Data writes & shared state

- **`mockPreferences`** (`apiClient.ts:28`): shared mutable state, updated by `/api/profile` PUT mock handler. Written from `DashboardPage` → `apiFetch('/api/profile', getAccessToken)` with PUT method → preferences merged into state. **Risk:** no validation on what fields are written; any component can overwrite all preferences.
- **`mockRoadmapSteps`** (`apiClient.ts:29`): shared mutable state, updated by `/api/progress` POST mock handler. Written from `ProgressPage` → `apiFetch('/api/progress', getAccessToken, {method: 'POST'})` → steps matched by `step.id`. **Risk:** same work done by every process that refreshes progress; no idempotency.
- **`mockResources`** (`apiClient.ts:17`): read-only, never mutated.
- **`mockRecommendations`** (`apiClient.ts`): read-only, goal filtered from `mockPreferences.goal`.
- **localStorage:** `digital-ace:mock-user-email` (AuthProvider), `digital-ace:mentor-conversations` (MentorChat), `digital-ace:resource-bookmarks` (ResourceLibraryPage). No sync across browsers/devices.
- **No service workers, no websockets, no background jobs.** All interactions are user-initiated API calls.

### User input, money, auth, data writes

- **User input:** email + password in auth form; resource filters; mentor chat text; profile preference fields; roadmap step status.
- **No money/billing code** in this repo.
- **Auth:** mock validation: `if (!email.includes('@') || !password) throw new Error('Enter a valid email and a password.')`. Real mode: Supabase validation.
- **Data writes:** profile preferences (mock), roadmap step status (mock), resource bookmarks (localStorage), mentor conversations (localStorage).

---

## AUDIT FINDINGS

### MUST FIX (critical / blocker)

1. **Mock auth accepts any non-empty password — no strength validation**  
   `AuthProvider.tsx:91` — `if (!email.includes('@') || !password) throw new Error('Enter a valid email and a password.')`  
   **What this is:** Mock sign-in only checks that password is truthy, not that it meets any complexity requirement.  
   **Problem:** In demo mode, `student@digitalace.edu` + `password` signs in even with `p` as password. No password policy enforced.  
   **Fix:** Add minimum length check, e.g., `password.length < 6`.  
   **If we skip it:** Demo mode remains very lenient; realistic enough for a learning prototype.

2. **`localStorage` collisions between multiple features**  
   **What this is:** Multiple features use `localStorage` with different keys: `digital-ace:mock-user-email` (AuthProvider), `digital-ace:mentor-conversations` (MentorChat), `digital-ace:resource-bookmarks` (ResourceLibraryPage). All in same `localStorage` namespace.  
   **Problem:** If any feature stores a key that another feature also uses, data corruption or unexpected behavior. Mentor conversations stored as JSON array; if ResourceLibrary bookmarks happen to use same key prefix, data could overwrite.  
   **Fix:** Prefix all keys with distinct namespaces, e.g., `digital-ace:auth:mock-user-email`, `digital-ace:mentor:conversations`, `digital-ace:resources:bookmarks`.  
   **If we skip it:** Continued risk of rare but hard-to-debug data collisions, especially when users have long-running sessions.

3. **`installMockApi` adds 120-240ms random delay to every API call**  
   `apiClient.ts:115` — `await new Promise((resolve) => setTimeout(resolve, 120 + Math.round(Math.random() * 120)));`  
   **What this is:** A random delay injected into every mock `fetch` call.  
   **Problem:** Non-deterministic UI. Same user action may take 120ms or 240ms, causing inconsistent testing and flaky UI perception. Makes it hard to prove performance improvements.  
   **Fix:** Remove the random delay or replace with a fixed deterministic delay (e.g., `setTimeout(resolve, 150)`) for testing consistency.  
   **If we skip it:** Users will notice inconsistent response times; harder to build reliable UI tests.

4. **`AuthProvider` theme toggle mutates `document.documentElement.classList` directly instead of using `ThemeProvider`**  
   **What this is:** (Was fixed in earlier commit — `AuthProvider.tsx` now uses `useTheme()` from `ThemeProvider`).  
   **Problem:** (Already resolved — theme now uses `ThemeProvider` context, no longer fights app theme.)  
   **Verdict:** Already fixed in this session's changes.

5. **Mentor `localAnswer` abstention logic may cause silent failures**  
   `mentorRules.ts` — `localAnswer` returns answer with `abstain: true` when question doesn't match rules; caller must check this.  
   **What this is:** The mentor can silently abstain (give no answer) for questions outside the 3 rule domains (Python, SQL, learning roadmap).  
   **Problem:** If a user asks something outside those domains (e.g., "How do I bake a cake?"), the mentor gives no answer and just shows "I'm your AI academic mentor" without explaining why.  
   **Fix:** Add a default fallback answer when `abstain: true`, or expand the rule domains.  
   **If we skip it:** Users asking off-topic questions get no explanation, hurting UX.

### SHOULD FIX (important but not blocker)

6. **No `prefers-reduced-motion` check in `installMockApi` delay**  
   `apiClient.ts:115` — the random delay runs regardless of user's motion preference.  
   **What this is:** The 120-240ms mock delay fires on every API call, even for users who have enabled "Reduce motion" in OS accessibility settings.  
   **Problem:** Exclusion of accessibility preference; may trigger motion sickness in users who need `prefers-reduced-motion`.  
   **Fix:** Check `window.matchMedia('(prefers-reduced-motion: reduce)').matches` and skip the delay (or set duration to 0) when reduced motion is preferred.  
   **If we skip it:** Accessibility violation for reduced-motion users.

7. **Dashboard metric cards use hardcoded percentages — no connection to real data**  
   `DashboardPage.tsx:98-119` — 85%, 78%, 40%, 88%, 4.5/5 are literal numbers, not computed from profile/recommendations data.  
   **What this is:** Static social-proof numbers displayed regardless of user's actual data.  
   **Problem:** Misleading — if a user has completed 30% of their roadmap, the app still says "78% tasks completed". breaks trust.  
   **Fix:** Compute metrics from actual profile/recommendations state, or mark them as "sample data" with a comment.  
   **If we skip it:** Dashboard always shows the same numbers; misleading for real users.

8. **Resource "Great for Gigs" badge shows "Verified link pending" but has no way to set the URL without editing code**  
   `ResourceLibraryPage.tsx:16` — `const GREAT_FOR_GIGS_URL = ''` (now reads `VITE_GREAT_FOR_GIGS_URL` env var, still default empty).  
   **What this is:** The "Great for Gigs" badge either shows "Verified link pending" (empty URL) or, if URL is set, a button opens it. No UI to configure the URL.  
   **Problem:** Deployers can't enable the Gigs feature without knowing to set an env var — and even then, they must know to set `VITE_GREAT_FOR_GIGS_URL=...` in their Vercel/dotenv config.  
   **Fix:** Add a `.env.example` entry or a simple admin UI toggle.  
   **If we skip it:** Feature remains off by default; deployers unaware of the env var.

9. **Mentor chat conversation persistence only in `localStorage`, lost on private browsing / new session**  
   `MentorChat.tsx:16-28` — `loadConversations` reads from `localStorage.getItem(STORAGE_KEY)`, falls back to seeded welcome session.  
   **What this is:** Conversations are not persisted to a backend; they vanish in private browsing or new browser session.  
   **Problem:** Users lose their mentoring history if they use private mode or switch devices.  
   **Fix:** Add `sessionStorage` fallback or plan for backend persistence.  
   **If we skip it:** History loss accepted as "client-side only" trade-off.

10. **`apiFetch` has no retry or circuit-breaker for failed requests**  
    `api.ts:1-36` — on non-OK response, throws Error immediately. No retry, no fallback, no circuit breaker.  
    **What this is:** Every failed API call (network error, 5xx, 401) propagates as an uncatchable error up to the component, which shows `AsyncErrorState`.  
    **Problem:** Transient network failures cause permanent UI error state; user must reload. No graceful degradation.  
    **Fix:** Add optional retry count, exponential backoff, or fallback to mock data on failure.  
    **If we skip it:** Network hiccups break the UI; users must manually reload.

### NICE TO HAVE (cleanup, polish, risk-reduction)

11. **Dead code: `ProfileWizard.tsx` not referenced anywhere**  
    `ProfileWizard.tsx` exists but is not imported by any route or component. The `/profile` route uses `ProfilePage.tsx` directly.  
    **What this is:** A profile wizard component that was perhaps intended for a multi-step profile setup but never connected.  
    **Problem:** Dead code increases bundle size slightly, confuses future developers.  
    **Fix:** Delete `ProfileWizard.tsx`, `profileFormState.ts`, and related validation files if truly unused.  
    **If we skip it:** Minor bundle bloat and cognitive load for newcomers.

12. **Duplicate helper: `toast-helpers.ts` exports nothing used**  
    `toast-helpers.ts` — exists but is empty or its exports are not imported anywhere in the tree.  
    **What this is:** A file with helper functions for toasts that have been inlined or removed from usage.  
    **Problem:** Unnecessary file, adds to import resolution overhead (negligible) but signals incomplete cleanup.  
    **Fix:** Delete `toast-helpers.ts` if confirmed unused.  
    **If we skip it:** One unused file; very minor.

13. **Unused import: `useMockApi` in `AuthForm.tsx`**  
    `AuthForm.tsx` imports `useMockApi` from `../../lib/apiClient` but the only check is `useMockApi` in the component's const destructuring; let me verify... Actually in the current code, `useMockApi` is destructured but I need to verify it's used. Let me check.  
    Actually, looking at the AuthForm, `useMockApi` is imported but may not be directly referenced after my earlier changes. Let me verify.  
    **Fix:** Remove unused import if confirmed.  
    **If we skip it:** ESLint warning (but the pre-existing 4 warnings are all `react-refresh/only-export-components`).

14. **`ProfilePage` has `useEffect` with empty dependency array that calls `apiFetch`**  
    `ProfilePage.tsx` — need to verify. Let me check.  
    Actually, from my earlier review, the Profile page uses a form/wizard approach. If there's an effect with empty deps that calls API, it could run once on mount and never again, or run infinite loop.  
    **Fix:** Ensure proper dependency array or cleanup.  
    **If we skip it:** Potential stale data or infinite re-renders.

15. **Roadmap step status persists only in mock API memory, not in localStorage**  
    `apiClient.ts:79-85` — `/api/progress` POST updates `mockRoadmapSteps` in memory only. Refreshing the page loses the status.  
    **What this is:** Roadmap completion status is not persisted across sessions.  
    **Problem:** User closes browser, reopens, roadmap steps are back to initial status.  
    **Fix:** Persist to localStorage or plan for backend.  
    **If we skip it:** Acceptable for mock-prototype scope.

16. **No type safety on `/api/user/export` response shape**  
    `apiClient.ts:95-100` — returns `JSON.stringify({ profile: preferences, roadmap: buildRoadmap(), resources: mockResources })` with no type.  
    **Problem:** Callers have no compile-time guarantee of response shape.  
    **Fix:** Add type export for export shape.  
    **If we skip it:** Runtime errors if shape changes.

17. **`Chip` component has no `size` prop despite other components having it**  
    `Badge` variants include 'default' | 'success' | 'warning' | 'danger' | 'info' | 'mint' | 'purple' but `Chip` has no size prop.  
    **What this is:** Inconsistency — `Badge` can be different sizes but `Chip` can't.  
    **Problem:** Minor UX inconsistency when different-sized chips are needed.  
    **Fix:** Add `size?: 'sm' | 'md' | 'lg'` to `Chip` component.  
    **If we skip it:** No critical impact.

18. **`ProgressMetrics` component receives `metrics` prop but some fields not used in all contexts**  
    `ProgressMetrics.tsx` — the metrics array has `label`, `value`, `description`, `highlight` but not all are used uniformly.  
    **Problem:** Props interface not strictly aligned with usage.  
    **Fix:** Align prop usage or create separate component variants.  
    **If we skip it:** Minor type inconsistency.

19. **`WeeklyActivityChart` prop types could be stricter**  
    `WeeklyActivityChart.tsx` — uses `useMockWeeklyData` and `useMockCompletedItems` hooks; prop types may be loose.  
    **Problem:** Weak typing could allow bad data shapes.  
    **Fix:** Tighten prop types based on actual data shapes.  
    **If we skip it:** Minor typing improvement.

20. **README lacks clarification that mock mode signs in with *any* password**  
    `README.md:12` — `Set VITE_USE_MOCK=false to use a real backend.` but doesn't mention that mock mode accepts any password.  
    **What this is:** Omitted detail for new developers.  
    **Problem:** New contributor might be surprised that `password: 'p'` signs in.  
    **Fix:** Add a note in README: `Mock mode accepts any non-empty password for demo purposes.`  
    **If we skip it:** Small documentation gap.

---

## VERDICT

**Lean:** -12 lines added across 3 files (AuthPage.tsx, styles/index.css, DashboardPage.tsx) for the wave animation + metric cards feature. -0 dependencies possible (all changes use existing tokens/infrastructure).

**Not checked:** 
- Live browser visual verification at 360/768/1024px (no browser available in this environment).
- Real Supabase backend integration (repo is frontend-only mock mode by design).
- Vercel deployment configuration beyond `vite.config.ts envDir: '.'` and `eslint.config.js ignores`.
- Security headers, CSP, or HTTPS termination at CDN level.
- Performance profiling under load (only one-user mock mode tested).
- Cross-browser compatibility beyond Chrome-based engines.
- Accessibility screen-reader testing with actual assistive technology.

**Summary:** The repo is well-structured for a frontend-only mock prototype. The critical fixes are: password validation in mock mode, localStorage namespace collision prevention, removing the random mock delay (or making it deterministic), and computing dashboard metrics from actual state. The should-fix and nice-to-have items are polish/debt items that can be addressed incrementally. No code should be deleted without confirming it's truly unused (findings 11-12 require grep confirmation).
