// Client components often mount together and request the same JSON. Share
// only concurrent reads, never retain account data after the request settles.
const pending = new Map<string, Promise<Response>>();

export function sharedGet(path: string): Promise<Response> {
  if (typeof window === "undefined") return fetch(path);
  const request = pending.get(path);
  if (request) return request.then(response => response.clone());

  const priority = path === "/api/v1/projects/me" || path === "/api/v1/tickets/me" ? "high" : "auto";
  const next = fetch(path, { priority }).finally(() => pending.delete(path));
  pending.set(path, next);
  return next.then(response => response.clone());
}
