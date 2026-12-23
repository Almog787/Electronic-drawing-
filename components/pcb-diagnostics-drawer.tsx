'use client';

import React, { useState } from 'react';
import {
  ArrowUpLeft,
  CheckCircle2,
  Download,
  FileJson,
  FileText,
  Gauge,
  ListChecks,
  MapPin,
  RotateCcw,
  ShieldAlert,
  Wrench,
} from 'lucide-react';
import {
  DIAGNOSTIC_HOTSPOTS,
  DIAGNOSTIC_STEPS,
  RESULT_STATUS_META,
  buildDiagnosticReportJson,
  buildDiagnosticReportMarkdown,
  type DiagnosticBoardRevision,
  type DiagnosticHotspot,
  type DiagnosticResultStatus,
  type DiagnosticResultsMap,
} from '@/lib/pcb-diagnostics';

interface PcbDiagnosticsDrawerProps {
  boardRevision: DiagnosticBoardRevision;
  onChangeRevision: (rev: DiagnosticBoardRevision) => void;
  selectedHotspotId: string | null;
  onSelectHotspot: (hotspot: DiagnosticHotspot) => void;
  selectedProbePairIdx: number;
  onSelectProbePair: (idx: number) => void;
  results: DiagnosticResultsMap;
  onUpdateStatus: (hotspotId: string, status: DiagnosticResultStatus) => void;
  onUpdateNote: (hotspotId: string, note: string) => void;
  onResetRevision: () => void;
  visibleHotspotIds: Set<string>;
  onJumpToSheet: (sheetId: number, netName?: string) => void;
}

