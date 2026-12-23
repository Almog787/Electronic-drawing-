'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Box,
  CheckCircle2,
  Cpu,
  Flame,
  Gauge,
  Plus,
  Power,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Usb,
  Zap,
} from 'lucide-react';
import {
  SIM_ADD_CATALOG,
  SIM_PART_CATALOG,
  SIM_PRESETS,
  type LedColor,
  type LedPattern,
  type RailStatus,
  type SimAddId,
  type SimAddedMap,
  type SimInputs,
  type SimPartId,
  type SimPartState,
  type SimPartsMap,
  type SimPreset,
  type SimResult,
} from '@/lib/board-simulation';

export interface SimChangeLogItem {
  id: string;
  time: string;
  kind: 'remove' | 'short' | 'restore' | 'add' | 'preset' | 'power';
  title: string;
  impact: string;
}

interface BoardSimulationViewProps {
  inputs: SimInputs;
  parts: SimPartsMap;
  added: SimAddedMap;
  result: SimResult;
  onChangeInputs: (patch: Partial<SimInputs>) => void;
  onSetPartState: (partId: SimPartId, state: SimPartState) => void;
  onToggleAdded: (addId: SimAddId) => void;
  onApplyPreset: (preset: SimPreset) => void;
  onResetAll: () => void;
  onOpenIn3d: () => void;
  changeLog: SimChangeLogItem[];
  onClearLog: () => void;
}

function useLedBlinkOn(color: LedColor, pattern: LedPattern): boolean {
  const [phaseMs, setPhaseMs] = useState(0);

  useEffect(() => {
    if (color === 'off' || pattern === 'off' || pattern === 'solid') return;
    const id = window.setInterval(() => {
      setPhaseMs((prev) => (prev + 50) % 1400);
    }, 50);
    return () => window.clearInterval(id);
  }, [color, pattern]);

  if (color === 'off' || pattern === 'off') return false;
  if (pattern === 'solid') return true;
  if (pattern === 'flicker') return (phaseMs % 100) < 50;
  if (pattern === 'blink_2_5hz') return (phaseMs % 400) < 200;
  if (pattern === 'single_flash') return phaseMs < 200;
  if (pattern === 'double_flash') return (phaseMs < 200) || (phaseMs >= 400 && phaseMs < 600);
  if (pattern === 'triple_flash') {
    return phaseMs < 200 || (phaseMs >= 400 && phaseMs < 600) || (phaseMs >= 800 && phaseMs < 1000);
  }
  return true;
}

const RAIL_STYLE: Record<RailStatus, string> = {
  off: 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/40 text-slate-500 dark:text-slate-400',
  ok: 'border-emerald-300 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200',
  warn: 'border-amber-300 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200',
  fault: 'border-red-300 dark:border-red-800 bg-red-50/80 dark:bg-red-950/50 text-red-900 dark:text-red-200',
};

const GROUP_META: Array<{ id: 'input' | 'sto' | 'power' | 'logic'; titleHe: string }> = [
  { id: 'input', titleHe: 'כניסת כוח והגנות' },
  { id: 'sto', titleHe: 'בטיחות ו-STO (TLP293)' },
  { id: 'power', titleHe: 'מסילות מתח וגשר 3 פאזות' },
  { id: 'logic', titleHe: 'מיקרו-בקר, חיישנים ותקשורת' },
];

