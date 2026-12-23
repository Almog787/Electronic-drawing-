'use client';

import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Download,
  ExternalLink,
  Grid,
  Layers,
  Maximize2,
  Pencil,
  Printer,
  RotateCcw,
  Search,
  ZoomIn,
  ZoomOut,
  X,
} from 'lucide-react';
import type { BoardDocument, VerificationStatus } from '@/lib/types';
import { STATUS_META } from '@/lib/status-styles';
import {
  Sheet1SystemBlock,
  Sheet2PowerInput,
  Sheet3InverterBridge,
  Sheet4CurrentSensing,
} from './schematic/sheets-1-to-4';
import {
  Sheet5McuCore,
  Sheet6CanInterface,
  Sheet7IoStoUsb,
  Sheet8VerificationSummary,
} from './schematic/sheets-5-to-8';

interface SchematicViewerProps {
  doc: BoardDocument;
  activeSheetId: number;
  selectedNet: string | null;
  selectedComponent: string | null;
  checkedCount: number;
  totalChecks: number;
  onSelectSheet: (sheetId: number) => void;
  onSelectNet: (netName: string | null) => void;
  onSelectComponent: (componentId: string | null) => void;
  onOpenDiagnosticsForFlag: (flagId: string) => void;
  onUpdateDoc: (updater: (prev: BoardDocument) => BoardDocument) => void;
}

