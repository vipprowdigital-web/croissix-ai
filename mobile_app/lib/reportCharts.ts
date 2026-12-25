// mobile_app/lib/reportCharts.ts
//
// Draws report charts on a canvas and returns PNG images, so the PDF and Word
// reports look the same in any theme and don't depend on what's on screen.

export interface ChartImage {
  dataUrl: string;
  width: number;
  height: number;
}
export interface ChartSeries {
  name: string;
  color: string;
  values: number[];
}
export interface ChartPart {
  label: string;
  value: number;
  color: string;
}

const W = 640;
const H = 300;
const SCALE = 2; // sharper when printed
const INK = "#0f172a";
const MUTED = "#64748b";
const GRID = "#e2e8f0";
const FONT = "Arial, sans-serif";

function canvas() {
  const el = document.createElement("canvas");
  el.width = W * SCALE;
  el.height = H * SCALE;
  const ctx = el.getContext("2d")!;
  ctx.scale(SCALE, SCALE);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, W, H);
  return { el, ctx };
}

const image = (el: HTMLCanvasElement): ChartImage => ({
  dataUrl: el.toDataURL("image/png"),
  width: W,
  height: H,
});

function text(
  ctx: CanvasRenderingContext2D,
  value: string,
  x: number,
  y: number,
  { color = MUTED, size = 11, align = "left" as CanvasTextAlign, bold = false } = {},
) {
  ctx.fillStyle = color;
  ctx.font = `${bold ? "bold " : ""}${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = "middle";
  ctx.fillText(value, x, y);
}

/* Round the axis maximum up to a readable number with 4 equal steps */
function niceMax(max: number) {
  if (max <= 4) return 4;
  const step = max / 4;
  const mag = 10 ** Math.floor(Math.log10(step));
  const nice = [1, 2, 2.5, 5, 10].find((n) => n * mag >= step)!;
  return nice * mag * 4;
}

export function lineChart(labels: string[], series: ChartSeries[]): ChartImage {
  const { el, ctx } = canvas();
  const left = 52, right = 16, top = 36, bottom = 30;
  const plotW = W - left - right;
  const plotH = H - top - bottom;
  const max = niceMax(Math.max(0, ...series.flatMap((s) => s.values)));
  const x = (i: number) =>
    left + (labels.length > 1 ? (i / (labels.length - 1)) * plotW : plotW / 2);
  const y = (v: number) => top + plotH - (v / max) * plotH;

  let legendX = left;
  for (const s of series) {
    ctx.fillStyle = s.color;
    ctx.fillRect(legendX, 11, 10, 10);
    text(ctx, s.name, legendX + 15, 16, { color: INK });
    legendX += ctx.measureText(s.name).width + 40;
  }

  ctx.lineWidth = 1;
  for (let i = 0; i <= 4; i++) {
    const v = (max / 4) * i;
    ctx.strokeStyle = GRID;
    ctx.beginPath();
    ctx.moveTo(left, y(v));
    ctx.lineTo(W - right, y(v));
    ctx.stroke();
    text(ctx, v.toLocaleString("en-IN"), left - 8, y(v), { align: "right" });
  }

  if (!labels.length) {
    text(ctx, "No data for this period", left + plotW / 2, top + plotH / 2, {
      align: "center",
    });
    return image(el);
  }

  const every = Math.max(1, Math.ceil(labels.length / 7));
  labels.forEach((label, i) => {
    if (i % every === 0) text(ctx, label, x(i), H - 14, { align: "center" });
  });

  ctx.lineWidth = 2;
  ctx.lineJoin = "round";
  for (const s of series) {
    ctx.strokeStyle = s.color;
    ctx.fillStyle = s.color;
    ctx.beginPath();
    s.values.forEach((v, i) =>
      i ? ctx.lineTo(x(i), y(v)) : ctx.moveTo(x(i), y(v)),
    );
    ctx.stroke();
    if (s.values.length === 1) ctx.fillRect(x(0) - 3, y(s.values[0]) - 3, 6, 6);
  }
  return image(el);
}

export function barChart(parts: ChartPart[]): ChartImage {
  const { el, ctx } = canvas();
  const left = 130, right = 70;
  const row = (H - 20) / Math.max(parts.length, 1);
  const max = Math.max(1, ...parts.map((p) => p.value));

  parts.forEach((p, i) => {
    const mid = 10 + row * i + row / 2;
    const width = (p.value / max) * (W - left - right);
    const height = Math.min(26, row * 0.6);
    text(ctx, p.label, left - 10, mid, { color: INK, align: "right", size: 12 });
    ctx.fillStyle = p.color;
    ctx.fillRect(left, mid - height / 2, width, height);
    text(ctx, p.value.toLocaleString("en-IN"), left + width + 8, mid, {
      color: INK,
      bold: true,
      size: 12,
    });
  });
  return image(el);
}

export function donutChart(parts: ChartPart[]): ChartImage {
  const { el, ctx } = canvas();
  const total = parts.reduce((a, p) => a + p.value, 0);
  const cx = 170, cy = H / 2, outer = 120, inner = 70;

  if (!total) {
    text(ctx, "No data for this period", W / 2, cy, { align: "center" });
    return image(el);
  }

  let start = -Math.PI / 2;
  for (const p of parts) {
    const end = start + (p.value / total) * Math.PI * 2;
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(cx, cy, outer, start, end);
    ctx.arc(cx, cy, inner, end, start, true);
    ctx.closePath();
    ctx.fill();
    start = end;
  }
  text(ctx, total.toLocaleString("en-IN"), cx, cy - 8, {
    color: INK, size: 22, bold: true, align: "center",
  });
  text(ctx, "total", cx, cy + 16, { align: "center" });

  parts.forEach((p, i) => {
    const y = cy - (parts.length - 1) * 17 + i * 34;
    ctx.fillStyle = p.color;
    ctx.fillRect(340, y - 6, 12, 12);
    text(ctx, p.label, 362, y, { color: INK, size: 12 });
    text(
      ctx,
      `${p.value.toLocaleString("en-IN")} (${Math.round((p.value / total) * 100)}%)`,
      W - 20,
      y,
      { color: INK, size: 12, bold: true, align: "right" },
    );
  });
  return image(el);
}
