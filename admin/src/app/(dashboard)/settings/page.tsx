"use client";

import { useEffect, useState, useCallback } from "react";
import { adminApi } from "@/lib/api";
import { RefreshCw, Shield, ScrollText, Play } from "lucide-react";
import clsx from "clsx";

export default function SettingsPage() {
  const [systemInfo, setSystemInfo] = useState<any>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [logTotal, setLogTotal] = useState(0);
  const [roles, setRoles] = useState<any[]>([]);
  const [permissions, setPermissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [initMsg, setInitMsg] = useState("");

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sys, logs, rolesData, permsData] = await Promise.all([
        adminApi.settings.system(),
        adminApi.settings.auditLogs({ limit: "20" }),
        adminApi.users.listRoles(),
        adminApi.users.listPermissions(),
      ]);
      setSystemInfo(sys);
      setAuditLogs(logs.items);
      setLogTotal(logs.total);
      setRoles(rolesData);
      setPermissions(permsData);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadAll(); }, [loadAll]);

  const handleInitRbac = async () => {
    if (!confirm("确定要初始化 RBAC 数据吗？如果已初始化则跳过。")) return;
    const result = await adminApi.settings.initRbac();
    setInitMsg(result.message);
    loadAll();
  };

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin w-8 h-8 border-4 border-indigo-200 border-t-indigo-600 rounded-full" /></div>;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold">系统设置</h1>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <h2 className="text-lg font-semibold mb-4">系统信息</h2>
          {systemInfo && (
            <div className="space-y-3">
              {[
                ["应用名称", systemInfo.app_name],
                ["版本", systemInfo.app_version],
                ["调试模式", systemInfo.debug ? "开启" : "关闭"],
                ["数据库", systemInfo.database_url],
                ["默认文本模型", systemInfo.default_text_model],
                ["默认图像模型", systemInfo.default_image_model],
                ["Token 有效期", `${systemInfo.jwt_expire_minutes} 分钟`],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between py-2 border-b border-gray-50">
                  <span className="text-sm text-gray-500">{label}</span>
                  <span className="text-sm font-medium">{String(value)}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold">RBAC 权限管理</h2>
            <button onClick={handleInitRbac} className="btn-primary text-xs">
              <Play className="w-3.5 h-3.5" />
              初始化
            </button>
          </div>
          {initMsg && (
            <div className="mb-3 p-2 bg-green-50 text-green-700 rounded text-sm">{initMsg}</div>
          )}
          <div className="space-y-4">
            <div>
              <h3 className="text-sm font-medium text-gray-600 mb-2">角色 ({roles.length})</h3>
              <div className="flex flex-wrap gap-2">
                {roles.map((r) => (
                  <span key={r.id} className="badge-blue">
                    <Shield className="w-3 h-3 mr-1" />
                    {r.name}
                    <span className="ml-1 opacity-60">({r.permissions?.length || 0})</span>
                  </span>
                ))}
              </div>
            </div>
            <div>
              <h3 className="text-sm font-medium text-gray-600 mb-2">权限 ({permissions.length})</h3>
              <div className="flex flex-wrap gap-1.5">
                {permissions.map((p) => (
                  <span key={p.id} className="badge-gray text-xs">{p.code}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-semibold">操作审计日志</h2>
          <span className="text-sm text-gray-500">共 {logTotal} 条</span>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100">
                <th className="text-left py-2 px-3 text-gray-500 font-medium">时间</th>
                <th className="text-left py-2 px-3 text-gray-500 font-medium">操作</th>
                <th className="text-left py-2 px-3 text-gray-500 font-medium">模块</th>
                <th className="text-left py-2 px-3 text-gray-500 font-medium">详情</th>
                <th className="text-left py-2 px-3 text-gray-500 font-medium">IP</th>
              </tr>
            </thead>
            <tbody>
              {auditLogs.map((log) => (
                <tr key={log.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="py-2 px-3 text-gray-500 text-xs">{new Date(log.created_at).toLocaleString()}</td>
                  <td className="py-2 px-3"><span className="badge-blue">{log.action}</span></td>
                  <td className="py-2 px-3 text-gray-500">{log.module}</td>
                  <td className="py-2 px-3 text-gray-500 text-xs max-w-xs truncate">{log.detail}</td>
                  <td className="py-2 px-3 text-gray-400 text-xs">{log.ip_address || "-"}</td>
                </tr>
              ))}
              {auditLogs.length === 0 && (
                <tr><td colSpan={5} className="py-8 text-center text-gray-400">暂无审计日志</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
