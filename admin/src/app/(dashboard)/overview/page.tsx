"use client";

import { useEffect, useState } from "react";
import { adminApi } from "@/lib/api";
import { Users, FolderOpen, Cpu, Activity, TrendingUp, FileText } from "lucide-react";
import clsx from "clsx";

interface Stats {
  total_users: number;
  active_users: number;
  total_assets: number;
  total_projects: number;
  total_ai_tasks: number;
  pending_ai_tasks: number;
  total_skill_invocations: number;
  assets_by_type: Record<string, number>;
  recent_users: any[];
  recent_tasks: any[];
}

const STAT_CARDS = [
  { key: "total_users", label: "总用户数", icon: Users, color: "indigo" },
  { key: "total_assets", label: "总资产数", icon: FolderOpen, color: "emerald" },
  { key: "total_ai_tasks", label: "AI 任务数", icon: Cpu, color: "amber" },
  { key: "total_skill_invocations", label: "技能调用数", icon: Activity, color: "purple" },
] as const;

const colorMap: Record<string, string> = {
  indigo: "bg-indigo-50 text-indigo-600",
  emerald: "bg-emerald-50 text-emerald-600",
  amber: "bg-amber-50 text-amber-600",
  purple: "bg-purple-50 text-purple-600",
};

export default function OverviewPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi.dashboard.stats().then(setStats).finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full" /></div>;

  if (!stats) return <div className="text-center text-gray-500 py-12">加载失败</div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">总览</h1>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {STAT_CARDS.map((card) => (
          <div key={card.key} className="card p-5">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-500">{card.label}</p>
                <p className="text-2xl font-bold mt-1">{stats[card.key as keyof Stats] as number}</p>
              </div>
              <div className={clsx("w-10 h-10 rounded-lg flex items-center justify-center", colorMap[card.color])}>
                <card.icon className="w-5 h-5" />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <h2 className="text-lg font-semibold mb-4">资产分布</h2>
          {Object.keys(stats.assets_by_type).length === 0 ? (
            <p className="text-gray-400 text-sm">暂无数据</p>
          ) : (
            <div className="space-y-3">
              {Object.entries(stats.assets_by_type).map(([type, count]) => (
                <div key={type} className="flex items-center justify-between">
                  <span className="text-sm text-gray-600">{type}</span>
                  <div className="flex items-center gap-2">
                    <div className="w-32 bg-gray-100 rounded-full h-2">
                      <div
                        className="bg-indigo-500 h-2 rounded-full"
                        style={{ width: `${Math.min((count / stats.total_assets) * 100, 100)}%` }}
                      />
                    </div>
                    <span className="text-sm font-medium w-8 text-right">{count}</span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card p-5">
          <h2 className="text-lg font-semibold mb-4">最近注册用户</h2>
          {stats.recent_users.length === 0 ? (
            <p className="text-gray-400 text-sm">暂无数据</p>
          ) : (
            <div className="space-y-3">
              {stats.recent_users.map((u: any) => (
                <div key={u.id} className="flex items-center justify-between">
                  <div>
                    <span className="text-sm font-medium">{u.display_name || u.username}</span>
                    <span className="text-xs text-gray-400 ml-2">{u.email}</span>
                  </div>
                  <span className={clsx("badge", u.is_active ? "badge-green" : "badge-gray")}>
                    {u.is_active ? "活跃" : "禁用"}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card p-5">
        <h2 className="text-lg font-semibold mb-4">最近 AI 任务</h2>
        {stats.recent_tasks.length === 0 ? (
          <p className="text-gray-400 text-sm">暂无数据</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100">
                  <th className="text-left py-2 px-3 text-gray-500 font-medium">任务 ID</th>
                  <th className="text-left py-2 px-3 text-gray-500 font-medium">模型</th>
                  <th className="text-left py-2 px-3 text-gray-500 font-medium">状态</th>
                  <th className="text-left py-2 px-3 text-gray-500 font-medium">创建时间</th>
                </tr>
              </thead>
              <tbody>
                {stats.recent_tasks.map((t: any) => (
                  <tr key={t.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="py-2 px-3 font-mono text-xs">{t.id.toString().slice(0, 8)}...</td>
                    <td className="py-2 px-3">{t.model}</td>
                    <td className="py-2 px-3">
                      <span className={clsx("badge", statusColor(t.status))}>{t.status}</span>
                    </td>
                    <td className="py-2 px-3 text-gray-500">{new Date(t.created_at).toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

function statusColor(status: string) {
  switch (status) {
    case "completed": return "badge-green";
    case "pending": return "badge-yellow";
    case "running": return "badge-blue";
    case "failed": return "badge-red";
    default: return "badge-gray";
  }
}