function downloadTextFile(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

export default function PcbDiagnosticsDrawer({
  boardRevision,
  onChangeRevision,
  selectedHotspotId,
  onSelectHotspot,
  selectedProbePairIdx,
  onSelectProbePair,
  results,
  onUpdateStatus,
  onUpdateNote,
  onResetRevision,
  visibleHotspotIds,
  onJumpToSheet,
}: PcbDiagnosticsDrawerProps) {
  const [tab, setTab] = useState<'flow' | 'probe'>('probe');
  const [confirmReset, setConfirmReset] = useState(false);

  const activeHotspot =
    DIAGNOSTIC_HOTSPOTS.find((h) => h.id === selectedHotspotId) || DIAGNOSTIC_HOTSPOTS[0];
  const activeEntry = results[activeHotspot.id] || { status: 'untested' as DiagnosticResultStatus, note: '' };
  const probePairs = activeHotspot.flukeProbes || [];
  const safePairIdx = probePairs.length > 0 ? Math.min(selectedProbePairIdx, probePairs.length - 1) : 0;
  const activePair = probePairs[safePairIdx] || null;

  const counts = DIAGNOSTIC_HOTSPOTS.reduce(
    (acc, h) => {
      const st = results[h.id]?.status || 'untested';
      acc[st] += 1;
      return acc;
    },
    { pass: 0, suspect: 0, fail: 0, untested: 0 }
  );
  const checkedTotal = counts.pass + counts.suspect + counts.fail;
  const pct = Math.round((checkedTotal / DIAGNOSTIC_HOTSPOTS.length) * 100);

  const handleSelectAndInspect = (h: DiagnosticHotspot, switchToProbe = false) => {
    onSelectHotspot(h);
    if (switchToProbe) setTab('probe');
  };

  const handleExportJson = () => {
    downloadTextFile(
      `crouzet-80350001-${boardRevision}-diagnostics.json`,
      buildDiagnosticReportJson(boardRevision, results),
      'application/json;charset=utf-8'
    );
  };

  const handleExportMd = () => {
    downloadTextFile(
      `crouzet-80350001-${boardRevision}-diagnostics.md`,
      buildDiagnosticReportMarkdown(boardRevision, results),
      'text/markdown;charset=utf-8'
    );
  };

  return (
    <aside className="w-full lg:w-[372px] shrink-0 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col overflow-hidden h-[calc(100vh-238px)] min-h-[540px]">
      {/* Drawer Header: Revision Selector + Progress */}
      <div className="px-3.5 py-3 border-b border-slate-200 dark:border-slate-800 space-y-2.5 bg-slate-50/70 dark:bg-slate-950/40">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900 dark:text-white">
            <ShieldAlert className="w-4 h-4 text-red-600" />
            <span>אבחון מודרך (3D)</span>
          </div>
          <div className="flex items-center rounded-md border border-slate-200 dark:border-slate-700 overflow-hidden text-[11px] font-mono" dir="ltr">
            {(['I144-03H3', 'I144-03H1'] as DiagnosticBoardRevision[]).map((rev) => (
              <button
                key={rev}
                type="button"
                onClick={() => onChangeRevision(rev)}
                className={`px-2 py-0.5 transition-colors ${
                  boardRevision === rev
                    ? 'bg-blue-700 text-white font-semibold'
                    : 'bg-white dark:bg-slate-900 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                {rev}
              </button>
            ))}
          </div>
        </div>

        {/* Summary progress bar */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px] text-slate-600 dark:text-slate-300 tabular-nums">
            <span>נבדקו {checkedTotal} / {DIAGNOSTIC_HOTSPOTS.length} ({pct}%)</span>
            <span className="flex items-center gap-2">
              <span className="text-emerald-700 dark:text-emerald-400">✓ {counts.pass}</span>
              <span className="text-amber-600 dark:text-amber-400">? {counts.suspect}</span>
              <span className="text-red-600 dark:text-red-400">✕ {counts.fail}</span>
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex">
            <div className="bg-emerald-600 h-full transition-all" style={{ width: `${(counts.pass / DIAGNOSTIC_HOTSPOTS.length) * 100}%` }} />
            <div className="bg-amber-500 h-full transition-all" style={{ width: `${(counts.suspect / DIAGNOSTIC_HOTSPOTS.length) * 100}%` }} />
            <div className="bg-red-600 h-full transition-all" style={{ width: `${(counts.fail / DIAGNOSTIC_HOTSPOTS.length) * 100}%` }} />
          </div>
        </div>

        {/* Drawer Sub-Tabs */}
        <div className="grid grid-cols-2 gap-1 bg-slate-200/70 dark:bg-slate-800 p-0.5 rounded-lg text-xs">
          <button
            type="button"
            onClick={() => setTab('flow')}
            className={`py-1.5 rounded-md font-medium flex items-center justify-center gap-1.5 transition-colors ${
              tab === 'flow'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            <ListChecks className="w-3.5 h-3.5" />
            שלבי בדיקה (1–5)
          </button>
          <button
            type="button"
            onClick={() => setTab('probe')}
            className={`py-1.5 rounded-md font-medium flex items-center justify-center gap-1.5 transition-colors ${
              tab === 'probe'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            נקודה פעילה ({activeHotspot.id})
          </button>
        </div>
      </div>

      {/* Scrollable Body */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {tab === 'flow' ? (
          DIAGNOSTIC_STEPS.map((stepObj) => {
            const stepHotspots = stepObj.hotspotIds
              .map((id) => DIAGNOSTIC_HOTSPOTS.find((h) => h.id === id))
              .filter(Boolean) as DiagnosticHotspot[];
            const stepDone = stepHotspots.every((h) => (results[h.id]?.status || 'untested') !== 'untested');

            return (
              <div
                key={stepObj.step}
                className="rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden"
              >
                <div className="px-2.5 py-2 bg-slate-50 dark:bg-slate-800/60 border-b border-slate-200 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                      {stepDone && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />}
                      <span>שלב {stepObj.step} — {stepObj.titleHe}</span>
                    </div>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-snug">
                    {stepObj.summaryHe}
                  </p>
                </div>

                <div className="divide-y divide-slate-100 dark:divide-slate-800">
                  {stepHotspots.map((h) => {
                    const st = results[h.id]?.status || 'untested';
                    const isActive = selectedHotspotId === h.id;
                    const isVisible = visibleHotspotIds.has(h.id);
                    return (
                      <button
                        key={h.id}
                        type="button"
                        onClick={() => handleSelectAndInspect(h, true)}
                        className={`w-full text-right px-2.5 py-2 flex items-center justify-between gap-2 transition-colors ${
                          isActive
                            ? 'bg-blue-50 dark:bg-blue-950/40'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/40'
                        } ${!isVisible ? 'opacity-45' : ''}`}
                      >
                        <div className="min-w-0 flex items-center gap-2">
                          <span
                            className="font-mono text-[11px] font-bold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 shrink-0"
                            dir="ltr"
                          >
                            {h.id}
                          </span>
                          <div className="min-w-0">
                            <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                              {h.title}
                            </div>
                            <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400" dir="ltr">
                              {h.side === 'power' ? 'POWER' : 'MCU'} · {h.powerMode === 'power_off' ? 'Power-OFF' : '24V/0.5A'}
                            </div>
                          </div>
                        </div>
                        <span
                          className={`text-[10px] font-medium px-1.5 py-0.5 rounded border shrink-0 ${RESULT_STATUS_META[st].badgeClass}`}
                        >
                          {RESULT_STATUS_META[st].short}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })
        ) : (
          <div className="space-y-3">
            {/* Active Hotspot Identity Card */}
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 space-y-2">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-500 dark:text-slate-400" dir="ltr">
                    <span className="font-bold text-slate-900 dark:text-white">{activeHotspot.id}</span>
                    <span>·</span>
                    <span>{activeHotspot.side === 'power' ? 'POWER' : 'MCU'}</span>
                    <span>·</span>
                    <span>Step {activeHotspot.step}</span>
                  </div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5 leading-snug">
                    {activeHotspot.title}
                  </h3>
                  <div className="text-[11px] font-mono text-slate-600 dark:text-slate-300 mt-0.5" dir="ltr">
                    {activeHotspot.componentLabel}
                  </div>
                </div>
                <span className={`text-[10px] font-semibold px-2 py-0.5 rounded border shrink-0 ${RESULT_STATUS_META[activeEntry.status].badgeClass}`}>
                  {RESULT_STATUS_META[activeEntry.status].short}
                </span>
              </div>

              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                <strong className="text-slate-700 dark:text-slate-200">מיקום על הלוח: </strong>
                {activeHotspot.locationHe}
              </div>

              <div className="flex flex-wrap gap-1.5 pt-1">
                <button
                  type="button"
                  onClick={() => onSelectHotspot(activeHotspot)}
                  className="px-2.5 py-1 text-[11px] font-medium rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:border-blue-400"
                >
                  מקד מצלמה
                </button>
                <button
                  type="button"
                  onClick={() => onJumpToSheet(activeHotspot.sheetId, activeHotspot.netName)}
                  className="px-2.5 py-1 text-[11px] font-medium rounded bg-blue-700 hover:bg-blue-800 text-white flex items-center gap-1"
                >
                  <ArrowUpLeft className="w-3 h-3" />
                  פתח בגיליון {activeHotspot.sheetId}
                </button>
              </div>
            </div>

            {/* Interactive 3D Fluke Multimeter Probe Guide */}
            {activePair && (
              <div className="rounded-lg border-2 border-amber-400/70 dark:border-amber-600/70 bg-amber-50/40 dark:bg-amber-950/20 p-3 space-y-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 font-bold text-slate-900 dark:text-white">
                    <Gauge className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
                    <span>איפה לגעת עם ה-Fluke (ב-3D)</span>
                  </div>
                  <span
                    className="px-2 py-0.5 rounded bg-amber-500 text-slate-950 font-mono text-[10px] font-bold shrink-0"
                    dir="ltr"
                  >
                    {activePair.dialMode}
                  </span>
                </div>

                {/* Selectable measurement pair pills when multiple tests exist */}
                {probePairs.length > 1 && (
                  <div className="flex flex-wrap gap-1">
                    {probePairs.map((pair, idx) => {
                      const isCurr = idx === safePairIdx;
                      return (
                        <button
                          key={pair.id}
                          type="button"
                          onClick={() => onSelectProbePair(idx)}
                          className={`px-2 py-1 rounded border text-[10px] font-medium transition-colors text-right ${
                            isCurr
                              ? 'bg-slate-900 text-white border-slate-900 dark:bg-amber-400 dark:text-slate-950 dark:border-amber-400'
                              : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-amber-500'
                          }`}
                        >
                          {pair.labelHe}
                        </button>
                      );
                    })}
                  </div>
                )}

                <div className="text-[11px] text-slate-700 dark:text-slate-300">
                  <span className="font-semibold">בורר חוגת המולטימטר: </span>
                  <span className="font-bold text-amber-800 dark:text-amber-300">{activePair.dialLabelHe}</span>
                </div>

                {/* Color-coded RED (+) & BLACK (COM) Probe Touch Boxes */}
                <div className="space-y-1.5">
                  <div className="p-2 rounded-md border border-red-300 dark:border-red-800 bg-red-50/90 dark:bg-red-950/50 flex items-start gap-2">
                    <span className="w-5 h-5 rounded-full bg-red-600 text-white font-mono text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      +
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-red-900 dark:text-red-200 flex items-center gap-1.5">
                        <span>פרוב אדום (+)</span>
                        <span className="font-mono text-[10px] px-1 rounded bg-red-200/80 dark:bg-red-900/80 text-red-950 dark:text-red-100" dir="ltr">
                          {activePair.red.shortTag}
                        </span>
                      </div>
                      <p className="text-[11px] text-red-800 dark:text-red-300 leading-snug mt-0.5">
                        {activePair.red.touchHe}
                      </p>
                    </div>
                  </div>

                  <div className="p-2 rounded-md border border-slate-400 dark:border-slate-600 bg-slate-100 dark:bg-slate-800/90 flex items-start gap-2">
                    <span className="w-5 h-5 rounded-full bg-slate-900 dark:bg-slate-950 text-sky-300 border border-sky-400/70 font-mono text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                      −
                    </span>
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold text-slate-900 dark:text-slate-100 flex items-center gap-1.5">
                        <span>פרוב שחור (COM)</span>
                        <span className="font-mono text-[10px] px-1 rounded bg-slate-300/80 dark:bg-slate-700 text-slate-900 dark:text-slate-100" dir="ltr">
                          {activePair.black.shortTag}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-snug mt-0.5">
                        {activePair.black.touchHe}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Live Expected vs Fault Readout */}
                <div className="grid grid-cols-1 gap-1.5 pt-0.5">
                  <div className="px-2 py-1.5 rounded border border-emerald-200 dark:border-emerald-900 bg-emerald-50/90 dark:bg-emerald-950/50 text-[11px] text-emerald-900 dark:text-emerald-200">
                    <strong>קריאה תקינה: </strong>
                    <span className="font-mono font-bold" dir="ltr">{activePair.expectedRead}</span>
                  </div>
                  {activePair.faultRead && (
                    <div className="px-2 py-1.5 rounded border border-red-200 dark:border-red-900 bg-red-50/90 dark:bg-red-950/50 text-[11px] text-red-900 dark:text-red-200">
                      <strong>סימן תקלה: </strong>
                      <span>{activePair.faultRead}</span>
                    </div>
                  )}
                </div>

                {activePair.swapNoteHe && (
                  <p className="text-[10px] text-amber-900 dark:text-amber-300 bg-amber-100/80 dark:bg-amber-900/30 rounded px-2 py-1 leading-snug">
                    <strong>טיפ מדידה: </strong>{activePair.swapNoteHe}
                  </p>
                )}
              </div>
            )}

            {/* Probe Guide */}
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 space-y-2.5 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                <Wrench className="w-3.5 h-3.5 text-blue-600" />
                <span>ציוד והנחיות כלליות</span>
              </div>
              <div className="p-2 rounded bg-slate-50 dark:bg-slate-800/70 text-[11px] text-slate-700 dark:text-slate-200">
                <span className="font-semibold">ציוד נדרש: </span>
                {activeHotspot.tool}
              </div>
              <p className="text-[11px] text-slate-700 dark:text-slate-300 leading-relaxed">
                {activeHotspot.probeInstructions}
              </p>

              <div className="space-y-1.5 pt-1">
                <div className="p-2 rounded border border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/40 text-[11px] text-emerald-900 dark:text-emerald-200">
                  <strong>תקין: </strong>
                  {activeHotspot.expectedGood}
                </div>
                <div className="p-2 rounded border border-red-200 dark:border-red-900 bg-red-50/70 dark:bg-red-950/40 text-[11px] text-red-900 dark:text-red-200">
                  <strong>תקול / שרוף: </strong>
                  {activeHotspot.faultSign}
                </div>
              </div>
            </div>

            {/* Status Selection + Technician Note */}
            <div className="rounded-lg border border-slate-200 dark:border-slate-800 p-3 space-y-2.5">
              <div className="text-xs font-semibold text-slate-900 dark:text-white">סטטוס בדיקה</div>
              <div className="grid grid-cols-2 gap-1.5">
                {(['untested', 'pass', 'suspect', 'fail'] as DiagnosticResultStatus[]).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => onUpdateStatus(activeHotspot.id, st)}
                    className={`px-2 py-1.5 rounded border text-[11px] font-medium transition-colors ${
                      activeEntry.status === st
                        ? RESULT_STATUS_META[st].btnActive
                        : 'bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700'
                    }`}
                  >
                    {RESULT_STATUS_META[st].label}
                  </button>
                ))}
              </div>

              <div className="space-y-1 pt-1">
                <label
                  htmlFor="diag-note-input"
                  className="block text-[11px] font-medium text-slate-600 dark:text-slate-300"
                >
                  הערת טכנאי / ערך שנמדד (נשמר מקומית ל-{boardRevision})
                </label>
                <textarea
                  id="diag-note-input"
                  rows={3}
                  value={activeEntry.note}
                  onChange={(e) => onUpdateNote(activeHotspot.id, e.target.value)}
                  placeholder="לדוגמה: נמדד 0.002V בכיוון הפוך, הוחלף TLP293..."
                  className="w-full rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Footer: Export Report (JSON / Markdown) & Reset */}
      <div className="px-3 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 space-y-2">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-700 dark:text-slate-300">
          <Download className="w-3.5 h-3.5" />
          <span>ייצוא דוח בדיקה</span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <button
            type="button"
            onClick={handleExportJson}
            className="px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 flex items-center justify-center gap-1.5"
          >
            <FileJson className="w-3.5 h-3.5 text-sky-600" />
            JSON
          </button>
          <button
            type="button"
            onClick={handleExportMd}
            className="px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 flex items-center justify-center gap-1.5"
          >
            <FileText className="w-3.5 h-3.5 text-emerald-600" />
            Markdown
          </button>
        </div>
        {confirmReset ? (
          <div className="flex items-center justify-between gap-2 pt-1 text-[11px]">
            <span className="text-red-700 dark:text-red-400">לאפס את כל הבדיקות של {boardRevision}?</span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  onResetRevision();
                  setConfirmReset(false);
                }}
                className="px-2 py-0.5 rounded bg-red-700 text-white font-medium"
              >
                אפס
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="px-2 py-0.5 rounded border border-slate-300 dark:border-slate-700 text-slate-600 dark:text-slate-300"
              >
                ביטול
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmReset(true)}
            className="w-full py-1 text-[11px] text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400 flex items-center justify-center gap-1"
          >
            <RotateCcw className="w-3 h-3" />
            איפוס תוצאות {boardRevision}
          </button>
        )}
      </div>
    </aside>
  );
}
