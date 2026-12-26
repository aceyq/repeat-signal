"use client";

import { useEffect, useRef, type RefObject } from "react";
import type { FieldData } from "@/lib/field";

export type FieldLayout = "one" | "log" | "places" | "bands" | "title";
interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}
interface Placed {
  x: Float32Array;
  y: Float32Array;
  w: number;
  h: number;
  /** Baselines that tie the marks of one place together: x1, x2, y. */
  ties: number[];
  labels: { text: string; x: number; y: number }[];
}
export const BANDS = [
  { min: 10, max: Infinity },
  { min: 4, max: 9 },
  { min: 2, max: 3 },
  { min: 1, max: 1 },
];

/** Largest cell for which `rows(cols)` rows still fit the box. Cells are taller than wide. */
function fit(box: Box, shape: number, extra: number, rows: (cols: number) => number) {
  for (let cell = 16; cell > 1.2; cell *= 0.985) {
    const cols = Math.floor(box.w / cell);
    if (rows(cols) * cell * shape + extra <= box.h) return { cell, cols };
  }
  return { cell: 1.2, cols: Math.floor(box.w / 1.2) };
}

/** Lays places out in reading order, each one's marks side by side, never split over two lines. */
function pack(sizes: number[], cols: number, gap: number, put?: (place: number, col: number, row: number) => void) {
  let col = 0;
  let row = 0;
  sizes.forEach((size, i) => {
    if (col && col + size > cols) {
      col = 0;
      row++;
    }
    put?.(i, col, row);
    col += size + gap;
  });
  return row + 1;
}

function place(data: FieldData, layout: FieldLayout, box: Box, family: string): Placed {
  const { n, offsets, repeated, rank } = data;
  const x = new Float32Array(n);
  const y = new Float32Array(n);
  const ties: number[] = [];
  const labels: Placed["labels"] = [];
  const size = (p: number) => offsets[p + 1] - offsets[p];
  const places = offsets.length - 1;

  if (layout === "one") {
    // Every mark waits behind this one, so the field can open out of it.
    const h = Math.min(180, box.h * 0.6);
    x.fill(box.x + box.w / 2 - 6);
    y.fill(box.y + (box.h - h) / 2);
    return { x, y, w: 12, h, ties, labels };
  }

  if (layout === "log") {
    const { cell, cols } = fit(box, 1.75, 0, (c) => Math.ceil(n / c));
    const high = Math.min((cell * 1.75 * box.h) / (Math.ceil(n / cols) * cell * 1.75), cell * 2.3);
    for (let i = 0; i < n; i++) {
      x[i] = box.x + (rank[i] % cols) * (box.w / cols);
      y[i] = box.y + Math.floor(rank[i] / cols) * high;
    }
    return { x, y, w: Math.max(1, cell * 0.4), h: high * 0.66, ties, labels };
  }

  if (layout === "title") {
    // Find the marks' places inside the letters by drawing the words once, out of sight.
    const pad = document.createElement("canvas");
    const wide = Math.max(1, Math.round(box.w));
    const lines = ["REPEAT", "SIGNAL"];
    const ink = pad.getContext("2d", { willReadFrequently: true })!;
    ink.font = `500 100px ${family}`;
    const widest = Math.max(...lines.map((l) => ink.measureText(l).width));
    const type = Math.min((100 * wide) / widest, box.h / 1.62);
    pad.width = wide;
    pad.height = Math.ceil(type * 1.75);
    ink.font = `500 ${type}px ${family}`;
    ink.textBaseline = "alphabetic";
    lines.forEach((l, i) => ink.fillText(l, 0, type * (0.74 + i * 0.84)));
    const pixels = ink.getImageData(0, 0, pad.width, pad.height).data;
    const sample = (gap: number) => {
      const spots: number[] = [];
      for (let py = 0; py < pad.height; py += gap * 1.7) for (let px = 0; px < pad.width; px += gap) if (pixels[(Math.floor(py) * pad.width + Math.floor(px)) * 4 + 3] > 120) spots.push(px, py);
      return spots;
    };
    let gap = 1.4;
    let spots = sample(gap);
    while (spots.length / 2 > n) spots = sample((gap *= 1.03));
    const total = spots.length / 2;
    const top = box.y + Math.max(0, (box.h - type * 1.62) / 2);
    for (let i = 0; i < n; i++) {
      const k = Math.floor((rank[i] / n) * total);
      x[i] = box.x + spots[2 * k];
      y[i] = top + spots[2 * k + 1];
    }
    return { x, y, w: Math.max(1, gap * 0.52), h: Math.max(1.6, gap * 1.25), ties, labels };
  }

  const groups =
    layout === "places"
      ? [{ from: 0, to: repeated, gap: 1 }, { from: repeated, to: places, gap: 0 }].map((g) => ({ ...g, members: Array.from({ length: g.to - g.from }, (_, i) => g.from + i) }))
      : BANDS.map((b) => ({ gap: b.min > 1 ? 1 : 0, members: Array.from({ length: places }, (_, p) => p).filter((p) => size(p) >= b.min && size(p) <= b.max) }));
  const between = layout === "places" ? 14 : 34;
  const sizes = groups.map((g) => g.members.map(size));
  const { cell, cols } = fit(box, 1.9, between * groups.length, (c) => sizes.reduce((sum, s, i) => sum + pack(s, c, groups[i].gap), 0));
  const stepX = cell;
  const stepY = cell * 1.9;
  let top = box.y;
  groups.forEach((g, i) => {
    if (layout === "bands") {
      const b = BANDS[i];
      const name = b.max === Infinity ? "10 or more burglaries" : b.min === b.max ? "1 burglary" : `${b.min}${b.max - b.min === 1 ? " or " : " to "}${b.max} burglaries`;
      labels.push({ text: `${name} · ${g.members.length.toLocaleString("en-US")} places`, x: box.x, y: top + 13 });
      top += between - 12;
    }
    const rows = pack(sizes[i], cols, g.gap, (m, col, row) => {
      const p = g.members[m];
      for (let s = offsets[p]; s < offsets[p + 1]; s++) {
        x[s] = box.x + (col + s - offsets[p]) * stepX;
        y[s] = top + row * stepY;
      }
      if (g.gap) ties.push(box.x + col * stepX, box.x + (col + size(p) - 1) * stepX, top + row * stepY + stepY * 0.68);
    });
    top += rows * stepY + (layout === "bands" ? 12 : between);
  });
  return { x, y, w: Math.max(1, cell * 0.42), h: stepY * 0.68, ties, labels };
}

