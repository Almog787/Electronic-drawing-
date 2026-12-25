'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Eye,
  EyeOff,
  FileUp,
  FlipHorizontal2,
  Grid,
  Maximize2,
  Ruler,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  buildCrouzetDemoLayers,
  combineBounds,
  parseAnyCadFile,
  type ParsedCadLayer,
} from '@/lib/gerber-parser';
import { downloadTextFile, generateGerberOutlineText } from '@/lib/cad-exporters';

interface PointMm {
  x: number;
  y: number;
}

interface GerberKicadViewerProps {
  externalLayers?: ParsedCadLayer[];
  externalNotice?: string;
}

export default function GerberKicadViewer({
  externalLayers,
  externalNotice,
}: GerberKicadViewerProps = {}) {
  const [layers, setLayers] = useState<ParsedCadLayer[]>(() =>
    externalLayers && externalLayers.length > 0 ? externalLayers : buildCrouzetDemoLayers()
  );
  const [flipX, setFlipX] = useState(false);
  const [showGrid, setShowGrid] = useState(true);
  const [measureMode, setMeasureMode] = useState(false);
  const [unit, setUnit] = useState<'mm' | 'mil'>('mm');
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [cursorMm, setCursorMm] = useState<PointMm | null>(null);
  const [measureA, setMeasureA] = useState<PointMm | null>(null);
  const [measureB, setMeasureB] = useState<PointMm | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [importNotice, setImportNotice] = useState<string | null>(externalNotice || null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const containerRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const isPanningRef = useRef(false);
  const lastMouseRef = useRef({ x: 0, y: 0 });
  const [canvasSize, setCanvasSize] = useState({ w: 800, h: 480 });

  const bounds = useMemo(() => combineBounds(layers), [layers]);

  const computeTransform = useCallback(
    (w: number, h: number) => {
      const bw = Math.max(1, bounds.maxX - bounds.minX);
      const bh = Math.max(1, bounds.maxY - bounds.minY);
      const pad = 42;
      const baseScale = Math.min((w - pad * 2) / bw, (h - pad * 2) / bh);
      const scale = Math.max(0.2, baseScale * zoom);
      const cx = (bounds.minX + bounds.maxX) * 0.5;
      const cy = (bounds.minY + bounds.maxY) * 0.5;
      const ox = w * 0.5 + pan.x;
      const oy = h * 0.5 + pan.y;
      return {
        scale,
        toScreen: (x: number, y: number) => ({
          sx: ox + (flipX ? -(x - cx) : x - cx) * scale,
          sy: oy - (y - cy) * scale,
        }),
        toWorld: (sx: number, sy: number) => ({
          x: cx + (flipX ? -(sx - ox) : sx - ox) / scale,
          y: cy - (sy - oy) / scale,
        }),
      };
    },
    [bounds, zoom, pan, flipX]
  );

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const ro = new ResizeObserver((entries) => {
      const rect = entries[0]?.contentRect;
      if (rect && rect.width > 50 && rect.height > 50) {
        setCanvasSize({ w: Math.round(rect.width), h: Math.round(rect.height) });
      }
    });
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dpr = window.devicePixelRatio || 1;
    canvas.width = canvasSize.w * dpr;
    canvas.height = canvasSize.h * dpr;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    // Deep optical CAD canvas
    ctx.fillStyle = '#070b12';
    ctx.fillRect(0, 0, canvasSize.w, canvasSize.h);

    const tf = computeTransform(canvasSize.w, canvasSize.h);

    // Coordinate grid (5mm minor / 10mm major)
    if (showGrid) {
      const stepMm = tf.scale > 18 ? 1 : tf.scale > 7 ? 5 : 10;
      const tl = tf.toWorld(0, 0);
      const br = tf.toWorld(canvasSize.w, canvasSize.h);
      const minX = Math.floor(Math.min(tl.x, br.x) / stepMm) * stepMm;
      const maxX = Math.ceil(Math.max(tl.x, br.x) / stepMm) * stepMm;
      const minY = Math.floor(Math.min(tl.y, br.y) / stepMm) * stepMm;
      const maxY = Math.ceil(Math.max(tl.y, br.y) / stepMm) * stepMm;

      ctx.lineWidth = 1;
      for (let x = minX; x <= maxX; x += stepMm) {
        const p = tf.toScreen(x, 0);
        ctx.strokeStyle = x % (stepMm * 2) === 0 ? 'rgba(148,163,184,0.16)' : 'rgba(148,163,184,0.07)';
        ctx.beginPath();
        ctx.moveTo(p.sx, 0);
        ctx.lineTo(p.sx, canvasSize.h);
        ctx.stroke();
      }
      for (let y = minY; y <= maxY; y += stepMm) {
        const p = tf.toScreen(0, y);
        ctx.strokeStyle = y % (stepMm * 2) === 0 ? 'rgba(148,163,184,0.16)' : 'rgba(148,163,184,0.07)';
        ctx.beginPath();
        ctx.moveTo(0, p.sy);
        ctx.lineTo(canvasSize.w, p.sy);
        ctx.stroke();
      }

      // Origin crosshair
      const o = tf.toScreen(0, 0);
      ctx.strokeStyle = 'rgba(56,189,248,0.45)';
      ctx.beginPath();
      ctx.moveTo(o.sx - 10, o.sy);
      ctx.lineTo(o.sx + 10, o.sy);
      ctx.moveTo(o.sx, o.sy - 10);
      ctx.lineTo(o.sx, o.sy + 10);
      ctx.stroke();
    }

    // Draw visible layers
    for (const layer of layers) {
      if (!layer.visible) continue;
      ctx.save();
      ctx.globalAlpha = layer.opacity;
      ctx.strokeStyle = layer.color;
      ctx.fillStyle = layer.color;
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      // Regions (copper pours)
      for (const reg of layer.regions) {
        if (reg.points.length < 3) continue;
        ctx.fillStyle = reg.polarity === 'C' ? '#070b12' : layer.color;
        ctx.beginPath();
        reg.points.forEach((pt, idx) => {
          const sp = tf.toScreen(pt.x, pt.y);
          if (idx === 0) ctx.moveTo(sp.sx, sp.sy);
          else ctx.lineTo(sp.sx, sp.sy);
        });
        ctx.closePath();
        ctx.fill();
      }

      // Segments (tracks / outline / wires)
      for (const seg of layer.segments) {
        ctx.strokeStyle = seg.polarity === 'C' ? '#070b12' : layer.color;
        ctx.lineWidth = Math.max(1.2, seg.width * tf.scale);
        const p1 = tf.toScreen(seg.x1, seg.y1);
        const p2 = tf.toScreen(seg.x2, seg.y2);
        ctx.beginPath();
        if (seg.kind === 'arc' && seg.cx !== undefined && seg.cy !== undefined) {
          const c = tf.toScreen(seg.cx, seg.cy);
          const r = Math.hypot(p1.sx - c.sx, p1.sy - c.sy);
          const a1 = Math.atan2(p1.sy - c.sy, p1.sx - c.sx);
          const a2 = Math.atan2(p2.sy - c.sy, p2.sx - c.sx);
          ctx.arc(c.sx, c.sy, r, a1, a2, flipX ? !seg.ccw : Boolean(seg.ccw));
        } else {
          ctx.moveTo(p1.sx, p1.sy);
          ctx.lineTo(p2.sx, p2.sy);
        }
        ctx.stroke();
      }

      // Flashes (pads / vias / drill hits)
      for (const fl of layer.flashes) {
        const sp = tf.toScreen(fl.x, fl.y);
        const pw = Math.max(2.5, fl.w * tf.scale);
        const ph = Math.max(2.5, fl.h * tf.scale);
        if (layer.kind === 'drill') {
          ctx.fillStyle = '#0f172a';
          ctx.strokeStyle = layer.color;
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.arc(sp.sx, sp.sy, pw * 0.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.stroke();
        } else {
          ctx.fillStyle = fl.polarity === 'C' ? '#070b12' : layer.color;
          if (fl.shape === 'C' || fl.shape === 'O') {
            ctx.beginPath();
            ctx.arc(sp.sx, sp.sy, Math.max(pw, ph) * 0.5, 0, Math.PI * 2);
            ctx.fill();
          } else {
            ctx.fillRect(sp.sx - pw * 0.5, sp.sy - ph * 0.5, pw, ph);
          }
        }
      }

      // Text / silkscreen / KiCad net labels
      for (const txt of layer.texts) {
        const sp = tf.toScreen(txt.x, txt.y);
        const fs = Math.max(9, Math.min(20, txt.size * tf.scale));
        ctx.font = `600 ${fs}px var(--font-mono), monospace`;
        ctx.fillStyle = layer.color;
        ctx.textAlign = 'left';
        ctx.fillText(txt.text, sp.sx, sp.sy);
      }

      ctx.restore();
    }

    // Active distance ruler overlay
    if (measureA) {
      const a = tf.toScreen(measureA.x, measureA.y);
      const target = measureB || cursorMm;
      ctx.strokeStyle = '#fbbf24';
      ctx.fillStyle = '#fbbf24';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.arc(a.sx, a.sy, 4, 0, Math.PI * 2);
      ctx.fill();

      if (target) {
        const b = tf.toScreen(target.x, target.y);
        ctx.setLineDash([5, 4]);
        ctx.beginPath();
        ctx.moveTo(a.sx, a.sy);
        ctx.lineTo(b.sx, b.sy);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.beginPath();
        ctx.arc(b.sx, b.sy, 4, 0, Math.PI * 2);
        ctx.fill();

        const dx = target.x - measureA.x;
        const dy = target.y - measureA.y;
        const distMm = Math.hypot(dx, dy);
        const label =
          unit === 'mm'
            ? `${distMm.toFixed(2)} mm  (Δx ${dx.toFixed(2)}, Δy ${dy.toFixed(2)})`
            : `${(distMm / 0.0254).toFixed(1)} mil`;
        const mx = (a.sx + b.sx) * 0.5;
        const my = (a.sy + b.sy) * 0.5 - 10;
        ctx.font = '600 11px var(--font-mono), monospace';
        const tw = ctx.measureText(label).width;
        ctx.fillStyle = 'rgba(15,23,42,0.92)';
        ctx.fillRect(mx - tw * 0.5 - 6, my - 11, tw + 12, 18);
        ctx.fillStyle = '#fbbf24';
        ctx.textAlign = 'center';
        ctx.fillText(label, mx, my + 2);
      }
    }
  }, [layers, canvasSize, showGrid, measureA, measureB, cursorMm, unit, computeTransform, flipX]);

  const handleLoadFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const loaded: ParsedCadLayer[] = [];
    for (const file of Array.from(fileList)) {
      const content = await file.text();
      loaded.push(parseAnyCadFile(file.name, content));
    }
    setLayers((prev) => [...prev, ...loaded]);
    setImportNotice(`נטענו ${loaded.length} שכבות מקומיות בדפדפן (ללא העלאה לשרת).`);
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const resetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const tf = computeTransform(canvasSize.w, canvasSize.h);
    const pt = tf.toWorld(sx, sy);

    if (measureMode) {
      if (!measureA || (measureA && measureB)) {
        setMeasureA(pt);
        setMeasureB(null);
      } else {
        setMeasureB(pt);
      }
      return;
    }

    isPanningRef.current = true;
    lastMouseRef.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const sx = e.clientX - rect.left;
    const sy = e.clientY - rect.top;
    const tf = computeTransform(canvasSize.w, canvasSize.h);
    setCursorMm(tf.toWorld(sx, sy));

    if (!isPanningRef.current) return;
    const dx = e.clientX - lastMouseRef.current.x;
    const dy = e.clientY - lastMouseRef.current.y;
    lastMouseRef.current = { x: e.clientX, y: e.clientY };
    setPan((p) => ({ x: p.x + dx, y: p.y + dy }));
  };

  const handlePointerUp = () => {
    isPanningRef.current = false;
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.15 : 0.87;
    setZoom((z) => Math.max(0.25, Math.min(20, z * factor)));
  };

  const fmtCoord = (v: number) => (unit === 'mm' ? `${v.toFixed(2)} mm` : `${(v / 0.0254).toFixed(0)} mil`);
  const boardW = Math.max(0, bounds.maxX - bounds.minX);
  const boardH = Math.max(0, bounds.maxY - bounds.minY);
  const totalDist =
    measureA && measureB ? Math.hypot(measureB.x - measureA.x, measureB.y - measureA.y) : null;

  return (
    <div className="grid grid-cols-1 xl:grid-cols-[290px_minmax(0,1fr)] gap-4 items-stretch">
      {/* Layer Stack Sidebar */}
      <aside className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 flex flex-col gap-3">
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            שכבות PCB / KiCad (מקומי בדפדפן)
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            כל הקבצים מפוענחים ב-JavaScript מקומי בלבד — שום קובץ לא נשלח לשרת.
          </p>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".gbr,.ger,.gtl,.gbl,.gts,.gbs,.gto,.gbo,.gko,.gm1,.drl,.xln,.exc,.kicad_pcb,.kicad_sch,.kicad_pro,.txt"
          onChange={(e) => {
            void handleLoadFiles(e.target.files);
            e.target.value = '';
          }}
          className="hidden"
        />

        <div className="flex flex-col gap-1.5">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="w-full py-2 px-3 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-xs font-medium flex items-center justify-center gap-1.5"
          >
            <FileUp className="w-3.5 h-3.5" />
            טען Gerber / Excellon / KiCad
          </button>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              onClick={() => {
                setLayers(buildCrouzetDemoLayers());
                setImportNotice('נטענה דוגמת שכבות Crouzet SQ75 (74×56mm).');
                resetView();
              }}
              className="py-1.5 px-2 rounded-md border border-slate-300 dark:border-slate-700 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              דוגמת SQ75
            </button>
            <button
              type="button"
              onClick={() => downloadTextFile('SQ75_Edge_Cuts.gm1', generateGerberOutlineText(74, 56))}
              className="py-1.5 px-2 rounded-md border border-slate-300 dark:border-slate-700 text-[11px] font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-center gap-1"
            >
              <Download className="w-3 h-3" />
              Edge.gm1
            </button>
          </div>
        </div>

        {importNotice && (
          <div className="text-[11px] text-emerald-700 dark:text-emerald-400">{importNotice}</div>
        )}

        <div className="border-t border-slate-200 dark:border-slate-800 pt-2.5 space-y-2 flex-1 overflow-y-auto max-h-[380px]">
          {layers.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center">אין שכבות טעונות. גרור קבצים לאזור התצוגה.</p>
          ) : (
            layers.map((layer) => (
              <div
                key={layer.id}
                className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 p-2.5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setLayers((prev) =>
                        prev.map((l) => (l.id === layer.id ? { ...l, visible: !l.visible } : l))
                      )
                    }
                    className="flex items-center gap-2 min-w-0 text-right flex-1"
                  >
                    <span
                      className="w-3 h-3 rounded-xs shrink-0 border border-white/20"
                      style={{ backgroundColor: layer.color, opacity: layer.visible ? 1 : 0.25 }}
                    />
                    <span className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                      {layer.name}
                    </span>
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        setLayers((prev) =>
                          prev.map((l) => (l.id === layer.id ? { ...l, visible: !l.visible } : l))
                        )
                      }
                      className="p-1 text-slate-500 hover:text-slate-900 dark:hover:text-white"
                      aria-label={layer.visible ? 'הסתר שכבה' : 'הצג שכבה'}
                    >
                      {layer.visible ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => setLayers((prev) => prev.filter((l) => l.id !== layer.id))}
                      className="p-1 text-slate-400 hover:text-red-500"
                      aria-label="הסר שכבה"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-500 dark:text-slate-400 font-mono" dir="ltr">
                  <span className="truncate">{layer.fileName}</span>
                  <span>
                    {layer.stats.segments > 0 && `${layer.stats.segments}L `}
                    {layer.stats.flashes > 0 && `${layer.stats.flashes}P `}
                    {layer.stats.drills > 0 && `${layer.stats.drills}H`}
                  </span>
                </div>
                <input
                  type="range"
                  min={0.15}
                  max={1}
                  step={0.05}
                  value={layer.opacity}
                  onChange={(e) => {
                    const op = Number(e.target.value);
                    setLayers((prev) =>
                      prev.map((l) => (l.id === layer.id ? { ...l, opacity: op } : l))
                    );
                  }}
                  aria-label={`שקיפות ${layer.name}`}
                  className="w-full h-1 accent-blue-600"
                />
                {layer.stats.warnings.map((w, idx) => (
                  <div key={idx} className="text-[10px] text-amber-700 dark:text-amber-400">
                    {w}
                  </div>
                ))}
              </div>
            ))
          )}
        </div>

        <div className="pt-2 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400" dir="ltr">
          <span>{boardW.toFixed(1)} × {boardH.toFixed(1)} mm</span>
          {layers.length > 0 && (
            <button
              type="button"
              onClick={() => setLayers([])}
              className="text-red-600 dark:text-red-400 hover:underline font-sans"
            >
              נקה הכל
            </button>
          )}
        </div>
      </aside>

      {/* Main Canvas Stage */}
      <div
        className={`bg-white dark:bg-slate-900 border rounded-lg overflow-hidden flex flex-col ${
          dragOver ? 'border-blue-500 ring-2 ring-blue-500/30' : 'border-slate-200 dark:border-slate-800'
        }`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          void handleLoadFiles(e.dataTransfer.files);
        }}
      >
        {/* Canvas Toolbar */}
        <div className="px-3 py-2 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setFlipX((v) => !v)}
              className={`px-2.5 py-1.5 rounded border flex items-center gap-1 whitespace-nowrap ${
                flipX
                  ? 'bg-blue-700 text-white border-blue-700'
                  : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              <FlipHorizontal2 className="w-3.5 h-3.5" />
              היפוך לוח
            </button>
            <button
              type="button"
              onClick={() => setShowGrid((v) => !v)}
              className={`px-2.5 py-1.5 rounded border flex items-center gap-1 whitespace-nowrap ${
                showGrid
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 border-slate-900 dark:border-slate-100'
                  : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              <Grid className="w-3.5 h-3.5" />
              רשת
            </button>
            <button
              type="button"
              onClick={() => {
                setMeasureMode((v) => !v);
                setMeasureA(null);
                setMeasureB(null);
              }}
              className={`px-2.5 py-1.5 rounded border flex items-center gap-1 whitespace-nowrap ${
                measureMode
                  ? 'bg-amber-600 text-white border-amber-600'
                  : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200'
              }`}
            >
              <Ruler className="w-3.5 h-3.5" />
              מדידה
            </button>
            <button
              type="button"
              onClick={() => setUnit((u) => (u === 'mm' ? 'mil' : 'mm'))}
              className="px-2 py-1.5 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-mono text-[11px] text-slate-700 dark:text-slate-200"
            >
              {unit}
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.25, z / 1.25))}
              className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="הקטן"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="font-mono text-[11px] tabular-nums w-12 text-center text-slate-600 dark:text-slate-300" dir="ltr">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(20, z * 1.25))}
              className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="הגדל"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={resetView}
              className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              aria-label="התאם לגודל"
            >
              <Maximize2 className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Viewport */}
        <div ref={containerRef} className="relative flex-1 min-h-[460px] bg-[#070b12]">
          <canvas
            ref={canvasRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            onWheel={handleWheel}
            className={`w-full h-full block ${measureMode ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'}`}
          />

          {/* Compact Corner Coordinate HUD */}
          <div
            className="absolute bottom-2.5 left-2.5 px-2.5 py-1 rounded bg-slate-950/85 border border-slate-700/80 text-[11px] font-mono tabular-nums text-slate-200 pointer-events-none flex items-center gap-3"
            dir="ltr"
          >
            <span>
              {cursorMm ? `X: ${fmtCoord(cursorMm.x)}  Y: ${fmtCoord(cursorMm.y)}` : 'Drag files here (.gtl/.drl/.kicad_pcb)'}
            </span>
            {totalDist !== null && (
              <span className="text-amber-400">
                D: {unit === 'mm' ? `${totalDist.toFixed(2)} mm` : `${(totalDist / 0.0254).toFixed(1)} mil`}
              </span>
            )}
          </div>
          {measureMode && (
            <div className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded bg-amber-600/95 text-white text-[11px] font-medium pointer-events-none">
              לחץ על שתי נקודות בלוח למדידת מרחק
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
