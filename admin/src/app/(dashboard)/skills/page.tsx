"use client";

import { useEffect, useState, useCallback } from "react";
import { adminApi } from "@/lib/api";
import { RefreshCw, Cpu } from "lucide-react";
import clsx from "clsx";

export default function SkillsPage() {
  const [skills, setSkills] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [reloadMsg, setReloadMsg] = useState("");

  const loadSkills = useCallback(async () => {
    setLoading(true);
    try {
      const data = await adminApi.skills.list();
      setSkills(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadSkills(); }, [loadSkills]);

  const handleReload = async () => {
    const result = await adminApi.skills.reload();
    setReloadMsg(result.message);
    loadSkills();
    setTimeout(() => setReloadMsg(""), 3000);
  };

  const categories = Array.from(new Set(skills.map((s) => s.category)));

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">技能管理</h1>
        <div className="flex items-center gap-3">
          <span className="text-sm text-gray-500">共 {skills.length} 个技能</span>
          <button onClick={handleReload} className="btn-primary text-xs">
            <RefreshCw className="w-3.5 h-3.5" />
            热加载
          </button>
        </div>
      </div>

      {reloadMsg && (
        <div className="p-3 bg-green-50 text-green-700 rounded-lg text-sm">{reloadMsg}</div>
      )}

      {categories.map((cat) => (
        <div key={cat} className="card p-5">
          <h2 className="text-lg font-semibold mb-3 flex items-center gap-2">
            <Cpu className="w-5 h-5 text-indigo-500" />
            {cat}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {skills
              .filter((s) => s.category === cat)
              .map((s) => (
                <div key={s.skill_id} className="border border-gray-100 rounded-lg p-3 hover:border-indigo-200 transition-colors">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-medium text-sm">{s.name}</span>
                    <span className="badge-gray text-xs">v{s.version}</span>
                  </div>
                  <p className="text-xs text-gray-500 line-clamp-2">{s.description}</p>
                  <div className="flex items-center gap-2 mt-2">
                    {s.is_builtin ? <span className="badge-blue text-xs">内置</span> : <span className="badge-green text-xs">自定义</span>}
                  </div>
                </div>
              ))}
          </div>
        </div>
      ))}
    </div>
  );
}
