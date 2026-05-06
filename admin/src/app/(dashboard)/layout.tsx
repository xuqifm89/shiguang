"use client";

import { useEffect, useState } from "react";
import { useRouter, usePathname } from "next/navigation";
import {
  LayoutDashboard, Users, FolderOpen, Cpu, Settings,
  LogOut, Sparkles, ChevronDown, Activity
} from "lucide-react";
import Link from "next/link";
import clsx from "clsx";

const NAV_ITEMS = [
  { href: "/overview", label: "总览", icon: LayoutDashboard },
  { href: "/users", label: "用户管理", icon: Users },
  { href: "/assets", label: "资产管理", icon: FolderOpen },
  { href: "/ai", label: "AI 监控", icon: Activity },
  { href: "/skills", label: "技能管理", icon: Cpu },
  { href: "/settings", label: "系统设置", icon: Settings },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<any>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("admin_token");
    const userData = localStorage.getItem("admin_user");
    if (!token) {
      router.replace("/login");
      return;
    }
    if (userData) {
      try { setUser(JSON.parse(userData)); } catch {}
    }
  }, [router]);

  const handleLogout = () => {
    localStorage.removeItem("admin_token");
    localStorage.removeItem("admin_user");
    document.cookie = "admin_token=; path=/; max-age=0";
    router.push("/login");
  };

  if (!user) return null;

  return (
    <div className="flex h-screen overflow-hidden">
      <aside
        className={clsx(
          "flex flex-col border-r border-gray-200 bg-white transition-all duration-200",
          sidebarOpen ? "w-60" : "w-16"
        )}
      >
        <div className="flex items-center gap-2 px-4 h-14 border-b border-gray-200">
          <Sparkles className="w-6 h-6 text-indigo-600 shrink-0" />
          {sidebarOpen && <span className="font-bold text-lg">拾光管理</span>}
        </div>

        <nav className="flex-1 py-2 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href || pathname.startsWith(item.href + "/");
            return (
              <Link
                key={item.href}
                href={item.href}
                className={clsx(
                  "flex items-center gap-3 mx-2 px-3 py-2 rounded-lg text-sm transition-colors",
                  active
                    ? "bg-indigo-50 text-indigo-700 font-medium"
                    : "text-gray-600 hover:bg-gray-100 hover:text-gray-900"
                )}
              >
                <item.icon className="w-5 h-5 shrink-0" />
                {sidebarOpen && <span>{item.label}</span>}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-gray-200 p-3">
          <button
            onClick={handleLogout}
            className="flex items-center gap-3 w-full px-3 py-2 rounded-lg text-sm text-gray-600 hover:bg-red-50 hover:text-red-700 transition-colors"
          >
            <LogOut className="w-5 h-5 shrink-0" />
            {sidebarOpen && <span>退出登录</span>}
          </button>
        </div>
      </aside>

      <main className="flex-1 flex flex-col overflow-hidden">
        <header className="flex items-center justify-between h-14 px-6 border-b border-gray-200 bg-white">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="text-gray-500 hover:text-gray-700"
          >
            <ChevronDown className={clsx("w-5 h-5 transition-transform", sidebarOpen ? "rotate-0" : "-rotate-90")} />
          </button>
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-500">{user.display_name || user.email}</span>
            <span className="badge-blue">管理员</span>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-6">
          {children}
        </div>
      </main>
    </div>
  );
}
