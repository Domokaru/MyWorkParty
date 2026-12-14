import { useEffect, useMemo, useRef, useState } from 'react';
import { Snowflake } from 'lucide-react';

interface SnowCanvasProps {
  celebrate?: boolean;
}

interface Flake {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
  opacity: number;
  wobble: number;
  gold: boolean;
}

export function AmbientSnowCanvas({ celebrate = false }: SnowCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener('resize', resize);

    const count = celebrate ? 120 : 58;
    const flakes: Flake[] = Array.from({ length: count }, (_, idx) => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: celebrate ? 1.4 + Math.random() * 3.1 : 1.1 + Math.random() * 2.4,
      vx: (Math.random() - 0.5) * (celebrate ? 0.9 : 0.45),
      vy: (celebrate ? 0.9 : 0.45) + Math.random() * (celebrate ? 1.5 : 0.85),
      opacity: 0.25 + Math.random() * 0.55,
      wobble: Math.random() * Math.PI * 2,
      gold: celebrate && idx % 4 === 0,
    }));

    let rafId = 0;
    let lastFrame = 0;

    const draw = (ts: number) => {
      rafId = window.requestAnimationFrame(draw);
      // Cap at ~35fps so Teams screen-sharing stays silky smooth with low CPU
      if (ts - lastFrame < 28) return;
      lastFrame = ts;

      ctx.clearRect(0, 0, width, height);

      for (const f of flakes) {
        f.wobble += 0.02;
        f.x += f.vx + Math.sin(f.wobble) * 0.35;
        f.y += f.vy;

        if (f.y > height + 8) {
          f.y = -8;
          f.x = Math.random() * width;
        }
        if (f.x > width + 8) f.x = -8;
        if (f.x < -8) f.x = width + 8;

        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        if (f.gold) {
          ctx.fillStyle = `rgba(244, 196, 48, ${Math.min(0.95, f.opacity + 0.2)})`;
        } else {
          ctx.fillStyle = `rgba(248, 250, 252, ${f.opacity})`;
        }
        ctx.fill();
      }
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [celebrate]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-10 h-full w-full"
    />
  );
}

const STRING_BULBS = [
  '#F4C430',
  '#E63946',
  '#72EFDD',
  '#2A9D8F',
  '#F4C430',
  '#E63946',
  '#72EFDD',
  '#F4C430',
  '#2A9D8F',
  '#E63946',
  '#72EFDD',
  '#F4C430',
  '#2A9D8F',
  '#E63946',
  '#F4C430',
  '#72EFDD',
];

const PATTERN_STEPS = 16;

function buildRecurringRandomBlinkPattern(bulbCount: number, steps: number): boolean[][] {
  const frames: boolean[][] = [];
  for (let s = 0; s < steps; s += 1) {
    // Include one festive all-lit sparkle moment at the end of each recurring loop
    if (s === steps - 1) {
      frames.push(Array.from({ length: bulbCount }, () => true));
      continue;
    }
    const row: boolean[] = [];
    for (let b = 0; b < bulbCount; b += 1) {
      row.push(Math.random() > 0.42);
    }
    // Guarantee at least 3 bulbs stay lit and 3 blink off per frame for lively contrast
    if (row.every(Boolean)) row[s % bulbCount] = false;
    if (row.every((v) => !v)) row[(s * 3) % bulbCount] = true;
    frames.push(row);
  }
  return frames;
}

