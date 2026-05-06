"use client";

import { showGlobalToast } from "./ClientShell";

export function LoginButton({ label, icon, gradient }: { label: string; icon: string; gradient?: boolean }) {
  const baseStyle: React.CSSProperties = gradient
    ? { background: "linear-gradient(135deg, rgba(180, 50, 120, 0.6), rgba(255, 70, 100, 0.5))", borderColor: "rgba(255, 120, 160, 0.8)", color: "#fff" }
    : { background: "rgba(30, 20, 45, 0.7)", borderColor: "rgba(210, 70, 140, 0.6)", color: "#f0eefc", backdropFilter: "blur(8px)" };

  return (
    <a
      href="#"
      onClick={(e) => {
        e.preventDefault();
        showGlobalToast(gradient ? `✨ 欢迎${label}拾光引擎，即将带你进入智能创作世界 ✨` : `📝 ${label}开启你的AI创作之旅，解锁全部视听魔法 📝`);
      }}
      className="px-6 py-2.5 rounded-full border text-sm font-medium cursor-pointer transition-all duration-300 hover:-translate-y-0.5 hover:shadow-lg no-underline"
      style={baseStyle}
    >
      <i className={`fas ${icon} mr-1.5`} /> {label}
    </a>
  );
}

export function FooterIcpLink({ children, onClickMsg }: { children: string; onClickMsg: string }) {
  return (
    <a
      href="#"
      onClick={(e) => {
        e.preventDefault();
        showGlobalToast(onClickMsg);
      }}
      className="text-[#ff98bf] no-underline hover:text-[#ffcdff] hover:underline transition-colors"
    >
      {children}
    </a>
  );
}
