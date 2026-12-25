'use client';

import React, { useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Box,
  Cable,
  CheckCircle2,
  Cpu,
  Flame,
  Gauge,
  Plus,
  Power,
  RefreshCw,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Usb,
  Waves,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  CABLE_SPECS,
  SIM_ADD_CATALOG,
  SIM_PART_CATALOG,
  SIM_PRESETS,
  type LedColor,
  type LedPattern,
  type RailStatus,
  type SimAddId,
  type SimAddedMap,
  type SimCableType,
  type SimInputs,
  type SimPartId,
  type SimPartState,
  type SimPartsMap,
  type SimPreset,
  type SimResult,
  type SimRuntimeLatches,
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
  latches: SimRuntimeLatches;
  result: SimResult;
  onChangeInputs: (patch: Partial<SimInputs>) => void;
  onSetPartState: (partId: SimPartId, state: SimPartState) => void;
  onToggleAdded: (addId: SimAddId) => void;
  onApplyPreset: (preset: SimPreset) => void;
  onResetAll: () => void;
  onRepairBurned: () => void;
  onDisableEnableReset: () => void;
  onOpenIn3d: () => void;
  onOpenSpicePreset?: (presetId: string) => void;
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
  if (pattern === 'double_flash') return phaseMs < 200 || (phaseMs >= 400 && phaseMs < 600);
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

const STO_QUICK_VOLTAGES: Array<{ v: number; high: boolean; label: string; warn?: boolean }> = [
  { v: 0, high: false, label: '0V' },
  { v: 3.8, high: true, label: '3.8V מת-אזור', warn: true },
  { v: 12, high: true, label: '12V' },
  { v: 24, high: true, label: '24V' },
  { v: 80, high: true, label: '80V סכנה!', warn: true },
];

export default function BoardSimulationView({
  inputs,
  parts,
  added,
  latches,
  result,
  onChangeInputs,
  onSetPartState,
  onToggleAdded,
  onApplyPreset,
  onResetAll,
  onRepairBurned,
  onDisableEnableReset,
  onOpenIn3d,
  onOpenSpicePreset,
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
    SIM_PART_CATALOG.filter((p) => result.effectiveParts[p.id] !== p.defaultState).length +
    SIM_ADD_CATALOG.filter((a) => added[a.id] !== (a.id === 'can_term_120' || a.id === 'ext_fuse_15a')).length;

  const stoDisplayV = Math.min(inputs.sto1V ?? 24, inputs.sto2V ?? 24);
  const effectiveStoV = inputs.sto1High && inputs.sto2High ? stoDisplayV : 0;

  return (
    <div className="space-y-4">
      {/* Header + Quick Scenario Presets */}
      <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-950 dark:text-white flex items-center gap-2">
              <Zap className="w-5 h-5 text-amber-500 shrink-0" />
              <span>סימולציה פיזיקלית של הלוח — Crouzet SQ75 / SMi22</span>
            </h2>
            <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
              חישוב אמיתי לפי מדריך היצרן (<span className="font-mono" dir="ltr">V7</span>): התנגדות והשראות כבל, נחשולי <span className="font-mono" dir="ltr">L·dI/dt</span>, שריפת נתיך <span className="font-mono" dir="ltr">F1 630mA</span> / קסקדת <span className="font-mono" dir="ltr">TLP293</span>, נעילות היסטרזיס ומדידת פלוק בזמן אמת.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenIn3d}
              className="px-3.5 py-2 rounded-lg bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap"
            >
              <Box className="w-4 h-4" />
              <span>הצג השפעה על הלוח ב-3D</span>
            </button>
            {onOpenSpicePreset && (
              <>
                <button
                  type="button"
                  onClick={() => onOpenSpicePreset('dc_bus_ballast')}
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-blue-500 text-xs font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Waves className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <span>פתח DC-Bus ב-SPICE</span>
                </button>
                <button
                  type="button"
                  onClick={() => onOpenSpicePreset('sto_input')}
                  className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:border-blue-500 text-xs font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5 whitespace-nowrap"
                >
                  <Waves className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                  <span>פתח STO ב-SPICE</span>
                </button>
              </>
            )}
            <button
              type="button"
              onClick={onResetAll}
              className="px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 flex items-center gap-1.5 whitespace-nowrap"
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

      {/* Physical Damage Repair Banner */}
      {result.needsPhysicalRepair && (
        <div className="rounded-xl border-2 border-red-500 dark:border-red-700 bg-red-50 dark:bg-red-950/60 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <Flame className="w-5 h-5 text-red-600 dark:text-red-400 shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-bold text-red-950 dark:text-red-100">
                נזק פיזי נרשם בלוח (נתיכים שרופים או רכיבים שנפגעו בקסקדה)
              </div>
              <p className="text-xs text-red-800 dark:text-red-200 mt-0.5">
                {latches.blownF1 && 'נתיך F1 (630mA) נפתח · '}
                {latches.blownExtFuse && 'נתיך חיצוני 15A נפתח · '}
                {Object.keys(latches.cascadeBurned).length > 0 &&
                  `רכיבים שנפגעו: ${Object.keys(latches.cascadeBurned).join(', ')}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onRepairBurned}
            className="px-3.5 py-2 rounded-lg bg-red-700 hover:bg-red-800 text-white text-xs font-bold flex items-center gap-1.5 transition-colors shrink-0"
          >
            <Wrench className="w-3.5 h-3.5" />
            <span>החלף נתיכים ורכיבים שנשרפו</span>
          </button>
        </div>
      )}

      {/* Manual Page 22-23 Hysteresis Latch Banner */}
      {result.requiresDisableEnableReset && (
        <div className="rounded-xl border border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/50 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <RefreshCw className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <div className="text-sm font-bold text-amber-950 dark:text-amber-100">
                תקלה נעולה בקושחה (<span className="font-mono" dir="ltr">{latches.latchedFaultCode}</span>) — מדריך עמ׳ 22–23
              </div>
              <p className="text-xs text-amber-900 dark:text-amber-200 mt-0.5">
                {result.hysteresisCleared
                  ? 'הפרמטרים (מתח 10–74V / טמפ׳) חזרו לתחום המותר — בצע עכשיו מחזור DISABLE ← ENABLE לאיפוס התקלה.'
                  : 'הערך עדיין מחוץ לתחום ההיסטרזיס (נדרש DC-Bus בטווח 10–74V וטמפ׳ מתחת לסף −1V/2°C לפני שניתן לאפס).'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onDisableEnableReset}
            disabled={!result.hysteresisCleared}
            className={`px-3.5 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors shrink-0 ${
              result.hysteresisCleared
                ? 'bg-amber-700 hover:bg-amber-800 text-white'
                : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
            }`}
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>בצע איפוס DISABLE → ENABLE</span>
          </button>
        </div>
      )}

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
      <div className="grid grid-cols-1 xl:grid-cols-[380px_1fr] gap-4 items-start">
        {/* Column 1: Bench Power Supply & Signal Controls */}
        <div className="space-y-4">
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-900 dark:text-white">
                <Gauge className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>ספק כוח מעבדתי ותנאי הרצה</span>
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

            {/* Realistic Damage Physics Toggle */}
            <button
              type="button"
              onClick={() => onChangeInputs({ realisticBurnMode: !inputs.realisticBurnMode })}
              className={`w-full px-3 py-2 rounded-lg border text-xs font-semibold flex items-center justify-between transition-colors ${
                inputs.realisticBurnMode
                  ? 'border-orange-300 dark:border-orange-800 bg-orange-50 dark:bg-orange-950/40 text-orange-950 dark:text-orange-200'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-600 dark:text-slate-400'
              }`}
            >
              <span className="flex items-center gap-1.5">
                <Flame className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400" />
                <span>פיזיקת נזק אמיתית (שריפת נתיכים וקסקדות)</span>
              </span>
              <span className="font-mono text-[10px]">{inputs.realisticBurnMode ? 'REAL-TRIP' : 'SAFE-SIM'}</span>
            </button>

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
                  max={18}
                  step={0.1}
                  value={inputs.currentLimit}
                  onChange={(e) => onChangeInputs({ currentLimit: Number(e.target.value) })}
                  className="w-full accent-amber-600"
                />
              </label>

              {/* Power Cable Selector */}
              <div className="space-y-1.5 pt-1">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-slate-700 dark:text-slate-300 flex items-center gap-1">
                    <Cable className="w-3.5 h-3.5 text-slate-500" />
                    כבל הזנה (<span className="font-mono" dir="ltr">R · L</span>)
                  </span>
                  <span className="font-mono text-[10px] text-slate-500" dir="ltr">
                    {CABLE_SPECS[inputs.cableType || 'awg14_oem'].shortHe}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-1">
                  {(Object.keys(CABLE_SPECS) as SimCableType[]).map((cKey) => {
                    const spec = CABLE_SPECS[cKey];
                    const active = (inputs.cableType || 'awg14_oem') === cKey;
                    return (
                      <button
                        key={cKey}
                        type="button"
                        onClick={() => onChangeInputs({ cableType: cKey })}
                        className={`px-2.5 py-1.5 rounded-md border text-[11px] flex items-center justify-between transition-colors ${
                          active
                            ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/50 text-blue-900 dark:text-blue-200 font-semibold'
                            : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/40 text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        <span className="truncate">{spec.labelHe}</span>
                        <span className="font-mono text-[10px] shrink-0 mr-2" dir="ltr">{spec.shortHe}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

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

              {/* Ballast Threshold Control (Manual p. 20) */}
              <label className="block space-y-1">
                <div className="flex justify-between">
                  <span className="font-medium text-slate-700 dark:text-slate-300">סף הפעלת Ballast (עמ׳ 20)</span>
                  <span
                    className={`font-mono font-bold ${
                      inputs.ballastThresholdV > 0 && inputs.ballastThresholdV <= inputs.vin
                        ? 'text-red-600'
                        : 'text-slate-900 dark:text-white'
                    }`}
                    dir="ltr"
                  >
                    {inputs.ballastThresholdV === 0
                      ? `AUTO (${result.ballastThresholdActualV}V)`
                      : `${inputs.ballastThresholdV}V`}
                  </span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={75}
                  step={1}
                  value={inputs.ballastThresholdV}
                  onChange={(e) => onChangeInputs({ ballastThresholdV: Number(e.target.value) })}
                  className="w-full accent-purple-600"
                />
                <div className="flex justify-between text-[10px] text-slate-400">
                  <span>0 = אוטומטי (Vin + 8V)</span>
                  <span>סף ≤ Vin יחמם/ישרוף את נגד 2.2Ω!</span>
                </div>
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

            {/* STO Voltage Quick Selector */}
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-1.5 text-xs">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-slate-700 dark:text-slate-300">מתח כניסת STO1/2 (רשת 20kΩ)</span>
                <span className="font-mono text-[10px] text-slate-500" dir="ltr">
                  {effectiveStoV.toFixed(1)}V · I_LED {Math.min(result.sto1LedMa, result.sto2LedMa).toFixed(2)}mA
                </span>
              </div>
              <div className="flex flex-wrap gap-1">
                {STO_QUICK_VOLTAGES.map((opt) => {
                  const selected =
                    opt.high === (inputs.sto1High && inputs.sto2High) &&
                    (!opt.high || Math.abs((inputs.sto1V ?? 24) - opt.v) < 0.2);
                  return (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() =>
                        onChangeInputs({
                          sto1High: opt.high,
                          sto2High: opt.high,
                          sto1V: opt.v,
                          sto2V: opt.v,
                        })
                      }
                      className={`px-2 py-1 rounded border text-[10px] font-semibold transition-colors ${
                        selected
                          ? opt.warn
                            ? 'bg-red-700 text-white border-red-700'
                            : 'bg-emerald-700 text-white border-emerald-700'
                          : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Signal Toggle Switches */}
            <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100 dark:border-slate-800 text-xs">
              <button
                type="button"
                onClick={() => onChangeInputs({ enableSwitch: !inputs.enableSwitch })}
                className={`col-span-2 px-2.5 py-2 rounded-lg border text-[11px] font-semibold flex items-center justify-between transition-colors ${
                  inputs.enableSwitch
                    ? 'border-blue-400 dark:border-blue-700 bg-blue-50 dark:bg-blue-950/40 text-blue-900 dark:text-blue-200'
                    : 'border-amber-400 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                }`}
              >
                <span>מתג הפעלה / איפוס (ENABLE / DISABLE)</span>
                <span className="font-mono text-[10px]">{inputs.enableSwitch ? 'ENABLE' : 'DISABLE'}</span>
              </button>

              {[
                { key: 'sto1High' as const, label: 'ערוץ STO1', active: inputs.sto1High },
                { key: 'sto2High' as const, label: 'ערוץ STO2', active: inputs.sto2High },
                { key: 'canMasterActive' as const, label: 'CAN Master פעיל', active: inputs.canMasterActive },
                { key: 'usbConnected' as const, label: 'כבל Micro-USB', active: inputs.usbConnected },
              ].map((sw) => (
                <button
                  key={sw.key}
                  type="button"
                  onClick={() => {
                    const nextVal = !sw.active;
                    if (sw.key === 'sto1High') {
                      onChangeInputs({ sto1High: nextVal, sto1V: nextVal ? Math.max(4.6, inputs.sto1V || 24) : 0 });
                    } else if (sw.key === 'sto2High') {
                      onChangeInputs({ sto2High: nextVal, sto2V: nextVal ? Math.max(4.6, inputs.sto2V || 24) : 0 });
                    } else {
                      onChangeInputs({ [sw.key]: nextVal });
                    }
                  }}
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

          {/* Motor, CANopen CiA 402 & Temperature Telemetry Card */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5 text-xs">
            <div className="font-bold text-slate-900 dark:text-white flex items-center gap-2">
              <Cpu className="w-4 h-4 text-emerald-600" />
              <span>טלמטריית מנוע ו־CANopen CiA 402</span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                <div className="text-[10px] text-slate-500 dark:text-slate-400">מצב הנעה</div>
                <div className="font-bold text-slate-900 dark:text-white mt-0.5">{result.motorStateLabelHe}</div>
                <div className="font-mono text-[11px] text-blue-700 dark:text-blue-400" dir="ltr">{result.motorRpm} RPM</div>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 dark:bg-slate-800/70">
                <div className="text-[10px] text-slate-500 dark:text-slate-400">טמפ׳ PCB / מייצב</div>
                <div className={`font-mono font-bold text-sm mt-0.5 flex items-center gap-1 ${result.pcbTempC > 85 ? 'text-red-600' : 'text-slate-900 dark:text-white'}`} dir="ltr">
                  {result.pcbTempC > 85 && <Flame className="w-3.5 h-3.5" />}
                  {result.pcbTempC}°C
                </div>
                <div className="text-[10px] text-slate-500 font-mono" dir="ltr">LD33: {result.ldoCtrlTempC}°C</div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 font-mono text-[10px]" dir="ltr">
              <div className="p-2 rounded bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                <div className="text-slate-400">NMT / CiA402</div>
                <div className="font-bold text-slate-800 dark:text-slate-200 truncate">{result.nmtState} · {result.cia402State}</div>
              </div>
              <div className="p-2 rounded bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                <div className="text-slate-400">0x1001 · 0x603F</div>
                <div className="font-bold text-slate-800 dark:text-slate-200">{result.errRegisterHex} · {result.lastErrHex}</div>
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

        {/* Column 2: Cascade Alert + Live Rail Cascade + Live Fluke Probes + Parts + Add-ons + Log */}
        <div className="space-y-4 min-w-0">
          {/* Physical Chain-Reaction Cascade Card */}
          {result.cascadeStepsHe.length > 0 && (
            <section className="rounded-xl border-2 border-red-400 dark:border-red-800 bg-red-50/80 dark:bg-red-950/40 p-4 space-y-2">
              <div className="flex items-center gap-2 text-sm font-bold text-red-950 dark:text-red-100">
                <Flame className="w-4 h-4 text-red-600 dark:text-red-400 shrink-0" />
                <span>ניתוח תגובת שרשרת פיזיקלית (Cascade Event)</span>
              </div>
              <ol className="space-y-1.5 text-xs text-red-900 dark:text-red-200">
                {result.cascadeStepsHe.map((step, i) => (
                  <li key={i} className="leading-relaxed font-medium">
                    {step}
                  </li>
                ))}
              </ol>
            </section>
          )}

          {/* Live Power Rail Cascade & Physics Metrics */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                זרימת מסילות מתח ופיזיקת מעגל בזמן אמת
              </h3>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                כל שינוי ברכיב או בכבל מעדכן מיד את כל המסילות
              </span>
            </div>

            {/* Key Physical Telemetry Bar */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 px-2.5 py-1.5">
                <div className="text-[10px] text-slate-500">גליות Ripple</div>
                <div className={`font-mono font-bold ${result.dcBusRippleVpp > 2 ? 'text-amber-600' : 'text-slate-900 dark:text-white'}`} dir="ltr">
                  {result.dcBusRippleVpp.toFixed(2)} Vpp
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 px-2.5 py-1.5">
                <div className="text-[10px] text-slate-500">נחשול L·dI/dt</div>
                <div className={`font-mono font-bold ${result.inductiveSpikeV > 15 ? 'text-red-600' : 'text-slate-900 dark:text-white'}`} dir="ltr">
                  +{result.inductiveSpikeV} V
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 px-2.5 py-1.5">
                <div className="text-[10px] text-slate-500">מפל מתח כבל</div>
                <div className={`font-mono font-bold ${result.wireDropV > 1.2 ? 'text-amber-600' : 'text-slate-900 dark:text-white'}`} dir="ltr">
                  {result.wireDropV.toFixed(2)}V ({result.wireLossW.toFixed(1)}W)
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 px-2.5 py-1.5">
                <div className="text-[10px] text-slate-500">קיבול לעומת 1000µF/A</div>
                <div className={`font-mono font-bold ${result.totalCapUf < result.recommendedCapUf ? 'text-amber-600' : 'text-emerald-600'}`} dir="ltr">
                  {result.totalCapUf}/{result.recommendedCapUf}µF
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40 px-2.5 py-1.5">
                <div className="text-[10px] text-slate-500">פיזור Ballast</div>
                <div className={`font-mono font-bold ${result.ballastPowerW > 50 ? 'text-red-600' : 'text-slate-900 dark:text-white'}`} dir="ltr">
                  {result.ballastPowerW} W
                </div>
              </div>
            </div>

            {/* Compact Transient DC-Bus SVG Scope (0..2.0 ms) */}
            {(() => {
              const W = 640;
              const H = 128;
              const padL = 42;
              const padR = 14;
              const padT = 14;
              const padB = 22;
              const plotW = W - padL - padR;
              const plotH = H - padT - padB;
              const peakV = Math.max(98, result.dcBusV + result.dcBusRippleVpp + result.inductiveSpikeV + 8);
              const yForV = (v: number) => padT + plotH - (Math.max(0, Math.min(peakV, v)) / peakV) * plotH;
              const samples = 80;
              const pts: string[] = [];
              for (let i = 0; i <= samples; i++) {
                const tMs = (i / samples) * 2.0;
                const x = padL + (tMs / 2.0) * plotW;
                const ripple = (result.dcBusRippleVpp * 0.5) * Math.sin(2 * Math.PI * 5 * tMs);
                // Switching / inductive transient event centered at t = 0.65 ms
                const dt = tMs - 0.65;
                const spike =
                  dt > 0
                    ? result.inductiveSpikeV * Math.exp(-dt * 4.5) * Math.cos(2 * Math.PI * 6.5 * dt)
                    : 0;
                const v = inputs.powered ? Math.max(0, result.dcBusV + ripple + spike) : 0;
                pts.push(`${x.toFixed(1)},${yForV(v).toFixed(1)}`);
              }
              const y75 = yForV(75);
              const y90 = yForV(90);
              const traceMax = result.dcBusV + result.inductiveSpikeV;
              const traceColor =
                !inputs.powered
                  ? '#64748b'
                  : traceMax >= 90
                  ? '#dc2626'
                  : traceMax >= 75
                  ? '#d97706'
                  : '#0284c7';
              return (
                <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/60 p-2.5 space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                    <div className="flex items-center gap-2 font-medium text-slate-800 dark:text-slate-200">
                      <Waves className="w-3.5 h-3.5 text-sky-600 dark:text-sky-400" />
                      <span>אוסילוסקופ DC-Bus רגעי (<span className="font-mono" dir="ltr">0–2.0 ms</span>)</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-3 font-mono text-[10px]" dir="ltr">
                      <span className="text-slate-500">DC: {result.dcBusV.toFixed(1)}V</span>
                      <span className="text-amber-600 dark:text-amber-400">--- 75V Max</span>
                      <span className="text-red-600 dark:text-red-400">--- 90V ABS</span>
                      {onOpenSpicePreset && (
                        <button
                          type="button"
                          onClick={() => onOpenSpicePreset('dc_bus_ballast')}
                          className="text-blue-700 dark:text-blue-400 hover:underline font-sans font-semibold"
                          dir="rtl"
                        >
                          אימות מלא ב-SPICE ←
                        </button>
                      )}
                    </div>
                  </div>
                  <svg
                    viewBox={`0 0 ${W} ${H}`}
                    className="w-full h-[120px] block select-none"
                    role="img"
                    aria-label="גרף מתח DC-Bus רגעי"
                  >
                    {[0, 25, 50, 75, 90].map((v) => {
                      const y = yForV(v);
                      const is75 = v === 75;
                      const is90 = v === 90;
                      return (
                        <g key={v}>
                          <line
                            x1={padL}
                            y1={y}
                            x2={W - padR}
                            y2={y}
                            stroke={is90 ? '#ef4444' : is75 ? '#f59e0b' : 'currentColor'}
                            strokeOpacity={is90 || is75 ? 0.8 : 0.12}
                            strokeWidth={is90 || is75 ? 1.1 : 0.8}
                            strokeDasharray={is90 || is75 ? '5 4' : undefined}
                          />
                          <text
                            x={padL - 5}
                            y={y + 3}
                            textAnchor="end"
                            fontSize="9.5"
                            className="fill-slate-500 font-mono"
                          >
                            {v}V
                          </text>
                        </g>
                      );
                    })}
                    {[0, 0.5, 1.0, 1.5, 2.0].map((t) => {
                      const x = padL + (t / 2.0) * plotW;
                      return (
                        <g key={t}>
                          <line
                            x1={x}
                            y1={padT}
                            x2={x}
                            y2={H - padB}
                            stroke="currentColor"
                            strokeOpacity={0.08}
                            strokeWidth={0.8}
                          />
                          <text
                            x={x}
                            y={H - 6}
                            textAnchor="middle"
                            fontSize="9.5"
                            className="fill-slate-500 font-mono"
                          >
                            {t.toFixed(1)}ms
                          </text>
                        </g>
                      );
                    })}
                    <line x1={padL} y1={y75} x2={W - padR} y2={y75} stroke="transparent" />
                    <line x1={padL} y1={y90} x2={W - padR} y2={y90} stroke="transparent" />
                    <polyline
                      fill="none"
                      stroke={traceColor}
                      strokeWidth="2"
                      strokeLinejoin="round"
                      points={pts.join(' ')}
                    />
                  </svg>
                </div>
              );
            })()}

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

          {/* Live Virtual Fluke Probe Readings */}
          <section className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                <Activity className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                <span>מדידות פלוק (Fluke) חיות כעת על גבי הלוח</span>
              </h3>
              <span className="text-[11px] text-slate-500 dark:text-slate-400">
                {inputs.powered ? 'מדידת DC / מילי-וולט חיה' : 'בדיקה במצב כבוי (Ω / דיודה)'}
              </span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {result.probeReadings.map((pr) => (
                <div key={pr.id} className={`rounded-lg border px-3 py-2 ${RAIL_STYLE[pr.status]}`}>
                  <div className="text-[11px] font-bold">{pr.labelHe}</div>
                  <div className="font-mono text-xs font-bold mt-1" dir="ltr">{pr.reading}</div>
                  <div className="flex flex-wrap items-center gap-x-2 text-[10px] mt-1 opacity-90">
                    <span>
                      <span className="text-red-600 dark:text-red-400 font-bold">●</span> {pr.redHe}
                    </span>
                    <span>
                      <span className="text-slate-700 dark:text-slate-300 font-bold">●</span> {pr.blkHe}
                    </span>
                  </div>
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
                  בחר <strong>הסר</strong> (נתק/רכיב שרוף פתוח) או <strong>קצר</strong> — במצב פיזיקה אמיתית קסקדות ונתיכים ישפיעו ישירות על הרכיבים!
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
                const effState = result.effectiveParts[part.id];
                const rawState = parts[part.id];
                const isBridge = part.id === 'bridge_3_1';
                const isCascadeBurned = Boolean(
                  latches.cascadeBurned[part.id] || (part.id === 'f1_630ma' && latches.blownF1)
                );
                const stress = result.partStresses[part.id];
                const cardClass =
                  effState === 'shorted' || (isBridge && effState === 'normal') || isCascadeBurned
                    ? 'border-red-400 dark:border-red-800 bg-red-50/40 dark:bg-red-950/20'
                    : effState === 'removed' && !isBridge
                    ? 'border-amber-400 dark:border-amber-700 bg-amber-50/40 dark:bg-amber-950/20'
                    : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30';

                return (
                  <div key={part.id} className={`rounded-lg border p-3 flex flex-col justify-between gap-2 ${cardClass}`}>
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-mono text-[10px] font-bold text-slate-500 dark:text-slate-400" dir="ltr">
                            {part.designator}
                          </span>
                          {isCascadeBurned && (
                            <span className="px-1.5 py-0.5 rounded bg-red-700 text-white text-[9px] font-bold">
                              {part.id === 'f1_630ma' ? 'F1 נשרף!' : 'נשרף בקסקדה!'}
                            </span>
                          )}
                          {stress && !isCascadeBurned && (
                            <span
                              className={`px-1.5 py-0.5 rounded text-[9px] font-bold ${
                                stress.risk === 'burn'
                                  ? 'bg-red-600 text-white'
                                  : stress.risk === 'warn'
                                  ? 'bg-amber-500 text-slate-950'
                                  : 'bg-emerald-600 text-white'
                              }`}
                            >
                              {stress.labelHe}
                            </span>
                          )}
                        </div>
                        <div className="text-xs font-bold text-slate-900 dark:text-white leading-snug mt-0.5">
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
                          effState === 'normal'
                            ? isBridge
                              ? 'bg-red-700 text-white border-red-700'
                              : 'bg-emerald-700 text-white border-emerald-700'
                            : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        {isBridge ? 'מותקן (קצר!)' : isCascadeBurned && rawState === 'normal' ? 'החלף / תקן' : 'תקין'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onSetPartState(part.id, 'removed')}
                        className={`py-1 rounded border font-medium transition-colors ${
                          effState === 'removed'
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
                            effState === 'shorted'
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
                הפעל תוספות חיצוניות (נגד בלימה, קבל 1000µF/A, נגד סיום CAN, נתיך 15A, או פיח ב-JST) ובדוק כיצד המערכת מגיבה.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {SIM_ADD_CATALOG.map((item) => {
                const isOn = added[item.id];
                const isExtFuseTripped = item.id === 'ext_fuse_15a' && latches.blownExtFuse;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onToggleAdded(item.id)}
                    className={`text-right rounded-lg border p-3 transition-colors flex items-start justify-between gap-3 ${
                      isExtFuseTripped
                        ? 'border-red-500 bg-red-50/80 dark:bg-red-950/50'
                        : isOn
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
                        {isExtFuseTripped ? 'נתיך 15A קפץ! לחץ לתקן או לחיבור מחדש.' : isOn ? item.onAddHe : item.shortDescHe}
                      </div>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded text-[10px] font-bold shrink-0 ${
                        isExtFuseTripped
                          ? 'bg-red-700 text-white'
                          : isOn
                          ? item.isRisk
                            ? 'bg-red-700 text-white'
                            : 'bg-emerald-700 text-white'
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                      }`}
                    >
                      {isExtFuseTripped ? 'נשרף!' : isOn ? 'מחובר' : 'הוסף'}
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
