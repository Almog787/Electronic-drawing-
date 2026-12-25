'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { Download, Moon, Sun } from 'lucide-react';
import type { AppView, BoardDocument, ReContinuityLink, TechnicianState } from '@/lib/types';
import { INITIAL_DOCUMENTS } from '@/lib/crouzet-80350001';
import SchematicViewer from './schematic-viewer';
import Pcb3dViewer from './pcb-3d-viewer';
import DiagnosticsView from './diagnostics-view';
import SpecsBomView from './specs-bom-view';
import DocumentsView from './documents-view';
import BoardSimulationView, { type SimChangeLogItem } from './board-simulation-view';
import PcbLabView, { type PcbLabTab } from './pcb-lab-view';
import type { ParsedCadLayer } from '@/lib/gerber-parser';
import type { AnalyzedFileResult } from '@/lib/file-analyzer';
import type { SampleProject } from '@/lib/sample-projects';
import {
  DEFAULT_SIM_ADDED,
  DEFAULT_SIM_INPUTS,
  DEFAULT_SIM_PARTS,
  EMPTY_SIM_LATCHES,
  SIM_ADD_CATALOG,
  SIM_PART_CATALOG,
  evaluateBoardSimulation,
  type SimAddId,
  type SimAddedMap,
  type SimInputs,
  type SimPartId,
  type SimPartState,
  type SimPartsMap,
  type SimPreset,
  type SimRuntimeLatches,
} from '@/lib/board-simulation';

const STORAGE_DOCS_KEY = 'schematic-workbench-custom-docs-v1';
const STORAGE_OVERRIDES_KEY = 'schematic-workbench-doc-overrides-v5';
const STORAGE_TECH_PREFIX = 'schematic-workbench-tech-v1-';
const STORAGE_THEME_KEY = 'schematic-workbench-theme-v1';
const STORAGE_SIM_KEY = 'schematic-workbench-sim-v1';
const STORAGE_RE_LINKS_KEY = 'schematic-workbench-re-links-v1';

