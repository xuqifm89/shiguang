"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ParticleCanvas, ToastProvider } from "@/components/home/ClientShell";
import {
  Library, Zap, FolderOpen, PlusCircle, Sparkles,
  Feather, Image as ImageIcon, Music, Video,
  ArrowRight, User, LogOut
} from "lucide-react";

const creativeTypes = {
  text: {
    icon: Feather,
    title: "文学创作",
    description: "AI叙事工坊 · 从灵感火花到完整篇章，智能生成小说、文案、诗歌",
    tags: ["#智能续写", "#风格润色"],
    color: "from-pink-400 to-rose-500"
  },
  image: {
    icon: ImageIcon,
    title: "图像创作",
    description: "像素梦境引擎 · 文本一键绘出超现实画作，风格迁移与高清修复",
    tags: ["#AI绘画", "#风格融合"],
    color: "from-purple-400 to-violet-500"
  },
  audio: {
    icon: Music,
    title: "有声创作",
    description: "声迹实验室 · 语音合成、音乐生成与智能修音，让情绪随旋律流淌",
    tags: ["#语音克隆", "#AI作曲"],
    color: "from-blue-400 to-cyan-500"
  },
  video: {
    icon: Video,
    title: "影视创作",
    description: "帧间幻境引擎 · 智能脚本分镜，自动剪辑+特效匹配，让每一帧都成为流动的诗",
    tags: ["#智能剪辑", "#AI生成视频"],
    color: "from-orange-400 to-red-500"
  }
};