export default function BoardSimulationView({
  inputs,
  parts,
  added,
  result,
  onChangeInputs,
  onSetPartState,
  onToggleAdded,
  onApplyPreset,
  onResetAll,
  onOpenIn3d,
  changeLog,
  onClearLog,
}: BoardSimulationViewProps) {
  const [groupFilter, setGroupFilter] = useState<'all' | 'input' | 'sto' | 'power' | 'logic'>('all');
  const ledLit = useLedBlinkOn(result.ledColor, result.ledPattern);

  const ledVisualClass = !ledLit
    ? 'bg-slate-700 dark:bg-slate-800 border-slate-600'
    : result.ledColor === 'green'
    ? 'bg-emerald-500 border-emerald-200 shadow-[0_0_16px_rgba(16,185,129,0.9)]'
    : result.ledColor === 'red'
    ? 'bg-red-500 border-red-200 shadow-[0_0_16px_rgba(239,68,68,0.9)]'
    : 'bg-amber-400 border-amber-200 shadow-[0_0_16px_rgba(251,191,36,0.9)]';

  const statusBannerStyle =
    result.severity === 'off'
      ? 'border-slate-300 dark:border-slate-700 bg-slate-100 dark:bg-slate-800/70 text-slate-800 dark:text-slate-200'
      : result.severity === 'ok'
      ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-950 dark:text-emerald-100'
      : result.severity === 'warning'
      ? 'border-amber-300 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/50 text-amber-950 dark:text-amber-100'
      : 'border-red-400 dark:border-red-800 bg-red-50 dark:bg-red-950/60 text-red-950 dark:text-red-100';

  const visibleParts = SIM_PART_CATALOG.filter(
    (p) => groupFilter === 'all' || p.group === groupFilter
  );

  const modifiedCount =
    SIM_PART_CATALOG.filter((p) => parts[p.id] !== p.defaultState).length +
    SIM_ADD_CATALOG.filter((a) => added[a.id] !== (a.id === 'can_term_120' || a.id === 'ext_fuse_15a')).length;

  return (
    <div className="space-y-4">
      {/* Header + Quick Scenario Presets */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-950 dark:text-white flex items-center gap-2">
              <Zap className="w-5 h-5 text-amber-500 shrink-0" />
              <span>סימולציית הפעלת הלוח — הסרה והוספת רכיבים</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              הדלק את כרטיס <span className="font-mono" dir="ltr">Crouzet SQ75 / SMi22 (80350001)</span>, הסר או קצר רכיבים מהמעגל, או הוסף הגנות חיצוניות וצפה מיד בתגובת המתחים, ה-LED וקודי התקלה.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenIn3d}
              className="px-3.5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors"
            >
              <Box className="w-4 h-4" />
              <span>הצג השפעה על הלוח ב-3D</span>
            </button>
            <button
              type="button"
              onClick={onResetAll}
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>איפוס מעבדה</span>
            </button>
          </div>
        </div>

        {/* Preset Scenario Bar */}
        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
          <span className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 ml-1">תרחישים מהירים:</span>
          {SIM_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => onApplyPreset(preset)}
              title={preset.descriptionHe}
              className="px-2.5 py-1 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/80 hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-950/40 text-[11px] font-medium text-slate-800 dark:text-slate-200 transition-colors"
            >
              {preset.labelHe}
            </button>
          ))}
        </div>
      </section>

      {/* Live Status Headline Banner */}
      <div className={`rounded-xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 ${statusBannerStyle}`}>
        <div className="flex items-start gap-2.5 min-w-0">
          {result.severity === 'off' ? (
            <Power className="w-5 h-5 shrink-0 mt-0.5 opacity-70" />
          ) : result.severity === 'ok' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
          ) : result.severity === 'warning' ? (
            <AlertTriangle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
          ) : (
            <ShieldAlert className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
          )}
          <div className="min-w-0">
            <div className="text-sm font-bold leading-snug">{result.headlineHe}</div>
            <p className="text-xs opacity-90 mt-0.5 leading-relaxed">{result.explanationHe}</p>
          </div>
        </div>

        {/* Authentic CiA 301 Bi-Color LED Indicator */}
        <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg bg-slate-900 text-slate-100 border border-slate-700 shrink-0">
          <div className={`w-4 h-4 rounded-full border transition-all duration-75 ${ledVisualClass}`} />
          <div className="text-right">
            <div className="text-[10px] font-mono text-slate-400" dir="ltr">STATUS LED · CiA 301</div>
            <div className="text-[11px] font-medium leading-tight">{result.ledLabelHe}</div>
          </div>
        </div>
      </div>

      {/* Main 2-Column Lab Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-[360px_1fr] gap-4 items-start">
        {/* Column 1: Bench Power Supply & Signal Controls */}
        <div className="space-y-4">
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <Gauge className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>ספק כוח מעבדתי</span>
              </div>
              <button
                type="button"
                onClick={() => onChangeInputs({ powered: !inputs.powered })}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                  inputs.powered
                    ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                    : 'bg-slate-200 hover:bg-slate-300 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200'
                }`}
              >
                <Power className="w-3.5 h-3.5" />
                {inputs.powered ? 'מופעל (ON)' : 'כבוי (OFF)'}
              </button>
            </div>

            {/* Digital Meter Readout */}
            <div className="rounded-lg bg-slate-950 border border-slate-800 p-3 grid grid-cols-3 gap-2 text-center font-mono" dir="ltr">
              <div>
                <div className="text-[10px] text-slate-400">VOLTAGE</div>
                <div className={`text-lg font-bold tabular-nums ${result.currentLimited ? 'text-amber-400' : 'text-emerald-400'}`}>
                  {result.vinActual.toFixed(1)}V
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">CURRENT</div>
                <div className={`text-lg font-bold tabular-nums ${result.currentLimited ? 'text-red-400' : 'text-sky-400'}`}>
                  {result.currentDrawA.toFixed(2)}A
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">MODE / W</div>
                <div className="text-sm font-bold tabular-nums text-slate-200 mt-0.5">
                  <span className={`px-1 py-0.5 rounded text-[10px] mr-1 ${result.currentLimited ? 'bg-red-600 text-white' : 'bg-emerald-700 text-white'}`}>
                    {inputs.powered ? (result.currentLimited ? 'CC' : 'CV') : 'OFF'}
                  </span>
                  {result.powerW.toFixed(1)}W
                </div>
              </div>
            </div>

            {/* Sliders */}
            <div className="space-y-3 text-xs">
              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="font-medium text-slate-700 dark:text-slate-300">מתח הזנה (V_IN)</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white" dir="ltr">{inputs.vin} V DC</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={80}
                  step={1}
                  value={inputs.vin}
                  onChange={(e) => onChangeInputs({ vin: Number(e.target.value) })}
                  className="w-full accent-blue-700"
                />
                <div className="flex justify-between text-[10px] text-slate-400 font-mono" dir="ltr">
                  <span>0V</span><span>9V Min</span><span>24V</span><span>48V</span><span>75V Max</span>
                </div>
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="font-medium text-slate-700 dark:text-slate-300">הגבלת זרם ספק (CC Limit)</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white" dir="ltr">{inputs.currentLimit.toFixed(1)} A</span>
                </div>
                <input
                  type="range"
                  min={0.2}
                  max={15}
                  step={0.1}
                  value={inputs.currentLimit}
                  onChange={(e) => onChangeInputs({ currentLimit: Number(e.target.value) })}
                  className="w-full accent-amber-600"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="font-medium text-slate-700 dark:text-slate-300">פקודת מנוע (מהירות / עומס)</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white" dir="ltr">{inputs.motorDemandPct}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={inputs.motorDemandPct}
                  onChange={(e) => onChangeInputs({ motorDemandPct: Number(e.target.value) })}
                  className="w-full accent-emerald-600"
                />
              </label>

              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="font-medium text-slate-700 dark:text-slate-300">בלימה רגנרטיבית (אנרגיה חוזרת)</span>
                  <span className="font-mono font-bold text-slate-900 dark:text-white" dir="ltr">{inputs.brakingRegenPct}%</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={inputs.brakingRegenPct}
                  onChange={(e) => onChangeInputs({ brakingRegenPct: Number(e.target.value) })}
                  className="w-full accent-orange-600"
                />
              </label>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span>טמפ׳ לוח</span>
                    <span className="font-mono font-bold" dir="ltr">{inputs.ambientTempC}°C</span>
                  </div>
                  <input
                    type="range"
                    min={-45}
                    max={125}
                    step={5}
                    value={inputs.ambientTempC}
                    onChange={(e) => onChangeInputs({ ambientTempC: Number(e.target.value) })}
                    className="w-full accent-rose-600"
                  />
                </label>
                <label className="block space-y-1">
                  <div className="flex justify-between text-[11px]">
                    <span>סטטור</span>
                    <span className="font-mono font-bold" dir="ltr">{inputs.statorTempC}°C</span>
                  </div>
                  <input
                    type="range"
                    min={20}
                    max={135}
                    step={5}
                    value={inputs.statorTempC}
                    onChange={(e) => onChangeInputs({ statorTempC: Number(e.target.value) })}
                    className="w-full accent-rose-600"
                  />
                </label>
              </div>
            </div>

            {/* Signal Toggle Switches */}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
              {[
                { key: 'sto1High' as const, label: 'STO1 (>4.6V)', active: inputs.sto1High, good: true },
                { key: 'sto2High' as const, label: 'STO2 (>4.6V)', active: inputs.sto2High, good: true },
                { key: 'canMasterActive' as const, label: 'CAN Master פעיל', active: inputs.canMasterActive, good: true },
                { key: 'usbConnected' as const, label: 'כבל Micro-USB', active: inputs.usbConnected, good: true },
              ].map((sw) => (
                <button
                  key={sw.key}
                  type="button"
                  onClick={() => onChangeInputs({ [sw.key]: !sw.active })}
                  className={`px-2.5 py-2 rounded-lg border text-[11px] font-medium flex items-center justify-between transition-colors ${
                    sw.active
                      ? 'border-emerald-300 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                      : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <span>{sw.label}</span>
                  <span className={`w-2 h-2 rounded-full ${sw.active ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                </button>
              ))}
              <button
                type="button"
                onClick={() => onChangeInputs({ reversePolarity: !inputs.reversePolarity })}
                className={`col-span-2 px-2.5 py-2 rounded-lg border text-[11px] font-semibold flex items-center justify-between transition-colors ${
                  inputs.reversePolarity
                    ? 'border-red-500 bg-red-600 text-white'
                    : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-300 hover:border-red-400'
                }`}
              >
                <span>הדמה קוטביות הפוכה (+ / − הפוכים)</span>
                <span className="font-mono text-[10px]">{inputs.reversePolarity ? 'ACTIVE' : 'OFF'}</span>
              </button>
            </div>
          </section>

          {/* Motor & Temperature Telemetry Card */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5 text-xs">
            <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Cpu className="w-4 h-4 text-emerald-600" />
              <span>מצב מנוע ותקשורת</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                <div className="text-[10px] text-slate-500 dark:text-slate-400">מצב הנעה</div>
                <div className="font-bold text-slate-900 dark:text-white mt-0.5">{result.motorStateLabelHe}</div>
                <div className="font-mono text-[11px] text-blue-700 dark:text-blue-400" dir="ltr">{result.motorRpm} RPM</div>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                <div className="text-[10px] text-slate-500 dark:text-slate-400">טמפ׳ משוערת PCB</div>
                <div className={`font-mono font-bold text-sm mt-0.5 flex items-center gap-1 ${result.pcbTempC > 85 ? 'text-red-600' : 'text-slate-900 dark:text-white'}`} dir="ltr">
                  {result.pcbTempC > 85 && <Flame className="w-3.5 h-3.5" />}
                  {result.pcbTempC}°C
                </div>
                <div className="text-[10px] text-slate-500">סף הגנה: 110°C</div>
              </div>
            </div>
            <div className="flex items-center justify-between text-[11px] pt-1">
              <span className="flex items-center gap-1.5">
                <span className={`w-2 h-2 rounded-full ${result.canLinkOk ? 'bg-emerald-500' : 'bg-red-500'}`} />
                CANopen: {result.canLinkOk ? 'פעיל' : 'מנותק'}
              </span>
              <span className="flex items-center gap-1.5">
                <Usb className="w-3.5 h-3.5 text-slate-500" />
                USB: {result.usbLinkOk ? 'מחובר' : 'לא מזוהה'}
              </span>
            </div>
          </section>

          {/* Active CANopen Emergency Codes */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">קודי שגיאה פעילים</h3>
              <span className="font-mono text-[11px] text-slate-500" dir="ltr">
                {result.errors.length === 0 ? '0x0000' : `${result.errors.length} active`}
              </span>
            </div>
            {result.errors.length === 0 ? (
              <div className="p-2.5 rounded-lg border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/30 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 shrink-0" />
                <span>אין שגיאות פעילות (0x0000 — No Error).</span>
              </div>
            ) : (
              <div className="space-y-2">
                {result.errors.map((err) => (
                  <div
                    key={err.code}
                    className={`p-2.5 rounded-lg border text-xs ${
                      err.severity === 'critical'
                        ? 'border-red-300 dark:border-red-900 bg-red-50/80 dark:bg-red-950/50 text-red-900 dark:text-red-200'
                        : 'border-amber-300 dark:border-amber-900 bg-amber-50/80 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-white/80 dark:bg-slate-900/80" dir="ltr">
                        {err.code}
                      </span>
                      <span className="font-bold">{err.titleHe}</span>
                    </div>
                    <p className="text-[11px] mt-1 leading-snug opacity-90">{err.detailHe}</p>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Column 2: Live Rail Cascade + Remove/Short Parts + Add Parts + Change Impact Log */}
        <div className="space-y-4 min-w-0">
          {/* Live Power Rail Cascade */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                זרימת מסילות מתח בזמן אמת
              </h3>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                כל שינוי ברכיב מעדכן את כל המסילות שבהמשך השרשרת
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {result.rails.map((rail) => (
                <div key={rail.id} className={`rounded-lg border px-3 py-2 transition-colors ${RAIL_STYLE[rail.status]}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[11px] font-bold" dir="ltr">{rail.name}</span>
                    <span className="font-mono text-xs font-bold tabular-nums" dir="ltr">{rail.voltageText}</span>
                  </div>
                  <div className="text-[11px] font-medium mt-0.5">{rail.labelHe}</div>
                  <div className="text-[10px] opacity-85 mt-0.5">{rail.noteHe}</div>
                </div>
              ))}
            </div>
          </section>

          {/* Remove / Short / Restore Board Components */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Trash2 className="w-4 h-4 text-red-600" />
                  <span>מה קורה כשמורידים או מקצרים רכיב מהלוח?</span>
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  בחר <strong>הסר</strong> (נתק/רכיב שרוף פתוח) או <strong>קצר</strong> כדי לראות מיד את ההשפעה על המעגל.
                </p>
              </div>
              {modifiedCount > 0 && (
                <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-300 dark:border-amber-800">
                  {modifiedCount} שינויים פעילים
                </span>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => setGroupFilter('all')}
                className={`px-2.5 py-1 rounded-md border text-[11px] font-medium ${
                  groupFilter === 'all'
                    ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900'
                    : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                }`}
              >
                הכל ({SIM_PART_CATALOG.length})
              </button>
              {GROUP_META.map((g) => (
                <button
                  key={g.id}
                  type="button"
                  onClick={() => setGroupFilter(g.id)}
                  className={`px-2.5 py-1 rounded-md border text-[11px] font-medium ${
                    groupFilter === g.id
                      ? 'bg-blue-700 text-white border-blue-700'
                      : 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                  }`}
                >
                  {g.titleHe}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {visibleParts.map((part) => {
                const st = parts[part.id];
                const isBridge = part.id === 'bridge_3_1';
                const cardClass =
                  st === 'shorted' || (isBridge && st === 'normal')
                    ? 'border-red-400 dark:border-red-800 bg-red-50/40 dark:bg-red-950/20'
                    : st === 'removed' && !isBridge
                    ? 'border-amber-400 dark:border-amber-700 bg-amber-50/40 dark:bg-amber-950/20'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30';

                return (
                  <div key={part.id} className={`rounded-lg border p-3 flex flex-col justify-between gap-2 ${cardClass}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-mono text-[10px] font-bold text-slate-500 dark:text-slate-400" dir="ltr">
                          {part.designator}
                        </div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white leading-snug">
                          {part.labelHe}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                          {part.shortDescHe}
                        </div>
                      </div>
                    </div>

                    <div className={`grid gap-1 text-[11px] ${part.allowShort ? 'grid-cols-3' : 'grid-cols-2'}`}>
                      <button
                        type="button"
                        onClick={() => onSetPartState(part.id, 'normal')}
                        className={`py-1 rounded border font-medium transition-colors ${
                          st === 'normal'
                            ? isBridge
                              ? 'bg-red-700 text-white border-red-700'
                              : 'bg-emerald-700 text-white border-emerald-700'
                            : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {isBridge ? 'מותקן (קצר!)' : 'תקין'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onSetPartState(part.id, 'removed')}
                        className={`py-1 rounded border font-medium transition-colors ${
                          st === 'removed'
                            ? isBridge
                              ? 'bg-emerald-700 text-white border-emerald-700'
                              : 'bg-amber-600 text-white border-amber-600'
                            : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {isBridge ? 'הוסר (בטוח)' : 'הסר / נתק'}
                      </button>
                      {part.allowShort && (
                        <button
                          type="button"
                          onClick={() => onSetPartState(part.id, 'shorted')}
                          className={`py-1 rounded border font-medium transition-colors ${
                            st === 'shorted'
                              ? 'bg-red-700 text-white border-red-700'
                              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                          }`}
                        >
                          קצר
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Add External / Optional Elements */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Plus className="w-4 h-4 text-emerald-600" />
                <span>מה קורה כשמוסיפים רכיב חיצוני או הגנה למעגל?</span>
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                הפעל תוספות חיצוניות (נגד בלימה, קבל בולק, נגד סיום CAN, או הדמה פיח ב-JST) ובדוק כיצד המערכת מגיבה.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {SIM_ADD_CATALOG.map((item) => {
                const isOn = added[item.id];
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onToggleAdded(item.id)}
                    className={`text-right rounded-lg border p-3 transition-colors flex items-start justify-between gap-3 ${
                      isOn
                        ? item.isRisk
                          ? 'border-red-400 dark:border-red-800 bg-red-50/70 dark:bg-red-950/40'
                          : 'border-emerald-400 dark:border-emerald-800 bg-emerald-50/70 dark:bg-emerald-950/40'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 hover:border-blue-400'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] font-bold text-slate-500 dark:text-slate-400" dir="ltr">
                        {item.designator}
                      </div>
                      <div className="text-xs font-bold text-slate-900 dark:text-white mt-0.5 leading-snug">
                        {item.labelHe}
                      </div>
                      <div className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5 leading-snug">
                        {isOn ? item.onAddHe : item.shortDescHe}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                        isOn
                          ? item.isRisk
                            ? 'bg-red-700 text-white'
                            : 'bg-emerald-700 text-white'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {isOn ? 'מחובר' : 'הוסף'}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Instant Cause -> Effect Log */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-slate-900 dark:text-white">
                יומן השפעה בזמן אמת (סיבה ← תוצאה)
              </h3>
              {changeLog.length > 0 && (
                <button
                  type="button"
                  onClick={onClearLog}
                  className="text-[11px] text-slate-500 hover:text-slate-900 dark:hover:text-white"
                >
                  נקה יומן
                </button>
              )}
            </div>
            {changeLog.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                נסה להסיר, לקצר או להוסיף כל רכיב למעלה — כאן יוצג הסבר מיידי על מה שקורה בכרטיס.
              </p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 max-h-56 overflow-y-auto">
                {changeLog.map((entry) => (
                  <div key={entry.id} className="py-2 flex items-start justify-between gap-2 text-xs">
                    <div className="min-w-0">
                      <span
                        className={`inline-block font-semibold ml-1.5 ${
                          entry.kind === 'short'
                            ? 'text-red-700 dark:text-red-400'
                            : entry.kind === 'remove'
                            ? 'text-amber-700 dark:text-amber-400'
                            : entry.kind === 'add'
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-blue-700 dark:text-blue-400'
                        }`}
                      >
                        {entry.title}
                      </span>
                      <span className="text-slate-700 dark:text-slate-300">{entry.impact}</span>
                    </div>
                    <span className="font-mono text-[10px] text-slate-400 shrink-0" dir="ltr">
                      {entry.time}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
