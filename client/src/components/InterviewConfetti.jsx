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

    const count = width < 640 ? 45 : 75;
    const particles = Array.from({ length: count }, (_, i) => {
      const fromLeft = i % 2 === 0;
      const spreadAngle = fromLeft
        ? (-Math.PI / 3) + (Math.random() * 0.55 - 0.2)
        : (-2 * Math.PI / 3) + (Math.random() * 0.55 - 0.35);
      const speed = (width < 640 ? 6 : 8) + Math.random() * 7;
      return {
        x: fromLeft ? width * (0.12 + Math.random() * 0.2) : width * (0.68 + Math.random() * 0.2),
        y: height * (0.18 + Math.random() * 0.12),
        vx: Math.cos(spreadAngle) * speed,
        vy: Math.sin(spreadAngle) * speed - Math.random() * 2,
        w: 6 + Math.random() * 5,
        h: 4 + Math.random() * 4,
        rot: Math.random() * Math.PI * 2,
        vRot: (Math.random() - 0.5) * 0.22,
        color: BRAND_COLORS[i % BRAND_COLORS.length],
        drag: 0.985,
        gravity: 0.22 + Math.random() * 0.08,
      };
    });

    const start = performance.now();
    let rafId = 0;

    const tick = (now) => {
      const elapsed = now - start;
      if (elapsed >= DURATION_MS) {
        ctx.clearRect(0, 0, width, height);
        setDone(true);
        return;
      }

      ctx.clearRect(0, 0, width, height);
      for (const p of particles) {
        p.vx *= p.drag;
        p.vy = p.vy * p.drag + p.gravity;
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;

        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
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
