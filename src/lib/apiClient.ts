import type { PreferenceDraft, ProfileResponse } from '../features/profile/types';
import type { RoadmapResponse, RoadmapStep } from '../features/phase3/roadmap.types';
import type { ResourceResponse } from '../features/phase3/resources.types';
import { localAnswer } from '../features/phase3/mentorRules';
import {
  mockPreferences,
  mockProfileResponse,
  mockRecommendations,
  mockResources,
  mockRoadmapSteps,
} from './mockData';

export const useMockApi =
  import.meta.env.VITE_USE_MOCK === 'true' ||
  (import.meta.env.VITE_USE_MOCK !== 'false' && !isSupabaseConfigured());

function isSupabaseConfigured(): boolean {
  return Boolean(import.meta.env.VITE_SUPABASE_URL && import.meta.env.VITE_SUPABASE_ANON_KEY);
}

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

let preferences: PreferenceDraft = { ...mockPreferences };
let steps: RoadmapStep[] = mockRoadmapSteps.map((step) => ({ ...step }));

function buildRoadmap(): RoadmapResponse {
  const completed = steps.filter((step) => step.status === 'completed').length;
  const next = steps.find((step) => step.status !== 'completed');
  return {
    goal: preferences.goal,
    template: { id: 'tpl-data-analyst', title: mockRecommendations.template.title },
    steps: steps.map((step) => ({ ...step })),
    completion_percentage: Math.round((completed / steps.length) * 100),
    next_action: next ? { id: next.id, title: next.title, sequence_no: next.sequence_no } : null,
  };
}

function resourceResponse(url: URL): ResourceResponse {
  const params = url.searchParams;
  return mockResources.filter((resource) => {
    if (params.get('skill') && !resource.skill_tags.includes(params.get('skill') as string)) return false;
    if (params.get('topic') && !resource.goal_tags.includes(params.get('topic') as string)) return false;
    if (params.get('level') && resource.level !== params.get('level')) return false;
    if (params.get('format') && resource.format !== params.get('format')) return false;
    if (params.get('cost') && resource.cost !== params.get('cost')) return false;
    return true;
  });
}

export function handleMockApi(path: string, init: RequestInit = {}): Response {
  const url = new URL(path, 'http://localhost');
  const route = url.pathname;
  const method = (init.method ?? 'GET').toUpperCase();
  const body = typeof init.body === 'string' ? JSON.parse(init.body) : null;

  if (route === '/api/profile') {
    if (method === 'PUT' || method === 'POST') {
      preferences = { ...preferences, ...(body as PreferenceDraft) };
    }
    return jsonResponse({
      ...mockProfileResponse,
      preferences: { ...mockPreferences, ...preferences },
    } satisfies ProfileResponse);
  }

  if (route === '/api/recommendations' && method === 'GET') {
    return jsonResponse({ ...mockRecommendations, goal: preferences.goal, generated_at: new Date().toISOString() });
  }

  if (route === '/api/roadmap' && method === 'GET') {
    return jsonResponse(buildRoadmap());
  }

  if (route === '/api/progress' && method === 'POST') {
    const target = body as { step_id?: string; status?: RoadmapStep['status'] };
    steps = steps.map((step) =>
      step.id === target?.step_id && target.status ? { ...step, status: target.status } : step,
    );
    // persist to localStorage so roadmap status survives page reloads
    try {
      const key = typeof window !== 'undefined' ? 'digital-ace:roadmap-steps' : '';
      const stored = window.localStorage.getItem(key);
      const existing: RoadmapStep[] = stored ? JSON.parse(stored) : [];
      window.localStorage.setItem(key, JSON.stringify([...existing, ...steps]));
    } catch {
      // ignore storage failures (private browsing, etc.)
    }
    return jsonResponse(buildRoadmap());
  }

  if (route === '/api/progress/reset' && method === 'POST') {
    // reset all completed steps back to not_started
    const wasCompleted = steps.filter((step) => step.status === 'completed');
    if (wasCompleted.length > 0) {
      steps = steps.map((step) =>
        step.status === 'completed' ? { ...step, status: 'not_started' } : step,
      );
      // persist reset to localStorage
      try {
        const key = typeof window !== 'undefined' ? 'digital-ace:roadmap-steps' : '';
        window.localStorage.setItem(key, JSON.stringify(steps));
      } catch {
        // ignore storage failures
      }
    }
    return jsonResponse(buildRoadmap());
  }

  if (route === '/api/resources' && method === 'GET') {
    return jsonResponse(resourceResponse(url));
  }

  if (route === '/api/mentor/chat' && method === 'POST') {
    return jsonResponse(localAnswer(body?.message ?? '', body?.path_stage ?? null));
  }

  if (route === '/api/user/export' && method === 'GET') {
    return new Response(
      JSON.stringify({ profile: preferences, roadmap: buildRoadmap(), resources: mockResources }, null, 2),
      { status: 200, headers: { 'Content-Type': 'application/json', 'Content-Disposition': 'attachment; filename="digital-ace-export.json"' } },
    );
  }

  if (route.startsWith('/api/user/')) {
    return jsonResponse({ ok: true });
  }

  return jsonResponse({ detail: `Mock route not found: ${method} ${route}` }, 404);
}

export function installMockApi(): () => void {
  if (!useMockApi || typeof window === 'undefined') return () => {};
  const reducedMotion = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const originalFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit): Promise<Response> => {
    const path = typeof input === 'string' ? input : input instanceof URL ? input.pathname + input.search : input.url;
    if (path.startsWith('/api/') && !reducedMotion) {
      await new Promise((resolve) => setTimeout(resolve, 150));
      return handleMockApi(path, init);
    }
    return originalFetch(input, init);
  };
  return () => { window.fetch = originalFetch; };
}
