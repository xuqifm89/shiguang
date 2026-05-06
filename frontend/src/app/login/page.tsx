"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { ParticleCanvas, ToastProvider } from "@/components/home/ClientShell";
import { api } from "@/lib/api";
import {
  Mail, Lock, Eye, EyeOff, ArrowRight, Sparkles,
  User, Loader2
} from "lucide-react";

export default function LoginPage() {
  const [account, setAccount] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    const savedAccount = localStorage.getItem("remembered_account");
    if (savedAccount) {
      setAccount(savedAccount);
      setRememberMe(true);
    }
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!account || !password) {
      setError("请填写账号和密码");
      return;
    }

    if (!agreeTerms) {
      setError("请阅读并同意隐私条款和用户协议");
      return;
    }

    setLoading(true);
    try {
      const email = account.includes("@") ? account : `${account}@user.shiguang.ai`;
      const data = await api.auth.login({ email, password });

      localStorage.setItem("token", data.access_token);
      localStorage.setItem("user", JSON.stringify(data.user));
      document.cookie = `token=${data.access_token}; path=/; max-age=${60 * 60 * 24 * 7}; SameSite=Lax`;

      if (rememberMe) {
        localStorage.setItem("remembered_account", account);
      } else {
        localStorage.removeItem("remembered_account");
      }

      window.location.href = "/dashboard";
    } catch (err: any) {
      setError(err.message || "登录失败，请检查账号和密码");
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <ParticleCanvas />

      <div
        className="glow-orb orb1"
        style={{
          position: "fixed",
          width: "45vw",
          height: "45vw",
          top: "-15vh",
          left: "-10vw",
          background: "radial-gradient(circle, #ff4d7a, #a13e8a)",
          opacity: 0.25,
          borderRadius: "50%",
          filter: "blur(70px)",
          zIndex: 0,
          pointerEvents: "none",
        }}
      />
      <div
        className="glow-orb orb2"
        style={{
          position: "fixed",
          width: "50vw",
          height: "50vw",
          bottom: "-15vh",
          right: "-10vw",
          background: "radial-gradient(circle, #b5418c, #5f2b77)",
          opacity: 0.22,
          borderRadius: "50%",
          filter: "blur(70px)",
          zIndex: 0,
          pointerEvents: "none",
        }}
      />

      <div className="relative z-[2] min-h-screen flex items-center justify-center px-4">
        <div className="w-full max-w-md">
          <div className="text-center mb-8">
            <Link href="/" className="inline-block group">
              <h1
                className="text-3xl font-extrabold tracking-tight select-none mb-2 transition-transform duration-300 group-hover:scale-105"
                style={{
                  background:
                    "linear-gradient(135deg, #FFB7D2, #FF6A88, #B64587, #9F4C9E)",
                  backgroundSize: "300% 300%",
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  color: "transparent",
                  animation: "shiguangGradientMove 8s ease infinite",
                }}
              >
                ✨ 拾光引擎·内容创作智能平台
              </h1>
            </Link>
            <p className="text-sm text-[#cfc6f0] mt-2">
              欢迎回来，继续你的创作之旅
            </p>
          </div>

          <div
            className="rounded-3xl p-8 shadow-2xl relative overflow-hidden"
            style={{
              background: "rgba(20, 12, 36, 0.65)",
              backdropFilter: "blur(20px)",
              border: "1px solid rgba(255, 100, 150, 0.35)",
              boxShadow:
                "0 25px 50px rgba(0, 0, 0, 0.4), 0 0 0 1px rgba(255, 80, 120, 0.15) inset",
            }}
          >
            <div
              className="absolute top-0 left-0 w-full h-full opacity-30 pointer-events-none"
              style={{
                background:
                  "radial-gradient(circle at 50% 0%, rgba(255, 80, 140, 0.15), transparent 60%)",
              }}
            />

            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-6">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center"
                  style={{
                    background:
                      "linear-gradient(135deg, rgba(255, 100, 150, 0.3), rgba(180, 70, 140, 0.3))",
                    border: "1px solid rgba(255, 120, 180, 0.4)",
                  }}
                >
                  <User className="w-6 h-6 text-[#ffb7d2]" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">账号登录</h2>
                  <p className="text-xs text-[#aa9ed6]">输入邮箱或账号和密码以访问工作台</p>
                </div>
              </div>

              <form onSubmit={handleLogin} className="space-y-5">
                <div>
                  <label className="block text-xs font-medium text-[#e2d9ff] mb-2 ml-1">
                    邮箱 / 账号
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#ff98bf]/60" />
                    <input
                      type="text"
                      value={account}
                      onChange={(e) => setAccount(e.target.value)}
                      placeholder="输入邮箱或用户名"
                      autoComplete="email"
                      className="w-full pl-11 pr-4 py-3 rounded-xl text-sm text-white placeholder-white/25 outline-none transition-all duration-300 focus:ring-2 focus:ring-pink-500/40"
                      style={{
                        background: "rgba(255, 255, 255, 0.05)",
                        border: "1px solid rgba(255, 100, 150, 0.25)",
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#e2d9ff] mb-2 ml-1">
                    密码
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#ff98bf]/60" />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••"
                      autoComplete="current-password"
                      className="w-full pl-11 pr-12 py-3 rounded-xl text-sm text-white placeholder-white/25 outline-none transition-all duration-300 focus:ring-2 focus:ring-pink-500/40"
                      style={{
                        background: "rgba(255, 255, 255, 0.05)",
                        border: "1px solid rgba(255, 100, 150, 0.25)",
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-white/30 hover:text-[#ff98bf] transition-colors"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between">
                  <label className="flex items-center gap-2 cursor-pointer group">
                    <input
                      type="checkbox"
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      className="w-4 h-4 rounded border-pink-500/40 bg-white/5 text-pink-500 focus:ring-pink-500/40"
                    />
                    <span className="text-xs text-[#aa9ed6] group-hover:text-[#e2d9ff] transition-colors">
                      记住我
                    </span>
                  </label>
                  <Link
                    href="/forgot-password"
                    className="text-xs text-[#ff98bf] hover:text-[#ffcdff] transition-colors"
                  >
                    忘记密码？
                  </Link>
                </div>

                <label className="flex items-start gap-3 cursor-pointer group p-3 rounded-xl" style={{ background: "rgba(255, 255, 255, 0.02)", border: "1px solid rgba(255, 100, 150, 0.15)" }}>
                  <input
                    type="checkbox"
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                    className="w-4 h-4 mt-0.5 rounded border-pink-500/40 bg-white/5 text-pink-500 focus:ring-pink-500/40"
                  />
                  <span className="text-xs text-[#aa9ed6] leading-relaxed group-hover:text-[#e2d9ff] transition-colors">
                    我已阅读并同意{" "}
                    <Link href="/privacy" className="text-[#ff98bf] hover:text-[#ffcdff] underline">
                      《隐私条款》
                    </Link>{" "}
                    和{" "}
                    <Link href="/terms" className="text-[#ff98bf] hover:text-[#ffcdff] underline">
                      《用户协议》
                    </Link>
                  </span>
                </label>

                {error && (
                  <div
                    className="px-4 py-2.5 rounded-lg text-xs text-red-300"
                    style={{
                      background: "rgba(220, 38, 93, 0.15)",
                      border: "1px solid rgba(220, 38, 93, 0.3)",
                    }}
                  >
                    ⚠️ {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none"
                  style={{
                    background:
                      "linear-gradient(135deg, rgba(220, 50, 120, 0.8), rgba(255, 80, 120, 0.7))",
                    border: "1px solid rgba(255, 120, 180, 0.5)",
                    boxShadow: "0 10px 30px rgba(220, 50, 120, 0.3)",
                  }}
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      登录中...
                    </>
                  ) : (
                    <>
                      登录
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-white/10 text-center">
                <p className="text-xs text-[#aa9ed6]">
                  还没有账号？{" "}
                  <Link
                    href="/register"
                    className="text-[#ff98bf] hover:text-[#ffcdff] font-medium transition-colors"
                  >
                    立即注册
                    <Sparkles className="w-3 h-3 inline ml-1" />
                  </Link>
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 text-center">
            <Link
              href="/"
              className="text-xs text-white/30 hover:text-[#ff98bf] transition-colors inline-flex items-center gap-1"
            >
              ← 返回首页
            </Link>
          </div>
        </div>
      </div>

      <ToastProvider />
    </>
  );
}
