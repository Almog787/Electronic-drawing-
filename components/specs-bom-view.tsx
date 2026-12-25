'use client';

import React, { useMemo, useState } from 'react';
import {
  ArrowUpLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import type {
  BoardDocument,
  BomItem,
  OfficialAccessory,
  OfficialLink,
  SystemParameter,
  VerificationStatus,
} from '@/lib/types';
import { STATUS_META } from '@/lib/status-styles';
import {
  downloadTextFile,
  generateGerberOutlineText,
  generateKicadNetlist,
  generateKicadPcbStarter,
  generateKicadSchematicStarter,
} from '@/lib/cad-exporters';

interface SpecsBomViewProps {
  doc: BoardDocument;
  onJumpToSheet: (sheetId: number, netName?: string) => void;
  onUpdateDoc: (updater: (prev: BoardDocument) => BoardDocument) => void;
}

const ALL_STATUSES: VerificationStatus[] = ['VERIFIED', 'REF-TOPOLOGY', 'LIKELY', 'TBD', 'FAULT'];

export default function SpecsBomView({ doc, onJumpToSheet, onUpdateDoc }: SpecsBomViewProps) {
  const [statusFilter, setStatusFilter] = useState<'ALL' | VerificationStatus>('ALL');
  const [bomQuery, setBomQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Edit / add state for System Parameters
  const [editingParamId, setEditingParamId] = useState<string | null>(null);
  const [paramDraft, setParamDraft] = useState<SystemParameter | null>(null);
  const [addingParam, setAddingParam] = useState(false);

  // Edit / add state for Accessories
  const [addingAcc, setAddingAcc] = useState(false);
  const [accDraft, setAccDraft] = useState<OfficialAccessory>({
    id: '',
    item: '',
    partNumber: '',
    spec: '',
  });

  // Edit / add state for BOM
  const [editingBomId, setEditingBomId] = useState<string | null>(null);
  const [addingBom, setAddingBom] = useState(false);
  const [bomDraft, setBomDraft] = useState<BomItem>({
    id: '',
    designator: '',
    qty: 1,
    marking: '',
    description: '',
    package: '',
    status: 'TBD',
    sheetIds: [1],
    notes: '',
    datasheetUrl: '',
  });
  const [bomSheetsText, setBomSheetsText] = useState('1');

  // Add state for Official Links
  const [addingLink, setAddingLink] = useState(false);
  const [linkDraft, setLinkDraft] = useState<OfficialLink>({
    label: '',
    category: 'IC Datasheet',
    url: '',
  });

  const filteredBom = useMemo(() => {
    const q = bomQuery.trim().toLowerCase();
    return doc.bom.filter((item) => {
      if (statusFilter !== 'ALL' && item.status !== statusFilter) return false;
      if (!q) return true;
      return (
        item.designator.toLowerCase().includes(q) ||
        item.marking.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.package.toLowerCase().includes(q)
      );
    });
  }, [doc.bom, statusFilter, bomQuery]);

  const handleExportCsv = () => {
    const header = ['Designator', 'Qty', 'Marking', 'Description', 'Package', 'Status', 'Sheets', 'Notes'];
    const rows = doc.bom.map((b) => [
      b.designator,
      String(b.qty),
      b.marking,
      b.description,
      b.package,
      b.status,
      b.sheetIds.join(';'),
      b.notes || '',
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(','))
      .join('\n');
    const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${doc.id}-bom.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCopyPinout = (connectorId: string) => {
    const conn = doc.connectors.find((c) => c.id === connectorId);
    if (!conn) return;
    const text = [
      `${conn.title} (${conn.subtitle}) — ${conn.partNumbers}`,
      ...conn.pins.map((p) => `Pin ${p.pin}\t${p.netName}\t${p.role}${p.notes ? ` (${p.notes})` : ''}`),
    ].join('\n');
    navigator.clipboard?.writeText(text);
    setCopiedId(connectorId);
    setTimeout(() => setCopiedId(null), 1600);
  };

  const startEditParam = (p: SystemParameter) => {
    setEditingParamId(p.id);
    setAddingParam(false);
    setParamDraft({ ...p });
  };

  const startAddParam = () => {
    setAddingParam(true);
    setEditingParamId(null);
    setParamDraft({
      id: `param-${Date.now()}`,
      label: '',
      value: '',
      source: 'מדידת מעבדה',
      status: 'VERIFIED',
    });
  };

  const saveParam = () => {
    if (!paramDraft || !paramDraft.label.trim()) return;
    onUpdateDoc((prev) => {
      const exists = prev.systemParameters.some((x) => x.id === paramDraft.id);
      return {
        ...prev,
        systemParameters: exists
          ? prev.systemParameters.map((x) => (x.id === paramDraft.id ? paramDraft : x))
          : [...prev.systemParameters, paramDraft],
      };
    });
    setEditingParamId(null);
    setAddingParam(false);
    setParamDraft(null);
  };

  const deleteParam = (id: string) => {
    onUpdateDoc((prev) => ({
      ...prev,
      systemParameters: prev.systemParameters.filter((x) => x.id !== id),
    }));
  };

  const saveAccessory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!accDraft.item.trim() || !accDraft.partNumber.trim()) return;
    const nextAcc: OfficialAccessory = {
      ...accDraft,
      id: `acc-${Date.now()}`,
    };
    onUpdateDoc((prev) => ({
      ...prev,
      officialAccessories: [...(prev.officialAccessories || []), nextAcc],
    }));
    setAccDraft({ id: '', item: '', partNumber: '', spec: '' });
    setAddingAcc(false);
  };

  const deleteAccessory = (id: string) => {
    onUpdateDoc((prev) => ({
      ...prev,
      officialAccessories: (prev.officialAccessories || []).filter((x) => x.id !== id),
    }));
  };

  const startEditBom = (item: BomItem) => {
    setEditingBomId(item.id);
    setAddingBom(false);
    setBomDraft({ ...item, notes: item.notes || '', datasheetUrl: item.datasheetUrl || '' });
    setBomSheetsText(item.sheetIds.join(', '));
  };

  const startAddBom = () => {
    setAddingBom(true);
    setEditingBomId(null);
    setBomDraft({
      id: `bom-${Date.now()}`,
      designator: '',
      qty: 1,
      marking: '',
      description: '',
      package: '',
      status: 'TBD',
      sheetIds: [1],
      notes: '',
      datasheetUrl: '',
    });
    setBomSheetsText('1');
  };

  const saveBom = (e: React.FormEvent) => {
    e.preventDefault();
    if (!bomDraft.designator.trim()) return;
    const parsedSheets = bomSheetsText
      .split(/[,\s;]+/)
      .map((n) => parseInt(n, 10))
      .filter((n) => !Number.isNaN(n) && n >= 1 && n <= Math.max(8, doc.sheets.length));
    const itemToSave: BomItem = {
      ...bomDraft,
      qty: Math.max(1, Number(bomDraft.qty) || 1),
      sheetIds: parsedSheets.length > 0 ? parsedSheets : [1],
      notes: bomDraft.notes?.trim() || undefined,
      datasheetUrl: bomDraft.datasheetUrl?.trim() || undefined,
    };
    onUpdateDoc((prev) => {
      const exists = prev.bom.some((x) => x.id === itemToSave.id);
      return {
        ...prev,
        bom: exists
          ? prev.bom.map((x) => (x.id === itemToSave.id ? itemToSave : x))
          : [itemToSave, ...prev.bom],
      };
    });
    setEditingBomId(null);
    setAddingBom(false);
  };

  const deleteBom = (id: string) => {
    onUpdateDoc((prev) => ({
      ...prev,
      bom: prev.bom.filter((x) => x.id !== id),
    }));
  };

  const saveLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!linkDraft.label.trim() || !linkDraft.url.trim()) return;
    onUpdateDoc((prev) => ({
      ...prev,
      officialLinks: [...prev.officialLinks, { ...linkDraft }],
    }));
    setLinkDraft({ label: '', category: 'IC Datasheet', url: '' });
    setAddingLink(false);
  };

  const deleteLink = (url: string) => {
    onUpdateDoc((prev) => ({
      ...prev,
      officialLinks: prev.officialLinks.filter((l) => l.url !== url),
    }));
  };

  return (
    <div className="space-y-6">
      {/* System Parameters */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              נתוני מערכת ומתחים
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono" dir="ltr">
              {doc.partNumber}
              {doc.lifecycleStatus ? ` (${doc.lifecycleStatus})` : ''}
              {' · '}Replacement: {doc.replacementPartNumber || '—'}
              {doc.softwareCode ? ` · SW: ${doc.softwareCode}` : ''}
              {' · '}PCB: {doc.pcbCode}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs text-slate-500 dark:text-slate-400 font-mono hidden xl:inline" dir="ltr">
              {doc.boardMarking}
            </span>
            <button
              type="button"
              onClick={startAddParam}
              className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-1 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              הוסף פרמטר
            </button>
          </div>
        </div>

        {(addingParam || editingParamId) && paramDraft && (
          <div className="p-4 bg-blue-50/60 dark:bg-blue-950/30 border-b border-blue-200 dark:border-blue-900 grid grid-cols-1 md:grid-cols-5 gap-2.5">
            <input
              type="text"
              value={paramDraft.label}
              onChange={(e) => setParamDraft({ ...paramDraft, label: e.target.value })}
              placeholder="שם פרמטר"
              className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
            />
            <input
              type="text"
              value={paramDraft.value}
              onChange={(e) => setParamDraft({ ...paramDraft, value: e.target.value })}
              placeholder="ערך מפרט"
              className="px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded md:col-span-2"
            />
            <input
              type="text"
              value={paramDraft.source}
              onChange={(e) => setParamDraft({ ...paramDraft, source: e.target.value })}
              placeholder="מקור"
              className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
            />
            <div className="flex items-center gap-1.5">
              <select
                value={paramDraft.status}
                onChange={(e) => setParamDraft({ ...paramDraft, status: e.target.value as VerificationStatus })}
                className="flex-1 px-2 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
              >
                {ALL_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={saveParam}
                className="px-3 py-1.5 text-xs font-medium bg-blue-700 text-white rounded hover:bg-blue-800"
              >
                שמור
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingParamId(null);
                  setAddingParam(false);
                  setParamDraft(null);
                }}
                className="p-1.5 text-slate-500 hover:text-slate-800 dark:hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2.5 px-5 font-medium">פרמטר</th>
                <th className="py-2.5 px-5 font-medium">ערך מפרט</th>
                <th className="py-2.5 px-5 font-medium">מקור</th>
                <th className="py-2.5 px-5 font-medium">סטטוס</th>
                <th className="py-2.5 px-4 font-medium w-20">פעולות</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {doc.systemParameters.map((p) => {
                const sm = STATUS_META[p.status];
                return (
                  <tr key={p.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-5 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                      {p.label}
                    </td>
                    <td className="py-2.5 px-5 text-slate-700 dark:text-slate-300 font-mono text-[11.5px] tabular-nums">
                      {p.value}
                    </td>
                    <td className="py-2.5 px-5 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {p.source}
                    </td>
                    <td className={`py-2.5 px-5 font-medium whitespace-nowrap ${sm.textClass}`}>
                      {sm.glyph} {sm.labelHe}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEditParam(p)}
                          className="p-1 text-slate-400 hover:text-blue-600"
                          title="ערוך"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteParam(p.id)}
                          className="p-1 text-slate-400 hover:text-red-600"
                          title="מחק"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Official Cables & Accessories */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              כבלי היצרן הרשמיים ואביזרים
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              מתוך Crouzet Overview ו־Starter Kit <span className="font-mono" dir="ltr">79513105</span> (קובץ אפליקציה{' '}
              <span className="font-mono" dir="ltr">{doc.softwareCode || '79513254'}</span>).
            </p>
          </div>
          <button
            type="button"
            onClick={() => setAddingAcc((v) => !v)}
            className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            הוסף כבל / אביזר
          </button>
        </div>

        {addingAcc && (
          <form
            onSubmit={saveAccessory}
            className="p-4 bg-blue-50/60 dark:bg-blue-950/30 border-b border-blue-200 dark:border-blue-900 grid grid-cols-1 md:grid-cols-4 gap-2.5"
          >
            <input
              type="text"
              required
              value={accDraft.item}
              onChange={(e) => setAccDraft({ ...accDraft, item: e.target.value })}
              placeholder="שם הפריט (חובה)"
              className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
            />
            <input
              type="text"
              required
              value={accDraft.partNumber}
              onChange={(e) => setAccDraft({ ...accDraft, partNumber: e.target.value })}
              placeholder="מק״ט (חובה)"
              className="px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
            />
            <input
              type="text"
              value={accDraft.spec}
              onChange={(e) => setAccDraft({ ...accDraft, spec: e.target.value })}
              placeholder="מפרט (אורך, חתך, סיכוך...)"
              className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
            />
            <div className="flex items-center gap-1.5">
              <button
                type="submit"
                className="flex-1 px-3 py-1.5 text-xs font-medium bg-blue-700 text-white rounded hover:bg-blue-800"
              >
                שמור אביזר
              </button>
              <button
                type="button"
                onClick={() => setAddingAcc(false)}
                className="p-1.5 text-slate-500 hover:text-slate-800 dark:hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2.5 px-5 font-medium">פריט</th>
                <th className="py-2.5 px-5 font-medium">מק״ט יצרן</th>
                <th className="py-2.5 px-5 font-medium">מפרט רשמי</th>
                <th className="py-2.5 px-4 font-medium w-14"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {(doc.officialAccessories || []).map((acc) => (
                <tr key={acc.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                  <td className="py-2.5 px-5 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                    {acc.item}
                  </td>
                  <td className="py-2.5 px-5 font-mono font-semibold text-blue-700 dark:text-blue-400 whitespace-nowrap" dir="ltr">
                    {acc.partNumber}
                  </td>
                  <td className="py-2.5 px-5 text-slate-600 dark:text-slate-300">{acc.spec}</td>
                  <td className="py-2.5 px-4 text-left">
                    <button
                      type="button"
                      onClick={() => deleteAccessory(acc.id)}
                      className="p-1 text-slate-400 hover:text-red-600"
                      title="מחק אביזר"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
              {(!doc.officialAccessories || doc.officialAccessories.length === 0) && (
                <tr>
                  <td colSpan={4} className="py-4 px-5 text-center text-slate-400">
                    אין כבלים או אביזרים רשומים. לחץ על &quot;הוסף כבל / אביזר&quot;.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Spatial Board Architecture & Thermal Management */}
      {doc.boardZones && doc.boardZones.length > 0 && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              מבנה ה-PCB, חלוקה לאזורים וניהול תרמי
            </h2>
            {doc.boardSummary && (
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                {doc.boardSummary}
              </p>
            )}
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
            {doc.boardZones.map((zone) => (
              <div
                key={zone.id}
                className="px-5 py-3.5 grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-2 lg:gap-6"
              >
                <div>
                  <div className="text-[11px] font-mono text-slate-400 tabular-nums">
                    {zone.order} · {zone.side}
                  </div>
                  <div className="text-xs font-semibold text-slate-900 dark:text-white mt-0.5">
                    {zone.title}
                  </div>
                </div>
                <ul className="space-y-1 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                  {zone.details.map((line, i) => (
                    <li key={i}>• {line}</li>
                  ))}
                </ul>
              </div>
            ))}
          </div>

          {doc.thermalNotes && doc.thermalNotes.length > 0 && (
            <div className="px-5 py-3 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 space-y-1 text-xs text-slate-600 dark:text-slate-300">
              <div className="font-semibold text-slate-800 dark:text-slate-200">
                ניהול תרמי והפרדה מכנית:
              </div>
              {doc.thermalNotes.map((note, i) => (
                <div key={i}>• {note}</div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* External Connectors Pinouts */}
      <section className="space-y-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            מיפוי מחברים חיצוניים (Connectors & Pinouts)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            כלל מספרי הפינים והמק״טים מאומתים מול תיעוד היצרן (Datasheet / Product User Manual).
          </p>
        </div>

        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
          {doc.connectors.map((conn) => (
            <div
              key={conn.id}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden flex flex-col"
            >
              <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-sm font-mono font-bold text-slate-900 dark:text-white" dir="ltr">
                      {conn.title}
                    </h3>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      · {conn.subtitle}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400 mt-0.5 truncate" dir="ltr">
                    {conn.partNumbers}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleCopyPinout(conn.id)}
                    className="px-2 py-1 text-[11px] font-medium rounded border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1"
                  >
                    {copiedId === conn.id ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        הועתק
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        העתק
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onJumpToSheet(conn.sheetId)}
                    className="px-2 py-1 text-[11px] font-medium rounded border border-slate-200 dark:border-slate-700 text-blue-700 dark:text-blue-400 hover:border-blue-400 flex items-center gap-1"
                  >
                    <ArrowUpLeft className="w-3 h-3" />
                    גיליון {conn.sheetId}
                  </button>
                </div>
              </div>

              {conn.warning && (
                <div className="px-4 py-2.5 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-900 text-xs text-amber-900 dark:text-amber-200">
                  {conn.warning}
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-right text-xs">
                  <thead className="bg-slate-50/70 dark:bg-slate-800/40 text-slate-500 dark:text-slate-400 border-b border-slate-100 dark:border-slate-800">
                    <tr>
                      <th className="py-2 px-3 font-medium">פין</th>
                      <th className="py-2 px-3 font-medium">Net Name</th>
                      <th className="py-2 px-3 font-medium">תפקיד ומפרט</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                    {conn.pins.map((pin) => (
                      <tr key={`${conn.id}-${pin.pin}`} className="hover:bg-slate-50/60 dark:hover:bg-slate-800/30">
                        <td className="py-2 px-3 font-mono tabular-nums font-semibold text-slate-700 dark:text-slate-300 whitespace-nowrap" dir="ltr">
                          {pin.pin}
                        </td>
                        <td className="py-2 px-3 font-mono font-semibold text-blue-700 dark:text-blue-400 whitespace-nowrap" dir="ltr">
                          <button
                            type="button"
                            onClick={() => onJumpToSheet(conn.sheetId, pin.netName)}
                            className="hover:underline"
                          >
                            {pin.netName}
                          </button>
                        </td>
                        <td className="py-2 px-3 text-slate-700 dark:text-slate-300">
                          <div>{pin.role}</div>
                          {pin.notes && (
                            <div className="text-[11px] text-slate-500 dark:text-slate-400">
                              {pin.notes}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Official Equivalent I/O Circuits & Protection Rules (Manual V7 p. 11, 19–25) */}
      {((doc.equivalentCircuits && doc.equivalentCircuits.length > 0) ||
        (doc.protectionNotes && doc.protectionNotes.length > 0)) && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              מעגלים שקולים לכניסות/יציאות וכללי הגנה ואיפוס (User Manual V7, עמ׳ 19–25)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              ערכי נגדים, קבלים וספי לוגיקה מתוך הסכימות השקולות הרשמיות של SMi22 CANopen.
            </p>
          </div>

          {doc.equivalentCircuits && doc.equivalentCircuits.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">סוג ערוץ</th>
                    <th className="py-2.5 px-4 font-medium">עכבה</th>
                    <th className="py-2.5 px-4 font-medium">סף Low</th>
                    <th className="py-2.5 px-4 font-medium">סף High</th>
                    <th className="py-2.5 px-4 font-medium">מבנה המעגל הפנימי</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {doc.equivalentCircuits.map((eq) => (
                    <tr key={eq.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 px-4 font-semibold text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {eq.name}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[11px] text-slate-700 dark:text-slate-300 whitespace-nowrap" dir="ltr">
                        {eq.impedance}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[11px] text-slate-700 dark:text-slate-300 whitespace-nowrap" dir="ltr">
                        {eq.lowThreshold}
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[11px] text-blue-700 dark:text-blue-400 whitespace-nowrap" dir="ltr">
                        {eq.highThreshold}
                      </td>
                      <td className="py-2.5 px-4 text-slate-700 dark:text-slate-300">{eq.topology}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {doc.protectionNotes && doc.protectionNotes.length > 0 && (
            <div className="px-5 py-3.5 bg-slate-50 dark:bg-slate-800/40 border-t border-slate-200 dark:border-slate-800 space-y-1.5 text-xs text-slate-700 dark:text-slate-300">
              <div className="font-semibold text-slate-900 dark:text-slate-100">
                דרישות EMC, הארקה, פריקת קבלים ואיפוס שגיאות:
              </div>
              {doc.protectionNotes.map((note, idx) => (
                <div key={idx}>• {note}</div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Filterable & Editable BOM Table */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              טבלת רכיבים מרכזיים (BOM · ניתן לעריכה והוספה)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              מציג {filteredBom.length} מתוך {doc.bom.length} שורות BOM · כל שינוי נשמר מקומית בדפדפן
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap items-center p-0.5 bg-slate-100 dark:bg-slate-800 rounded-md border border-slate-200 dark:border-slate-700">
              {(['ALL', ...ALL_STATUSES] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`px-2 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                    statusFilter === status
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                  }`}
                >
                  {status === 'ALL' ? 'הכל' : STATUS_META[status].labelEn}
                </button>
              ))}
            </div>

            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={bomQuery}
                onChange={(e) => setBomQuery(e.target.value)}
                placeholder="חפש רכיב / סימון..."
                className="pr-8 pl-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md w-40 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </div>

            <button
              type="button"
              onClick={startAddBom}
              className="px-3 py-1.5 text-xs font-medium rounded-md bg-blue-700 hover:bg-blue-800 text-white flex items-center gap-1 whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" />
              הוסף רכיב
            </button>

            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-1.5 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>
            <button
              type="button"
              onClick={() => downloadTextFile(`${doc.id}.net`, generateKicadNetlist(doc, []))}
              className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:border-blue-500 flex items-center gap-1 whitespace-nowrap font-mono"
              dir="ltr"
            >
              <Download className="w-3 h-3" />
              KiCad .net
            </button>
            <button
              type="button"
              onClick={() => downloadTextFile(`${doc.id}.kicad_sch`, generateKicadSchematicStarter(doc, []))}
              className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:border-blue-500 flex items-center gap-1 whitespace-nowrap font-mono"
              dir="ltr"
            >
              <Download className="w-3 h-3" />
              .kicad_sch
            </button>
            <button
              type="button"
              onClick={() => downloadTextFile(`${doc.id}.kicad_pcb`, generateKicadPcbStarter(doc, []))}
              className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:border-blue-500 flex items-center gap-1 whitespace-nowrap font-mono"
              dir="ltr"
            >
              <Download className="w-3 h-3" />
              .kicad_pcb
            </button>
            <button
              type="button"
              onClick={() => downloadTextFile(`${doc.id}_Edge_Cuts.gm1`, generateGerberOutlineText(74, 56))}
              className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:border-blue-500 flex items-center gap-1 whitespace-nowrap font-mono"
              dir="ltr"
            >
              <Download className="w-3 h-3" />
              Edge.gm1
            </button>
          </div>
        </div>

        {(addingBom || editingBomId) && (
          <form
            onSubmit={saveBom}
            className="p-4 bg-blue-50/60 dark:bg-blue-950/30 border-b border-blue-200 dark:border-blue-900 space-y-2.5"
          >
            <div className="text-xs font-semibold text-blue-900 dark:text-blue-200">
              {addingBom ? 'הוספת שורת BOM חדשה' : `עריכת רכיב: ${bomDraft.designator}`}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-6 gap-2.5">
              <input
                type="text"
                required
                value={bomDraft.designator}
                onChange={(e) => setBomDraft({ ...bomDraft, designator: e.target.value })}
                placeholder="Designator (למשל R12)"
                className="px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
              />
              <input
                type="number"
                min={1}
                value={bomDraft.qty}
                onChange={(e) => setBomDraft({ ...bomDraft, qty: Number(e.target.value) })}
                placeholder="כמות"
                className="px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
              />
              <input
                type="text"
                value={bomDraft.marking}
                onChange={(e) => setBomDraft({ ...bomDraft, marking: e.target.value })}
                placeholder="סימון פיזי על PCB"
                className="px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded md:col-span-2"
              />
              <input
                type="text"
                value={bomDraft.package}
                onChange={(e) => setBomDraft({ ...bomDraft, package: e.target.value })}
                placeholder="מארז (SOT-23 / D2PAK)"
                className="px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
              />
              <select
                value={bomDraft.status}
                onChange={(e) => setBomDraft({ ...bomDraft, status: e.target.value as VerificationStatus })}
                className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
              >
                {ALL_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-6 gap-2.5">
              <input
                type="text"
                value={bomDraft.description}
                onChange={(e) => setBomDraft({ ...bomDraft, description: e.target.value })}
                placeholder="תיאור וזיהוי"
                className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded md:col-span-2"
              />
              <input
                type="text"
                value={bomDraft.notes || ''}
                onChange={(e) => setBomDraft({ ...bomDraft, notes: e.target.value })}
                placeholder="הערות אימות / תקלה"
                className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded md:col-span-2"
              />
              <input
                type="text"
                value={bomSheetsText}
                onChange={(e) => setBomSheetsText(e.target.value)}
                placeholder="גיליונות (למשל 2, 3)"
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
                  onClick={() => {
                    setEditingBomId(null);
                    setAddingBom(false);
                  }}
                  className="px-2.5 py-1.5 text-xs border border-slate-300 dark:border-slate-700 rounded text-slate-600 dark:text-slate-300"
                >
                  ביטול
                </button>
              </div>
            </div>
          </form>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2.5 px-4 font-medium">כמות</th>
                <th className="py-2.5 px-4 font-medium">Designator</th>
                <th className="py-2.5 px-4 font-medium">סימון פיזי על PCB</th>
                <th className="py-2.5 px-4 font-medium">זיהוי ומארז</th>
                <th className="py-2.5 px-4 font-medium">סטטוס</th>
                <th className="py-2.5 px-4 font-medium">גיליונות</th>
                <th className="py-2.5 px-4 font-medium w-20">עריכה</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
              {filteredBom.map((item) => {
                const sm = STATUS_META[item.status];
                return (
                  <tr key={item.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                    <td className="py-2.5 px-4 font-mono tabular-nums text-slate-700 dark:text-slate-300">
                      {item.qty}
                    </td>
                    <td className="py-2.5 px-4 font-mono font-semibold text-slate-900 dark:text-white whitespace-nowrap" dir="ltr">
                      {item.designator}
                    </td>
                    <td className="py-2.5 px-4 font-mono text-slate-800 dark:text-slate-200 whitespace-nowrap" dir="ltr">
                      {item.marking}
                    </td>
                    <td className="py-2.5 px-4 text-slate-700 dark:text-slate-300">
                      <div className="flex items-center gap-2">
                        <span>{item.description}</span>
                        {item.datasheetUrl && (
                          <a
                            href={item.datasheetUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-0.5 shrink-0"
                            title="Datasheet"
                          >
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                        {item.package}
                        {item.notes ? ` · ${item.notes}` : ''}
                      </div>
                    </td>
                    <td className={`py-2.5 px-4 font-medium whitespace-nowrap ${sm.textClass}`}>
                      {sm.glyph} {sm.labelHe}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1.5">
                        {item.sheetIds.map((sid) => (
                          <button
                            key={sid}
                            type="button"
                            onClick={() => onJumpToSheet(sid)}
                            className="text-[11px] font-mono text-blue-700 dark:text-blue-400 hover:underline"
                          >
                            S{sid}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => startEditBom(item)}
                          className="p-1 text-slate-400 hover:text-blue-600"
                          title="ערוך רכיב"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteBom(item.id)}
                          className="p-1 text-slate-400 hover:text-red-600"
                          title="מחק רכיב"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Official Links */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            קישורים רשמיים ומקורות טכניים ({doc.officialLinks.length})
          </h2>
          <button
            type="button"
            onClick={() => setAddingLink((v) => !v)}
            className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-1"
          >
            <Plus className="w-3.5 h-3.5" />
            הוסף קישור
          </button>
        </div>

        {addingLink && (
          <form onSubmit={saveLink} className="p-3 bg-blue-50/60 dark:bg-blue-950/30 rounded-md border border-blue-200 dark:border-blue-900 grid grid-cols-1 md:grid-cols-4 gap-2">
            <input
              type="text"
              required
              value={linkDraft.label}
              onChange={(e) => setLinkDraft({ ...linkDraft, label: e.target.value })}
              placeholder="שם המסמך"
              className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
            />
            <input
              type="text"
              value={linkDraft.category}
              onChange={(e) => setLinkDraft({ ...linkDraft, category: e.target.value })}
              placeholder="קטגוריה"
              className="px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
            />
            <input
              type="url"
              required
              value={linkDraft.url}
              onChange={(e) => setLinkDraft({ ...linkDraft, url: e.target.value })}
              placeholder="https://..."
              dir="ltr"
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
                onClick={() => setAddingLink(false)}
                className="p-1.5 text-slate-500 hover:text-slate-800 dark:hover:text-white"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {doc.officialLinks.map((link) => (
            <div
              key={link.url}
              className="p-3 rounded-md border border-slate-200 dark:border-slate-700 hover:border-blue-400 dark:hover:border-blue-500 transition-colors flex items-center justify-between gap-2 group"
            >
              <a
                href={link.url}
                target="_blank"
                rel="noopener noreferrer"
                className="min-w-0 flex-1 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">
                    {link.category}
                  </div>
                  <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate group-hover:text-blue-700 dark:group-hover:text-blue-400">
                    {link.label}
                  </div>
                </div>
                <ExternalLink className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 shrink-0" />
              </a>
              <button
                type="button"
                onClick={() => deleteLink(link.url)}
                className="p-1 text-slate-300 hover:text-red-600 shrink-0"
                title="הסר קישור"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
