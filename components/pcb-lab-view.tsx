'use client';

import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  CheckSquare,
  Download,
  ExternalLink,
  FileUp,
  FolderOpen,
  Layers,
  Plus,
  Square,
  Trash2,
  Waves,
  Wrench,
} from 'lucide-react';
import type { BoardDocument, ReContinuityLink } from '@/lib/types';
import type { ParsedCadLayer } from '@/lib/gerber-parser';
import type { AnalyzedFileResult } from '@/lib/file-analyzer';
import type { SampleProject } from '@/lib/sample-projects';
import GerberKicadViewer from './gerber-kicad-viewer';
import SpiceSimulatorView from './spice-simulator-view';
import FileAnalyzerView from './file-analyzer-view';
import SampleProjectsView from './sample-projects-view';
import {
  downloadTextFile,
  generateGerberOutlineText,
  generateKicadNetlist,
  generateKicadPcbStarter,
  generateKicadSchematicStarter,
  runReverseEngineeringDrc,
} from '@/lib/cad-exporters';

export type PcbLabTab = 'analyzer' | 'library' | 'gerber' | 'spice' | 're_drc' | 'toolchain';

interface PcbLabViewProps {
  doc: BoardDocument;
  links: ReContinuityLink[];
  activeTab: PcbLabTab;
  spicePresetId?: string;
  customSpice?: { key: number; netlist: string; title: string } | null;
  cadViewerPayload?: { key: number; layers: ParsedCadLayer[]; notice: string } | null;
  analyzedFiles: AnalyzedFileResult[];
  onChangeTab: (tab: PcbLabTab) => void;
  onAddLink: (link: ReContinuityLink) => void;
  onToggleLinkVerified: (id: string) => void;
  onDeleteLink: (id: string) => void;
  onAddAnalyzedFiles: (results: AnalyzedFileResult[]) => void;
  onRemoveAnalyzedFile: (id: string) => void;
  onClearAnalyzedFiles: () => void;
  onOpenCadLayers: (layers: ParsedCadLayer[], notice: string) => void;
  onOpenSpiceNetlist: (netlist: string, title: string) => void;
  onImportBoardDoc: (doc: BoardDocument) => void;
  onImportContinuityLinks: (links: ReContinuityLink[]) => void;
  onLoadFullSampleProject: (project: SampleProject) => void;
  onLoadSampleProjectDoc: (project: SampleProject) => void;
}

const TOOLCHAIN_ITEMS = [
  {
    layer: 'צפייה ב-PCB / KiCad / Gerber',
    name: 'SunboX/ecadforge_app',
    runsOn: 'GitHub Pages (צד לקוח)',
    summary: 'פיענוח מקומי לקבצי KiCad (.kicad_pro, .kicad_sch, .kicad_pcb), Altium, Gerber ו-CircuitJSON כולל תלת-ממד.',
    url: 'https://github.com/SunboX/ecadforge_app',
  },
  {
    layer: 'צפייה ב-Gerber & Excellon',
    name: 'pcbtool/online-gerber-viewer.com',
    runsOn: 'GitHub Pages / אופליין',
    summary: 'RS-274X ו-Excellon בעיבוד מקומי בלבד עם Flip לשכבות, Grid, מדידות mm/mil וללא העלאה לשרת.',
    url: 'https://github.com/pcbtool/online-gerber-viewer.com',
  },
  {
    layer: 'עריכת PCB ו-DRC',
    name: 'cherryblossomhq/pcb-editor',
    runsOn: 'דפדפן (פיצ׳רי שרת אופציונליים)',
    summary: 'עורך קוד פתוח לסכמות, פריסה, בדיקות DRC וייבוא/ייצוא מול KiCad ו-Gerber.',
    url: 'https://github.com/cherryblossomhq/pcb-editor',
  },
  {
    layer: 'סימולציית SPICE (WASM)',
    name: 'z-wasm/ngspice-wasm',
    runsOn: 'WebAssembly בדפדפן',
    summary: 'הרצת Netlist מלא של Ngspice בדפדפן לבדיקת מחלקי מתח, דרגות כוח, MOSFETs ופילטרים.',
    url: 'https://github.com/z-wasm/ngspice-wasm',
  },
  {
    layer: 'ממשק SPICE (Ngspice/Emscripten)',
    name: 'eelab-dev/EEcircuit',
    runsOn: 'WebAssembly בדפדפן',
    summary: 'סימולטור דפדפן מבוסס Ngspice + Emscripten לניתוח AC/DC/Transient מעגלים מורכבים.',
    url: 'https://github.com/eelab-dev/EEcircuit',
  },
  {
    layer: 'ממשק SPICE (React + Vite)',
    name: 'shishir-dey/ngspiceX',
    runsOn: 'דפדפן (Main thread בסימולציות גדולות)',
    summary: 'טעינה ושמירה של Netlist ישירות בדפדפן — נוח למעגלי מבחן קטנים ובינוניים.',
    url: 'https://github.com/shishir-dey/ngspiceX',
  },
  {
    layer: 'BoardView (.brd) לתיקון חומרה',
    name: 'OpenBoardView/OpenBoardView',
    runsOn: 'דסקטופ בלבד (C++/SDL2/ImGui)',
    summary: 'אינו רץ על GitHub Pages סטטי — משלים את השלב שבו כבר יש קובץ .brd של הכרטיס.',
    url: 'https://github.com/OpenBoardView/OpenBoardView',
  },
];

