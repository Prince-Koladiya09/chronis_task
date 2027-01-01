export type Session = { email: string; token: string; expires: string };
export type Device = {
  id: string;
  name: string;
  revision: number;
  on: boolean;
  reportedAt: string;
};
export class Failure extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export async function api<T>(
  path: string,
  token = "",
  body?: unknown,
  method = body ? "POST" : "GET",
): Promise<T> {
  const response = await fetch("/api/" + path, {
    method,
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + token },
    body: JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(30000),
  });
  const data = await response.json();
  if (!response.ok)
    throw new Failure(response.status, data.message || "Request failed. Try again.");
  return data;
}
export async function list<T>(path: string, token: string) {
  const rows: T[] = [];
  for (let i = 0; ; i++) {
    const more = await api<T[]>(path + (path.includes("?") ? "&" : "?") + "page=" + i, token);
    rows.push(...more);
    if (more.length < 50) return rows;
  }
}
export type Run = (action: () => Promise<void>, device?: boolean) => void;
