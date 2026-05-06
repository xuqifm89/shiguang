const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";

interface RequestOptions extends RequestInit {
  params?: Record<string, string>;
}

function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("admin_token");
}

async function request<T>(endpoint: string, options: RequestOptions = {}): Promise<T> {
  const { params, ...fetchOptions } = options;
  let url = `${API_BASE}${endpoint}`;
  if (params) url += `?${new URLSearchParams(params)}`;

  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    ...(fetchOptions.headers as Record<string, string>),
  };

  const token = getToken();
  if (token) headers["Authorization"] = `Bearer ${token}`;

  const res = await fetch(url, { ...fetchOptions, headers });

  if (res.status === 401) {
    localStorage.removeItem("admin_token");
    localStorage.removeItem("admin_user");
    document.cookie = "admin_token=; path=/; max-age=0";
    if (typeof window !== "undefined" && !window.location.pathname.startsWith("/login")) {
      window.location.href = "/login";
    }
    throw new Error("登录已过期");
  }

  if (!res.ok) {
    const error = await res.text();
    throw new Error(error || `请求失败: ${res.status}`);
  }

  if (res.status === 204) return undefined as T;
  return res.json();
}

export const adminApi = {
  auth: {
    login: (email: string, password: string) =>
      request<{ access_token: string; user: any }>("/admin/auth/login", { method: "POST", body: JSON.stringify({ email, password }) }),
  },
  dashboard: {
    stats: () => request<any>("/admin/dashboard/stats"),
  },
  users: {
    list: (params?: Record<string, string>) => request<{ items: any[]; total: number }>("/admin/users", { params }),
    get: (id: string) => request<any>(`/admin/users/${id}`),
    create: (data: any) => request<any>("/admin/users", { method: "POST", body: JSON.stringify(data) }),
    update: (id: string, data: any) => request<any>(`/admin/users/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    delete: (id: string) => request<void>(`/admin/users/${id}`, { method: "DELETE" }),
    resetPassword: (id: string, newPassword: string) => request<{ message: string }>(`/admin/users/${id}/reset-password`, { method: "POST", body: JSON.stringify({ new_password: newPassword }) }),
    listRoles: () => request<any[]>("/admin/users/roles/all"),
    createRole: (data: any) => request<any>("/admin/users/roles", { method: "POST", body: JSON.stringify(data) }),
    updateRole: (id: string, data: any) => request<any>(`/admin/users/roles/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    listPermissions: () => request<any[]>("/admin/users/permissions/all"),
  },
  assets: {
    list: (params?: Record<string, string>) => request<{ items: any[]; total: number }>("/admin/assets", { params }),
    get: (id: string) => request<any>(`/admin/assets/${id}`),
    update: (id: string, data: any) => request<any>(`/admin/assets/${id}`, { method: "PATCH", body: JSON.stringify(data) }),
    delete: (id: string) => request<void>(`/admin/assets/${id}`, { method: "DELETE" }),
  },
  skills: {
    list: () => request<any[]>("/admin/skills"),
    get: (skillId: string) => request<any>(`/admin/skills/${skillId}`),
    reload: () => request<any>("/admin/skills/reload", { method: "POST" }),
  },
  ai: {
    listTasks: (params?: Record<string, string>) => request<{ items: any[]; total: number }>("/admin/ai/tasks", { params }),
    getTask: (taskId: string) => request<any>(`/admin/ai/tasks/${taskId}`),
    stats: () => request<any>("/admin/ai/stats"),
  },
  settings: {
    system: () => request<any>("/admin/settings/system"),
    auditLogs: (params?: Record<string, string>) => request<{ items: any[]; total: number }>("/admin/settings/audit-logs", { params }),
    initRbac: () => request<any>("/admin/settings/init-rbac", { method: "POST" }),
  },
};
