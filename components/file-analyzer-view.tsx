'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileCode2,
  FileUp,
  FolderOpen,
  Info,
  Layers,
  Trash2,
  Waves,
  Wrench,
} from 'lucide-react';
import {
  analyzeUploadedFile,
  formatBytes,
  type AnalyzedFileResult,
} from '@/lib/file-analyzer';
import { downloadTextFile } from '@/lib/cad-exporters';
import { SAMPLE_PROJECTS } from '@/lib/sample-projects';
import type { ParsedCadLayer } from '@/lib/gerber-parser';
import type { BoardDocument, ReContinuityLink } from '@/lib/types';

interface FileAnalyzerViewProps {
  items: AnalyzedFileResult[];
  onAddResults: (results: AnalyzedFileResult[]) => void;
  onRemoveResult: (id: string) => void;
  onClearAll: () => void;
  onOpenCadLayers: (layers: ParsedCadLayer[], notice: string) => void;
  onOpenSpiceNetlist: (netlist: string, title: string) => void;
  onImportBoardDoc: (doc: BoardDocument) => void;
  onImportContinuityLinks: (links: ReContinuityLink[]) => void;
  onOpenLibrary: () => void;
}

const FINDING_STYLES: Record<AnalyzedFileResult['findings'][number]['severity'], string> = {
  ok: 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/35 text-emerald-900 dark:text-emerald-200',
  info: 'border-sky-200 dark:border-sky-900 bg-sky-50/70 dark:bg-sky-950/35 text-sky-900 dark:text-sky-200',
  warning: 'border-amber-200 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/35 text-amber-900 dark:text-amber-200',
  error: 'border-red-200 dark:border-red-900 bg-red-50/70 dark:bg-red-950/35 text-red-900 dark:text-red-200',
};

