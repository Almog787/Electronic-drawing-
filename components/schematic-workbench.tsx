'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import { Download, Moon, Sun } from 'lucide-react';
import type { AppView, BoardDocument, TechnicianState } from '@/lib/types';
import { INITIAL_DOCUMENTS } from '@/lib/crouzet-80350001';
import SchematicViewer from './schematic-viewer';
import Pcb3dViewer from './pcb-3d-viewer';
import DiagnosticsView from './diagnostics-view';
import SpecsBomView from './specs-bom-view';
import DocumentsView from './documents-view';

const STORAGE_DOCS_KEY = 'schematic-workbench-custom-docs-v1';
const STORAGE_OVERRIDES_KEY = 'schematic-workbench-doc-overrides-v5';
const STORAGE_TECH_PREFIX = 'schematic-workbench-tech-v1-';
const STORAGE_THEME_KEY = 'schematic-workbench-theme-v1';

const EMPTY_TECH_STATE: TechnicianState = {
  checkedItems: {},
  measurements: {},
  faultStates: {},
  faultNotes: {},
  customChecks: [],
};

export default function SchematicWorkbench() {
  const [view, setView] = useState<AppView>('schematics');
  const [customDocs, setCustomDocs] = useState<BoardDocument[]>([]);
  const [docOverridesById, setDocOverridesById] = useState<Record<string, BoardDocument>>({});
  const [activeDocId, setActiveDocId] = useState<string>(INITIAL_DOCUMENTS[0].id);
  const [activeSheetId, setActiveSheetId] = useState<number>(1);
  const [selectedNet, setSelectedNet] = useState<string | null>(null);
  const [selectedComponent, setSelectedComponent] = useState<string | null>(null);
  const [focusedFlagId, setFocusedFlagId] = useState<string | null>(null);
  const [techStateByDoc, setTechStateByDoc] = useState<Record<string, TechnicianState>>({});
  const [isDark, setIsDark] = useState(false);

  // Load persisted client state asynchronously after mount to avoid hydration mismatches
  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const savedTheme = localStorage.getItem(STORAGE_THEME_KEY);
        if (savedTheme === 'dark') {
          setIsDark(true);
        }

        const savedDocsRaw = localStorage.getItem(STORAGE_DOCS_KEY);
        if (savedDocsRaw) {
          const parsed = JSON.parse(savedDocsRaw) as BoardDocument[];
          if (Array.isArray(parsed)) setCustomDocs(parsed);
        }

        const savedOverridesRaw = localStorage.getItem(STORAGE_OVERRIDES_KEY);
        if (savedOverridesRaw) {
          const parsed = JSON.parse(savedOverridesRaw) as Record<string, BoardDocument>;
          if (parsed && typeof parsed === 'object') setDocOverridesById(parsed);
        }

        const savedTechRaw = localStorage.getItem(`${STORAGE_TECH_PREFIX}${INITIAL_DOCUMENTS[0].id}`);
        if (savedTechRaw) {
          setTechStateByDoc({
            [INITIAL_DOCUMENTS[0].id]: JSON.parse(savedTechRaw) as TechnicianState,
          });
        }
      } catch {
        // Ignore storage errors in restricted browsing modes
      }
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', isDark);
  }, [isDark]);

  const documents = useMemo(
    () => [
      ...INITIAL_DOCUMENTS.map((d) => docOverridesById[d.id] || d),
      ...customDocs,
    ],
    [docOverridesById, customDocs]
  );

  const activeDoc = useMemo(
    () => documents.find((d) => d.id === activeDocId) || documents[0],
    [documents, activeDocId]
  );

  const overriddenDocIds = useMemo(() => Object.keys(docOverridesById), [docOverridesById]);
  const hasActiveOverride = Boolean(docOverridesById[activeDoc.id]);

  const activeTechState = techStateByDoc[activeDoc.id] || EMPTY_TECH_STATE;

  const totalChecks = activeDoc.checklist.length + activeTechState.customChecks.length;
  const checkedCount = [...activeDoc.checklist, ...activeTechState.customChecks].filter(
    (c) => activeTechState.checkedItems[c.id]
  ).length;

  const toggleTheme = () => {
    setIsDark((prev) => {
      const next = !prev;
      if (next) {
        document.documentElement.classList.add('dark');
        localStorage.setItem(STORAGE_THEME_KEY, 'dark');
      } else {
        document.documentElement.classList.remove('dark');
        localStorage.setItem(STORAGE_THEME_KEY, 'light');
      }
      return next;
    });
  };

  const handleUpdateTechState = (updater: (prev: TechnicianState) => TechnicianState) => {
    setTechStateByDoc((prevAll) => {
      const current = prevAll[activeDoc.id] || EMPTY_TECH_STATE;
      const updated = updater(current);
      try {
        localStorage.setItem(`${STORAGE_TECH_PREFIX}${activeDoc.id}`, JSON.stringify(updated));
      } catch {
        // Ignore quota errors
      }
      return { ...prevAll, [activeDoc.id]: updated };
    });
  };

  const handleAddDocument = (doc: BoardDocument) => {
    setCustomDocs((prev) => {
      const next = [...prev, doc];
      try {
        localStorage.setItem(STORAGE_DOCS_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      return next;
    });
  };

  const handleDeleteDocument = (docId: string) => {
    setCustomDocs((prev) => {
      const next = prev.filter((d) => d.id !== docId);
      try {
        localStorage.setItem(STORAGE_DOCS_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      return next;
    });
    if (activeDocId === docId) {
      setActiveDocId(INITIAL_DOCUMENTS[0].id);
      setActiveSheetId(1);
    }
  };

  const handleUpdateDocById = (docId: string, updater: (prev: BoardDocument) => BoardDocument) => {
    const builtIn = INITIAL_DOCUMENTS.find((d) => d.id === docId);
    if (builtIn) {
      setDocOverridesById((prevAll) => {
        const current = prevAll[docId] || builtIn;
        const updated = updater(current);
        const next = { ...prevAll, [docId]: updated };
        try {
          localStorage.setItem(STORAGE_OVERRIDES_KEY, JSON.stringify(next));
        } catch {
          // Ignore quota errors
        }
        return next;
      });
      return;
    }

    setCustomDocs((prev) => {
      const next = prev.map((d) => (d.id === docId ? updater(d) : d));
      try {
        localStorage.setItem(STORAGE_DOCS_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      return next;
    });
  };

  const handleUpdateActiveDoc = (updater: (prev: BoardDocument) => BoardDocument) => {
    handleUpdateDocById(activeDoc.id, updater);
  };

  const handleResetBuiltInDoc = (docId: string) => {
    setDocOverridesById((prevAll) => {
      const next = { ...prevAll };
      delete next[docId];
      try {
        localStorage.setItem(STORAGE_OVERRIDES_KEY, JSON.stringify(next));
      } catch {
        // Ignore quota errors
      }
      return next;
    });
  };

  const handleSelectDoc = (docId: string) => {
    setActiveDocId(docId);
    setActiveSheetId(1);
    setSelectedNet(null);
    setSelectedComponent(null);
    setView('schematics');
    try {
      const saved = localStorage.getItem(`${STORAGE_TECH_PREFIX}${docId}`);
      if (saved && !techStateByDoc[docId]) {
        setTechStateByDoc((prev) => ({ ...prev, [docId]: JSON.parse(saved) as TechnicianState }));
      }
    } catch {
      // Ignore storage errors
    }
  };

  const handleJumpToSheet = (sheetId: number, netName?: string) => {
    setActiveSheetId(sheetId);
    setSelectedComponent(null);
    setSelectedNet(netName || null);
    setView('schematics');
  };

  const handleExportActiveReport = () => {
    const allChecks = [...activeDoc.checklist, ...activeTechState.customChecks];
    const done = allChecks.filter((c) => activeTechState.checkedItems[c.id]).length;
    const report = {
      documentId: activeDoc.id,
      partNumber: activeDoc.partNumber,
      pcbCode: activeDoc.pcbCode,
      exportedAt: new Date().toISOString(),
      progress: `${done}/${allChecks.length}`,
      faultFlags: activeDoc.faultFlags.map((f) => ({
        id: f.id,
        title: f.title,
        status: activeTechState.faultStates[f.id] || 'pending',
        notes: activeTechState.faultNotes[f.id] || '',
      })),
      checklist: allChecks.map((c) => ({
        id: c.id,
        title: c.title,
        target: c.target,
        checked: Boolean(activeTechState.checkedItems[c.id]),
        measurement: activeTechState.measurements[c.id] || '',
      })),
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${activeDoc.id}-report.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleOpenDiagnosticsForFlag = (flagId: string) => {
    setFocusedFlagId(flagId);
    setView('diagnostics');
  };

  const handleInspectComponentInSchematic = (componentId: string, sheetId: number) => {
    setActiveSheetId(sheetId);
    setSelectedNet(null);
    setSelectedComponent(componentId);
    setView('schematics');
  };

  const navItems: Array<{ id: AppView; label: string }> = [
    { id: 'schematics', label: 'שרטוטים' },
    { id: 'pcb3d', label: 'תלת-ממד' },
    { id: 'diagnostics', label: 'אבחון תקלות' },
    { id: 'specs', label: 'מפרט ו־BOM' },
    { id: 'documents', label: 'מסמכים' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-[#f6f7f9] dark:bg-[#0b0f17] text-slate-900 dark:text-slate-100">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Single-element Brand Wordmark */}
          <button
            type="button"
            onClick={() => setView('schematics')}
            className="text-base sm:text-lg font-bold tracking-tight text-slate-950 dark:text-white whitespace-nowrap shrink-0"
            style={{ fontFamily: 'var(--font-display)' }}
          >
            שרטוט ואבחון
          </button>

          {/* Zone 2: 4 Clean Single-Line Nav Links */}
          <nav className="flex items-center gap-4 sm:gap-6 text-xs sm:text-sm font-medium overflow-x-auto no-scrollbar">
            {navItems.map((item) => {
              const isActive = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setView(item.id)}
                  className={`py-1 whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                    isActive
                      ? 'border-blue-700 text-slate-950 dark:border-blue-400 dark:text-white font-semibold'
                      : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <button
            type="button"
            onClick={handleExportActiveReport}
            className="px-3.5 sm:px-4 py-2 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <Download className="w-3.5 h-3.5" />
            ייצא דוח
          </button>
        </div>
      </header>

      {/* Workspace Context Bar (below top header) */}
      <div className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800 no-print">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-xs">
            <h1 className="font-semibold text-slate-900 dark:text-white truncate">
              {activeDoc.title}
            </h1>
            <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">·</span>
            <span className="font-mono text-slate-600 dark:text-slate-300" dir="ltr">
              {activeDoc.partNumber}
            </span>
            <span className="text-slate-300 dark:text-slate-700 hidden sm:inline" aria-hidden="true">·</span>
            <span className="font-mono text-slate-500 dark:text-slate-400 hidden sm:inline" dir="ltr">
              PCB {activeDoc.pcbCode}
            </span>
            <span className="text-slate-300 dark:text-slate-700 hidden md:inline" aria-hidden="true">·</span>
            <span className="text-slate-500 dark:text-slate-400 hidden md:inline tabular-nums">
              רציפות: {checkedCount}/{totalChecks}
            </span>
            {hasActiveOverride && (
              <>
                <span className="text-slate-300 dark:text-slate-700 hidden lg:inline" aria-hidden="true">·</span>
                <span className="text-amber-700 dark:text-amber-400 hidden lg:inline font-medium">
                  שינויים נשמרו מקומית
                </span>
              </>
            )}
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            className="px-2.5 py-1 text-xs font-medium rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-1.5 whitespace-nowrap shrink-0"
            aria-label={isDark ? 'עבור למצב בהיר' : 'עבור למצב כהה'}
          >
            {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            {isDark ? 'מצב שרטוט בהיר' : 'מצב מעבדה כהה'}
          </button>
        </div>
      </div>

      {/* Main Content Area */}
      <main className="flex-1 max-w-[1600px] w-full mx-auto px-4 sm:px-6 py-4 sm:py-5">
        <motion.div
          key={`${activeDoc.id}-${view}`}
          initial={{ opacity: 0, y: 4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.16, ease: [0.16, 1, 0.3, 1] }}
        >
          {view === 'schematics' && (
            <SchematicViewer
              doc={activeDoc}
              activeSheetId={activeSheetId}
              selectedNet={selectedNet}
              selectedComponent={selectedComponent}
              checkedCount={checkedCount}
              totalChecks={totalChecks}
              onSelectSheet={setActiveSheetId}
              onSelectNet={setSelectedNet}
              onSelectComponent={setSelectedComponent}
              onOpenDiagnosticsForFlag={handleOpenDiagnosticsForFlag}
              onUpdateDoc={handleUpdateActiveDoc}
            />
          )}

          {view === 'pcb3d' && (
            <Pcb3dViewer
              doc={activeDoc}
              isDark={isDark}
              onJumpToSheet={handleJumpToSheet}
              onInspectComponentInSchematic={handleInspectComponentInSchematic}
            />
          )}

          {view === 'diagnostics' && (
            <DiagnosticsView
              doc={activeDoc}
              techState={activeTechState}
              focusedFlagId={focusedFlagId}
              onUpdateTechState={handleUpdateTechState}
              onUpdateDoc={handleUpdateActiveDoc}
              onJumpToSheet={handleJumpToSheet}
            />
          )}

          {view === 'specs' && (
            <SpecsBomView
              doc={activeDoc}
              onJumpToSheet={handleJumpToSheet}
              onUpdateDoc={handleUpdateActiveDoc}
            />
          )}

          {view === 'documents' && (
            <DocumentsView
              documents={documents}
              activeDocId={activeDoc.id}
              overriddenDocIds={overriddenDocIds}
              onSelectDoc={handleSelectDoc}
              onAddDocument={handleAddDocument}
              onDeleteDocument={handleDeleteDocument}
              onUpdateDoc={handleUpdateDocById}
              onResetBuiltInDoc={handleResetBuiltInDoc}
            />
          )}
        </motion.div>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900/50 no-print">
        <div className="max-w-[1600px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <span>
            שרטוט ואבחון לכרטיסי מנוע · מסמך ראשון: {activeDoc.manufacturer} {activeDoc.partNumber}
          </span>
          <span className="font-mono" dir="ltr">
            GitHub Pages Ready · Local Storage Persistence
          </span>
        </div>
      </footer>
    </div>
  );
}
