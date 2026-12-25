'use client';

import React, { useRef, useState } from 'react';
import { Download, FileUp, FolderOpen, Pencil, Plus, RotateCcw, Trash2 } from 'lucide-react';
import type { BoardDocument } from '@/lib/types';

interface DocumentsViewProps {
  documents: BoardDocument[];
  activeDocId: string;
  overriddenDocIds: string[];
  onSelectDoc: (docId: string) => void;
  onAddDocument: (doc: BoardDocument) => void;
  onDeleteDocument: (docId: string) => void;
  onUpdateDoc: (docId: string, updater: (prev: BoardDocument) => BoardDocument) => void;
  onResetBuiltInDoc: (docId: string) => void;
  onOpenPcbLab?: (tab: 'analyzer' | 'library') => void;
}

export default function DocumentsView({
  documents,
  activeDocId,
  overriddenDocIds,
  onSelectDoc,
  onAddDocument,
  onDeleteDocument,
  onUpdateDoc,
  onResetBuiltInDoc,
  onOpenPcbLab,
}: DocumentsViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [editingDocId, setEditingDocId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState({
    title: '',
    subtitle: '',
    partNumber: '',
    replacementPartNumber: '',
    softwareCode: '',
    pcbCode: '',
    controllerLabel: '',
    boardMarking: '',
  });
  const [newTitle, setNewTitle] = useState('');
  const [newManufacturer, setNewManufacturer] = useState('');
  const [newPartNumber, setNewPartNumber] = useState('');
  const [newPcbCode, setNewPcbCode] = useState('');

  const startEditDoc = (doc: BoardDocument) => {
    setEditingDocId(doc.id);
    setEditDraft({
      title: doc.title,
      subtitle: doc.subtitle,
      partNumber: doc.partNumber,
      replacementPartNumber: doc.replacementPartNumber || '',
      softwareCode: doc.softwareCode || '',
      pcbCode: doc.pcbCode,
      controllerLabel: doc.controllerLabel,
      boardMarking: doc.boardMarking,
    });
  };

  const handleSaveEditDoc = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingDocId || !editDraft.title.trim()) return;
    onUpdateDoc(editingDocId, (prev) => ({
      ...prev,
      title: editDraft.title.trim(),
      subtitle: editDraft.subtitle.trim(),
      partNumber: editDraft.partNumber.trim() || prev.partNumber,
      replacementPartNumber: editDraft.replacementPartNumber.trim() || undefined,
      softwareCode: editDraft.softwareCode.trim() || undefined,
      pcbCode: editDraft.pcbCode.trim() || prev.pcbCode,
      controllerLabel: editDraft.controllerLabel.trim() || prev.controllerLabel,
      boardMarking: editDraft.boardMarking.trim() || prev.boardMarking,
    }));
    setEditingDocId(null);
  };

  const handleExportDoc = (doc: BoardDocument) => {
    const blob = new Blob([JSON.stringify(doc, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${doc.id}-spec.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<BoardDocument>;
      if (!parsed.title || !parsed.partNumber || !Array.isArray(parsed.sheets) || parsed.sheets.length === 0) {
        setImportError('קובץ ה-JSON אינו כולל שדות חובה (title, partNumber, sheets).');
        return;
      }
      const nextDoc: BoardDocument = {
        id: parsed.id && !documents.some((d) => d.id === parsed.id) ? parsed.id : `doc-${Date.now()}`,
        title: parsed.title,
        subtitle: parsed.subtitle || 'כרטיס מנוע מיובא',
        manufacturer: parsed.manufacturer || 'לא צוין',
        partNumber: parsed.partNumber,
        replacementPartNumber: parsed.replacementPartNumber,
        pcbCode: parsed.pcbCode || 'TBD',
        controllerLabel: parsed.controllerLabel || 'TBD',
        boardMarking: parsed.boardMarking || 'TBD',
        docNotice: parsed.docNotice || 'מסמך זה יובא מקובץ JSON מקומי.',
        revisionDate: parsed.revisionDate || new Date().toISOString().slice(0, 10),
        isBuiltIn: false,
        systemParameters: parsed.systemParameters || [],
        connectors: parsed.connectors || [],
        sheets: parsed.sheets,
        bom: parsed.bom || [],
        faultFlags: parsed.faultFlags || [],
        emergencyCodes: parsed.emergencyCodes || [],
        checklist: parsed.checklist || [],
        nets: parsed.nets || {},
        components: parsed.components || {},
        officialLinks: parsed.officialLinks || [],
      };
      onAddDocument(nextDoc);
      onSelectDoc(nextDoc.id);
    } catch {
      setImportError('שגיאה בקריאת קובץ ה-JSON. ודא שהקובץ תקין.');
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleCreateTemplate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newPartNumber.trim()) return;
    const id = `board-${Date.now()}`;
    const newDoc: BoardDocument = {
      id,
      title: newTitle.trim(),
      subtitle: 'כרטיס מנוע חדש במערכת · טיוטה להנדסה לאחור',
      manufacturer: newManufacturer.trim() || 'יצרן (להשלים)',
      partNumber: newPartNumber.trim(),
      pcbCode: newPcbCode.trim() || 'TBD',
      controllerLabel: 'TBD',
      boardMarking: 'TBD',
      docNotice: 'מסמך חדש שנוצר מקומית. ניתן לייצא אותו כ-JSON, למלא את נתוני הפינים וה-BOM, ולייבא מחדש.',
      revisionDate: new Date().toISOString().slice(0, 10),
      isBuiltIn: false,
      systemParameters: [
        {
          id: 'vin',
          label: 'מתח כניסה (POWER_IN)',
          value: 'TBD',
          source: 'לבדיקה',
          status: 'TBD',
        },
      ],
      connectors: [],
      sheets: [
        {
          id: 1,
          code: 'SHEET 01',
          titleHe: 'דיאגרמת בלוקים מערכתית',
          titleEn: 'System Block Diagram',
          summary: 'טיוטת מסמך ראשונה עבור כרטיס חדש.',
          status: 'TBD',
          faultFlags: [],
          keyNets: ['POWER_IN', 'GND_PWR'],
        },
      ],
      bom: [],
      faultFlags: [],
      emergencyCodes: [],
      checklist: [
        {
          id: `${id}-chk-1`,
          group: 'בדיקות בסיס לפני הפעלה',
          title: 'בדיקת קצר כניסת כוח ראשית',
          target: 'POWER_IN ↔ GND_PWR',
          expected: 'אין קצר ישיר',
          sheetId: 1,
          critical: true,
        },
      ],
      nets: {
        POWER_IN: {
          name: 'POWER_IN',
          domain: 'Power Input',
          status: 'TBD',
          voltageSpec: 'TBD',
          sheets: [1],
          description: 'מתח כניסה ראשי.',
        },
        GND_PWR: {
          name: 'GND_PWR',
          domain: 'Power Ground',
          status: 'TBD',
          voltageSpec: '0 V',
          sheets: [1],
          description: 'אדמת כוח.',
        },
      },
      components: {},
      officialLinks: [],
    };
    onAddDocument(newDoc);
    onSelectDoc(id);
    setNewTitle('');
    setNewManufacturer('');
    setNewPartNumber('');
    setNewPcbCode('');
    setShowCreateForm(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
            ספריית מסמכי שרטוט לכרטיסי מנוע
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            נהל כרטיסי מנוע במערכת, ייצא או ייבא מפרטי JSON, והוסף מסמכים חדשים לאתר הסטטי ב-GitHub Pages.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="px-3 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-1.5 whitespace-nowrap"
          >
            <FileUp className="w-3.5 h-3.5" />
            ייבא JSON
          </button>
          {onOpenPcbLab && (
            <>
              <button
                type="button"
                onClick={() => onOpenPcbLab('analyzer')}
                className="px-3 py-2 text-xs font-medium rounded-md border border-blue-300 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200 hover:bg-blue-100 dark:hover:bg-blue-900/50 flex items-center gap-1.5 whitespace-nowrap"
              >
                <FileUp className="w-3.5 h-3.5" />
                ניתוח קבצים
              </button>
              <button
                type="button"
                onClick={() => onOpenPcbLab('library')}
                className="px-3 py-2 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-1.5 whitespace-nowrap"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                פרויקטים לדוגמא (5)
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="px-3 py-2 text-xs font-medium rounded-md bg-blue-700 hover:bg-blue-800 text-white flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            הוסף כרטיס מנוע
          </button>
        </div>
      </div>

      {importError && (
        <div className="p-3 rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-800 dark:text-red-300">
          {importError}
        </div>
      )}

      {showCreateForm && (
        <form
          onSubmit={handleCreateTemplate}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-4"
        >
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            יצירת מסמך כרטיס מנוע חדש
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="שם המנוע / כרטיס (חובה)"
              className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
            />
            <input
              type="text"
              value={newManufacturer}
              onChange={(e) => setNewManufacturer(e.target.value)}
              placeholder="יצרן (למשל Maxon / Crouzet)"
              className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
            />
            <input
              type="text"
              required
              value={newPartNumber}
              onChange={(e) => setNewPartNumber(e.target.value)}
              placeholder="מק״ט (חובה)"
              className="px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
            />
            <input
              type="text"
              value={newPcbCode}
              onChange={(e) => setNewPcbCode(e.target.value)}
              placeholder="קוד PCB (אופציונלי)"
              className="px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium bg-blue-700 hover:bg-blue-800 text-white rounded-md"
            >
              צור ופתח מסמך
            </button>
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="px-4 py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-md text-slate-600 dark:text-slate-300"
            >
              ביטול
            </button>
          </div>
        </form>
      )}

      {editingDocId && (
        <form
          onSubmit={handleSaveEditDoc}
          className="bg-white dark:bg-slate-900 border border-blue-200 dark:border-blue-900 rounded-lg p-5 space-y-3"
        >
          <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
            עריכת פרטי המסמך (נשמר מקומית בדפדפן)
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              required
              value={editDraft.title}
              onChange={(e) => setEditDraft({ ...editDraft, title: e.target.value })}
              placeholder="כותרת המוצר"
              className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md lg:col-span-2"
            />
            <input
              type="text"
              value={editDraft.partNumber}
              onChange={(e) => setEditDraft({ ...editDraft, partNumber: e.target.value })}
              placeholder="מק״ט ראשי"
              className="px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md"
            />
            <input
              type="text"
              value={editDraft.replacementPartNumber}
              onChange={(e) => setEditDraft({ ...editDraft, replacementPartNumber: e.target.value })}
              placeholder="מק״ט מחליף"
              className="px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md"
            />
            <input
              type="text"
              value={editDraft.softwareCode}
              onChange={(e) => setEditDraft({ ...editDraft, softwareCode: e.target.value })}
              placeholder="קוד תוכנה (למשל 79513254)"
              className="px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md"
            />
            <input
              type="text"
              value={editDraft.pcbCode}
              onChange={(e) => setEditDraft({ ...editDraft, pcbCode: e.target.value })}
              placeholder="קוד PCB"
              className="px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md"
            />
            <input
              type="text"
              value={editDraft.controllerLabel}
              onChange={(e) => setEditDraft({ ...editDraft, controllerLabel: e.target.value })}
              placeholder="מדבקת בקר"
              className="px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md lg:col-span-2"
            />
          </div>
          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="px-4 py-2 text-xs font-medium bg-blue-700 hover:bg-blue-800 text-white rounded-md"
            >
              שמור שינויים
            </button>
            <button
              type="button"
              onClick={() => setEditingDocId(null)}
              className="px-4 py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-md text-slate-600 dark:text-slate-300"
            >
              ביטול
            </button>
          </div>
        </form>
      )}

      {/* Documents Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {documents.map((doc) => {
          const isActive = doc.id === activeDocId;
          const isOverridden = overriddenDocIds.includes(doc.id);
          return (
            <div
              key={doc.id}
              className={`bg-white dark:bg-slate-900 rounded-lg border p-5 flex flex-col gap-4 transition-colors ${
                isActive
                  ? 'border-blue-500 ring-1 ring-blue-500/20'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-mono font-semibold text-slate-700 dark:text-slate-300" dir="ltr">
                      {doc.partNumber}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{doc.manufacturer}</span>
                    {isActive && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-blue-700 dark:text-blue-400 font-medium">
                          פעיל כעת
                        </span>
                      </>
                    )}
                    {isOverridden && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-700 dark:text-amber-400 font-medium">
                          נערך מקומית
                        </span>
                      </>
                    )}
                  </div>
                  <h3 className="text-base font-semibold text-slate-900 dark:text-white mt-1">
                    {doc.title}
                  </h3>
                  <p className="text-xs text-slate-600 dark:text-slate-400 mt-0.5">
                    {doc.subtitle}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3 py-3 border-y border-slate-100 dark:border-slate-800 text-xs">
                <div>
                  <div className="text-slate-500 dark:text-slate-400 text-[11px]">גיליונות</div>
                  <div className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white mt-0.5">
                    {doc.sheets.length}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400 text-[11px]">שורות BOM</div>
                  <div className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white mt-0.5">
                    {doc.bom.length}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 dark:text-slate-400 text-[11px]">דגלי תקלה</div>
                  <div className="font-mono font-semibold tabular-nums text-red-700 dark:text-red-400 mt-0.5">
                    {doc.faultFlags.length}
                  </div>
                </div>
              </div>

              <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400" dir="ltr">
                PCB: {doc.pcbCode} · Rev: {doc.revisionDate}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 mt-auto">
                <button
                  type="button"
                  onClick={() => onSelectDoc(doc.id)}
                  className="px-3.5 py-2 text-xs font-medium rounded-md bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900 hover:opacity-90 flex items-center gap-1.5"
                >
                  <FolderOpen className="w-3.5 h-3.5" />
                  פתח שרטוטים ואבחון
                </button>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => startEditDoc(doc)}
                    className="px-2.5 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1"
                    title="ערוך מטא-דאטה"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    ערוך
                  </button>
                  <button
                    type="button"
                    onClick={() => handleExportDoc(doc)}
                    className="px-3 py-2 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" />
                    JSON
                  </button>
                  {doc.isBuiltIn && isOverridden && (
                    <button
                      type="button"
                      onClick={() => onResetBuiltInDoc(doc.id)}
                      className="p-2 rounded-md border border-amber-300 dark:border-amber-800 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/40"
                      title="שחזר לברירת מחדל"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  )}
                  {!doc.isBuiltIn && (
                    <button
                      type="button"
                      onClick={() => onDeleteDocument(doc.id)}
                      className="p-2 rounded-md border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-red-600 hover:border-red-300"
                      aria-label="מחק מסמך"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* GitHub Pages Deployment Note */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-2">
        <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
          פריסה אוטומטית ל-GitHub Pages ועיבוד מקומי מלא
        </h3>
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          הפרויקט כולל קובץ Workflow מוכן ב־<span className="font-mono" dir="ltr">.github/workflows/deploy.yml</span>. לאחר העלאת הקוד ל-GitHub, היכנס אל{' '}
          <span className="font-mono" dir="ltr">Settings → Pages → Source: GitHub Actions</span>. בכל Push לענף{' '}
          <span className="font-mono" dir="ltr">main</span> המערכת נבנית אוטומטית כאתר סטטי (<span className="font-mono" dir="ltr">./out</span>) ומתפרסמת.
        </p>
        <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
          כל יכולות המעבדה — מציג <span className="font-mono" dir="ltr">Gerber RS-274X / Excellon</span>, צפייה וייצוא{' '}
          <span className="font-mono" dir="ltr">KiCad (.kicad_sch / .kicad_pcb / .net)</span>, סימולטור{' '}
          <span className="font-mono" dir="ltr">MNA / SPICE</span> ומפת הרציפות עם בדיקות ה-<span className="font-mono" dir="ltr">DRC</span> — רצות 100% בדפדפן עם שמירה ב־<span className="font-mono" dir="ltr">localStorage</span> וללא העלאת קבצים לשרת.
        </p>
      </section>
    </div>
  );
}