export function HolidayStringLights() {
  const pattern = useMemo(
    () => buildRecurringRandomBlinkPattern(STRING_BULBS.length, PATTERN_STEPS),
    []
  );
  const [step, setStep] = useState(0);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const id = window.setInterval(() => {
      setStep((prev) => (prev + 1) % pattern.length);
    }, 420);

    return () => window.clearInterval(id);
  }, [pattern.length]);

  const activeFrame = pattern[step] ?? pattern[0];

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-20 overflow-hidden"
    >
      <svg
        viewBox="0 0 1600 44"
        preserveAspectRatio="none"
        className="h-9 w-full opacity-90"
      >
        <path
          d="M0,6 Q100,26 200,10 T400,10 T600,10 T800,10 T1000,10 T1200,10 T1400,10 T1600,8"
          fill="none"
          stroke="rgba(248, 250, 252, 0.22)"
          strokeWidth="1.5"
        />
      </svg>
      <div className="absolute inset-x-4 top-2.5 flex items-center justify-between">
        {STRING_BULBS.map((color, idx) => {
          const isLit = activeFrame[idx] ?? true;
          return (
            <div key={idx} className="flex flex-col items-center">
              <span className="h-1.5 w-1.5 rounded-sm bg-slate-400/60" />
              <span
                className="h-2.5 w-2 rounded-full transition-all duration-150"
                style={{
                  backgroundColor: color,
                  opacity: isLit ? 1 : 0.18,
                  transform: isLit ? 'scale(1.12)' : 'scale(0.88)',
                  boxShadow: isLit ? `0 0 10px ${color}, 0 0 20px ${color}` : 'none',
                }}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}

interface SnowFlurryTransitionProps {
  phaseKey: string;
}

export function SnowFlurryTransition({ phaseKey }: SnowFlurryTransitionProps) {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const lastPhaseRef = useRef<string | null>(null);

  const gustFlakes = useMemo(
    () =>
      Array.from({ length: 24 }, (_, idx) => ({
        id: idx,
        top: `${4 + ((idx * 17) % 88)}%`,
        size: 14 + (idx % 4) * 8,
        delay: `${(idx % 6) * 45}ms`,
        gold: idx % 7 === 0,
      })),
    []
  );

  useEffect(() => {
    if (lastPhaseRef.current === null) {
      lastPhaseRef.current = phaseKey;
      return;
    }
    if (lastPhaseRef.current !== phaseKey) {
      lastPhaseRef.current = phaseKey;
      setActiveKey(`${phaseKey}-${Date.now()}`);
      const timer = window.setTimeout(() => {
        setActiveKey(null);
      }, 820);
      return () => window.clearTimeout(timer);
    }
  }, [phaseKey]);

  if (!activeKey) return null;

  return (
    <div
      key={activeKey}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-50 overflow-hidden"
    >
      <div
        className="animate-flurry-sweep absolute inset-0"
        style={{
          background:
            'linear-gradient(105deg, rgba(11,19,43,0) 0%, rgba(114,239,221,0.18) 25%, rgba(248,250,252,0.52) 50%, rgba(114,239,221,0.22) 75%, rgba(11,19,43,0) 100%)',
          backdropFilter: 'blur(8px)',
        }}
      />
      {gustFlakes.map((flake) => (
        <div
          key={flake.id}
          className="animate-flurry-gust absolute left-0"
          style={{
            top: flake.top,
            animationDelay: flake.delay,
          }}
        >
          <Snowflake
            size={flake.size}
            className={flake.gold ? 'text-[#F4C430]/90' : 'text-[#F8FAFC]/85'}
            strokeWidth={1.75}
          />
        </div>
      ))}
    </div>
  );
}

export function FrostShimmerTransition({ phaseKey }: { phaseKey: string }) {
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const lastPhaseRef = useRef<string | null>(null);

  useEffect(() => {
    if (lastPhaseRef.current === null) {
      lastPhaseRef.current = phaseKey;
      return;
    }
    if (lastPhaseRef.current !== phaseKey) {
      lastPhaseRef.current = phaseKey;
      setActiveKey(`${phaseKey}-${Date.now()}`);
      const timer = window.setTimeout(() => {
        setActiveKey(null);
      }, 320);
      return () => window.clearTimeout(timer);
    }
  }, [phaseKey]);

  if (!activeKey) return null;

  return (
    <div
      key={activeKey}
      aria-hidden="true"
      className="animate-frost-shimmer pointer-events-none fixed inset-0 z-50"
      style={{
        background:
          'radial-gradient(circle at 50% 35%, rgba(114,239,221,0.24), rgba(248,250,252,0.16) 45%, rgba(11,19,43,0) 80%)',
      }}
    />
  );
}
