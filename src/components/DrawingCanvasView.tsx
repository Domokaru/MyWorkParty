import { useEffect, useRef } from 'react';
import type { Point, StrokeData } from '../shared/gameTypes';

interface DrawingCanvasViewProps {
  strokes: Record<string, StrokeData>;
  interactive?: boolean;
  brushColor?: string;
  brushSize?: number;
  onStrokeStart?: (stroke: { id: string; color: string; size: number; point: Point }) => void;
  onStrokePoints?: (strokeId: string, points: Point[]) => void;
  onStrokeEnd?: (strokeId: string) => void;
  className?: string;
}

const LOGICAL_WIDTH = 800;
const LOGICAL_HEIGHT = 600; // Strict 4:3 aspect ratio using normalized 0.0-1.0 coordinates

function drawStrokeOnContext(ctx: CanvasRenderingContext2D, stroke: StrokeData, width: number, height: number) {
  const pts = stroke.points;
  if (!pts || pts.length === 0) return;

  const scale = width / 600;
  ctx.save();
  ctx.strokeStyle = stroke.color;
  ctx.fillStyle = stroke.color;
  ctx.lineWidth = Math.max(1.5, stroke.size * scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  if (pts.length === 1) {
    ctx.beginPath();
    ctx.arc(pts[0].x * width, pts[0].y * height, ctx.lineWidth / 2, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  ctx.beginPath();
  ctx.moveTo(pts[0].x * width, pts[0].y * height);

  for (let i = 1; i < pts.length - 1; i += 1) {
    const midX = ((pts[i].x + pts[i + 1].x) / 2) * width;
    const midY = ((pts[i].y + pts[i + 1].y) / 2) * height;
    ctx.quadraticCurveTo(pts[i].x * width, pts[i].y * height, midX, midY);
  }

  const last = pts[pts.length - 1];
  ctx.lineTo(last.x * width, last.y * height);
  ctx.stroke();
  ctx.restore();
}

export function DrawingCanvasView({
  strokes,
  interactive = false,
  brushColor = '#1A1E2E',
  brushSize = 9,
  onStrokeStart,
  onStrokePoints,
  onStrokeEnd,
  className = '',
}: DrawingCanvasViewProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const activeStrokeRef = useRef<StrokeData | null>(null);
  const pendingPointsRef = useRef<Point[]>([]);
  const flushTimerRef = useRef<number | null>(null);
  const strokesRef = useRef<Record<string, StrokeData>>(strokes);

  strokesRef.current = strokes;

  const renderAll = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, LOGICAL_WIDTH, LOGICAL_HEIGHT);

    const activeId = activeStrokeRef.current?.id;
    const ordered = Object.values(strokesRef.current).sort((a, b) => a.createdAt - b.createdAt);
    for (const stroke of ordered) {
      if (activeId && stroke.id === activeId) continue;
      drawStrokeOnContext(ctx, stroke, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    }

    if (activeStrokeRef.current) {
      drawStrokeOnContext(ctx, activeStrokeRef.current, LOGICAL_WIDTH, LOGICAL_HEIGHT);
    }
  };

  useEffect(() => {
    renderAll();
  }, [strokes]);

  useEffect(() => {
    return () => {
      if (flushTimerRef.current !== null) {
        window.clearInterval(flushTimerRef.current);
      }
    };
  }, []);

  const getNormalizedPoint = (clientX: number, clientY: number): Point | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const x = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    const y = Math.max(0, Math.min(1, (clientY - rect.top) / rect.height));
    return {
      x: Math.round(x * 10000) / 10000,
      y: Math.round(y * 10000) / 10000,
    };
  };

  const flushPendingPoints = () => {
    const current = activeStrokeRef.current;
    if (!current || pendingPointsRef.current.length === 0) return;
    const batch = pendingPointsRef.current;
    pendingPointsRef.current = [];
    onStrokePoints?.(current.id, batch);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!interactive) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);

    const pt = getNormalizedPoint(e.clientX, e.clientY);
    if (!pt) return;

    const strokeId = `s_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const newStroke: StrokeData = {
      id: strokeId,
      color: brushColor,
      size: brushSize,
      points: [pt],
      createdAt: Date.now(),
    };

    activeStrokeRef.current = newStroke;
    pendingPointsRef.current = [];
    renderAll();

    onStrokeStart?.({ id: strokeId, color: brushColor, size: brushSize, point: pt });

    if (flushTimerRef.current !== null) {
      window.clearInterval(flushTimerRef.current);
    }
    flushTimerRef.current = window.setInterval(flushPendingPoints, 28);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!interactive || !activeStrokeRef.current) return;
    e.preventDefault();
    const pt = getNormalizedPoint(e.clientX, e.clientY);
    if (!pt) return;

    const pts = activeStrokeRef.current.points;
    const prev = pts[pts.length - 1];
    // Skip tiny sub-pixel jitter
    const dx = pt.x - prev.x;
    const dy = pt.y - prev.y;
    if (dx * dx + dy * dy < 0.000008) return;

    pts.push(pt);
    pendingPointsRef.current.push(pt);
    renderAll();
  };

  const finishStroke = () => {
    if (!activeStrokeRef.current) return;
    flushPendingPoints();
    if (flushTimerRef.current !== null) {
      window.clearInterval(flushTimerRef.current);
      flushTimerRef.current = null;
    }
    const finishedId = activeStrokeRef.current.id;
    activeStrokeRef.current = null;
    onStrokeEnd?.(finishedId);
  };

  return (
    <div
      className={`relative aspect-[4/3] w-full overflow-hidden rounded-2xl bg-white shadow-[0_14px_38px_rgba(3,8,22,0.45)] ring-1 ring-[#F8FAFC]/25 ${className}`}
    >
      <canvas
        ref={canvasRef}
        width={LOGICAL_WIDTH}
        height={LOGICAL_HEIGHT}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={finishStroke}
        onPointerCancel={finishStroke}
        className={`drawing-canvas-surface block h-full w-full ${interactive ? 'cursor-crosshair' : 'pointer-events-none'}`}
      />
    </div>
  );
}