export default function FileAnalyzerView({
  items,
  onAddResults,
  onRemoveResult,
  onClearAll,
  onOpenCadLayers,
  onOpenSpiceNetlist,
  onImportBoardDoc,
  onImportContinuityLinks,
  onOpenLibrary,
}: FileAnalyzerViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const cadLayersInBatch = useMemo(
    () => items.map((it) => it.cadLayer).filter((l): l is ParsedCadLayer => Boolean(l)),
    [items]
  );

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setBusy(true);
    try {
      const results: AnalyzedFileResult[] = [];
      for (const file of Array.from(fileList)) {
        const res = await analyzeUploadedFile(file);
        results.push(res);
      }
      onAddResults(results);
      if (results.length > 0) setExpandedId(results[0].id);
    } finally {
      setBusy(false);
    }
  };

  const handleRunDemoUpload = async () => {
    setBusy(true);
    try {
      const demoFiles: File[] = [];
      const buck = SAMPLE_PROJECTS.find((p) => p.id === 'proj-buck-24to5');
      const opto = SAMPLE_PROJECTS.find((p) => p.id === 'proj-opto-sto');
      if (buck) {
        for (const a of buck.downloadAssets) {
          demoFiles.push(new File([a.content], a.fileName, { type: 'text/plain' }));
        }
      }
      if (opto) {
        const bom = opto.downloadAssets.find((a) => a.fileName.endsWith('.csv'));
        if (bom) demoFiles.push(new File([bom.content], bom.fileName, { type: 'text/csv' }));
      }
      const results: AnalyzedFileResult[] = [];
      for (const f of demoFiles) {
        results.push(await analyzeUploadedFile(f));
      }
      onAddResults(results);
      if (results.length > 0) setExpandedId(results[0].id);
    } finally {
      setBusy(false);
    }
  };

  const handleExportReportJson = () => {
    const clean = items.map((it) => ({
      fileName: it.fileName,
      category: it.category,
      sizeBytes: it.sizeBytes,
      fingerprint: it.fingerprint,
      lineCount: it.lineCount,
      summary: it.summaryHe,
      metrics: it.metrics,
      findings: it.findings,
      extractedNets: it.extractedNets,
    }));
    downloadTextFile('pcb-file-analysis-report.json', JSON.stringify(clean, null, 2), 'application/json');
  };

  const handleExportReportCsv = () => {
    const header = ['FileName', 'Category', 'SizeBytes', 'Lines', 'Fingerprint', 'FindingsCount', 'Summary'];
    const rows = items.map((it) => [
      it.fileName,
      it.category,
      String(it.sizeBytes),
      String(it.lineCount),
      it.fingerprint,
      String(it.findings.length),
      it.summaryHe,
    ]);
    const csv = [header, ...rows]
      .map((r) => r.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(','))
      .join('\n');
    downloadTextFile('pcb-file-analysis-report.csv', `\uFEFF${csv}`, 'text/csv;charset=utf-8');
  };

  return (
    <div className="space-y-4">
      {/* Upload Dropzone Card */}
      <section
        onDragOver={(e) => {
          e.preventDefault();
          setDragOver(true);
        }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragOver(false);
          void handleFiles(e.dataTransfer.files);
        }}
        className={`rounded-lg border-2 border-dashed p-6 sm:p-8 text-center transition-colors ${
          dragOver
            ? 'border-blue-500 bg-blue-50/70 dark:bg-blue-950/30'
            : 'border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900'
        }`}
      >
        <input
          ref={fileInputRef}
          type="file"
          multiple
          accept=".gbr,.ger,.gtl,.gbl,.gts,.gbs,.gto,.gbo,.gko,.gm1,.gd1,.drl,.xln,.exc,.kicad_pcb,.kicad_sch,.kicad_pro,.net,.cir,.sp,.spice,.netlist,.csv,.tsv,.json,.brd,.png,.jpg,.jpeg,.webp,.txt"
          onChange={(e) => {
            void handleFiles(e.target.files);
            e.target.value = '';
          }}
          className="hidden"
        />

        <div className="mx-auto w-11 h-11 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-blue-700 dark:text-blue-400">
          <FileUp className="w-5 h-5" />
        </div>

        <h3 className="text-sm sm:text-base font-semibold text-slate-950 dark:text-white mt-3">
          גרור ושחרר קבצים לניתוח מקומי אוטומטי (ללא העלאה לשרת)
        </h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-2xl mx-auto leading-relaxed">
          נתמכים:{' '}
          <span className="font-mono" dir="ltr">
            Gerber (.gtl/.gbl/.gm1) · Excellon (.drl) · KiCad (.kicad_pcb/.kicad_sch/.kicad_pro/.net) · SPICE (.cir/.sp) · BOM (.csv/.tsv) · Spec/Continuity (.json) · BoardView (.brd) · תמונות PCB
          </span>
        </p>

        <div className="flex flex-wrap items-center justify-center gap-2 mt-4">
          <button
            type="button"
            disabled={busy}
            onClick={() => fileInputRef.current?.click()}
            className="px-4 py-2 rounded-md bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-xs font-semibold flex items-center gap-1.5"
          >
            <FileUp className="w-3.5 h-3.5" />
            {busy ? 'מנתח קבצים...' : 'בחר קבצים מהמחשב'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleRunDemoUpload()}
            className="px-3.5 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5"
          >
            <FileCode2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            בדוק על חבילת דוגמא (4 קבצים)
          </button>
          <button
            type="button"
            onClick={onOpenLibrary}
            className="px-3.5 py-2 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 flex items-center gap-1.5"
          >
            <FolderOpen className="w-3.5 h-3.5 text-slate-500" />
            ספריית פרויקטים לדוגמא
          </button>
        </div>
      </section>

      {/* Batch Toolbar */}
      {items.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="font-medium text-slate-800 dark:text-slate-200 tabular-nums">
            נותחו {items.length} קבצים · סה״כ {formatBytes(items.reduce((s, it) => s + it.sizeBytes, 0))}
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            {cadLayersInBatch.length > 0 && (
              <button
                type="button"
                onClick={() =>
                  onOpenCadLayers(
                    cadLayersInBatch,
                    `נטענו ${cadLayersInBatch.length} שכבות מתוך ניתוח הקבצים.`
                  )
                }
                className="px-2.5 py-1.5 rounded-md bg-blue-700 hover:bg-blue-800 text-white font-medium flex items-center gap-1 whitespace-nowrap"
              >
                <Layers className="w-3.5 h-3.5" />
                פתח את כל שכבות CAD ({cadLayersInBatch.length})
              </button>
            )}
            <button
              type="button"
              onClick={handleExportReportCsv}
              className="px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              CSV
            </button>
            <button
              type="button"
              onClick={handleExportReportJson}
              className="px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              JSON
            </button>
            <button
              type="button"
              onClick={onClearAll}
              className="px-2.5 py-1.5 rounded-md text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 font-medium whitespace-nowrap"
            >
              נקה רשימה
            </button>
          </div>
        </div>
      )}

      {/* Analyzed Results List */}
      {items.length > 0 && (
        <div className="space-y-3">
          {items.map((item) => {
            const isExpanded = expandedId === item.id;
            return (
              <article
                key={item.id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden"
              >
                <div className="px-4 py-3 flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                      <span className="font-mono font-semibold text-blue-700 dark:text-blue-400">
                        {item.categoryLabelHe}
                      </span>
                      <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                      <span className="font-mono text-slate-500 tabular-nums" dir="ltr">
                        {formatBytes(item.sizeBytes)}
                      </span>
                      <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
                      <span className="font-mono text-slate-500" dir="ltr">
                        {item.analyzedAt}
                      </span>
                    </div>
                    <h4 className="text-sm font-mono font-bold text-slate-950 dark:text-white mt-0.5 truncate" dir="ltr">
                      {item.fileName}
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                      {item.summaryHe}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {item.cadLayer && (
                      <button
                        type="button"
                        onClick={() =>
                          onOpenCadLayers([item.cadLayer!], `נטענה שכבה מתוך ${item.fileName}`)
                        }
                        className="px-2.5 py-1.5 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-[11px] font-medium flex items-center gap-1 whitespace-nowrap"
                      >
                        <Layers className="w-3.5 h-3.5" />
                        פתח במציג
                      </button>
                    )}
                    {item.spiceNetlist && (
                      <button
                        type="button"
                        onClick={() => onOpenSpiceNetlist(item.spiceNetlist!, item.fileName)}
                        className="px-2.5 py-1.5 rounded-md bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-medium flex items-center gap-1 whitespace-nowrap"
                      >
                        <Waves className="w-3.5 h-3.5" />
                        הרץ ב-SPICE
                      </button>
                    )}
                    {item.boardDoc && (
                      <button
                        type="button"
                        onClick={() => onImportBoardDoc(item.boardDoc!)}
                        className="px-2.5 py-1.5 rounded-md bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-[11px] font-medium flex items-center gap-1 whitespace-nowrap"
                      >
                        <FolderOpen className="w-3.5 h-3.5" />
                        ייבא כמסמך
                      </button>
                    )}
                    {item.continuityLinks && item.continuityLinks.length > 0 && (
                      <button
                        type="button"
                        onClick={() => onImportContinuityLinks(item.continuityLinks!)}
                        className="px-2.5 py-1.5 rounded-md border border-blue-300 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200 text-[11px] font-medium flex items-center gap-1 whitespace-nowrap"
                      >
                        <Wrench className="w-3.5 h-3.5" />
                        ייבא למפת רציפות
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setExpandedId(isExpanded ? null : item.id)}
                      className="px-2 py-1.5 rounded-md border border-slate-200 dark:border-slate-700 text-[11px] text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      {isExpanded ? 'הסתר פרטים' : 'תצוגה מקדימה'}
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveResult(item.id)}
                      className="p-1.5 rounded-md text-slate-400 hover:text-red-600"
                      aria-label="הסר קובץ"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="p-4 space-y-3">
                  {/* Metrics strip */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2 text-xs">
                    {item.metrics.map((m, idx) => (
                      <div
                        key={idx}
                        className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/50 px-2.5 py-1.5"
                      >
                        <div className="text-[10px] text-slate-500 dark:text-slate-400">{m.labelHe}</div>
                        <div className="font-mono font-semibold tabular-nums text-slate-900 dark:text-white truncate mt-0.5" dir="ltr">
                          {m.value}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Findings */}
                  <div className="space-y-1.5">
                    {item.findings.map((f) => (
                      <div
                        key={f.id}
                        className={`rounded-md border px-3 py-2 text-xs flex items-start gap-2 ${FINDING_STYLES[f.severity]}`}
                      >
                        {f.severity === 'ok' ? (
                          <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                        ) : f.severity === 'info' ? (
                          <Info className="w-4 h-4 shrink-0 mt-0.5" />
                        ) : (
                          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                        )}
                        <div className="min-w-0">
                          <span className="font-mono text-[10px] font-semibold opacity-80 ml-2" dir="ltr">
                            {f.code}
                          </span>
                          <span>{f.messageHe}</span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Extracted nets / nodes */}
                  {item.extractedNets.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
                      <span className="text-slate-500 dark:text-slate-400 ml-1">רשתות / צמתים שזוהו:</span>
                      {item.extractedNets.slice(0, 18).map((n) => (
                        <span
                          key={n}
                          dir="ltr"
                          className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-[10px] text-slate-700 dark:text-slate-300"
                        >
                          {n}
                        </span>
                      ))}
                      {item.extractedNets.length > 18 && (
                        <span className="text-[10px] text-slate-400">
                          +{item.extractedNets.length - 18} נוספים
                        </span>
                      )}
                    </div>
                  )}

                  {/* Image Preview */}
                  {item.imageUrl && (
                    <div className="rounded-md border border-slate-200 dark:border-slate-800 bg-slate-950 p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.imageUrl}
                        alt={item.fileName}
                        className="max-h-72 mx-auto rounded object-contain"
                      />
                    </div>
                  )}

                  {/* Expandable Raw Text Preview */}
                  {isExpanded && item.previewText && (
                    <pre
                      dir="ltr"
                      className="rounded-md border border-slate-800 bg-slate-950 text-slate-200 p-3 text-[11px] font-mono overflow-x-auto max-h-60 leading-relaxed"
                    >
                      {item.previewText}
                    </pre>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
