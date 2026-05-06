const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

interface RequestOptions extends RequestInit {
  params?: Record<string, string>;
}

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("token");
}

async function request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { params, ...fetchOptions } = options;
  let url = `${API_BASE}${endpoint}`;

  if (params) {
    const searchParams = new URLSearchParams(params);
    url += `?${searchParams.toString()}`;
  }

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(fetchOptions.headers as Record<string, string>),
  };

  const token = getToken();
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(url, {
    ...fetchOptions,
    headers,
  });

  if (res.status === 401) {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    document.cookie = "token=; path=/; max-age=0";
    if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
      window.location.href = "/login";
    }
    throw new Error("登录已过期，请重新登录");
  }

  if (!res.ok) {
    const error = await res.text();
    throw new Error(error || `Request failed: ${res.status}`);
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  skills: {
    list: (category?: string) => request<any[]>("/skills", { params: category ? { category } : undefined }),
    get: (skillId: string) => request<any>(`/skills/${skillId}`),
    categories: () => request<string[]>("/skills/categories"),
    invoke: (data: any) => request<any>("/skills/invoke", { method: "POST", body: JSON.stringify(data) }),
    reload: () => request<any>("/skills/reload", { method: "POST" }),
  },
  assets: {
    list: (params?: Record<string, string>) => request<any[]>("/assets", { params }),
    get: (id: string) => request<any>(`/assets/${id}`),
    create: (data: any) => request<any>("/assets", { method: "POST", body: JSON.stringify(data) }),
    update: (id: string, data: any) => request<any>(`/assets/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    delete: (id: string) => request<void>(`/assets/${id}`, { method: "DELETE" }),
    relations: (id: string) => request<any>(`/assets/${id}/relations`),
  },
  ai: {
    generate: (data: any) => request<any>("/ai/generate", { method: "POST", body: JSON.stringify(data) }),
    getTask: (taskId: string) => request<any>(`/ai/tasks/${taskId}`),
  },
  auth: {
    login: (data: { email: string; password: string }) => request<any>("/auth/login", { method: "POST", body: JSON.stringify(data) }),
    register: (data: any) => request<any>("/auth/register", { method: "POST", body: JSON.stringify(data) }),
  },
  projects: {
    list: (params?: Record<string, string>) => request<any[]>("/projects", { params }),
    get: (id: string) => request<any>(`/projects/${id}`),
    create: (data: any) => request<any>("/projects", { method: "POST", body: JSON.stringify(data) }),
    update: (id: string, data: any) => request<any>(`/projects/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    delete: (id: string) => request<void>(`/projects/${id}`, { method: "DELETE" }),
    listAssets: (projectId: string, params?: Record<string, string>) => request<any>(`/projects/${projectId}/assets`, { params }),
    addAsset: (projectId: string, assetId: string) => request<any>(`/projects/${projectId}/assets/${assetId}`, { method: "POST" }),
    removeAsset: (projectId: string, assetId: string) => request<void>(`/projects/${projectId}/assets/${assetId}`, { method: "DELETE" }),
  },
  workflows: {
    nodes: () => request<any>("/workflows/nodes"),
    defaults: () => request<any>("/workflows/defaults"),
    listTemplates: (params?: Record<string, string>) => request<any[]>("/workflows/templates", { params }),
    getTemplate: (id: string) => request<any>(`/workflows/templates/${id}`),
    createTemplate: (data: any) => request<any>("/workflows/templates", { method: "POST", body: JSON.stringify(data) }),
    updateTemplate: (id: string, data: any) => request<any>(`/workflows/templates/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    deleteTemplate: (id: string) => request<void>(`/workflows/templates/${id}`, { method: "DELETE" }),
    cloneTemplate: (id: string) => request<any>(`/workflows/templates/${id}/clone`, { method: "POST" }),
    getProjectSteps: (projectId: string) => request<any[]>(`/workflows/projects/${projectId}/steps`),
    setupProjectWorkflow: (projectId: string, data: any) => request<any[]>(`/workflows/projects/${projectId}/steps`, { method: "POST", body: JSON.stringify(data) }),
    updateProjectStep: (projectId: string, stepId: string, data: any) => request<any>(`/workflows/projects/${projectId}/steps/${stepId}`, { method: "PATCH", body: JSON.stringify(data) }),
  },
};