export default function SchematicViewer({
  doc,
  activeSheetId,
  selectedNet,
  selectedComponent,
  checkedCount,
  totalChecks,
  onSelectSheet,
  onSelectNet,
  onSelectComponent,
  onOpenDiagnosticsForFlag,
  onUpdateDoc,
}: SchematicViewerProps) {
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, panX: 0, panY: 0 });
  const svgRef = useRef<SVGSVGElement | null>(null);

  const [showGrid, setShowGrid] = useState(true);
  const [showStatusOverlays, setShowStatusOverlays] = useState(true);
  const [showFaultFlags, setShowFaultFlags] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [editMode, setEditMode] = useState<'none' | 'component' | 'net' | 'sheet'>('none');
  const [compDraft, setCompDraft] = useState({
    title: '',
    value: '',
    package: '',
    status: 'TBD' as VerificationStatus,
    description: '',
    warning: '',
  });
  const [netDraft, setNetDraft] = useState({
    domain: '',
    voltageSpec: '',
    status: 'TBD' as VerificationStatus,
    description: '',
  });
  const [sheetDraft, setSheetDraft] = useState({
    titleHe: '',
    summary: '',
    status: 'TBD' as VerificationStatus,
  });

  const activeSheet = useMemo(
    () => doc.sheets.find((s) => s.id === activeSheetId) || doc.sheets[0],
    [doc.sheets, activeSheetId]
  );

  const selectedNetInfo = selectedNet ? doc.nets[selectedNet] : null;
  const selectedCompInfo = selectedComponent ? doc.components[selectedComponent] : null;

  const openCompEdit = () => {
    if (!selectedCompInfo) return;
    setCompDraft({
      title: selectedCompInfo.title,
      value: selectedCompInfo.value,
      package: selectedCompInfo.package,
      status: selectedCompInfo.status,
      description: selectedCompInfo.description,
      warning: selectedCompInfo.warning || '',
    });
    setEditMode('component');
  };

  const saveCompEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCompInfo) return;
    onUpdateDoc((prev) => ({
      ...prev,
      components: {
        ...prev.components,
        [selectedCompInfo.id]: {
          ...prev.components[selectedCompInfo.id],
          title: compDraft.title.trim() || selectedCompInfo.title,
          value: compDraft.value.trim(),
          package: compDraft.package.trim(),
          status: compDraft.status,
          description: compDraft.description.trim(),
          warning: compDraft.warning.trim() || undefined,
        },
      },
    }));
    setEditMode('none');
  };

  const openNetEdit = () => {
    if (!selectedNetInfo) return;
    setNetDraft({
      domain: selectedNetInfo.domain,
      voltageSpec: selectedNetInfo.voltageSpec,
      status: selectedNetInfo.status,
      description: selectedNetInfo.description,
    });
    setEditMode('net');
  };

  const saveNetEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedNetInfo) return;
    onUpdateDoc((prev) => ({
      ...prev,
      nets: {
        ...prev.nets,
        [selectedNetInfo.name]: {
          ...prev.nets[selectedNetInfo.name],
          domain: netDraft.domain.trim(),
          voltageSpec: netDraft.voltageSpec.trim(),
          status: netDraft.status,
          description: netDraft.description.trim(),
        },
      },
    }));
    setEditMode('none');
  };

  const openSheetEdit = () => {
    setSheetDraft({
      titleHe: activeSheet.titleHe,
      summary: activeSheet.summary,
      status: activeSheet.status,
    });
    setEditMode('sheet');
  };

  const saveSheetEdit = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateDoc((prev) => ({
      ...prev,
      sheets: prev.sheets.map((s) =>
        s.id === activeSheet.id
          ? {
              ...s,
              titleHe: sheetDraft.titleHe.trim() || s.titleHe,
              summary: sheetDraft.summary.trim(),
              status: sheetDraft.status,
            }
          : s
      ),
    }));
    setEditMode('none');
  };

  const searchResults = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{
      kind: 'net' | 'component' | 'sheet';
      id: string;
      label: string;
      meta: string;
      sheetId: number;
    }> = [];

    for (const s of doc.sheets) {
      if (
        s.titleHe.toLowerCase().includes(q) ||
        s.titleEn.toLowerCase().includes(q) ||
        s.code.toLowerCase().includes(q)
      ) {
        results.push({
          kind: 'sheet',
          id: String(s.id),
          label: `${s.code} · ${s.titleHe}`,
          meta: s.titleEn,
          sheetId: s.id,
        });
      }
    }
    for (const c of Object.values(doc.components)) {
      if (
        c.title.toLowerCase().includes(q) ||
        c.designator.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q)
      ) {
        results.push({
          kind: 'component',
          id: c.id,
          label: `${c.designator} — ${c.title}`,
          meta: `גיליון ${c.sheetId} · ${c.status}`,
          sheetId: c.sheetId,
        });
      }
    }
    for (const n of Object.values(doc.nets)) {
      if (n.name.toLowerCase().includes(q) || n.description.toLowerCase().includes(q)) {
        results.push({
          kind: 'net',
          id: n.name,
          label: n.name,
          meta: `רשת · גיליונות ${n.sheets.join(', ')}`,
          sheetId: n.sheets[0] || 1,
        });
      }
    }
    return results.slice(0, 8);
  }, [doc, searchQuery]);

  const handleResetView = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement).closest('button, a, input')) return;
    setIsDragging(true);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      panX: pan.x,
      panY: pan.y,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan({
      x: dragStartRef.current.panX + dx,
      y: dragStartRef.current.panY + dy,
    });
  };

  const handlePointerUp = () => {
    setIsDragging(false);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (e.ctrlKey || e.metaKey || Math.abs(e.deltaY) > 0) {
      e.preventDefault();
      const factor = e.deltaY < 0 ? 1.12 : 0.89;
      setZoom((prev) => Math.min(3, Math.max(0.55, Number((prev * factor).toFixed(2)))));
    }
  };

  const handleExportSvg = () => {
    if (!svgRef.current) return;
    const serializer = new XMLSerializer();
    const source = serializer.serializeToString(svgRef.current);
    const blob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${doc.id}-sheet-${activeSheet.id}.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const sheetRenderProps = {
    doc,
    sheet: activeSheet,
    selectedNet,
    selectedComponent,
    showStatusOverlays,
    showFaultFlags,
    onSelectNet: (netName: string) => {
      onSelectComponent(null);
      onSelectNet(netName);
    },
    onSelectComponent: (componentId: string) => {
      onSelectNet(null);
      onSelectComponent(componentId);
    },
    onNavigateSheet: (id: number) => {
      onSelectSheet(id);
      handleResetView();
    },
    checkedCount,
    totalChecks,
  };

  const renderActiveSheet = () => {
    switch (activeSheet.id) {
      case 1:
        return <Sheet1SystemBlock {...sheetRenderProps} />;
      case 2:
        return <Sheet2PowerInput {...sheetRenderProps} />;
      case 3:
        return <Sheet3InverterBridge {...sheetRenderProps} />;
      case 4:
        return <Sheet4CurrentSensing {...sheetRenderProps} />;
      case 5:
        return <Sheet5McuCore {...sheetRenderProps} />;
      case 6:
        return <Sheet6CanInterface {...sheetRenderProps} />;
      case 7:
        return <Sheet7IoStoUsb {...sheetRenderProps} />;
      case 8:
        return <Sheet8VerificationSummary {...sheetRenderProps} />;
      default:
        return <Sheet1SystemBlock {...sheetRenderProps} />;
    }
  };

  const sheetFaultFlags = doc.faultFlags.filter((f) => activeSheet.faultFlags.includes(f.id));

  return (
    <div className="flex flex-col lg:flex-row gap-4 w-full min-h-[calc(100vh-148px)]">
      {/* Right Sidebar (RTL Start): Sheet List & Search */}
      <aside className="w-full lg:w-[290px] shrink-0 flex flex-col gap-3 no-print">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="חפש רשת, רכיב או גיליון..."
              aria-label="חפש רשת, רכיב או גיליון"
              className="w-full pr-9 pl-3 py-2 text-xs bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute left-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                aria-label="נקה חיפוש"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {searchResults.length > 0 && (
            <div className="mt-2 border-t border-slate-100 dark:border-slate-800 pt-2 space-y-1">
              {searchResults.map((res) => (
                <button
                  key={`${res.kind}-${res.id}`}
                  type="button"
                  onClick={() => {
                    onSelectSheet(res.sheetId);
                    if (res.kind === 'net') {
                      onSelectComponent(null);
                      onSelectNet(res.id);
                    } else if (res.kind === 'component') {
                      onSelectNet(null);
                      onSelectComponent(res.id);
                    }
                    setSearchQuery('');
                    handleResetView();
                  }}
                  className="w-full text-right px-2.5 py-1.5 rounded hover:bg-blue-50 dark:hover:bg-slate-800 transition-colors"
                >
                  <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                    {res.label}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                    {res.meta}
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Sheet Selector */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden flex-1 flex flex-col">
          <div className="px-3.5 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              גיליונות השרטוט ({doc.sheets.length})
            </span>
            <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400" dir="ltr">
              {doc.partNumber}
            </span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800/80 overflow-y-auto">
            {doc.sheets.map((sheet) => {
              const isActive = sheet.id === activeSheet.id;
              const statusMeta = STATUS_META[sheet.status];
              return (
                <button
                  key={sheet.id}
                  type="button"
                  onClick={() => {
                    onSelectSheet(sheet.id);
                    handleResetView();
                  }}
                  className={`w-full text-right px-3.5 py-2.5 transition-colors flex flex-col gap-0.5 ${
                    isActive
                      ? 'bg-blue-50/90 dark:bg-blue-950/40'
                      : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`text-[11px] font-mono font-semibold tabular-nums ${
                        isActive
                          ? 'text-blue-700 dark:text-blue-300'
                          : 'text-slate-500 dark:text-slate-400'
                      }`}
                      dir="ltr"
                    >
                      {sheet.code}
                    </span>
                    <span className={`text-[11px] font-medium ${statusMeta.textClass}`}>
                      {statusMeta.glyph} {statusMeta.labelHe}
                    </span>
                  </div>
                  <div
                    className={`text-xs font-medium leading-snug ${
                      isActive
                        ? 'text-slate-950 dark:text-white'
                        : 'text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    {sheet.titleHe}
                  </div>
                  <div className="text-[11px] font-mono text-slate-400 dark:text-slate-500 truncate" dir="ltr">
                    {sheet.titleEn}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </aside>

      {/* Main Viewport Stage */}
      <div className="flex-1 min-w-0 flex flex-col gap-3">
        {/* Workspace Toolbar */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-3 no-print">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              <span className="font-mono font-semibold text-blue-700 dark:text-blue-400" dir="ltr">
                {activeSheet.code}
              </span>
              <span aria-hidden="true">·</span>
              <span className={STATUS_META[activeSheet.status].textClass}>
                {STATUS_META[activeSheet.status].glyph} {STATUS_META[activeSheet.status].labelHe}
              </span>
              {sheetFaultFlags.length > 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="text-red-700 dark:text-red-400 font-medium">
                    ! {sheetFaultFlags.length} דגלי תקלה
                  </span>
                </>
              )}
            </div>
            <h2 className="text-sm font-semibold text-slate-900 dark:text-white truncate">
              {activeSheet.titleHe}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {/* Layer toggles */}
            <button
              type="button"
              onClick={() => setShowGrid((v) => !v)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md border flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                showGrid
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
              }`}
              title="הצג/הסתר רשת"
            >
              <Grid className="w-3.5 h-3.5" />
              רשת
            </button>

            <button
              type="button"
              onClick={() => setShowStatusOverlays((v) => !v)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md border flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                showStatusOverlays
                  ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
              }`}
              title="הצג/הסתר תגיות אימות"
            >
              <Layers className="w-3.5 h-3.5" />
              סטטוס
            </button>

            <button
              type="button"
              onClick={() => setShowFaultFlags((v) => !v)}
              className={`px-2.5 py-1.5 text-xs font-medium rounded-md border flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 ${
                showFaultFlags
                  ? 'bg-red-700 text-white border-red-700'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
              }`}
              title="הצג/הסתר דגלי תקלה"
            >
              <AlertTriangle className="w-3.5 h-3.5" />
              תקלות
            </button>

            <span className="h-5 w-px bg-slate-200 dark:bg-slate-700 mx-1 hidden sm:inline-block" />

            {/* Zoom controls */}
            <div className="flex items-center border border-slate-200 dark:border-slate-700 rounded-md overflow-hidden bg-slate-50 dark:bg-slate-800">
              <button
                type="button"
                onClick={() => setZoom((z) => Math.max(0.55, Number((z - 0.15).toFixed(2))))}
                className="p-1.5 text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700"
                aria-label="הקטן תצוגה"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span
                className="px-2 text-[11px] font-mono tabular-nums text-slate-700 dark:text-slate-200 min-w-[44px] text-center"
                dir="ltr"
              >
                {Math.round(zoom * 100)}%
              </span>
              <button
                type="button"
                onClick={() => setZoom((z) => Math.min(3, Number((z + 0.15).toFixed(2))))}
                className="p-1.5 text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700"
                aria-label="הגדל תצוגה"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={handleResetView}
                className="p-1.5 text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-700 border-r border-slate-200 dark:border-slate-700"
                title="אפס זום ומיקום"
                aria-label="אפס זום ומיקום"
              >
                <RotateCcw className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleExportSvg}
              className="px-2.5 py-1.5 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 flex items-center gap-1.5 whitespace-nowrap shrink-0"
              title="הורד שרטוט SVG"
            >
              <Download className="w-3.5 h-3.5" />
              SVG
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="p-1.5 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-700 shrink-0"
              title="הדפס גיליון"
              aria-label="הדפס גיליון"
            >
              <Printer className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* SVG Drafting Canvas + Cross-probe Inspector */}
        <div className="flex-1 grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_310px] gap-4 min-h-[540px]">
          <div
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerLeave={handlePointerUp}
            onWheel={handleWheel}
            onClick={() => {
              onSelectNet(null);
              onSelectComponent(null);
            }}
            dir="ltr"
            className={`relative rounded-lg border border-slate-200 dark:border-slate-800 overflow-hidden select-none min-h-[480px] ${
              showGrid ? 'blueprint-grid' : 'blueprint-grid-off'
            } ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
          >
            <div
              className="w-full h-full flex items-center justify-center p-2"
              style={{
                transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                transformOrigin: 'center center',
                transition: isDragging ? 'none' : 'transform 120ms cubic-bezier(0.16, 1, 0.3, 1)',
              }}
            >
              <svg
                ref={svgRef}
                viewBox="0 0 1200 720"
                className="w-full h-auto max-h-[680px] block"
                role="img"
                aria-label={`${activeSheet.code}: ${activeSheet.titleEn}`}
              >
                {renderActiveSheet()}
              </svg>
            </div>

            {/* Subtle corner hint */}
            <div
              dir="rtl"
              className="absolute bottom-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded bg-white/85 dark:bg-slate-900/85 border border-slate-200/80 dark:border-slate-700/80 text-[11px] text-slate-600 dark:text-slate-300 pointer-events-none no-print"
            >
              <Maximize2 className="w-3 h-3" />
              <span>גרור להזזה · גלגלת לזום · לחץ על קו או בלוק לפרטים</span>
            </div>
          </div>

          {/* Inspector Panel */}
          <aside className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 flex flex-col gap-4 overflow-y-auto max-h-[700px] no-print">
            {selectedCompInfo ? (
              <>
                <div className="flex items-start justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div>
                    <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400" dir="ltr">
                      {selectedCompInfo.designator} · {selectedCompInfo.package}
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 dark:text-white mt-0.5" dir="ltr">
                      {selectedCompInfo.title}
                    </h3>
                    <div className={`text-xs font-medium mt-1 ${STATUS_META[selectedCompInfo.status].textClass}`}>
                      {STATUS_META[selectedCompInfo.status].glyph} {STATUS_META[selectedCompInfo.status].labelHe} ({selectedCompInfo.status})
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={openCompEdit}
                      className="p-1 text-slate-400 hover:text-blue-600"
                      title="ערוך רכיב"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditMode('none');
                        onSelectComponent(null);
                      }}
                      className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                      aria-label="סגור פרטים"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {editMode === 'component' ? (
                  <form onSubmit={saveCompEdit} className="space-y-2 text-xs">
                    <input
                      type="text"
                      value={compDraft.title}
                      onChange={(e) => setCompDraft({ ...compDraft, title: e.target.value })}
                      placeholder="כותרת"
                      className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
                    />
                    <input
                      type="text"
                      value={compDraft.value}
                      onChange={(e) => setCompDraft({ ...compDraft, value: e.target.value })}
                      placeholder="ערך"
                      className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
                    />
                    <input
                      type="text"
                      value={compDraft.package}
                      onChange={(e) => setCompDraft({ ...compDraft, package: e.target.value })}
                      placeholder="מארז"
                      className="w-full px-2.5 py-1.5 font-mono bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
                    />
                    <select
                      value={compDraft.status}
                      onChange={(e) => setCompDraft({ ...compDraft, status: e.target.value as VerificationStatus })}
                      className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
                    >
                      <option value="VERIFIED">VERIFIED</option>
                      <option value="REF-TOPOLOGY">REF-TOPOLOGY</option>
                      <option value="LIKELY">LIKELY</option>
                      <option value="TBD">TBD</option>
                      <option value="FAULT">FAULT</option>
                    </select>
                    <textarea
                      rows={3}
                      value={compDraft.description}
                      onChange={(e) => setCompDraft({ ...compDraft, description: e.target.value })}
                      placeholder="תיאור / ממצאי בדיקה"
                      className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded resize-none"
                    />
                    <input
                      type="text"
                      value={compDraft.warning}
                      onChange={(e) => setCompDraft({ ...compDraft, warning: e.target.value })}
                      placeholder="אזהרה (אופציונלי)"
                      className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
                    />
                    <div className="flex items-center gap-1.5 pt-1">
                      <button type="submit" className="flex-1 py-1.5 bg-blue-700 text-white rounded font-medium">
                        שמור מקומית
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditMode('none')}
                        className="px-3 py-1.5 border border-slate-300 dark:border-slate-700 rounded"
                      >
                        ביטול
                      </button>
                    </div>
                  </form>
                ) : (
                <>
                <div className="space-y-2.5 text-xs">
                  <div>
                    <div className="text-slate-500 dark:text-slate-400 mb-0.5">ערך / תיאור</div>
                    <div className="font-medium text-slate-900 dark:text-slate-100">
                      {selectedCompInfo.value}
                    </div>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    {selectedCompInfo.description}
                  </p>
                  {selectedCompInfo.warning && (
                    <div className="p-2.5 rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-red-800 dark:text-red-300">
                      <span className="font-semibold">שים לב: </span>
                      {selectedCompInfo.warning}
                    </div>
                  )}
                </div>

                <div>
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
                    רשתות מחוברות (לחץ להארה)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedCompInfo.relatedNets.map((net) => (
                      <button
                        key={net}
                        type="button"
                        onClick={() => {
                          setEditMode('none');
                          onSelectComponent(null);
                          onSelectNet(net);
                        }}
                        dir="ltr"
                        className="px-2 py-1 text-[11px] font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:border-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
                      >
                        {net}
                      </button>
                    ))}
                  </div>
                </div>

                {selectedCompInfo.datasheetUrl && (
                  <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-col gap-2">
                    <a
                      href={selectedCompInfo.datasheetUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="w-full py-2 px-3 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center justify-center gap-1.5"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                      פתח Datasheet רשמי
                    </a>
                  </div>
                )}
                </>
                )}
              </>
            ) : selectedNetInfo ? (
              <>
                <div className="flex items-start justify-between gap-2 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      רשת חשמלית · {selectedNetInfo.domain}
                    </div>
                    <h3 className="text-base font-mono font-bold text-blue-700 dark:text-blue-400 mt-0.5" dir="ltr">
                      {selectedNetInfo.name}
                    </h3>
                    <div className={`text-xs font-medium mt-1 ${STATUS_META[selectedNetInfo.status].textClass}`}>
                      {STATUS_META[selectedNetInfo.status].glyph} {STATUS_META[selectedNetInfo.status].labelHe} ({selectedNetInfo.status})
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={openNetEdit}
                      className="p-1 text-slate-400 hover:text-blue-600"
                      title="ערוך רשת"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditMode('none');
                        onSelectNet(null);
                      }}
                      className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                      aria-label="סגור פרטים"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {editMode === 'net' ? (
                  <form onSubmit={saveNetEdit} className="space-y-2 text-xs">
                    <input
                      type="text"
                      value={netDraft.domain}
                      onChange={(e) => setNetDraft({ ...netDraft, domain: e.target.value })}
                      placeholder="תחום / Domain"
                      className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
                    />
                    <input
                      type="text"
                      value={netDraft.voltageSpec}
                      onChange={(e) => setNetDraft({ ...netDraft, voltageSpec: e.target.value })}
                      placeholder="מפרט מתח / אות"
                      className="w-full px-2.5 py-1.5 font-mono bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
                    />
                    <select
                      value={netDraft.status}
                      onChange={(e) => setNetDraft({ ...netDraft, status: e.target.value as VerificationStatus })}
                      className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
                    >
                      <option value="VERIFIED">VERIFIED</option>
                      <option value="REF-TOPOLOGY">REF-TOPOLOGY</option>
                      <option value="LIKELY">LIKELY</option>
                      <option value="TBD">TBD</option>
                      <option value="FAULT">FAULT</option>
                    </select>
                    <textarea
                      rows={3}
                      value={netDraft.description}
                      onChange={(e) => setNetDraft({ ...netDraft, description: e.target.value })}
                      placeholder="תיאור הרשת"
                      className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded resize-none"
                    />
                    <div className="flex items-center gap-1.5 pt-1">
                      <button type="submit" className="flex-1 py-1.5 bg-blue-700 text-white rounded font-medium">
                        שמור מקומית
                      </button>
                      <button
                        type="button"
                        onClick={() => setEditMode('none')}
                        className="px-3 py-1.5 border border-slate-300 dark:border-slate-700 rounded"
                      >
                        ביטול
                      </button>
                    </div>
                  </form>
                ) : (
                <>
                <div className="space-y-2.5 text-xs">
                  <div>
                    <div className="text-slate-500 dark:text-slate-400 mb-0.5">מפרט מתח / אות</div>
                    <div className="font-mono text-slate-900 dark:text-slate-100" dir="ltr">
                      {selectedNetInfo.voltageSpec}
                    </div>
                  </div>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                    {selectedNetInfo.description}
                  </p>
                </div>

                <div>
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
                    קישוריות חוצת-גיליונות
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedNetInfo.sheets.map((sid) => {
                      const s = doc.sheets.find((x) => x.id === sid);
                      if (!s) return null;
                      return (
                        <button
                          key={sid}
                          type="button"
                          onClick={() => {
                            onSelectSheet(sid);
                            handleResetView();
                          }}
                          className={`px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                            sid === activeSheet.id
                              ? 'bg-blue-700 text-white border-blue-700'
                              : 'bg-slate-50 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-blue-400'
                          }`}
                        >
                          {s.code}
                        </button>
                      );
                    })}
                  </div>
                </div>
                </>
                )}
              </>
            ) : (
              <>
                <div className="border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400" dir="ltr">
                        {activeSheet.code} · INSPECTOR
                      </div>
                      <h3 className="text-sm font-semibold text-slate-900 dark:text-white mt-0.5">
                        {activeSheet.titleHe}
                      </h3>
                    </div>
                    <button
                      type="button"
                      onClick={openSheetEdit}
                      className="p-1 text-slate-400 hover:text-blue-600"
                      title="ערוך פרטי גיליון"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  {editMode === 'sheet' ? (
                    <form onSubmit={saveSheetEdit} className="space-y-2 mt-2 text-xs">
                      <input
                        type="text"
                        value={sheetDraft.titleHe}
                        onChange={(e) => setSheetDraft({ ...sheetDraft, titleHe: e.target.value })}
                        className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
                      />
                      <select
                        value={sheetDraft.status}
                        onChange={(e) => setSheetDraft({ ...sheetDraft, status: e.target.value as VerificationStatus })}
                        className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded"
                      >
                        <option value="VERIFIED">VERIFIED</option>
                        <option value="REF-TOPOLOGY">REF-TOPOLOGY</option>
                        <option value="LIKELY">LIKELY</option>
                        <option value="TBD">TBD</option>
                        <option value="FAULT">FAULT</option>
                      </select>
                      <textarea
                        rows={3}
                        value={sheetDraft.summary}
                        onChange={(e) => setSheetDraft({ ...sheetDraft, summary: e.target.value })}
                        className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded resize-none"
                      />
                      <div className="flex items-center gap-1.5">
                        <button type="submit" className="flex-1 py-1.5 bg-blue-700 text-white rounded font-medium">
                          שמור
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditMode('none')}
                          className="px-3 py-1.5 border border-slate-300 dark:border-slate-700 rounded"
                        >
                          ביטול
                        </button>
                      </div>
                    </form>
                  ) : (
                    <p className="text-xs text-slate-600 dark:text-slate-300 mt-1.5 leading-relaxed">
                      {activeSheet.summary}
                    </p>
                  )}
                </div>

                {/* Key Nets for active sheet */}
                <div>
                  <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 mb-2">
                    רשתות עיקריות בגיליון (לחץ להארה)
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {activeSheet.keyNets.map((net) => (
                      <button
                        key={net}
                        type="button"
                        onClick={() => onSelectNet(net)}
                        dir="ltr"
                        className="px-2 py-1 text-[11px] font-mono rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:border-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
                      >
                        {net}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Active sheet fault flags */}
                {sheetFaultFlags.length > 0 && (
                  <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-800">
                    <div className="text-[11px] font-semibold text-red-700 dark:text-red-400">
                      דגלי בדיקה ותקלה בגיליון זה
                    </div>
                    {sheetFaultFlags.map((flag) => (
                      <div
                        key={flag.id}
                        className="p-2.5 rounded-md bg-red-50/70 dark:bg-red-950/35 border border-red-200 dark:border-red-900 space-y-1.5"
                      >
                        <div className="text-xs font-mono font-bold text-red-800 dark:text-red-300" dir="ltr">
                          {flag.code}
                        </div>
                        <div className="text-xs text-slate-800 dark:text-slate-200 leading-snug">
                          {flag.title}
                        </div>
                        <button
                          type="button"
                          onClick={() => onOpenDiagnosticsForFlag(flag.id)}
                          className="text-[11px] font-medium text-red-700 dark:text-red-300 hover:underline"
                        >
                          פתח באבחון תקלות ←
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <div className="mt-auto pt-3 border-t border-slate-100 dark:border-slate-800 text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  {doc.docNotice}
                </div>
              </>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}
