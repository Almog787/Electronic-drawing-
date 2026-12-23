'use client';

import React, { useMemo, useState } from 'react';
import { ArrowUpLeft, Check, Copy, Download, ExternalLink, Search } from 'lucide-react';
import type { BoardDocument, VerificationStatus } from '@/lib/types';
import { STATUS_META } from '@/lib/status-styles';

interface SpecsBomViewProps {
  doc: BoardDocument;
  onJumpToSheet: (sheetId: number, netName?: string) => void;
}

export default function SpecsBomView({ doc, onJumpToSheet }: SpecsBomViewProps) {
  const [statusFilter, setStatusFilter] = useState<'ALL' | VerificationStatus>('ALL');
  const [bomQuery, setBomQuery] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);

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

  return (
    <div className="space-y-6">
      {/* System Parameters */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              נתוני מערכת ומתחים
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono" dir="ltr">
              {doc.partNumber} · Replacement: {doc.replacementPartNumber || '—'} · PCB: {doc.pcbCode}
            </p>
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400 font-mono" dir="ltr">
            {doc.boardMarking}
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-right text-xs">
            <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 dark:text-slate-400 border-b border-slate-200 dark:border-slate-800">
              <tr>
                <th className="py-2.5 px-5 font-medium">פרמטר</th>
                <th className="py-2.5 px-5 font-medium">ערך מפרט</th>
                <th className="py-2.5 px-5 font-medium">מקור</th>
                <th className="py-2.5 px-5 font-medium">סטטוס</th>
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
                  </tr>
                );
              })}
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
              <div key={zone.id} className="px-5 py-3.5 grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)] gap-2 lg:gap-6">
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

      {/* Filterable BOM Table */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              טבלת רכיבים מרכזיים (BOM ראשוני)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">
              מציג {filteredBom.length} מתוך {doc.bom.length} שורות BOM
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Segmented Filter */}
            <div className="flex items-center p-0.5 bg-slate-100 dark:bg-slate-800 rounded-md border border-slate-200 dark:border-slate-700">
              {(['ALL', 'VERIFIED', 'LIKELY', 'TBD', 'FAULT'] as const).map((status) => (
                <button
                  key={status}
                  type="button"
                  onClick={() => setStatusFilter(status)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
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
                className="pr-8 pl-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md w-44 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
              />
            </div>

            <button
              type="button"
              onClick={handleExportCsv}
              className="px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-1.5 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              ייצא CSV
            </button>
          </div>
        </div>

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
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Official Links */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5">
        <h2 className="text-base font-semibold text-slate-900 dark:text-white mb-3">
          קישורים רשמיים ותיעוד יצרן
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {doc.officialLinks.map((link) => (
            <a
              key={link.url}
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="p-3 rounded-md border border-slate-200 dark:border-slate-700 hover:border-blue-400 dark:hover:border-blue-500 transition-colors flex items-center justify-between gap-2 group"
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
          ))}
        </div>
      </section>
    </div>
  );
}