export default function DashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [creativeType, setCreativeType] = useState<string | null>(null);
  const [showUserMenu, setShowUserMenu] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const userData = localStorage.getItem("user");
    if (userData) {
      try { setUser(JSON.parse(userData)); } catch (e) { router.push("/login"); }
    } else { router.push("/login"); }

    const params = new URLSearchParams(window.location.search);
    const type = params.get("type") as keyof typeof creativeTypes | null;
    if (type && creativeTypes[type]) setCreativeType(type);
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

  if (loading) return <div className="min-h-screen flex items-center justify-center bg-[#0d0b1a]"><div className="text-white">加载中...</div></div>;
  if (!user) return null;

  return (
    <>
      <ParticleCanvas />
      <div className="glow-orb orb1" style={{ position: "fixed", width: "40vw", height: "40vw", top: "-20vh", left: "-10vw", background: "radial-gradient(circle, #ff4d7a, #a13e8a)", opacity: 0.3, borderRadius: "50%", filter: "blur(60px)", zIndex: 0, pointerEvents: "none" }} />
      <div className="glow-orb orb2" style={{ position: "fixed", width: "50vw", height: "50vw", bottom: "-10vh", right: "-5vw", background: "radial-gradient(circle, #b5418c, #5f2b77)", opacity: 0.25, borderRadius: "50%", filter: "blur(60px)", zIndex: 0, pointerEvents: "none" }} />

      <div className="relative z-[2] min-h-screen">
        <div className="max-w-[1400px] mx-auto px-12 pt-6 pb-12">
          <div className="flex justify-between items-center py-2 mb-12">
            <Link href="/" className="group">
              <h1 className="text-2xl font-extrabold tracking-tight select-none transition-transform duration-300 group-hover:scale-105" style={{ background: "linear-gradient(135deg, #FFB7D2, #FF6A88, #B64587, #9F4C9E)", backgroundSize: "300% 300%", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", animation: "shiguangGradientMove 8s ease infinite" }}>
                ✨ 拾光引擎·内容创作智能平台
              </h1>
            </Link>
            <div className="flex gap-3 items-center">
              {user ? (
                <>
                  <Link href="/assets" className="flex items-center gap-1.5 px-5 py-2.5 rounded-full border text-sm font-medium transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-pink-500/20" style={{ background: "rgba(30, 20, 45, 0.7)", borderColor: "rgba(210, 70, 140, 0.6)", color: "#f0eefc", backdropFilter: "blur(8px)" }}>
                    <Library className="w-4 h-4" /> 资产库
                  </Link>
                  <Link href="/skills" className="flex items-center gap-1.5 px-5 py-2.5 rounded-full border text-sm font-medium transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-pink-500/20" style={{ background: "rgba(30, 20, 45, 0.7)", borderColor: "rgba(210, 70, 140, 0.6)", color: "#f0eefc", backdropFilter: "blur(8px)" }}>
                    <Zap className="w-4 h-4" /> 技能库
                  </Link>
                  <Link href="/projects" className="flex items-center gap-1.5 px-5 py-2.5 rounded-full border text-sm font-medium transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-pink-500/20" style={{ background: "rgba(30, 20, 45, 0.7)", borderColor: "rgba(210, 70, 140, 0.6)", color: "#f0eefc", backdropFilter: "blur(8px)" }}>
                    <FolderOpen className="w-4 h-4" /> 项目库
                  </Link>
                  <div className="relative">
                    <button onClick={() => setShowUserMenu(!showUserMenu)} className="w-9 h-9 rounded-full flex items-center justify-center cursor-pointer transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-pink-500/20" style={{ background: "linear-gradient(135deg, rgba(255, 100, 150, 0.8), rgba(200, 80, 140, 0.7))", border: "1px solid rgba(255, 180, 220, 0.5)" }}>
                      <span className="text-sm font-bold text-white">{(user.display_name || user.username || "U").charAt(0).toUpperCase()}</span>
                    </button>
                    {showUserMenu && (
                      <div className="absolute right-0 top-full mt-2 w-40 z-50">
                        <div className="rounded-xl p-1 shadow-xl" style={{ background: "rgba(20, 12, 36, 0.95)", backdropFilter: "blur(16px)", border: "1px solid rgba(255, 100, 150, 0.35)" }}>
                          <Link href="/profile" className="flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm text-white/80 hover:text-white hover:bg-white/5 transition-colors"><User className="w-4 h-4" /> 个人中心</Link>
                          <button onClick={handleLogout} className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-sm text-red-300 hover:text-red-200 hover:bg-red-500/10 transition-colors"><LogOut className="w-4 h-4" /> 退出登录</button>
                        </div>
                      </div>
                    )}
                  </div>
                </>
              ) : (
                <>
                  <Link href="/login" className="flex items-center gap-1.5 px-5 py-2.5 rounded-full border text-sm font-medium transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-pink-500/20" style={{ background: "linear-gradient(135deg, rgba(180, 50, 120, 0.6), rgba(255, 70, 100, 0.5))", borderColor: "rgba(255, 120, 160, 0.8)", color: "#fff" }}>
                    登录
                  </Link>
                  <Link href="/register" className="flex items-center gap-1.5 px-5 py-2.5 rounded-full border text-sm font-medium transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg hover:shadow-pink-500/20" style={{ background: "rgba(30, 20, 45, 0.7)", borderColor: "rgba(210, 70, 140, 0.6)", color: "#f0eefc", backdropFilter: "blur(8px)" }}>
                    注册
                  </Link>
                </>
              )}
            </div>
          </div>

          <div className="text-center my-8 mt-16">
            <h2 className="text-[3rem] font-extrabold mb-4 tracking-tight select-none" style={{ background: "linear-gradient(135deg, #FFB7D2, #FF6A88, #B64587, #9F4C9E)", backgroundSize: "300% 300%", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", animation: "shiguangGradientMove 8s ease infinite", textShadow: "0 0 15px rgba(255, 80, 120, 0.3)" }}>
              创作工作台
            </h2>
            <p className="text-xl leading-relaxed max-w-[700px] mx-auto font-normal text-[#e2d9ff]">✦ 选择你的创作方式，开启灵感之旅 ✦</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 max-w-5xl mx-auto my-16">
            {[
              { href: "/projects", icon: FolderOpen, title: "打开已有项目", desc: "继续未完成的创作旅程，查看和管理你的所有项目", bg: "#ffb7d2", grad: "linear-gradient(145deg, #ffb7d2, #ff6b95)", btnText: "进入项目列表" },
              { href: "/projects", icon: PlusCircle, title: "新建项目", desc: "从零开始创建新的创作项目，设置项目基础信息", bg: "#d8b4fe", grad: "linear-gradient(145deg, #d8b4fe, #a855f7)", btnText: "创建新项目" },
              { href: creativeType ? `/workspace/${creativeType}` : "/", icon: creativeType ? creativeTypes[creativeType as keyof typeof creativeTypes].icon : Sparkles, title: creativeType ? creativeTypes[creativeType as keyof typeof creativeTypes].title : "单项创作", desc: creativeType ? creativeTypes[creativeType as keyof typeof creativeTypes].description : "快速进入单项创作模式，直接开始创作", bg: creativeType ? (creativeType === "text" ? "#ffb7d2" : creativeType === "image" ? "#d8b4fe" : creativeType === "audio" ? "#93c5fd" : "#fbbf24") : "#fbbf24", grad: creativeType ? undefined : "linear-gradient(145deg, #fbbf24, #f59e0b)", btnText: "开始创作" }
            ].map((card, idx) => (
              <Link key={idx} href={card.href} className="group block">
                <div className="card-item h-full flex flex-col items-center justify-center p-10 text-center">
                  <div className="card-icon text-[4rem] mb-6 inline-block" style={{ background: card.grad || `linear-gradient(145deg, ${card.bg}, ${card.bg}dd)`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>
                    <card.icon className="w-full h-full" strokeWidth={1.5} />
                  </div>
                  <h3 className="text-[1.8rem] font-semibold mb-4" style={{ background: card.grad?.replace("145deg", "135deg") || `linear-gradient(135deg, ${card.bg}40, ${card.bg})`, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent" }}>{card.title}</h3>
                  <p className="text-[0.95rem] leading-relaxed text-[#cfc6f0] mb-5">{card.desc}</p>
                  <span className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-sm font-medium transition-all duration-300 group-hover:-translate-y-0.5" style={{ background: `${card.bg}26`, border: `1px solid ${card.bg}66`, color: card.bg }}>{card.btnText}<ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" /></span>
                </div>
              </Link>
            ))}
          </div>

          <div className="text-center pt-8 pb-4 mt-4 text-sm leading-relaxed" style={{ borderTop: "1px solid rgba(255, 100, 130, 0.25)", color: "#aa9ed6" }}>
            <p>© 2026 拾光引擎 · 杭州创意科技实验室 | 拥抱每一个灵感瞬间</p>
          </div>
        </div>
      </div>
      <ToastProvider />
    </>
  );
}
