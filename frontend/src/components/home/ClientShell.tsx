"use client";

import { useEffect, useRef, useState, useCallback } from "react";

let toastFn: ((msg: string) => void) | null = null;

export function showGlobalToast(msg: string) {
  toastFn?.(msg);
}

export function ParticleCanvas() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const mountedRef = useRef(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || mountedRef.current) return;
    mountedRef.current = true;

    const ctx = canvas.getContext("2d");
    if (!ctx) {
      mountedRef.current = false;
      return;
    }

    let width = window.innerWidth;
    let height = window.innerHeight;
    let animId: number = 0;
    let isRunning = true;

    interface Particle {
      x: number; y: number; size: number;
      speedX: number; speedY: number;
      color: string;
    }

    const particles: Particle[] = [];
    const PARTICLE_COUNT = 80;

    function resize() {
      if (!canvas) return;
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = width;
      canvas.height = height;
    }

    function createParticle() {
      const hue = Math.random() * 30 + 300;
      return {
        x: Math.random() * width,
        y: Math.random() * height,
        size: Math.random() * 2.5 + 1,
        speedX: (Math.random() - 0.5) * 0.35,
        speedY: (Math.random() - 0.5) * 0.25 + Math.random() * 0.15,
        color: `hsla(${hue}, 85%, 65%, ${Math.random() * 0.45 + 0.25})`,
      };
    }

    function initParticles() {
      particles.length = 0;
      for (let i = 0; i < PARTICLE_COUNT; i++) {
        particles.push(createParticle());
      }
    }

    function animate() {
      if (!isRunning || !ctx) return;

      ctx.clearRect(0, 0, width, height);

      ctx.fillStyle = "rgba(15, 10, 30, 0.15)";
      ctx.fillRect(0, 0, width, height);

      const time = Date.now() / 3500;
      const glowX = width / 2 + Math.sin(time) * 50;
      const glowY = height / 2 + Math.cos(time * 0.7) * 35;

      try {
        const radGrd = ctx.createRadialGradient(glowX, glowY, 40, glowX - 30, glowY - 20, 250);
        radGrd.addColorStop(0, "rgba(255, 90, 140, 0.08)");
        radGrd.addColorStop(0.7, "rgba(170, 60, 150, 0.04)");
        radGrd.addColorStop(1, "rgba(70, 20, 100, 0)");
        ctx.fillStyle = radGrd;
        ctx.fillRect(0, 0, width, height);
      } catch (e) {
        ignore: true;
      }

      for (const p of particles) {
        p.x += p.speedX;
        p.y += p.speedY;
        if (p.x < -20) p.x = width + 20;
        if (p.x > width + 20) p.x = -20;
        if (p.y < -20) p.y = height + 20;
        if (p.y > height + 20) p.y = -20;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fillStyle = p.color;
        ctx.fill();

        ctx.beginPath();
        ctx.arc(p.x - 0.6, p.y - 0.6, p.size * 0.22, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255, 220, 235, 0.7)";
        ctx.fill();
      }

      animId = requestAnimationFrame(animate);
    }

    resize();
    initParticles();
    animate();

    const handleResize = () => { resize(); };

    window.addEventListener("resize", handleResize, { passive: true });

    return () => {
      isRunning = false;
      mountedRef.current = false;
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", handleResize);

      try {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        canvas.width = 0;
        canvas.height = 0;
      } catch (e) {
        ignore: true;
      }

      particles.length = 0;
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="fixed inset-0 pointer-events-none"
      style={{ zIndex: 0 }}
    />
  );
}

export function ToastProvider() {
  const [toast, setToast] = useState({ message: "", visible: false });
  const timerRef = useRef<number | null>(null);

  const show = useCallback((message: string) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setToast({ message, visible: true });
    timerRef.current = window.setTimeout(() => {
      setToast(prev => ({ ...prev, visible: false }));
    }, 2200);
  }, []);

  useEffect(() => {
    toastFn = show;
    return () => { toastFn = null; };
  }, [show]);

  return (
    <div
      role="status"
      aria-live="polite"
      className={`fixed bottom-8 left-1/2 -translate-x-1/2 z-[100] px-6 py-2.5 rounded-full text-sm font-medium backdrop-blur-md border shadow-lg transition-all duration-500 ${
        toast.visible ? "opacity-100 translate-y-0" : "opacity-0 translate-y-4 pointer-events-none"
      }`}
      style={{
        background: "rgba(150, 40, 120, 0.9)",
        color: "#fff3e6",
        fontFamily: "'Inter', sans-serif",
        borderColor: "rgba(255, 100, 150, 0.6)",
        boxShadow: "0 10px 40px rgba(0, 0, 0, 0.3)",
      }}
    >
      {toast.message}
    </div>
  );
}

function ignore(_: unknown): void {}
