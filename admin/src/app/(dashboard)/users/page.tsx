"use client";

import { useEffect, useState, useCallback } from "react";
import { adminApi } from "@/lib/api";
import { Search, RefreshCw, UserPlus, Shield, Trash2, Ban, CheckCircle } from "lucide-react";
import clsx from "clsx";

export default function UsersPage() {
  const [users, setUsers] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [roles, setRoles] = useState<any[]>([]);
  const [editingUser, setEditingUser] = useState<any>(null);
  const pageSize = 20;

  const loadUsers = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { limit: String(pageSize), offset: String(page * pageSize) };
      if (search) params.search = search;
      const data = await adminApi.users.list(params);
      setUsers(data.items);
      setTotal(data.total);
    } finally {
      setLoading(false);
    }
  }, [search, page]);

  const loadRoles = useCallback(async () => {
    const data = await adminApi.users.listRoles();
    setRoles(data);
  }, []);

  useEffect(() => { loadUsers(); }, [loadUsers]);
  useEffect(() => { loadRoles(); }, [loadRoles]);

  const handleToggleActive = async (user: any) => {
    await adminApi.users.update(user.id, { is_active: !user.is_active });
    loadUsers();
  };

  const handleSetRole = async (userId: string, roleId: string) => {
    await adminApi.users.update(userId, { role_id: roleId || null });
    loadUsers();
  };

  const handleDelete = async (userId: string) => {
    if (!confirm("确定要删除该用户吗？此操作不可恢复。")) return;
    await adminApi.users.delete(userId);
    loadUsers();
  };

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">用户管理</h1>
        <span className="text-sm text-gray-500">共 {total} 个用户</span>
      </div>

      <div className="card p-4">
        <div className="flex items-center gap-3 mb-4">
          <div className="relative flex-1 max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(0); }}
              className="input-field pl-10"
              placeholder="搜索邮箱/用户名..."
            />
          </div>
          <button onClick={loadUsers} className="btn-secondary">
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left py-3 px-3 text-gray-500 font-medium">用户</th>
                <th className="text-left py-3 px-3 text-gray-500 font-medium">邮箱</th>
                <th className="text-left py-3 px-3 text-gray-500 font-medium">角色</th>
                <th className="text-left py-3 px-3 text-gray-500 font-medium">状态</th>
                <th className="text-left py-3 px-3 text-gray-500 font-medium">配额</th>
                <th className="text-left py-3 px-3 text-gray-500 font-medium">注册时间</th>
                <th className="text-left py-3 px-3 text-gray-500 font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 text-xs font-bold">
                        {(u.display_name || u.username || "?")[0].toUpperCase()}
                      </div>
                      <span className="font-medium">{u.display_name || u.username}</span>
                      {u.is_superuser && <Shield className="w-3.5 h-3.5 text-amber-500" />}
                    </div>
                  </td>
                  <td className="py-3 px-3 text-gray-500">{u.email}</td>
                  <td className="py-3 px-3">
                    <select
                      value={u.role_id || ""}
                      onChange={(e) => handleSetRole(u.id, e.target.value)}
                      className="text-xs border border-gray-200 rounded px-2 py-1"
                    >
                      <option value="">无角色</option>
                      {roles.map((r) => (
                        <option key={r.id} value={r.id}>{r.name}</option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 px-3">
                    <span className={clsx("badge", u.is_active ? "badge-green" : "badge-red")}>
                      {u.is_active ? "活跃" : "禁用"}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-gray-500">{u.quota_used}/{u.quota_limit}</td>
                  <td className="py-3 px-3 text-gray-500">{new Date(u.created_at).toLocaleDateString()}</td>
                  <td className="py-3 px-3">
                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleToggleActive(u)}
                        className={clsx("p-1.5 rounded hover:bg-gray-100", u.is_active ? "text-red-500" : "text-green-500")}
                        title={u.is_active ? "禁用" : "启用"}
                      >
                        {u.is_active ? <Ban className="w-4 h-4" /> : <CheckCircle className="w-4 h-4" />}
                      </button>
                      <button
                        onClick={() => handleDelete(u.id)}
                        className="p-1.5 rounded hover:bg-red-50 text-gray-400 hover:text-red-500"
                        title="删除"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
            <span className="text-sm text-gray-500">
              第 {page + 1} / {totalPages} 页
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(Math.max(0, page - 1))}
                disabled={page === 0}
                className="btn-secondary text-xs"
              >
                上一页
              </button>
              <button
                onClick={() => setPage(Math.min(totalPages - 1, page + 1))}
                disabled={page >= totalPages - 1}
                className="btn-secondary text-xs"
              >
                下一页
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