const DEFAULT_RE_LINKS: ReContinuityLink[] = [
  {
    id: 're-seed-1',
    fromRef: 'PAD3',
    toRef: 'PAD1',
    netName: 'SHUNT+/0V',
    measuredOhm: '0.1',
    verified: false,
    layerHint: 'Bottom',
    notes: 'גשר מקצר חשוד (FAULT-FLAG-01) — חובה להסיר לפני חיבור מתח!',
  },
  {
    id: 're-seed-2',
    fromRef: 'PAD2',
    toRef: 'D_IN1:A',
    netName: 'POWER_IN',
    measuredOhm: '0.2',
    verified: true,
    layerHint: 'Bottom',
    notes: 'כניסת כוח ראשית מפד 2 לכיוון הגנת קוטביות.',
  },
];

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

  // Interactive Board Power-On & Circuit Modification Simulation State
  const [simInputs, setSimInputs] = useState<SimInputs>(DEFAULT_SIM_INPUTS);
  const [simParts, setSimParts] = useState<SimPartsMap>(DEFAULT_SIM_PARTS);
  const [simAdded, setSimAdded] = useState<SimAddedMap>(DEFAULT_SIM_ADDED);
  const [simLatches, setSimLatches] = useState<SimRuntimeLatches>(EMPTY_SIM_LATCHES);
  const [simOverlayIn3d, setSimOverlayIn3d] = useState<boolean>(false);
  const [simChangeLog, setSimChangeLog] = useState<SimChangeLogItem[]>([]);

  // Client-side PCB Lab (Gerber/KiCad, SPICE, Reverse-Engineering Continuity Mapper, File Analyzer & Samples)
  const [reLinks, setReLinks] = useState<ReContinuityLink[]>(DEFAULT_RE_LINKS);
  const [pcbLabTab, setPcbLabTab] = useState<PcbLabTab>('analyzer');
  const [spicePresetId, setSpicePresetId] = useState<string>('sto_input');
  const [customSpice, setCustomSpice] = useState<{ key: number; netlist: string; title: string } | null>(null);
  const [cadViewerPayload, setCadViewerPayload] = useState<{
    key: number;
    layers: ParsedCadLayer[];
    notice: string;
  } | null>(null);
  const [analyzedFiles, setAnalyzedFiles] = useState<AnalyzedFileResult[]>([]);
  const payloadSeqRef = useRef(0);
  const nextPayloadKey = () => {
    payloadSeqRef.current += 1;
    return payloadSeqRef.current;
  };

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

        const savedSimRaw = localStorage.getItem(STORAGE_SIM_KEY);
        if (savedSimRaw) {
          const parsedSim = JSON.parse(savedSimRaw) as {
            inputs?: Partial<SimInputs>;
            parts?: Partial<SimPartsMap>;
            added?: Partial<SimAddedMap>;
            latches?: Partial<SimRuntimeLatches>;
          };
          if (parsedSim.inputs) setSimInputs((prev) => ({ ...DEFAULT_SIM_INPUTS, ...prev, ...parsedSim.inputs }));
          if (parsedSim.parts) setSimParts((prev) => ({ ...DEFAULT_SIM_PARTS, ...prev, ...parsedSim.parts }));
          if (parsedSim.added) setSimAdded((prev) => ({ ...DEFAULT_SIM_ADDED, ...prev, ...parsedSim.added }));
          if (parsedSim.latches) setSimLatches({ ...EMPTY_SIM_LATCHES, ...parsedSim.latches });
        }

        const savedReLinksRaw = localStorage.getItem(STORAGE_RE_LINKS_KEY);
        if (savedReLinksRaw) {
          const parsedLinks = JSON.parse(savedReLinksRaw) as ReContinuityLink[];
          if (Array.isArray(parsedLinks)) setReLinks(parsedLinks);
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

  const simResult = useMemo(
    () => evaluateBoardSimulation(simInputs, simParts, simAdded, simLatches),
    [simInputs, simParts, simAdded, simLatches]
  );

  const persistSim = (
    nextInputs: SimInputs,
    nextParts: SimPartsMap,
    nextAdded: SimAddedMap,
    nextLatches: SimRuntimeLatches
  ) => {
    try {
      localStorage.setItem(
        STORAGE_SIM_KEY,
        JSON.stringify({ inputs: nextInputs, parts: nextParts, added: nextAdded, latches: nextLatches })
      );
    } catch {
      // ignore quota errors
    }
  };

  const pushSimLog = (kind: SimChangeLogItem['kind'], title: string, impact: string) => {
    const time = new Date().toLocaleTimeString('he-IL', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
    setSimChangeLog((prev) => [{ id: `${Date.now()}-${Math.random()}`, time, kind, title, impact }, ...prev].slice(0, 18));
  };

  const applySimTransition = (
    nextInputs: SimInputs,
    nextParts: SimPartsMap,
    nextAdded: SimAddedMap,
    baseLatches: SimRuntimeLatches
  ) => {
    // Track DISABLE transition so hysteresis latch can reset upon next ENABLE (Manual p. 22)
    let workingLatches: SimRuntimeLatches = {
      ...baseLatches,
      cascadeBurned: { ...baseLatches.cascadeBurned },
      cascadeHistory: [...baseLatches.cascadeHistory],
    };

    if (workingLatches.latchedFaultCode && !nextInputs.enableSwitch) {
      workingLatches.sawDisableSinceFault = true;
    }

    const evalRes = evaluateBoardSimulation(nextInputs, nextParts, nextAdded, workingLatches);

    // Clear latch if hysteresis cleared + saw DISABLE + ENABLE is back ON
    if (
      workingLatches.latchedFaultCode &&
      evalRes.hysteresisCleared &&
      workingLatches.sawDisableSinceFault &&
      nextInputs.enableSwitch
    ) {
      const clearedCode = workingLatches.latchedFaultCode;
      workingLatches.latchedFaultCode = null;
      workingLatches.sawDisableSinceFault = false;
      pushSimLog('restore', `אופסה תקלה נעולה (${clearedCode}):`, 'בוצע DISABLE → ENABLE לאחר התייצבות הפרמטרים.');
    }

    const trip = evalRes.triggeredTrip;
    if (trip.blowF1 && !workingLatches.blownF1) {
      workingLatches.blownF1 = true;
      pushSimLog('short', 'נתיך F1 (630mA) נשרף!', 'זרם מעל 0.63A בצד הבקר פתח את הנתיך הזהוב.');
    }
    if (trip.blowExtFuse && !workingLatches.blownExtFuse) {
      workingLatches.blownExtFuse = true;
      pushSimLog('short', 'נתיך חיצוני 15A קפץ!', 'זרם קצר/קוטביות מעל 15A ניתק את ההזנה.');
    }
    if (trip.latchCode && workingLatches.latchedFaultCode !== trip.latchCode) {
      workingLatches.latchedFaultCode = trip.latchCode;
      workingLatches.sawDisableSinceFault = !nextInputs.enableSwitch;
      pushSimLog('short', `ננעלה תקלה ${trip.latchCode}:`, 'יידרש חזרה לתחום המותר + מחזור DISABLE → ENABLE.');
    }
    if (trip.burnParts) {
      let addedNewBurn = false;
      for (const [pid, st] of Object.entries(trip.burnParts) as Array<[SimPartId, 'removed' | 'shorted']>) {
        if (workingLatches.cascadeBurned[pid] !== st) {
          workingLatches.cascadeBurned[pid] = st;
          addedNewBurn = true;
        }
      }
      if (addedNewBurn) {
        pushSimLog(
          'short',
          'קסקדת כשל פיזית!',
          `נפגעו: ${Object.keys(trip.burnParts).join(', ')}`
        );
      }
    }
    if (trip.cascadeSteps && trip.cascadeSteps.length > 0) {
      workingLatches.cascadeHistory = trip.cascadeSteps;
    }

    setSimInputs(nextInputs);
    setSimParts(nextParts);
    setSimAdded(nextAdded);
    setSimLatches(workingLatches);
    persistSim(nextInputs, nextParts, nextAdded, workingLatches);
  };

  const handleSimChangeInputs = (patch: Partial<SimInputs>) => {
    const next = { ...simInputs, ...patch };
    if (typeof patch.powered === 'boolean') {
      pushSimLog(
        'power',
        patch.powered ? 'הדלקת ספק כוח' : 'כיבוי ספק כוח',
        patch.powered ? `מתח הזנה ${next.vin}V (הגבלת ${next.currentLimit.toFixed(1)}A)` : 'הלוח כבוי ובטוח למדידת Ω.'
      );
    } else if (typeof patch.reversePolarity === 'boolean') {
      pushSimLog(
        patch.reversePolarity ? 'short' : 'restore',
        patch.reversePolarity ? 'היפוך קוטביות' : 'תיקון קוטביות',
        patch.reversePolarity ? 'בדיקת הגנת B127 מפני קוטביות הפוכה.' : 'קוטביות כניסה חזרה לתקין.'
      );
    }
    applySimTransition(next, simParts, simAdded, simLatches);
  };

  const handleSimSetPartState = (partId: SimPartId, state: SimPartState) => {
    const meta = SIM_PART_CATALOG.find((p) => p.id === partId);
    const nextParts = { ...simParts, [partId]: state };
    const nextLatches: SimRuntimeLatches = {
      ...simLatches,
      cascadeBurned: { ...simLatches.cascadeBurned },
      cascadeHistory: [...simLatches.cascadeHistory],
    };
    if (state === 'normal') {
      if (partId === 'f1_630ma') nextLatches.blownF1 = false;
      if (nextLatches.cascadeBurned[partId]) {
        delete nextLatches.cascadeBurned[partId];
      }
      if (Object.keys(nextLatches.cascadeBurned).length === 0 && !nextLatches.blownF1 && !nextLatches.blownExtFuse) {
        nextLatches.cascadeHistory = [];
      }
    }

    if (meta) {
      if (state === 'removed') {
        pushSimLog('remove', `הוסר ${meta.designator}:`, meta.onRemoveHe);
      } else if (state === 'shorted') {
        pushSimLog('short', `קצר ב-${meta.designator}:`, meta.onShortHe || 'נוצר קצר ברכיב.');
      } else {
        pushSimLog(
          partId === 'bridge_3_1' ? 'short' : 'restore',
          partId === 'bridge_3_1' ? 'הותקן גשר 0 Ω:' : `הוחזר ${meta.designator}:`,
          partId === 'bridge_3_1'
            ? meta.onShortHe || 'גשר קצר מותקן בין פד 3 ל-1!'
            : `${meta.labelHe} חזר למצב תקין במעגל.`
        );
      }
    }
    applySimTransition(simInputs, nextParts, simAdded, nextLatches);
  };

  const handleSimToggleAdded = (addId: SimAddId) => {
    const meta = SIM_ADD_CATALOG.find((a) => a.id === addId);
    const nextLatches: SimRuntimeLatches = { ...simLatches };
    let nextAdded = { ...simAdded };
    if (addId === 'ext_fuse_15a' && nextLatches.blownExtFuse) {
      nextLatches.blownExtFuse = false;
      nextAdded.ext_fuse_15a = true;
      pushSimLog('restore', 'הוחלף נתיך F_EXT 15A:', 'נתיך ההגנה החיצוני חובר מחדש במצב תקין.');
    } else {
      const nextVal = !simAdded[addId];
      nextAdded = { ...simAdded, [addId]: nextVal };
      if (addId === 'ext_fuse_15a' && !nextVal) {
        nextLatches.blownExtFuse = false;
      }
      if (meta) {
        pushSimLog(
          nextVal ? (meta.isRisk ? 'short' : 'add') : 'restore',
          nextVal ? `נוסף ${meta.designator}:` : `הוסר ${meta.designator}:`,
          nextVal ? meta.onAddHe : meta.onRemoveHe
        );
      }
    }
    applySimTransition(simInputs, simParts, nextAdded, nextLatches);
  };

  const handleSimApplyPreset = (preset: SimPreset) => {
    const nextInputs = { ...DEFAULT_SIM_INPUTS, ...preset.inputs };
    const nextParts = { ...DEFAULT_SIM_PARTS, ...preset.parts };
    const nextAdded = { ...DEFAULT_SIM_ADDED, ...preset.added };
    pushSimLog('preset', `תרחיש: ${preset.labelHe}`, preset.descriptionHe);
    applySimTransition(nextInputs, nextParts, nextAdded, EMPTY_SIM_LATCHES);
  };

  const handleSimDisableEnableReset = () => {
    const clearedCode = simLatches.latchedFaultCode;
    const nextInputs = { ...simInputs, enableSwitch: true };
    const nextLatches: SimRuntimeLatches = {
      ...simLatches,
      latchedFaultCode: null,
      sawDisableSinceFault: false,
    };
    pushSimLog('restore', `איפוס DISABLE → ENABLE:`, `תקלה ${clearedCode || ''} אופסה לפי מדריך Crouzet עמ׳ 22.`);
    applySimTransition(nextInputs, simParts, simAdded, nextLatches);
  };

  const handleSimRepairBurned = () => {
    pushSimLog('restore', 'תיקון לוח והחלפת נתיכים:', 'הוחלפו נתיכי F1 / 15A והרכיבים שנפגעו בקסקדה.');
    applySimTransition(simInputs, simParts, simAdded, EMPTY_SIM_LATCHES);
  };

  const handleSimResetAll = () => {
    setSimInputs(DEFAULT_SIM_INPUTS);
    setSimParts(DEFAULT_SIM_PARTS);
    setSimAdded(DEFAULT_SIM_ADDED);
    setSimLatches(EMPTY_SIM_LATCHES);
    persistSim(DEFAULT_SIM_INPUTS, DEFAULT_SIM_PARTS, DEFAULT_SIM_ADDED, EMPTY_SIM_LATCHES);
    pushSimLog('preset', 'איפוס מעבדה:', 'הלוח הוחזר למצב תקין (24V / 0.5A) ללא גשר מקצר וללא נזקים.');
  };

  const handleOpenSimIn3d = () => {
    setSimOverlayIn3d(true);
    setView('pcb3d');
  };

  const persistReLinks = (next: ReContinuityLink[]) => {
    try {
      localStorage.setItem(STORAGE_RE_LINKS_KEY, JSON.stringify(next));
    } catch {
      // Ignore quota errors
    }
  };

  const handleAddReLink = (link: ReContinuityLink) => {
    const next = [link, ...reLinks];
    setReLinks(next);
    persistReLinks(next);
  };

  const handleToggleReLinkVerified = (id: string) => {
    const next = reLinks.map((lk) => (lk.id === id ? { ...lk, verified: !lk.verified } : lk));
    setReLinks(next);
    persistReLinks(next);
  };

  const handleDeleteReLink = (id: string) => {
    const next = reLinks.filter((lk) => lk.id !== id);
    setReLinks(next);
    persistReLinks(next);
  };

  const handleOpenSpicePreset = (presetId: string) => {
    setCustomSpice(null);
    setSpicePresetId(presetId);
    setPcbLabTab('spice');
    setView('cadlab');
  };

  const handleOpenPcbLab = (tab: PcbLabTab) => {
    setPcbLabTab(tab);
    setView('cadlab');
  };

  const handleOpenCadLayers = (layers: ParsedCadLayer[], notice: string) => {
    setCadViewerPayload({ key: nextPayloadKey(), layers, notice });
    setPcbLabTab('gerber');
    setView('cadlab');
  };

  const handleOpenSpiceNetlist = (netlist: string, title: string) => {
    setCustomSpice({ key: nextPayloadKey(), netlist, title });
    setPcbLabTab('spice');
    setView('cadlab');
  };

  const handleEnsureAndSelectDoc = (doc: BoardDocument, stayInCadLab = false) => {
    const isBuiltIn = INITIAL_DOCUMENTS.some((d) => d.id === doc.id);
    if (!isBuiltIn) {
      const exists = customDocs.some((d) => d.id === doc.id);
      if (!exists) {
        handleAddDocument(doc);
      }
    }
    setActiveDocId(doc.id);
    setActiveSheetId(1);
    setSelectedNet(null);
    setSelectedComponent(null);
    if (!stayInCadLab) {
      setView('schematics');
    }
  };

  const handleImportContinuityLinks = (incoming: ReContinuityLink[]) => {
    setReLinks(incoming);
    persistReLinks(incoming);
    setPcbLabTab('re_drc');
    setView('cadlab');
  };

  const handleLoadFullSampleProject = (project: SampleProject) => {
    const doc = project.buildDoc();
    handleEnsureAndSelectDoc(doc, true);
    setReLinks(project.continuityLinks);
    persistReLinks(project.continuityLinks);
    setCustomSpice({ key: nextPayloadKey(), netlist: project.spiceNetlist, title: project.spiceTitle });
    setCadViewerPayload({
      key: nextPayloadKey(),
      layers: project.buildLayers(),
      notice: `נטען פרויקט הדוגמא המלא: ${project.titleHe}`,
    });
    setPcbLabTab('gerber');
    setView('cadlab');
  };

  const handleAddAnalyzedFiles = (results: AnalyzedFileResult[]) => {
    setAnalyzedFiles((prev) => [...results, ...prev]);
  };

  const handleRemoveAnalyzedFile = (id: string) => {
    setAnalyzedFiles((prev) => prev.filter((it) => it.id !== id));
  };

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
    { id: 'simulation', label: 'סימולציה' },
    { id: 'cadlab', label: 'מעבדת PCB' },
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
              simState={simOverlayIn3d ? simResult.visual : null}
              onOpenSimulation={() => setView('simulation')}
              onToggleSimOverlay={setSimOverlayIn3d}
            />
          )}

          {view === 'simulation' && (
            <BoardSimulationView
              inputs={simInputs}
              parts={simParts}
              added={simAdded}
              latches={simLatches}
              result={simResult}
              onChangeInputs={handleSimChangeInputs}
              onSetPartState={handleSimSetPartState}
              onToggleAdded={handleSimToggleAdded}
              onApplyPreset={handleSimApplyPreset}
              onResetAll={handleSimResetAll}
              onRepairBurned={handleSimRepairBurned}
              onDisableEnableReset={handleSimDisableEnableReset}
              onOpenIn3d={handleOpenSimIn3d}
              onOpenSpicePreset={handleOpenSpicePreset}
              changeLog={simChangeLog}
              onClearLog={() => setSimChangeLog([])}
            />
          )}

          {view === 'cadlab' && (
            <PcbLabView
              doc={activeDoc}
              links={reLinks}
              activeTab={pcbLabTab}
              spicePresetId={spicePresetId}
              customSpice={customSpice}
              cadViewerPayload={cadViewerPayload}
              analyzedFiles={analyzedFiles}
              onChangeTab={setPcbLabTab}
              onAddLink={handleAddReLink}
              onToggleLinkVerified={handleToggleReLinkVerified}
              onDeleteLink={handleDeleteReLink}
              onAddAnalyzedFiles={handleAddAnalyzedFiles}
              onRemoveAnalyzedFile={handleRemoveAnalyzedFile}
              onClearAnalyzedFiles={() => setAnalyzedFiles([])}
              onOpenCadLayers={handleOpenCadLayers}
              onOpenSpiceNetlist={handleOpenSpiceNetlist}
              onImportBoardDoc={(doc) => handleEnsureAndSelectDoc(doc, false)}
              onImportContinuityLinks={handleImportContinuityLinks}
              onLoadFullSampleProject={handleLoadFullSampleProject}
              onLoadSampleProjectDoc={(p) => handleEnsureAndSelectDoc(p.buildDoc(), false)}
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
              onOpenPcbLab={handleOpenPcbLab}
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
              onOpenPcbLab={handleOpenPcbLab}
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
