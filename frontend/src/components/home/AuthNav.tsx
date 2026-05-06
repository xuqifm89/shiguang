"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Library, Zap, FolderOpen, User, LogOut } from "lucide-react";
import { showGlobalToast } from "./ClientShell";

const baseBtnStyle: React.CSSProperties = {
  background: "rgba(30, 20, 45, 0.7)",
  borderColor: "rgba(210, 70, 140, 0.6)",
  color: "#f0eefc",
  backdropFilter: "blur(8px)",
};

const gradientBtnStyle: React.CSSProperties = {
  background: "linear-gradient(135deg, rgba(180, 50, 120, 0.6), rgba(255, 70, 100, 0.5))",
  borderColor: "rgba(255, 120, 160, 0.8)",
  color: "#fff",
};

export function AuthNav() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const userData = localStorage.getItem("user");
      setUser(userData ? JSON.parse(userData) : null);
    } catch {}
  }, []);

  const handleLogout = useCallback(() => {
    localStorage.removeItem("token");
    localStorage.removeItem("user");
    document.cookie = "token=; path=/; max-age=0";
    setUser(null);
    router.push("/login");
  }, [router]);

  if (!mounted) {
    return (
      <div className="flex gap-3 items-center">
        <Link href="/login" className="flex items-center gap-1.5 px-5 py-2.5 rounded-full border text-sm font-medium transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-pink-500/20" style={gradientBtnStyle}>登录</Link>
        <Link href="/register" className="flex items-center gap-1.5 px-5 py-2.5 rounded-full border text-sm font-medium transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-pink-500/20" style={baseBtnStyle}>注册</Link>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex gap-3 items-center">
        <Link href="/login" className="flex items-center gap-1.5 px-5 py-2.5 rounded-full border text-sm font-medium transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-pink-500/20" style={gradientBtnStyle}>登录</Link>
        <Link href="/register" className="flex items-center gap-1.5 px-5 py-2.5 rounded-full border text-sm font-medium transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-pink-500/20" style={baseBtnStyle}>注册</Link>
      </div>
    );
  }

  return (
    <div className="flex gap-3 items-center">
      <Link href="/assets" className="flex items-center gap-1.5 px-5 py-2.5 rounded-full border text-sm font-medium transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-pink-500/20" style={baseBtnStyle}>
        <Library className="w-4 h-4" /> 资产库
      </Link>
      <Link href="/skills" className="flex items-center gap-1.5 px-5 py-2.5 rounded-full border text-sm font-medium transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-pink-500/20" style={baseBtnStyle}>
        <Zap className="w-4 h-4" /> 技能库
      </Link>
      <Link href="/projects" className="flex items-center gap-1.5 px-5 py-2.5 rounded-full border text-sm font-medium transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-pink-500/20" style={baseBtnStyle}>
        <FolderOpen className="w-4 h-4" /> 项目库
      </Link>
      <div className="relative">
        <button
          onClick={() => { showGlobalToast("👤 点击头像查看个人创作中心与账号管理 👤"); setShowUserMenu(!showUserMenu); }}
          className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer"
          style={{ background: "linear-gradient(135deg, rgba(255, 100, 150, 0.8), rgba(200, 80, 140, 0.7))", border: "1px solid rgba(255, 180, 220, 0.5)" }}
        >
          <span className="text-sm font-bold text-white">{(user.display_name || user.username || "U").charAt(0).toUpperCase()}</span>
        </button>
        {showUserMenu && (
          <div className="absolute right-0 top-full mt-2 w-40 z-50">
            <div className="rounded-xl p-1 shadow-xl" style={{ background: "rgba(20, 12, 36, 0.95)", backdropFilter: "blur(16px)", border: "1px solid rgba(255, 100, 150, 0.35)" }}>
              <Link href="/profile" className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm text-white/80 hover:text-white hover:bg-white/5 transition-colors"><User className="w-4 h-4" /> 个人中心</Link>
              <button onClick={() => { setShowUserMenu(false); handleLogout(); }} className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm text-red-300 hover:text-red-200 hover:bg-red-500/10 transition-colors"><LogOut className="w-4 h-4" /> 退出登录</button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
