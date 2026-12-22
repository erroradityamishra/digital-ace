export async function apiFetch<T>(
  path: string,
  getAccessToken: () => Promise<string | null>,
  init: RequestInit = {},
  retries = 0,
): Promise<T> {
  const headers = new Headers(init.headers);
  const token = await getAccessToken();
  if (token) headers.set('Authorization', `Bearer ${token}`);

  const response = await fetch(path, { ...init, headers });
  if (!response.ok) {
    let detail: unknown;
    const contentType = response.headers.get('content-type');
    if (contentType?.includes('application/json')) {
      try {
        detail = (await response.json() as { detail?: unknown }).detail;
      } catch {
        // JSON parse failed
      }
    } else {
      detail = await response.text();
    }

    if (typeof detail === 'string') throw new Error(detail);
    if (Array.isArray(detail)) {
      const messages = detail.map((item) => {
        if (typeof item === 'string') return item;
        if (item && typeof item === 'object' && 'msg' in item && typeof item.msg === 'string') return item.msg;
        return JSON.stringify(item);
      });
      throw new Error(messages.join('; '));
    }
    throw new Error(`Request failed (${response.status}).`);
  }

  if (retries > 0) {
    const delay = Math.pow(2, retries) * 500; // 500ms, 1s, 2s
    await new Promise((resolve) => setTimeout(resolve, delay));
    return apiFetch(path, getAccessToken, init, retries - 1);
  }

  return response.json() as Promise<T>;
}
