"use client";

import { useEffect, useState, useCallback } from "react";
import { adminApi } from "@/lib/api";
import { Search, RefreshCw, Activity } from "lucide-react";
import clsx from "clsx";

function statusColor(status: string) {
  switch (status) {
    case "completed": return "badge-green";
    case "pending": return "badge-yellow";
    case "running": return "badge-blue";
    case "failed": return "badge-red";
    default: return "badge-gray";
  }
}

export default function AIPage() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage] = useState(0);
  const pageSize = 20;

  const loadTasks = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = { limit: String(pageSize), offset: String(page * pageSize) };
      if (statusFilter) params.status = statusFilter;
      const data = await adminApi.ai.listTasks(params);
      setTasks(data.items);
      setTotal(data.total);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, page]);

  const loadStats = useCallback(async () => {
    const data = await adminApi.ai.stats();
    setStats(data);
  }, []);

  useEffect(() => { loadTasks(); }, [loadTasks]);
  useEffect(() => { loadStats(); }, [loadStats]);

  const totalPages = Math.ceil(total / pageSize);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">AI 任务监控</h1>
        <button onClick={() => { loadTasks(); loadStats(); }} className="btn-secondary">
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-4">
          {[
            { label: "总任务", value: stats.total, color: "bg-gray-50 text-gray-700" },
            { label: "等待中", value: stats.by_status?.pending || 0, color: "bg-yellow-50 text-yellow-700" },
            { label: "运行中", value: stats.by_status?.running || 0, color: "bg-blue-50 text-blue-700" },
            { label: "已完成", value: stats.by_status?.completed || 0, color: "bg-green-50 text-green-700" },
            { label: "失败", value: stats.by_status?.failed || 0, color: "bg-red-50 text-red-700" },
          ].map((s) => (
            <div key={s.label} className={clsx("card p-4", s.color)}>
              <p className="text-xs opacity-70">{s.label}</p>
              <p className="text-xl font-bold mt-1">{s.value}</p>
            </div>
          ))}
        </div>
      )}

      {stats?.by_model && Object.keys(stats.by_model).length > 0 && (
        <div className="card p-5">
          <h2 className="text-lg font-semibold mb-3">模型使用分布</h2>
          <div className="space-y-2">
            {Object.entries(stats.by_model).map(([model, count]: [string, any]) => (
              <div key={model} className="flex items-center justify-between">
                <span className="text-sm text-gray-600">{model}</span>
                <div className="flex items-center gap-2">
                  <div className="w-32 bg-gray-100 rounded-full h-2">
                    <div className="bg-indigo-500 h-2 rounded-full" style={{ width: `${Math.min((count / stats.total) * 100, 100)}%` }} />
                  </div>
                  <span className="text-sm font-medium w-8 text-right">{count}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="card p-4">
        <div className="flex items-center gap-3 mb-4">
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}
            className="input-field w-32"
          >
            <option value="">全部状态</option>
            <option value="pending">等待中</option>
            <option value="running">运行中</option>
            <option value="completed">已完成</option>
            <option value="failed">失败</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left py-3 px-3 text-gray-500 font-medium">任务 ID</th>
                <th className="text-left py-3 px-3 text-gray-500 font-medium">用户</th>
                <th className="text-left py-3 px-3 text-gray-500 font-medium">模型</th>
                <th className="text-left py-3 px-3 text-gray-500 font-medium">状态</th>
                <th className="text-left py-3 px-3 text-gray-500 font-medium">Token 输入</th>
                <th className="text-left py-3 px-3 text-gray-500 font-medium">Token 输出</th>
                <th className="text-left py-3 px-3 text-gray-500 font-medium">耗时</th>
                <th className="text-left py-3 px-3 text-gray-500 font-medium">创建时间</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((t) => (
                <tr key={t.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="py-3 px-3 font-mono text-xs">{t.id.toString().slice(0, 8)}...</td>
                  <td className="py-3 px-3 text-gray-500 text-xs">{t.user_email || t.user_id.toString().slice(0, 8)}</td>
                  <td className="py-3 px-3">{t.model}</td>
                  <td className="py-3 px-3"><span className={clsx("badge", statusColor(t.status))}>{t.status}</span></td>
                  <td className="py-3 px-3 text-gray-500">{t.tokens_input ?? "-"}</td>
                  <td className="py-3 px-3 text-gray-500">{t.tokens_output ?? "-"}</td>
                  <td className="py-3 px-3 text-gray-500">{t.duration_ms ? `${(t.duration_ms / 1000).toFixed(1)}s` : "-"}</td>
                  <td className="py-3 px-3 text-gray-500">{new Date(t.created_at).toLocaleString()}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4 pt-4 border-t border-gray-100">
            <span className="text-sm text-gray-500">第 {page + 1} / {totalPages} 页</span>
            <div className="flex gap-2">
              <button onClick={() => setPage(Math.max(0, page - 1))} disabled={page === 0} className="btn-secondary text-xs">上一页</button>
              <button onClick={() => setPage(Math.min(totalPages - 1, page + 1))} disabled={page >= totalPages - 1} className="btn-secondary text-xs">下一页</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