/**
 * Draws the marks and carries each one from one arrangement to the next, so a reader can see
 * that nothing is added or removed between views.
 */
export function FieldCanvas({
  data,
  layout,
  marks = null,
  lit = null,
  litColor = "--signal",
  focus = null,
  onPick,
  slot,
  box,
  label,
  className = "",
}: {
  data: FieldData | null;
  layout: FieldLayout;
  /** Which mark sits in each slot. Null means the real arrangement. */
  marks?: Int32Array | null;
  lit?: Uint8Array | null;
  litColor?: "--signal" | "--chance";
  /** A place to outline, by its position in the data. */
  focus?: number | null;
  /** Called with a place when the reader chooses one of its marks. */
  onPick?: (place: number) => void;
  /** An element the marks should fill. The page lays it out, so marks and text can't overlap. */
  slot?: RefObject<HTMLElement | null>;
  /** Or the area itself, given the canvas size. */
  box?: (w: number, h: number) => Box;
  label: string;
  className?: string;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const live = useRef<{ x: Float32Array; y: Float32Array; w: number; h: number; alpha: number } | null>(null);
  const boxRef = useRef(box);
  const focusRef = useRef(focus);
  const redraw = useRef<(() => void) | null>(null);
  useEffect(() => {
    boxRef.current = box;
    focusRef.current = focus;
    redraw.current?.();
  });

  const pick = (e: React.PointerEvent) => {
    const now = live.current;
    const canvas = ref.current;
    if (!onPick || !data || !now || !canvas) return;
    const area = canvas.getBoundingClientRect();
    const px = e.clientX - area.left;
    const py = e.clientY - area.top;
    let best = -1;
    let reach = 26 ** 2;
    for (let i = 0; i < data.offsets[data.repeated]; i++) {
      const d = (now.x[i] + now.w / 2 - px) ** 2 + (now.y[i] + now.h / 2 - py) ** 2;
      if (d < reach) [reach, best] = [d, i];
    }
    if (best < 0) return;
    let place = 0;
    while (data.offsets[place + 1] <= best) place++;
    onPick(place);
  };

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas || !data) return;
    const ctx = canvas.getContext("2d")!;
    const { n, offsets, repeated } = data;
    let frame = 0;

    const run = (instant: boolean) => {
      cancelAnimationFrame(frame);
      const { width, height } = canvas.getBoundingClientRect();
      if (!width || !height) return;
      const ratio = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      const style = getComputedStyle(canvas);
      const color = (name: string) => style.getPropertyValue(name).trim();
      const [plain, bright, hot] = [color("--faint"), color("--foreground"), color(litColor)];
      const own = canvas.getBoundingClientRect();
      const area = slot?.current?.getBoundingClientRect();
      const room = area ? { x: area.left - own.left + 9, y: area.top - own.top + 9, w: area.width - 18, h: area.height - 18 } : boxRef.current!(width, height);
      const goal = place(data, layout, room, getComputedStyle(canvas.parentElement!).getPropertyValue("--font-newsreader") || "Georgia, serif");

      // Slot positions become mark positions. The dated and title views don't use slots.
      const tx = new Float32Array(n);
      const ty = new Float32Array(n);
      const bySlot = layout === "places" || layout === "bands";
      const many = new Uint8Array(n);
      for (let slot = 0; slot < n; slot++) {
        const mark = bySlot && marks ? marks[slot] : slot;
        tx[mark] = goal.x[slot];
        ty[mark] = goal.y[slot];
        many[mark] = slot < offsets[repeated] ? 1 : 0;
      }
      const start = live.current ?? { x: tx, y: ty, w: goal.w, h: goal.h, alpha: 0 };
      const sx = start.x;
      const sy = start.y;
      const x = Float32Array.from(sx);
      const y = Float32Array.from(sy);
      const alphaTo = 1;
      const moving = bySlot || live.current?.alpha ? 1150 : 700;
      const spread = 450;
      const length = instant ? 0 : moving + spread;
      const began = performance.now();

      const draw = (time: number) => {
        const t = time - began;
        const whole = length ? Math.min(1, Math.max(0, t / length)) : 1;
        const w = start.w + (goal.w - start.w) * whole;
        const h = start.h + (goal.h - start.h) * whole;
        const alpha = start.alpha + (alphaTo - start.alpha) * whole;
        for (let i = 0; i < n; i++) {
          const wait = (((i * 2654435761) >>> 0) / 4294967296) * spread;
          const own = length ? Math.min(1, Math.max(0, (t - wait) / moving)) : 1;
          const e = own < 0.5 ? 4 * own ** 3 : 1 - (-2 * own + 2) ** 3 / 2;
          x[i] = sx[i] + (tx[i] - sx[i]) * e;
          y[i] = sy[i] + (ty[i] - sy[i]) * e;
        }
        live.current = { x, y, w, h, alpha };
        ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
        ctx.clearRect(0, 0, width, height);
        if (alpha <= 0.001) return finish(whole);
        const isHot = (i: number) => lit?.[i] === 1;
        const isBright = (i: number) => layout === "title" || layout === "one" || (layout === "log" ? false : many[i] === 1);
        ctx.globalAlpha = alpha * (layout === "log" ? 1 : 0.62);
        ctx.fillStyle = layout === "log" ? color("--muted") : plain;
        for (let i = 0; i < n; i++) if (!isBright(i) && !isHot(i)) ctx.fillRect(x[i], y[i], w, h);
        ctx.globalAlpha = alpha * (lit ? 0.5 : 0.95);
        ctx.fillStyle = bright;
        for (let i = 0; i < n; i++) if (isBright(i) && !isHot(i)) ctx.fillRect(x[i], y[i], w, h);
        if (lit) {
          ctx.globalAlpha = alpha * Math.max(0, (whole - 0.55) / 0.45);
          ctx.fillStyle = hot;
          for (let i = 0; i < n; i++) if (isHot(i)) ctx.fillRect(x[i] - w * 0.25, y[i], w * 1.5, h);
          ctx.globalAlpha = alpha * Math.max(0, 1 - whole / 0.55) * 0.5;
          ctx.fillStyle = bright;
          for (let i = 0; i < n; i++) if (isHot(i)) ctx.fillRect(x[i], y[i], w, h);
        }
        const settled = Math.max(0, (whole - 0.75) / 0.25);
        if (goal.ties.length && settled) {
          ctx.globalAlpha = settled * 0.5;
          ctx.strokeStyle = bright;
          ctx.lineWidth = Math.max(0.6, w * 0.4);
          ctx.beginPath();
          for (let i = 0; i < goal.ties.length; i += 3) {
            ctx.moveTo(goal.ties[i], goal.ties[i + 2]);
            ctx.lineTo(goal.ties[i + 1] + w, goal.ties[i + 2]);
          }
          ctx.stroke();
        }
        if (goal.labels.length && settled) {
          ctx.globalAlpha = settled;
          ctx.fillStyle = bright;
          ctx.font = `13px ${style.getPropertyValue("--font-public-sans") || "sans-serif"}`;
          goal.labels.forEach((l) => ctx.fillText(l.text, l.x, l.y));
        }
        const chosen = focusRef.current;
        if (chosen !== null && settled) {
          const a = offsets[chosen];
          const b = offsets[chosen + 1] - 1;
          ctx.globalAlpha = settled;
          ctx.strokeStyle = bright;
          ctx.lineWidth = 2;
          ctx.strokeRect(x[a] - 7, y[a] - 7, x[b] - x[a] + w + 14, h + 14);
        }
        finish(whole);
      };
      redraw.current = () => {
        if (live.current && performance.now() - began >= length) draw(began + length);
      };
      const finish = (whole: number) => {
        if (whole < 1) frame = requestAnimationFrame(draw);
      };
      if (length) frame = requestAnimationFrame(draw);
      else draw(began);
    };

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    run(still);
    let last = canvas.clientWidth * 10000 + canvas.clientHeight;
    const watcher = new ResizeObserver(() => {
      const now = canvas.clientWidth * 10000 + canvas.clientHeight;
      if (now !== last) run(true);
      last = now;
    });
    watcher.observe(canvas);
    return () => {
      redraw.current = null;
      cancelAnimationFrame(frame);
      watcher.disconnect();
    };
  }, [data, layout, marks, lit, litColor, slot]);

  return <canvas ref={ref} onPointerDown={onPick ? pick : undefined} role="img" aria-label={label} className={`block h-full w-full ${onPick ? "cursor-pointer" : ""} ${className}`} />;
}
