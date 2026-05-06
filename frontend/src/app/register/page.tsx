"use client";

import { useState } from "react";
import Link from "next/link";
import { ParticleCanvas, ToastProvider } from "@/components/home/ClientShell";
import { api } from "@/lib/api";
import {
  Phone, Lock, Eye, EyeOff, Sparkles,
  User, Loader2, CheckCircle2
} from "lucide-react";

export default function RegisterPage() {
  const [form, setForm] = useState({
    phone: "",
    nickname: "",
    password: "",
    confirmPassword: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [agreeTerms, setAgreeTerms] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);

  const handleChange = (field: string, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
    setError("");
  };

  const validatePhone = (phone: string) => {
    return /^1[3-9]\d{9}$/.test(phone);
  };

  const validateForm = () => {
    if (!form.phone || !form.password) {
      setError("请填写所有必填项");
      return false;
    }
    if (!validatePhone(form.phone)) {
      setError("请输入正确的11位手机号");
      return false;
    }
    if (form.password.length < 6) {
      setError("密码至少需要6个字符");
      return false;
    }
    if (form.password !== form.confirmPassword) {
      setError("两次输入的密码不一致");
      return false;
    }
    if (!agreeTerms) {
      setError("请阅读并同意隐私条款和用户协议");
      return false;
    }
    return true;
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");

    if (!validateForm()) return;

    setLoading(true);
    try {
      await api.auth.register({
        email: `${form.phone}@user.shiguang.ai`,
        username: form.phone,
        password: form.password,
        display_name: form.nickname || `用户${form.phone.slice(-4)}`,
      });

      setSuccess(true);
      setTimeout(() => {
        window.location.href = "/login";
      }, 2000);
    } catch (err: any) {
      setError(err.message || "注册失败，请稍后重试");
    } finally {
      setLoading(false);
    }
  };

  if (success) {
    return (
      <>
        <ParticleCanvas />
        <div className="glow-orb orb1" style={{ position: "fixed", width: "45vw", height: "45vw", top: "-15vh", left: "-10vw", background: "radial-gradient(circle, #4ade80, #22c55e)", opacity: 0.25, borderRadius: "50%", filter: "blur(70px)", zIndex: 0, pointerEvents: "none" }} />

        <div className="relative z-[2] min-h-screen flex items-center justify-center px-4">
          <div
            className="w-full max-w-md rounded-3xl p-12 text-center shadow-2xl"
            style={{
              background: "rgba(20, 12, 36, 0.65)",
              backdropFilter: "blur(20px)",
              border: "1px solid rgba(74, 222, 128, 0.35)",
            }}
          >
            <div className="w-20 h-20 rounded-full mx-auto mb-6 flex items-center justify-center" style={{ background: "linear-gradient(135deg, rgba(74, 222, 128, 0.3), rgba(34, 197, 94, 0.3))", border: "1px solid rgba(74, 222, 128, 0.5)" }}>
              <CheckCircle2 className="w-10 h-10 text-green-400" />
            </div>
            <h2 className="text-2xl font-bold text-white mb-3">注册成功！🎉</h2>
            <p className="text-sm text-[#cfc6f0] mb-6">欢迎加入拾光引擎，即将跳转到登录页面...</p>
            <Link href="/login" className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full text-sm font-medium text-white transition-all hover:-translate-y-0.5" style={{ background: "linear-gradient(135deg, rgba(74, 222, 128, 0.7), rgba(34, 197, 94, 0.6))", border: "1px solid rgba(74, 222, 128, 0.5)" }}>
              立即登录
              <User className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </>
    );
  }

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
          background: "radial-gradient(circle, #a855f7, #6366f1)",
          opacity: 0.22,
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
          background: "radial-gradient(circle, #ec4899, #f43f5e)",
          opacity: 0.2,
          borderRadius: "50%",
          filter: "blur(70px)",
          zIndex: 0,
          pointerEvents: "none",
        }}
      />

      <div className="relative z-[2] min-h-screen flex items-center justify-center px-4 py-8">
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
              创建账号，开启 AI 创作之旅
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
                  "radial-gradient(circle at 50% 0%, rgba(168, 85, 247, 0.15), transparent 60%)",
              }}
            />

            <div className="relative z-10">
              <div className="flex items-center gap-3 mb-6">
                <div
                  className="w-12 h-12 rounded-2xl flex items-center justify-center"
                  style={{
                    background:
                      "linear-gradient(135deg, rgba(168, 85, 247, 0.3), rgba(236, 72, 153, 0.3))",
                    border: "1px solid rgba(200, 120, 220, 0.4)",
                  }}
                >
                  <Sparkles className="w-6 h-6 text-[#d8b4fe]" />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-white">创建账号</h2>
                  <p className="text-xs text-[#aa9ed6]">填写以下信息完成注册</p>
                </div>
              </div>

              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-[#e2d9ff] mb-2 ml-1">
                    手机号码 *
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#ff98bf]/60" />
                    <input
                      type="tel"
                      value={form.phone}
                      onChange={(e) => handleChange("phone", e.target.value)}
                      placeholder="请输入11位手机号"
                      maxLength={11}
                      autoComplete="tel"
                      className="w-full pl-11 pr-4 py-3 rounded-xl text-sm text-white placeholder-white/25 outline-none transition-all duration-300 focus:ring-2 focus:ring-purple-500/40"
                      style={{
                        background: "rgba(255, 255, 255, 0.05)",
                        border: "1px solid rgba(255, 100, 150, 0.25)",
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#e2d9ff] mb-2 ml-1">
                    昵称
                  </label>
                  <div className="relative">
                    <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#ff98bf]/60" />
                    <input
                      type="text"
                      value={form.nickname}
                      onChange={(e) => handleChange("nickname", e.target.value)}
                      placeholder="选一个好听的名字吧（可选）"
                      autoComplete="nickname"
                      className="w-full pl-11 pr-4 py-3 rounded-xl text-sm text-white placeholder-white/25 outline-none transition-all duration-300 focus:ring-2 focus:ring-purple-500/40"
                      style={{
                        background: "rgba(255, 255, 255, 0.05)",
                        border: "1px solid rgba(255, 100, 150, 0.25)",
                      }}
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[#e2d9ff] mb-2 ml-1">
                    密码 *
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#ff98bf]/60" />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={form.password}
                      onChange={(e) => handleChange("password", e.target.value)}
                      placeholder="≥6位字符"
                      autoComplete="new-password"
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

                <div>
                  <label className="block text-xs font-medium text-[#e2d9ff] mb-2 ml-1">
                    确认密码 *
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-[#ff98bf]/60" />
                    <input
                      type={showPassword ? "text" : "password"}
                      value={form.confirmPassword}
                      onChange={(e) =>
                        handleChange("confirmPassword", e.target.value)
                      }
                      placeholder="再次输入密码"
                      autoComplete="new-password"
                      className="w-full pl-11 pr-4 py-3 rounded-xl text-sm text-white placeholder-white/25 outline-none transition-all duration-300 focus:ring-2 focus:ring-pink-500/40"
                      style={{
                        background: "rgba(255, 255, 255, 0.05)",
                        border: "1px solid rgba(255, 100, 150, 0.25)",
                      }}
                    />
                  </div>
                </div>

                <label className="flex items-start gap-3 cursor-pointer group p-3 rounded-xl mt-2" style={{ background: "rgba(255, 255, 255, 0.02)", border: "1px solid rgba(168, 85, 247, 0.2)" }}>
                  <input
                    type="checkbox"
                    checked={agreeTerms}
                    onChange={(e) => setAgreeTerms(e.target.checked)}
                    className="w-4 h-4 mt-0.5 rounded border-purple-500/40 bg-white/5 text-purple-500 focus:ring-purple-500/40"
                  />
                  <span className="text-xs text-[#aa9ed6] leading-relaxed group-hover:text-[#e2d9ff] transition-colors">
                    我已阅读并同意{" "}
                    <Link href="/privacy" className="text-[#d8b4fe] hover:text-[#ffcdff] underline">
                      《隐私条款》
                    </Link>{" "}
                    和{" "}
                    <Link href="/terms" className="text-[#d8b4fe] hover:text-[#ffcdff] underline">
                      《用户协议》
                    </Link>
                  </span>
                </label>

                {error && (
                  <div
                    className="px-4 py-2.5 rounded-lg text-xs text-red-300 flex items-start gap-2"
                    style={{
                      background: "rgba(220, 38, 93, 0.15)",
                      border: "1px solid rgba(220, 38, 93, 0.3)",
                    }}
                  >
                    <span className="mt-0.5">⚠️</span>
                    <span>{error}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-3.5 rounded-xl text-sm font-semibold text-white flex items-center justify-center gap-2 transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none mt-2"
                  style={{
                    background:
                      "linear-gradient(135deg, rgba(168, 85, 247, 0.8), rgba(236, 72, 153, 0.7))",
                    border: "1px solid rgba(200, 120, 220, 0.5)",
                    boxShadow: "0 10px 30px rgba(168, 85, 247, 0.3)",
                  }}
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      注册中...
                    </>
                  ) : (
                    <>
                      创建账号
                      <Sparkles className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>

              <div className="mt-6 pt-5 border-t border-white/10 text-center">
                <p className="text-xs text-[#aa9ed6]">
                  已有账号？{" "}
                  <Link
                    href="/login"
                    className="text-[#ff98bf] hover:text-[#ffcdff] font-medium transition-colors"
                  >
                    立即登录
                    <User className="w-3 h-3 inline ml-1" />
                  </Link>
                </p>
              </div>
            </div>
          </div>

          <div className="mt-6 text-center space-y-2">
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
