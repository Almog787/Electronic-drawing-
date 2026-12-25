'use client';

import React, { useMemo, useRef, useState } from 'react';
import { Download, FileUp, Play, RotateCcw } from 'lucide-react';
import { SPICE_PRESETS, runSpiceSimulation, type SpiceResult } from '@/lib/spice-engine';
import { downloadTextFile } from '@/lib/cad-exporters';

const TRACE_COLORS = ['#06b6d4', '#f59e0b', '#10b981', '#f43f5e', '#a855f7', '#38bdf8'];

interface SpiceSimulatorViewProps {
  initialPresetId?: string;
  customNetlist?: string;
  customTitle?: string;
}

function WaveformChart({
  result,
  hiddenNodes,
}: {
  result: SpiceResult;
  hiddenNodes: Record<string, boolean>;
}) {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const svgW = 760;
  const svgH = 290;
  const padL = 56;
  const padR = 20;
  const padT = 18;
  const padB = 34;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const isAc = result.analysisKind === 'AC';
  const activeSeries = useMemo(() => {
    if (isAc) {
      return result.acTraces
        .filter((t) => !hiddenNodes[t.node])
        .map((t, i) => ({
          key: t.node,
          label: `${t.label} (dB)`,
          color: TRACE_COLORS[i % TRACE_COLORS.length],
          values: t.magDb,
          phase: t.phaseDeg,
        }));
    }
    return result.traces
      .filter((t) => !hiddenNodes[t.node])
      .map((t, i) => ({
        key: t.node,
        label: t.label,
        color: TRACE_COLORS[i % TRACE_COLORS.length],
        values: t.values,
      }));
  }, [isAc, result, hiddenNodes]);

  const xVals = result.xValues;
  if (xVals.length < 2 || activeSeries.length === 0) {
    return (
      <div className="h-[260px] flex items-center justify-center text-xs text-slate-400 bg-slate-950 rounded-lg border border-slate-800">
        הפעל ניתוח .TRAN, .DC או .AC (או בחר צומת להצגה) כדי לראות גרף גלים.
      </div>
    );
  }

  let yMin = Infinity;
  let yMax = -Infinity;
  for (const s of activeSeries) {
    for (const v of s.values) {
      if (Number.isFinite(v)) {
        yMin = Math.min(yMin, v);
        yMax = Math.max(yMax, v);
      }
    }
  }
  if (!Number.isFinite(yMin) || !Number.isFinite(yMax)) {
    yMin = -1;
    yMax = 1;
  }
  if (Math.abs(yMax - yMin) < 1e-6) {
    yMin -= 1;
    yMax += 1;
  } else {
    const m = (yMax - yMin) * 0.08;
    yMin -= m;
    yMax += m;
  }

  const xMin = xVals[0];
  const xMax = xVals[xVals.length - 1];
  const xToPx = (x: number) => {
    if (isAc) {
      const lx0 = Math.log10(Math.max(1e-6, xMin));
      const lx1 = Math.log10(Math.max(1e-5, xMax));
      return padL + ((Math.log10(Math.max(1e-6, x)) - lx0) / (lx1 - lx0 || 1)) * plotW;
    }
    return padL + ((x - xMin) / (xMax - xMin || 1)) * plotW;
  };
  const yToPx = (y: number) => padT + (1 - (y - yMin) / (yMax - yMin || 1)) * plotH;

  const yTicks = Array.from({ length: 5 }, (_, i) => yMin + ((yMax - yMin) * i) / 4);
  const xTicks = Array.from({ length: 5 }, (_, i) =>
    isAc
      ? xMin * Math.pow(xMax / xMin, i / 4)
      : xMin + ((xMax - xMin) * i) / 4
  );

  const fmtX = (x: number) => {
    if (!isAc) return x.toFixed(2);
    if (x >= 1e6) return `${(x / 1e6).toFixed(1)}M`;
    if (x >= 1e3) return `${(x / 1e3).toFixed(1)}k`;
    return `${x.toFixed(0)}`;
  };

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - rect.left) / rect.width) * svgW;
    if (px < padL || px > svgW - padR) {
      setHoverIdx(null);
      return;
    }
    const frac = (px - padL) / plotW;
    const idx = Math.min(xVals.length - 1, Math.max(0, Math.round(frac * (xVals.length - 1))));
    setHoverIdx(idx);
  };

  return (
    <div dir="ltr" className="bg-slate-950 rounded-lg border border-slate-800 p-3 space-y-2">
      <svg
        viewBox={`0 0 ${svgW} ${svgH}`}
        className="w-full h-auto block cursor-crosshair select-none"
        onMouseMove={handleMouseMove}
        onMouseLeave={() => setHoverIdx(null)}
      >
        {/* Grid lines */}
        {yTicks.map((yt, i) => {
          const py = yToPx(yt);
          return (
            <g key={`yt-${i}`}>
              <line x1={padL} y1={py} x2={svgW - padR} y2={py} stroke="rgba(148,163,184,0.16)" strokeWidth={1} />
              <text x={padL - 8} y={py + 4} textAnchor="end" fontSize={10} fill="#94a3b8" fontFamily="var(--font-mono), monospace">
                {yt.toFixed(1)}
              </text>
            </g>
          );
        })}
        {xTicks.map((xt, i) => {
          const px = xToPx(xt);
          return (
            <g key={`xt-${i}`}>
              <line x1={px} y1={padT} x2={px} y2={svgH - padB} stroke="rgba(148,163,184,0.14)" strokeWidth={1} />
              <text x={px} y={svgH - padB + 16} textAnchor="middle" fontSize={10} fill="#94a3b8" fontFamily="var(--font-mono), monospace">
                {fmtX(xt)}
              </text>
            </g>
          );
        })}
        <text x={padL + plotW / 2} y={svgH - 4} textAnchor="middle" fontSize={10} fill="#cbd5e1" fontFamily="var(--font-mono), monospace">
          {result.analysisKind === 'AC' ? 'Frequency (Hz, log)' : result.analysisKind === 'TRAN' ? 'Time (ms)' : `${result.xLabel} (${result.xUnit})`}
        </text>
        <text x={14} y={padT + plotH / 2} textAnchor="middle" fontSize={10} fill="#cbd5e1" transform={`rotate(-90, 14, ${padT + plotH / 2})`} fontFamily="var(--font-mono), monospace">
          {isAc ? 'Magnitude (dB)' : 'Voltage (V)'}
        </text>

        {/* Waveforms */}
        {activeSeries.map((s) => {
          const pts = s.values
            .map((v, i) => `${xToPx(xVals[i]).toFixed(1)},${yToPx(v).toFixed(1)}`)
            .join(' ');
          return (
            <polyline
              key={s.key}
              fill="none"
              stroke={s.color}
              strokeWidth={2}
              strokeLinejoin="round"
              points={pts}
            />
          );
        })}

        {/* Hover crosshair */}
        {hoverIdx !== null && (
          <line
            x1={xToPx(xVals[hoverIdx])}
            y1={padT}
            x2={xToPx(xVals[hoverIdx])}
            y2={svgH - padB}
            stroke="rgba(251,191,36,0.75)"
            strokeDasharray="3 3"
            strokeWidth={1}
          />
        )}
      </svg>

      {/* Live readout strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-1 text-[11px] font-mono tabular-nums text-slate-300" dir="ltr">
        <span>
          {hoverIdx !== null
            ? `${result.analysisKind === 'AC' ? 'f' : result.analysisKind === 'TRAN' ? 't' : result.xLabel} = ${fmtX(xVals[hoverIdx])} ${result.xUnit}`
            : 'Move cursor over graph for exact coordinates'}
        </span>
        <div className="flex flex-wrap items-center gap-3">
          {activeSeries.map((s) => (
            <span key={s.key} style={{ color: s.color }}>
              {s.label}
              {hoverIdx !== null && `: ${s.values[hoverIdx]?.toFixed(2)}${isAc ? 'dB' : 'V'}`}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function SpiceSimulatorView({
  initialPresetId,
  customNetlist,
  customTitle,
}: SpiceSimulatorViewProps) {
  const initialPreset = SPICE_PRESETS.find((p) => p.id === initialPresetId) || SPICE_PRESETS[0];
  const initialSrc = customNetlist?.trim() ? customNetlist : initialPreset.netlist;
  const [presetId, setPresetId] = useState(customNetlist?.trim() ? 'custom' : initialPreset.id);
  const [netlist, setNetlist] = useState(initialSrc);
  const [result, setResult] = useState<SpiceResult>(() => runSpiceSimulation(initialSrc));
  const [hiddenNodes, setHiddenNodes] = useState<Record<string, boolean>>({});
  const fileRef = useRef<HTMLInputElement | null>(null);

  const handleRun = (src = netlist) => {
    setResult(runSpiceSimulation(src));
  };

  const handleSelectPreset = (id: string) => {
    const p = SPICE_PRESETS.find((x) => x.id === id);
    if (!p) return;
    setPresetId(p.id);
    setNetlist(p.netlist);
    setHiddenNodes({});
    setResult(runSpiceSimulation(p.netlist));
  };

  const handleImportCir = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setNetlist(text);
    setHiddenNodes({});
    setResult(runSpiceSimulation(text));
    e.target.value = '';
  };

  const allNodes = result.analysisKind === 'AC'
    ? result.acTraces.map((t) => t.node)
    : result.traces.map((t) => t.node);

  return (
    <div className="space-y-4">
      {/* Presets Strip */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {presetId === 'custom' && customTitle
                ? `Netlist נטען: ${customTitle}`
                : 'מעגלי SPICE מוכנים של Crouzet SQ75 / SMi22'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              פותר משוואות MNA (Modified Nodal Analysis) מקומי ב-TypeScript ללא תלות בשרת או הורדת WASM חיצונית.
            </p>
          </div>
          <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400" dir="ltr">
            {result.ok ? `${result.analysisKind} · ${result.solveMs.toFixed(1)} ms` : 'ERROR'}
          </span>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {SPICE_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => handleSelectPreset(p.id)}
              title={p.subtitleHe}
              className={`px-2.5 py-1.5 rounded-md border text-[11px] font-medium transition-colors whitespace-nowrap ${
                presetId === p.id
                  ? 'bg-blue-700 text-white border-blue-700'
                  : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-blue-400'
              }`}
            >
              {p.titleHe}
            </button>
          ))}
        </div>
      </div>

      {/* Main Split: Netlist Editor + Live Waveform & OP Table */}
      <div className="grid grid-cols-1 xl:grid-cols-[400px_minmax(0,1fr)] gap-4 items-start">
        {/* Netlist Editor */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-semibold text-slate-900 dark:text-white">
              עורך Netlist (.cir / .sp)
            </h4>
            <div className="flex items-center gap-1.5">
              <input
                ref={fileRef}
                type="file"
                accept=".cir,.sp,.spice,.net,.txt"
                onChange={(e) => void handleImportCir(e)}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                title="טען קובץ SPICE"
              >
                <FileUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => downloadTextFile(`${presetId}.cir`, netlist)}
                className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                title="שמור Netlist"
              >
                <Download className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handleSelectPreset(presetId)}
                className="p-1.5 rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800"
                title="אפס מעגל"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <textarea
            value={netlist}
            onChange={(e) => setNetlist(e.target.value)}
            rows={14}
            dir="ltr"
            spellCheck={false}
            className="w-full p-3 text-xs font-mono leading-relaxed bg-slate-950 text-slate-100 rounded-md border border-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/40 resize-y"
          />

          <button
            type="button"
            onClick={() => handleRun()}
            className="w-full py-2 px-4 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold flex items-center justify-center gap-1.5"
          >
            <Play className="w-3.5 h-3.5" />
            הרץ סימולציית SPICE
          </button>

          <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
            נתמכים: <span className="font-mono" dir="ltr">R, C, L, V (DC/PULSE/SIN), I, D (LED/Si)</span> ופקודות{' '}
            <span className="font-mono" dir="ltr">.OP · .DC · .TRAN · .AC</span>. לסימולציית MOSFET לא-לינארית מלאה מומלץ לייצא את ה-Netlist אל{' '}
            <span className="font-mono" dir="ltr">ngspice-wasm / EEcircuit</span>.
          </p>
        </div>

        {/* Plot & Results */}
        <div className="space-y-4 min-w-0">
          {!result.ok && result.error && (
            <div className="p-3 rounded-lg border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/50 text-xs text-red-800 dark:text-red-200">
              {result.error}
            </div>
          )}

          {result.warnings.length > 0 && (
            <div className="p-3 rounded-lg border border-amber-300 dark:border-amber-900 bg-amber-50 dark:bg-amber-950/40 text-xs text-amber-900 dark:text-amber-200 space-y-1">
              {result.warnings.map((w, idx) => (
                <div key={idx}>• {w}</div>
              ))}
            </div>
          )}

          {/* Node Trace Filter Buttons */}
          {allNodes.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] text-slate-500 dark:text-slate-400 ml-1">צמתים בגרף:</span>
              {allNodes.map((n, i) => {
                const isHidden = Boolean(hiddenNodes[n]);
                const color = TRACE_COLORS[i % TRACE_COLORS.length];
                return (
                  <button
                    key={n}
                    type="button"
                    onClick={() => setHiddenNodes((prev) => ({ ...prev, [n]: !prev[n] }))}
                    dir="ltr"
                    className={`px-2 py-1 rounded border text-[11px] font-mono transition-opacity ${
                      isHidden
                        ? 'opacity-40 bg-slate-100 dark:bg-slate-800 border-slate-300 dark:border-slate-700 text-slate-500'
                        : 'bg-slate-900 border-slate-700 text-white'
                    }`}
                    style={!isHidden ? { borderColor: color, color } : undefined}
                  >
                    V({n})
                  </button>
                );
              })}
            </div>
          )}

          {result.ok && result.analysisKind !== 'OP' && (
            <WaveformChart result={result} hiddenNodes={hiddenNodes} />
          )}

          {/* Operating Point (.OP) Table */}
          {result.ok && (
            <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
              <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
                <h4 className="text-xs font-semibold text-slate-900 dark:text-white">
                  נקודת עבודה DC (.OP) — מתחי צמתים וזרמים
                </h4>
                <span className="text-[11px] text-slate-500 font-mono" dir="ltr">
                  {result.title}
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x md:divide-x-reverse divide-slate-100 dark:divide-slate-800">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
                    <tr>
                      <th className="py-2 px-4 font-medium">צומת (Node)</th>
                      <th className="py-2 px-4 font-medium">מתח DC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-mono tabular-nums" dir="ltr">
                    {result.opNodes.map((n) => (
                      <tr key={n.node}>
                        <td className="py-2 px-4 text-slate-700 dark:text-slate-300">V({n.node})</td>
                        <td className="py-2 px-4 font-semibold text-blue-700 dark:text-blue-400">
                          {n.voltage.toFixed(4)} V
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500">
                    <tr>
                      <th className="py-2 px-4 font-medium">ענף / מקור</th>
                      <th className="py-2 px-4 font-medium">זרם DC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60 font-mono tabular-nums" dir="ltr">
                    {result.opBranches.map((br) => (
                      <tr key={br.name}>
                        <td className="py-2 px-4 text-slate-700 dark:text-slate-300">{br.name}</td>
                        <td className="py-2 px-4 font-semibold text-emerald-700 dark:text-emerald-400">
                          {Math.abs(br.current) < 0.1
                            ? `${(br.current * 1000).toFixed(3)} mA`
                            : `${br.current.toFixed(4)} A`}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
