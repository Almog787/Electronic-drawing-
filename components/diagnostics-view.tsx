'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpLeft,
  CheckSquare,
  Download,
  Plus,
  RotateCcw,
  Search,
  Square,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import type {
  BoardDocument,
  ContinuityCheckItem,
  EmergencyCode,
  FaultFlag,
  FaultState,
  TechnicianState,
} from '@/lib/types';
import { FAULT_STATE_META } from '@/lib/status-styles';

interface DiagnosticsViewProps {
  doc: BoardDocument;
  techState: TechnicianState;
  focusedFlagId: string | null;
  onUpdateTechState: (updater: (prev: TechnicianState) => TechnicianState) => void;
  onUpdateDoc: (updater: (prev: BoardDocument) => BoardDocument) => void;
  onJumpToSheet: (sheetId: number, netName?: string) => void;
  onOpenPcbLab?: (tab: 'gerber' | 'spice' | 're_drc') => void;
}

export default function DiagnosticsView({
  doc,
  techState,
  focusedFlagId,
  onUpdateTechState,
  onUpdateDoc,
  onJumpToSheet,
  onOpenPcbLab,
}: DiagnosticsViewProps) {
  const [codeQuery, setCodeQuery] = useState('');
  const [selectedEmergencyCode, setSelectedEmergencyCode] = useState<string>(
    doc.emergencyCodes[0]?.code || ''
  );
  const [showAddCheck, setShowAddCheck] = useState(false);
  const [newCheckTitle, setNewCheckTitle] = useState('');
  const [newCheckTarget, setNewCheckTarget] = useState('');
  const [newCheckExpected, setNewCheckExpected] = useState('');

  const [showAddFlag, setShowAddFlag] = useState(false);
  const [flagDraft, setFlagDraft] = useState<FaultFlag>({
    id: '',
    code: '',
    title: '',
    location: '',
    severity: 'warning',
    sheetId: 1,
    relatedNets: [],
    description: '',
    recommendedAction: '',
  });

  const [showAddCode, setShowAddCode] = useState(false);
  const [codeDraft, setCodeDraft] = useState({
    code: '',
    title: '',
    category: 'בדיקה חדשה',
    sheetId: 1,
    description: '',
    probePoint: '',
  });

  const handleSaveFlag = (e: React.FormEvent) => {
    e.preventDefault();
    if (!flagDraft.code.trim() || !flagDraft.title.trim()) return;
    const id = `FAULT-${Date.now()}`;
    const nextFlag: FaultFlag = {
      ...flagDraft,
      id,
      code: flagDraft.code.trim(),
      title: flagDraft.title.trim(),
      location: flagDraft.location.trim() || 'מיקום מותאם',
      description: flagDraft.description.trim() || 'תועד ידנית ע"י המשתמש.',
      recommendedAction: flagDraft.recommendedAction.trim() || 'אימות פיזי במולטימטר.',
      sheetId: Math.min(Math.max(1, Number(flagDraft.sheetId) || 1), doc.sheets.length),
    };
    onUpdateDoc((prev) => ({ ...prev, faultFlags: [...prev.faultFlags, nextFlag] }));
    setFlagDraft({
      id: '',
      code: '',
      title: '',
      location: '',
      severity: 'warning',
      sheetId: 1,
      relatedNets: [],
      description: '',
      recommendedAction: '',
    });
    setShowAddFlag(false);
  };

  const handleDeleteFlag = (id: string) => {
    onUpdateDoc((prev) => ({
      ...prev,
      faultFlags: prev.faultFlags.filter((f) => f.id !== id),
    }));
  };

  const handleSaveCode = (e: React.FormEvent) => {
    e.preventDefault();
    if (!codeDraft.code.trim() || !codeDraft.title.trim()) return;
    const nextCode: EmergencyCode = {
      code: codeDraft.code.trim(),
      title: codeDraft.title.trim(),
      category: codeDraft.category.trim() || 'כללי',
      sheetIds: [Math.min(Math.max(1, Number(codeDraft.sheetId) || 1), doc.sheets.length)],
      relatedNets: [],
      description: codeDraft.description.trim() || 'קוד שגיאה שנוסף מקומית.',
      probePoints: codeDraft.probePoint.trim() ? [codeDraft.probePoint.trim()] : ['בדיקת המשכיות ומתחים'],
      nextChecks: ['אימות מול Datasheet ותיעוד ממצאים'],
    };
    onUpdateDoc((prev) => ({ ...prev, emergencyCodes: [...prev.emergencyCodes, nextCode] }));
    setSelectedEmergencyCode(nextCode.code);
    setCodeDraft({ code: '', title: '', category: 'בדיקה חדשה', sheetId: 1, description: '', probePoint: '' });
    setShowAddCode(false);
  };

  const handleDeleteCode = (code: string) => {
    onUpdateDoc((prev) => ({
      ...prev,
      emergencyCodes: prev.emergencyCodes.filter((c) => c.code !== code),
    }));
  };

  const filteredCodes = useMemo(() => {
    const q = codeQuery.trim().toLowerCase();
    if (!q) return doc.emergencyCodes;
    return doc.emergencyCodes.filter(
      (c) =>
        c.code.toLowerCase().includes(q) ||
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        c.category.toLowerCase().includes(q)
    );
  }, [doc.emergencyCodes, codeQuery]);

  const activeEmergency = useMemo(
    () =>
      doc.emergencyCodes.find((c) => c.code === selectedEmergencyCode) ||
      filteredCodes[0] ||
      null,
    [doc.emergencyCodes, selectedEmergencyCode, filteredCodes]
  );

  const allChecks = useMemo(
    () => [...doc.checklist, ...techState.customChecks],
    [doc.checklist, techState.customChecks]
  );

  const groupedChecks = useMemo(() => {
    const map = new Map<string, ContinuityCheckItem[]>();
    for (const item of allChecks) {
      const list = map.get(item.group) || [];
      list.push(item);
      map.set(item.group, list);
    }
    return Array.from(map.entries());
  }, [allChecks]);

  const checkedCount = allChecks.filter((c) => techState.checkedItems[c.id]).length;
  const progressPct = allChecks.length > 0 ? Math.round((checkedCount / allChecks.length) * 100) : 0;

  const handleToggleCheck = (id: string) => {
    onUpdateTechState((prev) => ({
      ...prev,
      checkedItems: {
        ...prev.checkedItems,
        [id]: !prev.checkedItems[id],
      },
    }));
  };

  const handleMeasurementChange = (id: string, value: string) => {
    onUpdateTechState((prev) => ({
      ...prev,
      measurements: {
        ...prev.measurements,
        [id]: value,
      },
    }));
  };

  const handleFaultStateChange = (flagId: string, next: FaultState) => {
    onUpdateTechState((prev) => ({
      ...prev,
      faultStates: {
        ...prev.faultStates,
        [flagId]: next,
      },
    }));
  };

  const handleFaultNoteChange = (flagId: string, note: string) => {
    onUpdateTechState((prev) => ({
      ...prev,
      faultNotes: {
        ...prev.faultNotes,
        [flagId]: note,
      },
    }));
  };

  const handleAddCustomCheck = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCheckTitle.trim()) return;
    const item: ContinuityCheckItem = {
      id: `custom-${Date.now()}`,
      group: 'בדיקות טכנאי מותאמות אישית',
      title: newCheckTitle.trim(),
      target: newCheckTarget.trim() || 'נקודת מדידה מותאמת',
      expected: newCheckExpected.trim() || 'לפי מפרט',
      sheetId: 1,
    };
    onUpdateTechState((prev) => ({
      ...prev,
      customChecks: [...prev.customChecks, item],
    }));
    setNewCheckTitle('');
    setNewCheckTarget('');
    setNewCheckExpected('');
    setShowAddCheck(false);
  };

  const handleDeleteCustomCheck = (id: string) => {
    onUpdateTechState((prev) => {
      const nextChecked = { ...prev.checkedItems };
      delete nextChecked[id];
      const nextMeas = { ...prev.measurements };
      delete nextMeas[id];
      return {
        ...prev,
        checkedItems: nextChecked,
        measurements: nextMeas,
        customChecks: prev.customChecks.filter((c) => c.id !== id),
      };
    });
  };

  const handleExportReport = () => {
    const report = {
      documentId: doc.id,
      partNumber: doc.partNumber,
      pcbCode: doc.pcbCode,
      exportedAt: new Date().toISOString(),
      progress: `${checkedCount}/${allChecks.length} (${progressPct}%)`,
      faultFlags: doc.faultFlags.map((f) => ({
        id: f.id,
        title: f.title,
        status: techState.faultStates[f.id] || 'pending',
        notes: techState.faultNotes[f.id] || '',
      })),
      checklist: allChecks.map((c) => ({
        id: c.id,
        title: c.title,
        target: c.target,
        checked: Boolean(techState.checkedItems[c.id]),
        measurement: techState.measurements[c.id] || '',
      })),
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${doc.id}-diagnostic-report.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleExportChecklistCsv = () => {
    const header = ['Group', 'ID', 'Title', 'Target', 'Expected', 'Checked', 'Measurement', 'Sheet'];
    const rows = allChecks.map((c) => [
      c.group,
      c.id,
      c.title,
      c.target,
      c.expected,
      techState.checkedItems[c.id] ? 'YES' : 'NO',
      techState.measurements[c.id] || '',
      String(c.sheetId),
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${doc.id}-continuity-checklist.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleResetChecklist = () => {
    onUpdateTechState((prev) => ({
      ...prev,
      checkedItems: {},
      measurements: {},
    }));
  };

  return (
    <div className="space-y-6">
      {/* Section 1: CANopen Emergency Code Triage */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              איתור תקלות לפי קוד שגיאה (CANopen Emergency)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              בחר או חפש קוד שגיאה מתוך המדריך כדי להגיע ישירות לגיליון השרטוט ולנקודות המדידה.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={codeQuery}
                onChange={(e) => setCodeQuery(e.target.value)}
                placeholder="חפש קוד (לדוגמה 0x2280, STO)..."
                aria-label="חפש קוד שגיאה"
                className="w-full pr-9 pl-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
              />
            </div>
            <button
              type="button"
              onClick={() => setShowAddCode((v) => !v)}
              className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-1 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              הוסף קוד
            </button>
          </div>
        </div>

        {showAddCode && (
          <form
            onSubmit={handleSaveCode}
            className="p-4 bg-blue-50/60 dark:bg-blue-950/30 border-b border-blue-200 dark:border-blue-900 grid grid-cols-1 md:grid-cols-6 gap-2.5"
          >
            <input
              type="text"
              required
              value={codeDraft.code}
              onChange={(e) => setCodeDraft({ ...codeDraft, code: e.target.value })}
              placeholder="קוד (למשל 0x3210)"
              dir="ltr"
              className="px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
            />
            <input
              type="text"
              required
              value={codeDraft.title}
              onChange={(e) => setCodeDraft({ ...codeDraft, title: e.target.value })}
              placeholder="כותרת התקלה"
              className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded md:col-span-2"
            />
            <input
              type="text"
              value={codeDraft.probePoint}
              onChange={(e) => setCodeDraft({ ...codeDraft, probePoint: e.target.value })}
              placeholder="נקודת מדידה"
              className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
            />
            <input
              type="number"
              min={1}
              max={doc.sheets.length}
              value={codeDraft.sheetId}
              onChange={(e) => setCodeDraft({ ...codeDraft, sheetId: Number(e.target.value) })}
              placeholder="גיליון"
              className="px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
            />
            <div className="flex items-center gap-1.5">
              <button
                type="submit"
                className="flex-1 px-3 py-1.5 text-xs font-medium bg-blue-700 text-white rounded hover:bg-blue-800"
              >
                שמור
              </button>
              <button
                type="button"
                onClick={() => setShowAddCode(false)}
                className="p-1.5 text-slate-500 hover:text-slate-800"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-[340px_minmax(0,1fr)] divide-y lg:divide-y-0 lg:divide-x lg:divide-x-reverse divide-slate-200 dark:divide-slate-800">
          {/* Code List */}
          <div className="divide-y divide-slate-100 dark:divide-slate-800/70 max-h-[390px] overflow-y-auto">
            {filteredCodes.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500 dark:text-slate-400">
                לא נמצאו קודי שגיאה תואמים לחיפוש.
              </div>
            ) : (
              filteredCodes.map((ec) => {
                const isActive = activeEmergency?.code === ec.code;
                return (
                  <button
                    key={ec.code}
                    type="button"
                    onClick={() => setSelectedEmergencyCode(ec.code)}
                    className={`w-full text-right px-4 py-3 transition-colors ${
                      isActive
                        ? 'bg-blue-50/90 dark:bg-blue-950/40'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span
                        dir="ltr"
                        className={`text-xs font-mono font-bold tabular-nums ${
                          isActive
                            ? 'text-blue-700 dark:text-blue-300'
                            : 'text-slate-900 dark:text-slate-100'
                        }`}
                      >
                        {ec.code}
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        {ec.category}
                      </span>
                    </div>
                    <div className="text-xs text-slate-700 dark:text-slate-300 mt-1 font-medium">
                      {ec.title}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          {/* Code Detail */}
          <div className="p-5 flex flex-col gap-4">
            {activeEmergency ? (
              <>
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                      <span className="font-mono font-bold text-red-700 dark:text-red-400" dir="ltr">
                        {activeEmergency.code}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{activeEmergency.category}</span>
                      {activeEmergency.relatedFaultFlag && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono text-red-700 dark:text-red-400 font-semibold" dir="ltr">
                            {activeEmergency.relatedFaultFlag}
                          </span>
                        </>
                      )}
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-white mt-1">
                      {activeEmergency.title}
                    </h3>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {activeEmergency.sheetIds.map((sid) => (
                      <button
                        key={sid}
                        type="button"
                        onClick={() => onJumpToSheet(sid, activeEmergency.relatedNets[0])}
                        className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:border-blue-500 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-1 whitespace-nowrap"
                      >
                        <ArrowUpLeft className="w-3.5 h-3.5" />
                        גיליון {sid}
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => handleDeleteCode(activeEmergency.code)}
                      className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-400 hover:text-red-600"
                      title="מחק קוד שגיאה"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                  {activeEmergency.description}
                </p>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div>
                    <h4 className="text-xs font-semibold text-slate-900 dark:text-white mb-2">
                      נקודות מדידה מומלצות
                    </h4>
                    <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                      {activeEmergency.probePoints.map((pt, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="font-mono text-slate-400 tabular-nums">{i + 1}.</span>
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-slate-900 dark:text-white mb-2">
                      בדיקות המשך ואמצעי זהירות
                    </h4>
                    <ul className="space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
                      {activeEmergency.nextChecks.map((ck, i) => (
                        <li key={i} className="flex items-start gap-2">
                          <span className="font-mono text-slate-400 tabular-nums">{i + 1}.</span>
                          <span>{ck}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center gap-1.5">
                  <span className="text-[11px] text-slate-500 dark:text-slate-400 ml-1">
                    רשתות קשורות:
                  </span>
                  {activeEmergency.relatedNets.map((net) => (
                    <button
                      key={net}
                      type="button"
                      onClick={() => onJumpToSheet(activeEmergency.sheetIds[0], net)}
                      dir="ltr"
                      className="px-2 py-0.5 text-[11px] font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-blue-400 hover:text-blue-700 dark:hover:text-blue-300"
                    >
                      {net}
                    </button>
                  ))}
                </div>
              </>
            ) : null}
          </div>
        </div>

        {/* CANopen Error Objects Reference Bar (Appendix B p. 32–33 & p. 13) */}
        <div className="px-5 py-2.5 bg-slate-50 dark:bg-slate-800/50 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-600 dark:text-slate-300">
          <span className="font-semibold text-slate-800 dark:text-slate-100">אובייקטי בדיקה ב-CANopen:</span>
          <span>
            <code className="font-mono font-semibold text-blue-700 dark:text-blue-400" dir="ltr">0x603F:00</code> שגיאה אחרונה
          </span>
          <span>
            <code className="font-mono font-semibold text-blue-700 dark:text-blue-400" dir="ltr">0x1001:00</code> אוגר (ביט 1 זרם, 2 מתח, 3 טמפ׳, 4 תקשורת)
          </span>
          <span>
            <code className="font-mono font-semibold text-blue-700 dark:text-blue-400" dir="ltr">0x1003:01..04</code> היסטוריה (0 ב-<code className="font-mono" dir="ltr">:00</code> מאפס)
          </span>
          <span>
            <code className="font-mono font-semibold text-blue-700 dark:text-blue-400" dir="ltr">0x2FFF:00 = 0x64747372</code> איפוס / Bootloader
          </span>
        </div>
      </section>

      {/* Official Appendix A: Bi-color Status LED Table */}
      {doc.statusLedTable && doc.statusLedTable.length > 0 && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                אבחון לפי נורית הסטטוס הדו-צבעית (Appendix A, עמ׳ 27–28)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                במקרה של התנגשות בין ירוק לאדום — הנורית מאירה באדום. קצב: F = 10Hz · B = 2.5Hz · 1F–4F = הבזקים + השהיית 1s.
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-xs">
              <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                <tr>
                  <th className="py-2 px-4 font-medium">צבע ודפוס הבהוב</th>
                  <th className="py-2 px-4 font-medium">מצב CiA 301</th>
                  <th className="py-2 px-4 font-medium">משמעות</th>
                  <th className="py-2 px-4 font-medium">פעולה מומלצת</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {doc.statusLedTable.map((led) => (
                  <tr key={led.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-2 px-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      <span className="inline-flex items-center gap-2">
                        <span
                          className={`w-2.5 h-2.5 rounded-full shrink-0 ${
                            led.color === 'green'
                              ? 'bg-emerald-500'
                              : led.color === 'red'
                              ? 'bg-red-500'
                              : 'bg-gradient-to-l from-emerald-500 to-red-500'
                          }`}
                        />
                        {led.pattern}
                      </span>
                    </td>
                    <td className="py-2 px-4 font-mono text-[11px] font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap" dir="ltr">
                      {led.state}
                    </td>
                    <td className="py-2 px-4 text-slate-700 dark:text-slate-300">{led.meaning}</td>
                    <td className="py-2 px-4 text-slate-600 dark:text-slate-400">{led.action}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Section 2: Fault Flag Bench Tracker */}
      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              דגלי תקלה והערות ביקורת פיזיות
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              עקוב אחר מצב כל מוקד חשוד, הוסף דגלים חדשים ותעד ממצאים — הכל נשמר מקומית בדפדפן.
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddFlag((v) => !v)}
            className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            הוסף דגל תקלה
          </button>
        </div>

        {showAddFlag && (
          <form
            onSubmit={handleSaveFlag}
            className="bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-900 rounded-lg p-4 space-y-2.5"
          >
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
              <input
                type="text"
                required
                value={flagDraft.code}
                onChange={(e) => setFlagDraft({ ...flagDraft, code: e.target.value })}
                placeholder="קוד (למשל NOTE-01)"
                dir="ltr"
                className="px-2.5 py-1.5 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
              />
              <input
                type="text"
                required
                value={flagDraft.title}
                onChange={(e) => setFlagDraft({ ...flagDraft, title: e.target.value })}
                placeholder="כותרת הממצא"
                className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded md:col-span-2"
              />
              <select
                value={flagDraft.severity}
                onChange={(e) =>
                  setFlagDraft({ ...flagDraft, severity: e.target.value as 'critical' | 'warning' })
                }
                className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
              >
                <option value="critical">קריטי</option>
                <option value="warning">אזהרה / לבדיקה</option>
              </select>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-2.5">
              <input
                type="text"
                value={flagDraft.location}
                onChange={(e) => setFlagDraft({ ...flagDraft, location: e.target.value })}
                placeholder="מיקום פיזי על ה-PCB"
                className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
              />
              <input
                type="text"
                value={flagDraft.description}
                onChange={(e) => setFlagDraft({ ...flagDraft, description: e.target.value })}
                placeholder="תיאור התקלה"
                className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded md:col-span-2"
              />
              <div className="flex items-center gap-1.5">
                <button
                  type="submit"
                  className="flex-1 px-3 py-1.5 text-xs font-medium bg-blue-700 text-white rounded hover:bg-blue-800"
                >
                  שמור דגל
                </button>
                <button
                  type="button"
                  onClick={() => setShowAddFlag(false)}
                  className="px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded text-slate-600 dark:text-slate-300"
                >
                  ביטול
                </button>
              </div>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {doc.faultFlags.map((flag) => {
            const state = techState.faultStates[flag.id] || 'pending';
            const note = techState.faultNotes[flag.id] || '';
            const isFocused = focusedFlagId === flag.id;
            return (
              <div
                key={flag.id}
                className={`bg-white dark:bg-slate-900 rounded-lg border p-4 flex flex-col gap-3 ${
                  isFocused
                    ? 'border-red-500 ring-2 ring-red-500/20'
                    : flag.severity === 'critical'
                    ? 'border-red-200 dark:border-red-900/80'
                    : 'border-amber-200 dark:border-amber-900/80'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-red-700 dark:text-red-400" dir="ltr">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      {flag.code}
                    </div>
                    <h3 className="text-sm font-semibold text-slate-900 dark:text-white mt-1 leading-snug">
                      {flag.title}
                    </h3>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                      {flag.location}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleDeleteFlag(flag.id)}
                    className="p-1 text-slate-300 hover:text-red-600"
                    title="מחק דגל תקלה"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {flag.description}
                </p>

                <div className="text-xs bg-slate-50 dark:bg-slate-800/70 rounded-md p-2.5 text-slate-700 dark:text-slate-200 border border-slate-200/70 dark:border-slate-700/70">
                  <span className="font-semibold">פעולה מומלצת: </span>
                  {flag.recommendedAction}
                </div>

                <div className="space-y-2 mt-auto pt-2 border-t border-slate-100 dark:border-slate-800">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      htmlFor={`state-${flag.id}`}
                      className="text-[11px] font-medium text-slate-500 dark:text-slate-400"
                    >
                      סטטוס טיפול:
                    </label>
                    <select
                      id={`state-${flag.id}`}
                      value={state}
                      onChange={(e) => handleFaultStateChange(flag.id, e.target.value as FaultState)}
                      className={`text-xs font-medium px-2 py-1 rounded border focus:outline-none ${FAULT_STATE_META[state].className}`}
                    >
                      <option value="pending">ממתין לבדיקה</option>
                      <option value="inspecting">בבדיקה</option>
                      <option value="ok">תקין</option>
                      <option value="defect">נמצא פגם</option>
                    </select>
                  </div>

                  <textarea
                    value={note}
                    onChange={(e) => handleFaultNoteChange(flag.id, e.target.value)}
                    rows={2}
                    placeholder="הערות טכנאי / תוצאות מדידה / ניקוי IPA..."
                    className="w-full text-xs p-2 rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30 resize-none"
                  />

                  <button
                    type="button"
                    onClick={() => onJumpToSheet(flag.sheetId, flag.relatedNets[0])}
                    className="text-xs font-medium text-blue-700 dark:text-blue-400 hover:underline flex items-center gap-1"
                  >
                    <ArrowUpLeft className="w-3.5 h-3.5" />
                    הצג בשרטוט (גיליון {flag.sheetId})
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Section 3: Interactive Pre-Power Continuity Checklist */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              רשימת בדיקות רציפות ואימות לפני הפעלת מתח
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              הושלמו {checkedCount} מתוך {allChecks.length} בדיקות ({progressPct}%)
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowAddCheck((v) => !v)}
              className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-1.5 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              הוסף בדיקה
            </button>
            {onOpenPcbLab && (
              <button
                type="button"
                onClick={() => onOpenPcbLab('re_drc')}
                className="px-3 py-1.5 text-xs font-medium rounded-md border border-blue-300 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200 hover:bg-blue-100 dark:hover:bg-blue-900/50 flex items-center gap-1.5 whitespace-nowrap"
              >
                <Wrench className="w-3.5 h-3.5" />
                מפת רציפות ו-DRC
              </button>
            )}
            <button
              type="button"
              onClick={handleExportChecklistCsv}
              className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-1.5 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>
            <button
              type="button"
              onClick={handleExportReport}
              className="px-3 py-1.5 text-xs font-medium rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 flex items-center gap-1.5 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              ייצא דוח JSON
            </button>
            <button
              type="button"
              onClick={handleResetChecklist}
              className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              title="אפס סימונים ומדידות"
              aria-label="אפס סימונים ומדידות"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="h-1.5 bg-slate-100 dark:bg-slate-800 w-full">
          <div
            className={`h-full transition-all duration-300 ${
              progressPct === 100 ? 'bg-emerald-600' : 'bg-blue-600'
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>

        {showAddCheck && (
          <form
            onSubmit={handleAddCustomCheck}
            className="p-4 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-4 gap-3"
          >
            <input
              type="text"
              required
              value={newCheckTitle}
              onChange={(e) => setNewCheckTitle(e.target.value)}
              placeholder="שם הבדיקה (חובה)"
              className="px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md"
            />
            <input
              type="text"
              value={newCheckTarget}
              onChange={(e) => setNewCheckTarget(e.target.value)}
              placeholder="נקודות מדידה (למשל פין 1 ↔ 3)"
              className="px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md"
            />
            <input
              type="text"
              value={newCheckExpected}
              onChange={(e) => setNewCheckExpected(e.target.value)}
              placeholder="תוצאה צפויה (למשל > 10 kΩ)"
              className="px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-md"
            />
            <button
              type="submit"
              className="px-4 py-1.5 text-xs font-medium bg-blue-700 hover:bg-blue-800 text-white rounded-md"
            >
              שמור בדיקה
            </button>
          </form>
        )}

        <div className="divide-y divide-slate-200 dark:divide-slate-800">
          {groupedChecks.map(([groupName, items]) => (
            <div key={groupName}>
              <div className="px-5 py-2 bg-slate-50/80 dark:bg-slate-800/40 text-xs font-semibold text-slate-600 dark:text-slate-300">
                {groupName}
              </div>
              <div className="divide-y divide-slate-100 dark:divide-slate-800/70">
                {items.map((item) => {
                  const checked = Boolean(techState.checkedItems[item.id]);
                  const isCustom = item.id.startsWith('custom-');
                  return (
                    <div
                      key={item.id}
                      className={`px-5 py-3 flex flex-col md:flex-row md:items-center gap-3 transition-colors ${
                        checked ? 'bg-emerald-50/40 dark:bg-emerald-950/15' : ''
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => handleToggleCheck(item.id)}
                        className="flex items-start gap-3 text-right flex-1 min-w-0"
                      >
                        {checked ? (
                          <CheckSquare className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                        ) : (
                          <Square className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <div
                            className={`text-xs font-medium flex items-center gap-2 ${
                              checked
                                ? 'line-through text-slate-500 dark:text-slate-400'
                                : 'text-slate-900 dark:text-slate-100'
                            }`}
                          >
                            <span>{item.title}</span>
                            {item.critical && !checked && (
                              <span className="text-[10px] font-semibold text-red-700 dark:text-red-400">
                                · קריטי
                              </span>
                            )}
                          </div>
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            יעד: {item.target} · צפוי: {item.expected}
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-2 shrink-0 pr-7 md:pr-0">
                        <input
                          type="text"
                          value={techState.measurements[item.id] || ''}
                          onChange={(e) => handleMeasurementChange(item.id, e.target.value)}
                          placeholder="מדידה (Ω / V / הערה)"
                          className="w-40 px-2.5 py-1 text-xs font-mono bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
                        />
                        <button
                          type="button"
                          onClick={() => onJumpToSheet(item.sheetId)}
                          className="text-[11px] font-medium text-blue-700 dark:text-blue-400 hover:underline whitespace-nowrap"
                        >
                          גיליון {item.sheetId}
                        </button>
                        {isCustom && (
                          <button
                            type="button"
                            onClick={() => handleDeleteCustomCheck(item.id)}
                            className="p-1 text-slate-400 hover:text-red-600"
                            aria-label="מחק בדיקה"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
