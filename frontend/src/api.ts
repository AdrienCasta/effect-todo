export type Todo = {
  id: string;
  title: string;
  description: string;
  dateCreated: string;
  completedAt: string | null;
};

const BASE = import.meta.env.VITE_API_URL ?? "http://localhost:3001";

async function request(path: string, init?: RequestInit): Promise<Response> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...init,
  });
  if (!res.ok)
    throw new Error(`${init?.method ?? "GET"} ${path} → ${res.status}`);
  return res;
}

export const api = {
  list: async (): Promise<Todo[]> => {
    const res = await request("/todos");
    return res.json();
  },

  create: async (body: {
    title: string;
    description?: string;
  }): Promise<{ id: string }> => {
    const res = await request("/todos", {
      method: "POST",
      body: JSON.stringify(body),
    });
    return res.json();
  },

  complete: (id: string): Promise<Response> =>
    request(`/todos/${id}/complete`, { method: "POST" }),

  delete: (id: string): Promise<Response> =>
    request(`/todos/${id}`, { method: "DELETE" }),

  edit: (
    id: string,
    body: { title?: string; description?: string },
  ): Promise<Response> =>
    request(`/todos/${id}`, { method: "PATCH", body: JSON.stringify(body) }),
};
