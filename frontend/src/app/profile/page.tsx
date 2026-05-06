"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ParticleCanvas, ToastProvider } from "@/components/home/ClientShell";
import {
  User, Mail, LogOut, Settings, Shield,
  Library, Zap, Sparkles, ChevronRight,
  Calendar, Clock, Award
} from "lucide-react";

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const userData = localStorage.getItem("user");
    if (userData) {
      try {
        setUser(JSON.parse(userData));
      } catch (e) {
        router.push("/login");
      }
    } else {
      router.push("/login");
    }
    setLoading(false);
  }, [router]);

  const handleLogout = () => {
    if (confirm("确定要退出登录吗？")) {
      localStorage.removeItem("token");
      localStorage.removeItem("user");
      localStorage.removeItem("remembered_phone");
      router.push("/login");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0d0b1a]">
        <div className="text-white text-lg">加载中...</div>
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return (
    <>
      <ParticleCanvas />

      <div
        className="glow-orb orb1"
        style={{
          position: "fixed",
          width: "40vw",
          height: "40vw",
          top: "-10vh",
          right: "-5vw",
          background: "radial-gradient(circle, #a855f7, #6366f1)",
          opacity: 0.2,
          borderRadius: "50%",
          filter: "blur(70px)",
          zIndex: 0,
          pointerEvents: "none",
        }}
      />

      <div className="relative z-[2] min-h-screen">
        <div className="max-w-4xl mx-auto px-4 py-8">
          <div className="flex items-center justify-between mb-8">
            <Link
              href="/assets"
              className="text-sm text-[#aa9ed6] hover:text-[#ff98bf] transition-colors inline-flex items-center gap-1"
            >
              ← 返回工作台
            </Link>
            <h1
              className="text-2xl font-bold"
              style={{
                background:
                  "linear-gradient(135deg, #FFB7D2, #FF6A88, #B64587)",
                WebkitBackgroundClip: "text",
                WebkitTextFillColor: "transparent",
              }}
            >
              个人中心
            </h1>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-1">
              <div
                className="rounded-3xl p-6 text-center"
                style={{
                  background: "rgba(20, 12, 36, 0.65)",
                  backdropFilter: "blur(20px)",
                  border: "1px solid rgba(255, 100, 150, 0.35)",
                }}
              >
                <div
                  className="w-24 h-24 rounded-full mx-auto mb-4 flex items-center justify-center text-4xl font-bold"
                  style={{
                    background:
                      "linear-gradient(135deg, rgba(255, 100, 150, 0.3), rgba(180, 70, 140, 0.3))",
                    border: "2px solid rgba(255, 120, 180, 0.5)",
                  }}
                >
                  {(user.display_name || user.username || "U").charAt(0).toUpperCase()}
                </div>
                <h2 className="text-xl font-bold text-white mb-1">
                  {user.display_name || user.username || "用户"}
                </h2>
                <p className="text-xs text-[#aa9ed6] mb-4">
                  @{user.username || "user"}
                </p>
                <div
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs"
                  style={{
                    background: "rgba(74, 222, 128, 0.15)",
                    border: "1px solid rgba(74, 222, 128, 0.3)",
                    color: "#4ade80",
                  }}
                >
                  <Shield className="w-3 h-3" />
                  已认证用户
                </div>

                <div className="mt-6 pt-6 border-t border-white/10 space-y-3">
                  <div className="flex justify-between text-xs">
                    <span className="text-[#aa9ed6]">注册时间</span>
                    <span className="text-white/80">
                      {new Date(user.created_at).toLocaleDateString("zh-CN")}
                    </span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-[#aa9ed6]">账户状态</span>
                    <span className="text-green-400">正常</span>
                  </div>
                  <div className="flex justify-between text-xs">
                    <span className="text-[#aa9ed6]">使用配额</span>
                    <span className="text-white/80">
                      {user.quota_used || 0} / {user.quota_limit || 1000}
                    </span>
                  </div>
                </div>
              </div>

              <button
                onClick={handleLogout}
                className="w-full mt-4 py-3 rounded-xl text-sm font-medium text-red-300 flex items-center justify-center gap-2 transition-all duration-300 hover:bg-red-500/10"
                style={{
                  background: "rgba(20, 12, 36, 0.65)",
                  border: "1px solid rgba(239, 68, 68, 0.3)",
                }}
              >
                <LogOut className="w-4 h-4" />
                退出登录
              </button>
            </div>

            <div className="lg:col-span-2 space-y-6">
              <div
                className="rounded-3xl p-6"
                style={{
                  background: "rgba(20, 12, 36, 0.65)",
                  backdropFilter: "blur(20px)",
                  border: "1px solid rgba(255, 100, 150, 0.35)",
                }}
              >
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <User className="w-5 h-5 text-[#ffb7d2]" />
                  基本信息
                </h3>
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs text-[#aa9ed6] mb-1">昵称 / 显示名称</label>
                      <div className="px-4 py-2.5 rounded-xl text-sm text-white" style={{ background: "rgba(255, 255, 255, 0.05)", border: "1px solid rgba(255, 100, 150, 0.2)" }}>
                        {user.display_name || "未设置"}
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs text-[#aa9ed6] mb-1">用户名</label>
                      <div className="px-4 py-2.5 rounded-xl text-sm text-white" style={{ background: "rgba(255, 255, 255, 0.05)", border: "1px solid rgba(255, 100, 150, 0.2)" }}>
                        {user.username || "-"}
                      </div>
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs text-[#aa9ed6] mb-1">邮箱地址</label>
                    <div className="px-4 py-2.5 rounded-xl text-sm text-white flex items-center gap-2" style={{ background: "rgba(255, 255, 255, 0.05)", border: "1px solid rgba(255, 100, 150, 0.2)" }}>
                      <Mail className="w-4 h-4 text-[#ff98bf]/60" />
                      {user.email || "-"}
                    </div>
                  </div>
                </div>
              </div>

              <div
                className="rounded-3xl p-6"
                style={{
                  background: "rgba(20, 12, 36, 0.65)",
                  backdropFilter: "blur(20px)",
                  border: "1px solid rgba(255, 100, 150, 0.35)",
                }}
              >
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <Settings className="w-5 h-5 text-[#d8b4fe]" />
                  快捷操作
                </h3>
                <div className="space-y-2">
                  {[
                    { icon: Library, label: "我的资产库", href: "/assets", color: "#ffb7d2" },
                    { icon: Zap, label: "技能中心", href: "/skills", color: "#d8b4fe" },
                    { icon: Shield, label: "账号安全", href: "#", color: "#4ade80" },
                    { icon: Award, label: "使用统计", href: "#", color: "#fbbf24" },
                  ].map((item) => (
                    <Link
                      key={item.label}
                      href={item.href}
                      className="flex items-center justify-between p-3 rounded-xl transition-all duration-200 hover:bg-white/5 group"
                      style={{ border: "1px solid rgba(255, 255, 255, 0.05)" }}
                    >
                      <div className="flex items-center gap-3">
                        <item.icon className="w-5 h-5" style={{ color: item.color }} />
                        <span className="text-sm text-white/80 group-hover:text-white">{item.label}</span>
                      </div>
                      <ChevronRight className="w-4 h-4 text-white/30 group-hover:text-white/60" />
                    </Link>
                  ))}
                </div>
              </div>

              <div
                className="rounded-3xl p-6"
                style={{
                  background: "rgba(20, 12, 36, 0.65)",
                  backdropFilter: "blur(20px)",
                  border: "1px solid rgba(255, 100, 150, 0.35)",
                }}
              >
                <h3 className="text-lg font-semibold text-white mb-4 flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#fbbf24]" />
                  账户信息
                </h3>
                <div className="grid grid-cols-3 gap-4">
                  <div className="text-center p-4 rounded-xl" style={{ background: "rgba(255, 255, 255, 0.03)" }}>
                    <Calendar className="w-6 h-6 mx-auto mb-2 text-[#ff98bf]/60" />
                    <div className="text-xl font-bold text-white">
                      {Math.floor((Date.now() - new Date(user.created_at).getTime()) / (1000 * 60 * 60 * 24))}
                    </div>
                    <div className="text-xs text-[#aa9ed6] mt-1">使用天数</div>
                  </div>
                  <div className="text-center p-4 rounded-xl" style={{ background: "rgba(255, 255, 255, 0.03)" }}>
                    <Clock className="w-6 h-6 mx-auto mb-2 text-[#d8b4fe]/60" />
                    <div className="text-xl font-bold text-white">{user.quota_used || 0}</div>
                    <div className="text-xs text-[#aa9ed6] mt-1">已用配额</div>
                  </div>
                  <div className="text-center p-4 rounded-xl" style={{ background: "rgba(255, 255, 255, 0.03)" }}>
                    <Award className="w-6 h-6 mx-auto mb-2 text-[#4ade80]/60" />
                    <div className="text-xl font-bold text-white">{user.quota_limit || 1000}</div>
                    <div className="text-xs text-[#aa9ed6] mt-1">总配额</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <ToastProvider />
    </>
  );
}
