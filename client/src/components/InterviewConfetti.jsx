import React, { useEffect, useRef, useState } from 'react';

const BRAND_COLORS = ['#1f6b52', '#12382d', '#58a384', '#e06d26', '#f08843', '#ffe4d1'];
const DURATION_MS = 4000;
const FADE_START_MS = 3200;

export default function InterviewConfetti({ active }) {
  const canvasRef = useRef(null);
  const [fading, setFading] = useState(false);
  const [done, setDone] = useState(
    () => typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );

  useEffect(() => {
    if (!active || done) return undefined;
    if (typeof window === 'undefined') return undefined;

    const canvas = canvasRef.current;
    if (!canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let width = window.innerWidth;
    let height = window.innerHeight;

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const isMobile = width < 640;
    const count = isMobile ? 140 : 240;

    const particles = Array.from({ length: count }, (_, i) => {
      // Mix of full-width top shower and mid-screen radial bursts so the whole viewport fills
      const isBurst = i % 3 === 0;
      const x = Math.random() * width;
      const y = isBurst ? height * (0.15 + Math.random() * 0.45) : -20 - Math.random() * height * 0.35;
      const angle = isBurst ? Math.random() * Math.PI * 2 : Math.PI / 2 + (Math.random() - 0.5) * 0.8;
      const speed = isBurst ? (isMobile ? 140 : 200) + Math.random() * 220 : (isMobile ? 120 : 150) + Math.random() * 180;

      return {
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: isBurst ? Math.sin(angle) * speed - 90 : Math.abs(Math.sin(angle) * speed),
        w: 7 + Math.random() * 7,
        h: 5 + Math.random() * 5,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 6,
        tilt: Math.random() * Math.PI * 2,
        vTilt: 3 + Math.random() * 4,
        color: BRAND_COLORS[i % BRAND_COLORS.length],
        gravity: 240 + Math.random() * 120,
        drag: 0.985,
      };
    });

    const start = performance.now();
    let last = start;
    let rafId = 0;

    const tick = (now) => {
      const elapsed = now - start;
      if (elapsed >= DURATION_MS) {
        ctx.clearRect(0, 0, width, height);
        setDone(true);
        return;
      }

      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      const damping = Math.pow(0.985, dt * 60);

      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        p.vx *= damping;
        p.vy = p.vy * damping + p.gravity * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.rot += p.vRot * dt;
        p.tilt += p.vTilt * dt;

        // Recycle particles that fall off the bottom during the first 2.6s so screen stays full
        if (p.y > height + 24 && elapsed < 2600) {
          p.y = -16;
          p.x = Math.random() * width;
          p.vy = 110 + Math.random() * 160;
          p.vx = (Math.random() - 0.5) * 140;
        }

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(1, Math.cos(p.tilt));
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    const fadeTimer = setTimeout(() => setFading(true), FADE_START_MS);

    return () => {
      cancelAnimationFrame(rafId);
      clearTimeout(fadeTimer);
      window.removeEventListener('resize', resize);
    };
  }, [active, done]);

  if (!active || done) return null;

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`fixed inset-0 z-50 pointer-events-none select-none transition-opacity duration-700 ease-out ${
        fading ? 'opacity-0' : 'opacity-100'
      }`}
    />
  );
}
