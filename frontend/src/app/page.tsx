import Link from "next/link";
import { ParticleCanvas, ToastProvider } from "@/components/home/ClientShell";
import { FooterIcpLink } from "@/components/home/Interactions";
import { AuthNav } from "@/components/home/AuthNav";

export default function Home() {
  return (
    <>
      <ParticleCanvas />

      <div
        className="glow-orb orb1"
        style={{
          position: "fixed",
          width: "40vw",
          height: "40vw",
          top: "-20vh",
          left: "-10vw",
          background: "radial-gradient(circle, #ff4d7a, #a13e8a)",
          opacity: 0.3,
          borderRadius: "50%",
          filter: "blur(60px)",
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
          bottom: "-10vh",
          right: "-5vw",
          background: "radial-gradient(circle, #b5418c, #5f2b77)",
          opacity: 0.25,
          borderRadius: "50%",
          filter: "blur(60px)",
          zIndex: 0,
          pointerEvents: "none",
        }}
      />

      <div className="relative z-[2] max-w-[1400px] mx-auto px-12 pt-6 pb-12">
        <div className="flex justify-end items-center py-2 mb-8">
          <AuthNav />
        </div>

        <div className="text-center my-8 mt-16">
          <h1
            className="text-[4rem] font-extrabold mb-5 tracking-tight select-none"
            style={{
              background:
                "linear-gradient(135deg, #FFB7D2, #FF6A88, #B64587, #9F4C9E)",
              backgroundSize: "300% 300%",
              WebkitBackgroundClip: "text",
              backgroundClip: "text",
              color: "transparent",
              animation: "shiguangGradientMove 8s ease infinite",
              textShadow: "0 0 15px rgba(255, 80, 120, 0.3)",
            }}
          >
            拾光引擎·内容创作智能平台
          </h1>
          <p className="text-xl leading-relaxed max-w-[850px] mx-auto mb-3 font-normal text-[#e2d9ff]">
            ✦ 执笔可写光阴故事，开机能剪光影史诗，从字句到帧率，让灵感无需转场 ✦
          </p>
          <p
            className="text-lg font-medium tracking-wide select-none"
            style={{
              background: "linear-gradient(120deg, #fbc2d5, #d9b4ff)",
              WebkitBackgroundClip: "text",
              backgroundClip: "text",
              color: "transparent",
            }}
          >
            ⚡ 拾光引擎，写作与视听的智能中枢，贯穿你的创作全流程 ⚡
          </p>
        </div>

        <div
          className="card-grid grid gap-7 my-16 mx-0"
          style={{ gridTemplateColumns: "repeat(4, 1fr)" }}
        >
          <Link href="/dashboard?type=text" className="block group">
            <div className="card-item">
              <div
                className="card-icon text-[3.5rem] mb-5 inline-block"
                style={{
                  background: "linear-gradient(145deg, #ff9eb5, #c74b8c)",
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  color: "transparent",
                }}
              >
                <i className="fas fa-feather-alt" />
              </div>
              <h3
                className="text-[1.8rem] font-semibold mb-4"
                style={{
                  background: "linear-gradient(135deg, #ffe5f0, #ffb3cb)",
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  color: "transparent",
                }}
              >
                文学创作
              </h3>
              <p className="text-[0.95rem] leading-relaxed text-[#cfc6f0] mb-4">
                AI叙事工坊 · 从灵感火花到完整篇章，智能生成小说、文案、诗歌。让每个文字都承载光阴的重量。
              </p>
              <span className="inline-block mt-2 text-xs bg-white/10 rounded-[20px] px-[0.9rem] py-[0.2rem] text-[#ffbfdf] tracking-wide">
                #智能续写 #风格润色
              </span>
            </div>
          </Link>

          <Link href="/dashboard?type=image" className="block group">
            <div className="card-item">
              <div
                className="card-icon text-[3.5rem] mb-5 inline-block"
                style={{
                  background: "linear-gradient(145deg, #ff9eb5, #c74b8c)",
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  color: "transparent",
                }}
              >
                <i className="fas fa-palette" />
              </div>
              <h3
                className="text-[1.8rem] font-semibold mb-4"
                style={{
                  background: "linear-gradient(135deg, #ffe5f0, #ffb3cb)",
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  color: "transparent",
                }}
              >
                图像创作
              </h3>
              <p className="text-[0.95rem] leading-relaxed text-[#cfc6f0] mb-4">
                像素梦境引擎 · 文本一键绘出超现实画作，风格迁移与高清修复。光影叙事，从概念到视觉只在一念之间。
              </p>
              <span className="inline-block mt-2 text-xs bg-white/10 rounded-[20px] px-[0.9rem] py-[0.2rem] text-[#ffbfdf] tracking-wide">
                #AI绘画 #风格融合
              </span>
            </div>
          </Link>

          <Link href="/dashboard?type=audio" className="block group">
            <div className="card-item">
              <div
                className="card-icon text-[3.5rem] mb-5 inline-block"
                style={{
                  background: "linear-gradient(145deg, #ff9eb5, #c74b8c)",
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  color: "transparent",
                }}
              >
                <i className="fas fa-headphones" />
              </div>
              <h3
                className="text-[1.8rem] font-semibold mb-4"
                style={{
                  background: "linear-gradient(135deg, #ffe5f0, #ffb3cb)",
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  color: "transparent",
                }}
              >
                有声创作
              </h3>
              <p className="text-[0.95rem] leading-relaxed text-[#cfc6f0] mb-4">
                声迹实验室 · 语音合成、音乐生成与智能修音，让情绪随旋律流淌。打造沉浸式听觉记忆，重塑声音美学。
              </p>
              <span className="inline-block mt-2 text-xs bg-white/10 rounded-[20px] px-[0.9rem] py-[0.2rem] text-[#ffbfdf] tracking-wide">
                #语音克隆 #AI作曲
              </span>
            </div>
          </Link>

          <Link href="/dashboard?type=video" className="block group">
            <div className="card-item">
              <div
                className="card-icon text-[3.5rem] mb-5 inline-block"
                style={{
                  background: "linear-gradient(145deg, #ff9eb5, #c74b8c)",
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  color: "transparent",
                }}
              >
                <i className="fas fa-video" />
              </div>
              <h3
                className="text-[1.8rem] font-semibold mb-4"
                style={{
                  background: "linear-gradient(135deg, #ffe5f0, #ffb3cb)",
                  WebkitBackgroundClip: "text",
                  backgroundClip: "text",
                  color: "transparent",
                }}
              >
                影视创作
              </h3>
              <p className="text-[0.95rem] leading-relaxed text-[#cfc6f0] mb-4">
                帧间幻境引擎 · 智能脚本分镜，自动剪辑+特效匹配，让每一帧都成为流动的诗。从粗剪到成片，效率狂飙。
              </p>
              <span className="inline-block mt-2 text-xs bg-white/10 rounded-[20px] px-[0.9rem] py-[0.2rem] text-[#ffbfdf] tracking-wide">
                #智能剪辑 #AI生成视频
              </span>
            </div>
          </Link>
        </div>

        <div
          className="text-center pt-8 pb-4 mt-4 text-sm leading-relaxed"
          style={{
            borderTop: "1px solid rgba(255, 100, 130, 0.25)",
            color: "#aa9ed6",
            backdropFilter: "blur(5px)",
          }}
        >
          <p className="mb-1">
            © 2026 拾光引擎（杭州）创意科技实验室 | 拥抱每一个灵感瞬间
          </p>
          <p className="mb-1">
            <FooterIcpLink onClickMsg="京ICP备24120508号-2 | 信息备案公示系统可查">
              浙ICP备 24120508号-2
            </FooterIcpLink>
            {"  |  "}
            <a
              href="#"
              className="text-[#ff98bf] no-underline hover:text-[#ffcdff] hover:underline transition-colors"
            >
              隐私条款
            </a>
            {"  |  "}
            <a
              href="#"
              className="text-[#ff98bf] no-underline hover:text-[#ffcdff] hover:underline transition-colors"
            >
              用户协议
            </a>
          </p>
          <p className="text-xs opacity-70 mt-1">
            拾光引擎 · 内容创作智能中枢，让创作回归热爱
          </p>
        </div>
      </div>

      <ToastProvider />
    </>
  );
}
