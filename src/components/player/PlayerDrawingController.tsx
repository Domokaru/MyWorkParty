import { useState } from 'react';
import { Check, Clock, Eraser, Trash2, Undo2 } from 'lucide-react';
import {
  BRUSH_SIZES,
  DRAWING_COLORS,
  formatCountdown,
  type Point,
  type RoomUSAA,
} from '../../shared/gameTypes';
import { useSyncedCountdown } from '../../hooks/useRoomSocket';
import { DrawingCanvasView } from '../DrawingCanvasView';

interface PlayerDrawingControllerProps {
  room: RoomUSAA;
  serverOffsetMs: number;
  onStrokeStart: (stroke: { id: string; color: string; size: number; point: Point }) => void;
  onStrokePoints: (strokeId: string, points: Point[]) => void;
  onStrokeEnd: (strokeId: string) => void;
  onUndo: () => void;
  onClear: () => void;
  onDoneDrawing: () => void;
}

export function PlayerDrawingController({
  room,
  serverOffsetMs,
  onStrokeStart,
  onStrokePoints,
  onStrokeEnd,
  onUndo,
  onClear,
  onDoneDrawing,
}: PlayerDrawingControllerProps) {
  const [selectedColor, setSelectedColor] = useState(DRAWING_COLORS[0].hex);
  const [selectedSize, setSelectedSize] = useState(BRUSH_SIZES[1].size);

  const { secondsLeft, progress, isUrgent } = useSyncedCountdown(
    room.state.timerEndsAt,
    room.state.drawingDurationSec * 1000,
    serverOffsetMs
  );

  const strokeCount = Object.keys(room.canvas.strokes).length;

  return (
    <div className="flex flex-1 flex-col justify-between overflow-hidden px-3 pb-3 pt-2">
      {/* Frost/Icicle Drawing Progress Bar */}
      <div className="mb-2 flex items-center gap-2.5">
        <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-[#132238] ring-1 ring-[#72EFDD]/25">
          <div
            className="h-full rounded-full transition-[width] duration-100 ease-linear"
            style={{
              width: `${Math.round(progress * 100)}%`,
              background: isUrgent
                ? 'linear-gradient(90deg, #E63946, #F4C430)'
                : 'linear-gradient(90deg, #72EFDD, #F8FAFC, #F4C430)',
            }}
          />
        </div>
        <span
          className={`inline-flex shrink-0 items-center gap-1 font-mono text-sm font-bold tabular-nums ${
            isUrgent ? 'text-[#E63946]' : 'text-[#72EFDD]'
          }`}
        >
          <Clock size={14} />
          {formatCountdown(secondsLeft)}
        </span>
      </div>

      {/* Main 4:3 Touch Canvas */}
      <div className="flex min-h-0 flex-1 items-center justify-center">
        <div className="w-full max-w-[520px]">
          <DrawingCanvasView
            strokes={room.canvas.strokes}
            interactive={true}
            brushColor={selectedColor}
            brushSize={selectedSize}
            onStrokeStart={onStrokeStart}
            onStrokePoints={onStrokePoints}
            onStrokeEnd={onStrokeEnd}
          />
        </div>
      </div>

      {/* Compact Thumb-Friendly Drawing Toolbar */}
      <div className="mt-2 space-y-2 rounded-2xl border border-[#F8FAFC]/12 bg-[#132238]/90 p-2.5">
        {/* Row 1: 8 High-Contrast Festive Color Swatches */}
        <div className="grid grid-cols-8 gap-1.5">
          {DRAWING_COLORS.map((swatch) => {
            const active = selectedColor.toUpperCase() === swatch.hex.toUpperCase();
            return (
              <button
                key={swatch.hex}
                type="button"
                onClick={() => setSelectedColor(swatch.hex)}
                aria-label={swatch.name}
                title={swatch.name}
                className={`flex h-9 w-full items-center justify-center rounded-xl border-2 transition-transform active:scale-95 ${
                  active
                    ? 'scale-105 border-[#F4C430] ring-2 ring-[#F4C430]/50'
                    : 'border-[#F8FAFC]/25'
                }`}
                style={{ backgroundColor: swatch.hex }}
              >
                {swatch.isEraser && <Eraser size={15} className="text-[#0B132B]" />}
              </button>
            );
          })}
        </div>

        {/* Row 2: Brush Sizes + Undo / Clear */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1 rounded-xl bg-[#0B132B]/75 p-1">
            {BRUSH_SIZES.map((brush) => {
              const active = selectedSize === brush.size;
              const dotPx = brush.id === 'sm' ? 6 : brush.id === 'md' ? 11 : 16;
              return (
                <button
                  key={brush.id}
                  type="button"
                  onClick={() => setSelectedSize(brush.size)}
                  aria-label={`${brush.label} brush`}
                  className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors ${
                    active ? 'bg-[#F4C430] text-[#0B132B]' : 'text-[#F8FAFC]/80 hover:bg-[#132238]'
                  }`}
                >
                  <span
                    className="rounded-full bg-current"
                    style={{ width: dotPx, height: dotPx }}
                  />
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onUndo}
              disabled={strokeCount === 0}
              aria-label="Undo last stroke"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#F8FAFC]/15 bg-[#0B132B]/80 px-3 text-xs font-semibold text-[#F8FAFC] transition-colors active:scale-95 disabled:opacity-35"
            >
              <Undo2 size={15} />
              Undo
            </button>
            <button
              type="button"
              onClick={onClear}
              disabled={strokeCount === 0}
              aria-label="Clear canvas"
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#F8FAFC]/15 bg-[#0B132B]/80 px-3 text-xs font-semibold text-[#E63946] transition-colors active:scale-95 disabled:opacity-35"
            >
              <Trash2 size={15} />
              Clear
            </button>
          </div>
        </div>

        {/* Row 3: Dedicated Full-Width Done Drawing CTA (prevents clipping & accidental Clear taps) */}
        <button
          type="button"
          onClick={onDoneDrawing}
          className="inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#1B7F5C] px-4 text-sm font-bold text-[#F8FAFC] shadow-md transition-transform active:scale-[0.98]"
        >
          <Check size={17} />
          Done Drawing
        </button>
      </div>
    </div>
  );
}