export default function PcbLabView({
  doc,
  links,
  activeTab,
  spicePresetId,
  customSpice,
  cadViewerPayload,
  analyzedFiles,
  onChangeTab,
  onAddLink,
  onToggleLinkVerified,
  onDeleteLink,
  onAddAnalyzedFiles,
  onRemoveAnalyzedFile,
  onClearAnalyzedFiles,
  onOpenCadLayers,
  onOpenSpiceNetlist,
  onImportBoardDoc,
  onImportContinuityLinks,
  onLoadFullSampleProject,
  onLoadSampleProjectDoc,
}: PcbLabViewProps) {
  const [fromRef, setFromRef] = useState('');
  const [toRef, setToRef] = useState('');
  const [netName, setNetName] = useState('');
  const [measuredOhm, setMeasuredOhm] = useState('0.2');
  const [layerHint, setLayerHint] = useState<ReContinuityLink['layerHint']>('Top');
  const [notes, setNotes] = useState('');

  const drcFindings = useMemo(() => runReverseEngineeringDrc(doc, links), [doc, links]);

  const handleSubmitLink = (e: React.FormEvent) => {
    e.preventDefault();
    if (!fromRef.trim() || !toRef.trim() || !netName.trim()) return;
    onAddLink({
      id: `re-${Date.now()}`,
      fromRef: fromRef.trim(),
      toRef: toRef.trim(),
      netName: netName.trim(),
      measuredOhm: measuredOhm.trim() || '0.2',
      verified: false,
      layerHint,
      notes: notes.trim(),
    });
    setFromRef('');
    setToRef('');
    setNetName('');
    setMeasuredOhm('0.2');
    setNotes('');
  };

  const tabs: Array<{ id: PcbLabTab; label: string; icon: React.ReactNode }> = [
    { id: 'analyzer', label: `ניתוח קבצים${analyzedFiles.length > 0 ? ` (${analyzedFiles.length})` : ''}`, icon: <FileUp className="w-3.5 h-3.5" /> },
    { id: 'library', label: 'ספריית דוגמאות', icon: <FolderOpen className="w-3.5 h-3.5" /> },
    { id: 'gerber', label: 'מציג Gerber / KiCad', icon: <Layers className="w-3.5 h-3.5" /> },
    { id: 'spice', label: 'סימולטור SPICE', icon: <Waves className="w-3.5 h-3.5" /> },
    { id: 're_drc', label: 'מפת רציפות, DRC וייצוא', icon: <Wrench className="w-3.5 h-3.5" /> },
    { id: 'toolchain', label: 'זרימת עבודה וכלים', icon: <ExternalLink className="w-3.5 h-3.5" /> },
  ];

  return (
    <div className="space-y-4">
      {/* Unified Sub-header & Tab Bar */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-semibold text-slate-950 dark:text-white">
              מעבדת הנדסה לאחור, Gerber, KiCad ו-SPICE (100% צד לקוח)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              מותאם לפריסה סטטית ב-GitHub Pages: ללא העלאת קבצים לשרת, עם פיענוח מקומי, מנוע MNA/SPICE, מיפוי רציפות וייצוא ישיר ל-KiCad.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => downloadTextFile(`${doc.id}.kicad_sch`, generateKicadSchematicStarter(doc, links))}
              className="px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              kicad_sch
            </button>
            <button
              type="button"
              onClick={() => downloadTextFile(`${doc.id}.kicad_pcb`, generateKicadPcbStarter(doc, links))}
              className="px-2.5 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              kicad_pcb
            </button>
            <button
              type="button"
              onClick={() => downloadTextFile(`${doc.id}.net`, generateKicadNetlist(doc, links))}
              className="px-2.5 py-1.5 rounded-md bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 text-xs font-medium hover:opacity-90 flex items-center gap-1 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              Netlist (.net)
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg w-fit max-w-full">
          {tabs.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => onChangeTab(t.id)}
              className={`px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 whitespace-nowrap transition-colors ${
                activeTab === t.id
                  ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {t.icon}
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </section>

      {activeTab === 'analyzer' && (
        <FileAnalyzerView
          items={analyzedFiles}
          onAddResults={onAddAnalyzedFiles}
          onRemoveResult={onRemoveAnalyzedFile}
          onClearAll={onClearAnalyzedFiles}
          onOpenCadLayers={onOpenCadLayers}
          onOpenSpiceNetlist={onOpenSpiceNetlist}
          onImportBoardDoc={onImportBoardDoc}
          onImportContinuityLinks={onImportContinuityLinks}
          onOpenLibrary={() => onChangeTab('library')}
        />
      )}

      {activeTab === 'library' && (
        <SampleProjectsView
          onLoadFullProject={onLoadFullSampleProject}
          onOpenProjectGerber={(p) =>
            onOpenCadLayers(p.buildLayers(), `נטענו שכבות פרויקט הדוגמא: ${p.titleHe}`)
          }
          onOpenProjectSpice={(p) =>
            onOpenSpiceNetlist(p.spiceNetlist, p.spiceTitle)
          }
          onLoadProjectDocOnly={onLoadSampleProjectDoc}
        />
      )}

      {activeTab === 'gerber' && (
        <GerberKicadViewer
          key={cadViewerPayload ? `cad-${cadViewerPayload.key}` : 'cad-default'}
          externalLayers={cadViewerPayload?.layers}
          externalNotice={cadViewerPayload?.notice}
        />
      )}

      {activeTab === 'spice' && (
        <SpiceSimulatorView
          key={customSpice ? `sp-c-${customSpice.key}` : spicePresetId || 'default'}
          initialPresetId={spicePresetId}
          customNetlist={customSpice?.netlist}
          customTitle={customSpice?.title}
        />
      )}

      {activeTab === 're_drc' && (
        <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_360px] gap-4 items-start">
          {/* Left: Continuity Mapper */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                מיפוי רציפות פיזית (בניית Netlist מהכרטיס השרוף)
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                תעד חיבורים שמצאת עם הפלוק בין פינים ורכיבים — הכל נשמר מקומית ונכנס אוטומטית לבדיקות ה-DRC ולייצוא ה-KiCad.
              </p>
            </div>

            <form
              onSubmit={handleSubmitLink}
              className="p-4 bg-slate-50 dark:bg-slate-950/40 border-b border-slate-200 dark:border-slate-800 grid grid-cols-1 md:grid-cols-6 gap-2.5"
            >
              <input
                type="text"
                required
                value={fromRef}
                onChange={(e) => setFromRef(e.target.value)}
                placeholder="מ־ (למשל J1:1)"
                dir="ltr"
                className="px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
              />
              <input
                type="text"
                required
                value={toRef}
                onChange={(e) => setToRef(e.target.value)}
                placeholder="אל (למשל Q_IN2:D)"
                dir="ltr"
                className="px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
              />
              <input
                type="text"
                required
                value={netName}
                onChange={(e) => setNetName(e.target.value)}
                placeholder="שם רשת (SHUNT+)"
                dir="ltr"
                className="px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
              />
              <input
                type="text"
                value={measuredOhm}
                onChange={(e) => setMeasuredOhm(e.target.value)}
                placeholder="התנגדות Ω"
                dir="ltr"
                className="px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
              />
              <select
                value={layerHint}
                onChange={(e) => setLayerHint(e.target.value as ReContinuityLink['layerHint'])}
                className="px-2 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded"
              >
                <option value="Top">Top (בקר)</option>
                <option value="Bottom">Bottom (כוח)</option>
                <option value="Inner">פנימית (Inner)</option>
                <option value="Unknown">לא ידוע</option>
              </select>
              <button
                type="submit"
                className="px-3 py-1.5 text-xs font-medium bg-blue-700 hover:bg-blue-800 text-white rounded flex items-center justify-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                הוסף
              </button>
            </form>

            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2 px-3 font-medium w-10">אומת</th>
                    <th className="py-2 px-3 font-medium">מ־ ← אל</th>
                    <th className="py-2 px-3 font-medium">רשת (Net)</th>
                    <th className="py-2 px-3 font-medium">מדידה</th>
                    <th className="py-2 px-3 font-medium">שכבה</th>
                    <th className="py-2 px-3 font-medium w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {links.map((lk) => (
                    <tr key={lk.id} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-2 px-3">
                        <button
                          type="button"
                          onClick={() => onToggleLinkVerified(lk.id)}
                          aria-label="סמן כאומת"
                          className="text-slate-500 hover:text-emerald-600"
                        >
                          {lk.verified ? (
                            <CheckSquare className="w-4 h-4 text-emerald-600" />
                          ) : (
                            <Square className="w-4 h-4" />
                          )}
                        </button>
                      </td>
                      <td className="py-2 px-3 font-mono font-semibold text-slate-900 dark:text-slate-100" dir="ltr">
                        {lk.fromRef} ↔ {lk.toRef}
                      </td>
                      <td className="py-2 px-3 font-mono text-blue-700 dark:text-blue-400" dir="ltr">
                        {lk.netName}
                      </td>
                      <td className="py-2 px-3 font-mono tabular-nums text-slate-700 dark:text-slate-300" dir="ltr">
                        {lk.measuredOhm} Ω
                      </td>
                      <td className="py-2 px-3 text-slate-500">{lk.layerHint}</td>
                      <td className="py-2 px-3">
                        <button
                          type="button"
                          onClick={() => onDeleteLink(lk.id)}
                          className="p-1 text-slate-400 hover:text-red-600"
                          aria-label="מחק חיבור"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  ))}
                  {links.length === 0 && (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-slate-400 text-xs">
                        אין חיבורי רציפות מתועדים עדיין.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Right: Automated DRC Checks + Quick Exports */}
          <aside className="space-y-4">
            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-2.5">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                בדיקות כללי תכנון ו-DRC אוטומטיות
              </h3>
              <div className="space-y-2">
                {drcFindings.map((f) => (
                  <div
                    key={f.id}
                    className={`p-2.5 rounded-md border text-xs flex items-start gap-2 ${
                      f.severity === 'error'
                        ? 'border-red-300 dark:border-red-900 bg-red-50/70 dark:bg-red-950/40 text-red-900 dark:text-red-200'
                        : f.severity === 'warning'
                        ? 'border-amber-300 dark:border-amber-900 bg-amber-50/70 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                        : 'border-emerald-300 dark:border-emerald-900 bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                    }`}
                  >
                    {f.severity === 'ok' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    )}
                    <div className="min-w-0">
                      <div className="font-mono text-[10px] font-semibold opacity-80" dir="ltr">
                        {f.rule}
                      </div>
                      <div className="mt-0.5 leading-snug">{f.messageHe}</div>
                    </div>
                  </div>
                ))}
              </div>
            </section>

            <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-2">
              <h3 className="text-xs font-semibold text-slate-900 dark:text-white">
                ייצוא קבצי תכנון להמשך עבודה ב-KiCad / Gerber
              </h3>
              <div className="grid grid-cols-1 gap-1.5 text-xs">
                <button
                  type="button"
                  onClick={() => downloadTextFile(`${doc.id}.net`, generateKicadNetlist(doc, links))}
                  className="py-2 px-3 rounded border border-slate-200 dark:border-slate-700 hover:border-blue-400 text-right flex items-center justify-between"
                >
                  <span>ייצא KiCad Netlist (.net)</span>
                  <Download className="w-3.5 h-3.5 text-slate-500" />
                </button>
                <button
                  type="button"
                  onClick={() => downloadTextFile(`${doc.id}.kicad_sch`, generateKicadSchematicStarter(doc, links))}
                  className="py-2 px-3 rounded border border-slate-200 dark:border-slate-700 hover:border-blue-400 text-right flex items-center justify-between"
                >
                  <span>ייצא סכימת שלד (.kicad_sch)</span>
                  <Download className="w-3.5 h-3.5 text-slate-500" />
                </button>
                <button
                  type="button"
                  onClick={() => downloadTextFile(`${doc.id}.kicad_pcb`, generateKicadPcbStarter(doc, links))}
                  className="py-2 px-3 rounded border border-slate-200 dark:border-slate-700 hover:border-blue-400 text-right flex items-center justify-between"
                >
                  <span>ייצא שלד פריסה 74×56mm (.kicad_pcb)</span>
                  <Download className="w-3.5 h-3.5 text-slate-500" />
                </button>
                <button
                  type="button"
                  onClick={() => downloadTextFile(`${doc.id}_Edge_Cuts.gm1`, generateGerberOutlineText(74, 56))}
                  className="py-2 px-3 rounded border border-slate-200 dark:border-slate-700 hover:border-blue-400 text-right flex items-center justify-between"
                >
                  <span>ייצא גבול Gerber RS-274X (.gm1)</span>
                  <Download className="w-3.5 h-3.5 text-slate-500" />
                </button>
              </div>
            </section>
          </aside>
        </div>
      )}

      {activeTab === 'toolchain' && (
        <div className="space-y-4">
          {/* Realistic Reverse-Engineering Workflow Note */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 space-y-2.5">
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              זרימת עבודה ריאלית להנדסה לאחור ב-GitHub Pages (ללא שרת)
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              אף כלי דפדפן אינו מסוגל לפענח לבד לוח רב-שכבתי שרוף או שכבות נחושת פנימיות מתמונה אחת. התהליך האמיתי משלב מדידה פיזית עם הכלים שכבר מוטמעים באתר:
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1 text-xs">
              <div className="p-3 rounded-md bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div className="font-semibold text-slate-900 dark:text-white">1. צילום, רציפות וסימונים</div>
                <p className="text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  בדיקות Ω במצב כבוי ותיעוד קשרים בלשונית &quot;מפת רציפות, DRC וייצוא&quot; + תצוגת 3D למיקום פרובים.
                </p>
              </div>
              <div className="p-3 rounded-md bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div className="font-semibold text-slate-900 dark:text-white">2. סכמה, Netlist ו-SPICE</div>
                <p className="text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  ייצוא קובץ <span className="font-mono" dir="ltr">.kicad_sch / .net</span> ואימות מחלקי מתח, קבלי Bulk והשראות כבל בסימולטור ה-SPICE המקומי.
                </p>
              </div>
              <div className="p-3 rounded-md bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700">
                <div className="font-semibold text-slate-900 dark:text-white">3. אימות שכבות והמשך עבודה</div>
                <p className="text-slate-600 dark:text-slate-300 mt-1 leading-relaxed">
                  בדיקת שכבות ומדידת מרווחים במציג Gerber/KiCad המקומי, ושימוש ב-<span className="font-mono" dir="ltr">OpenBoardView</span> בדסקטופ רק אם יש קובץ <span className="font-mono" dir="ltr">.brd</span>.
                </p>
              </div>
            </div>
          </section>

          {/* Open-Source Toolchain Matrix */}
          <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800">
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                מיפוי כלים משלימים בקוד פתוח (Client-Side לעומת דסקטופ)
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-right text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2.5 px-4 font-medium">שכבה</th>
                    <th className="py-2.5 px-4 font-medium">מאגר / כלי</th>
                    <th className="py-2.5 px-4 font-medium">סביבת הרצה</th>
                    <th className="py-2.5 px-4 font-medium">שימוש מרכזי בהנדסה לאחור</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70">
                  {TOOLCHAIN_ITEMS.map((item) => (
                    <tr key={item.name} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40">
                      <td className="py-2.5 px-4 font-medium text-slate-900 dark:text-slate-100 whitespace-nowrap">
                        {item.layer}
                      </td>
                      <td className="py-2.5 px-4 font-mono whitespace-nowrap" dir="ltr">
                        <a
                          href={item.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-700 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
                        >
                          {item.name}
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </td>
                      <td className="py-2.5 px-4 text-slate-600 dark:text-slate-400 whitespace-nowrap">
                        {item.runsOn}
                      </td>
                      <td className="py-2.5 px-4 text-slate-700 dark:text-slate-300">
                        {item.summary}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
