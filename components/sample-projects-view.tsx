'use client';

import React, { useMemo, useState } from 'react';
import {
  Download,
  FolderOpen,
  Layers,
  Play,
  Search,
  Waves,
} from 'lucide-react';
import {
  SAMPLE_PROJECTS,
  type SampleProject,
  type SampleProjectCategory,
} from '@/lib/sample-projects';
import { downloadTextFile } from '@/lib/cad-exporters';

interface SampleProjectsViewProps {
  onLoadFullProject: (project: SampleProject) => void;
  onOpenProjectGerber: (project: SampleProject) => void;
  onOpenProjectSpice: (project: SampleProject) => void;
  onLoadProjectDocOnly: (project: SampleProject) => void;
}

const CATEGORIES: Array<{ id: 'all' | SampleProjectCategory; labelHe: string }> = [
  { id: 'all', labelHe: 'הכל' },
  { id: 'motor', labelHe: 'בקרת מנוע' },
  { id: 'power', labelHe: 'ספקי כוח' },
  { id: 'comms', labelHe: 'תקשורת מבודדת' },
  { id: 'safety', labelHe: 'בטיחות ו-I/O' },
];

export default function SampleProjectsView({
  onLoadFullProject,
  onOpenProjectGerber,
  onOpenProjectSpice,
  onLoadProjectDocOnly,
}: SampleProjectsViewProps) {
  const [category, setCategory] = useState<'all' | SampleProjectCategory>('all');
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return SAMPLE_PROJECTS.filter((p) => {
      if (category !== 'all' && p.category !== category) return false;
      if (!q) return true;
      return (
        p.titleHe.toLowerCase().includes(q) ||
        p.subtitleHe.toLowerCase().includes(q) ||
        p.categoryLabelHe.toLowerCase().includes(q) ||
        p.voltageSpec.toLowerCase().includes(q)
      );
    });
  }, [category, query]);

  return (
    <div className="space-y-4">
      {/* Filter & Search Bar */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-sm sm:text-base font-semibold text-slate-950 dark:text-white">
            ספריית פרויקטים לדוגמא ({SAMPLE_PROJECTS.length} כרטיסים מלאים)
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            כל פרויקט כולל שכבות Gerber / Excellon אמיתיות, Netlist של SPICE, מיפוי רציפות ומפרט כרטיס — טעינה מיידית בלחיצה אחת או הורדה לבדיקה בניתוח הקבצים.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full lg:w-auto">
          <div className="flex flex-wrap items-center p-0.5 bg-slate-100 dark:bg-slate-800 rounded-md border border-slate-200 dark:border-slate-700">
            {CATEGORIES.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategory(c.id)}
                className={`px-2.5 py-1 text-[11px] font-medium rounded transition-colors whitespace-nowrap ${
                  category === c.id
                    ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {c.labelHe}
              </button>
            ))}
          </div>

          <div className="relative flex-1 sm:flex-initial">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="חפש פרויקט..."
              className="w-full sm:w-44 pr-8 pl-3 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500/30"
            />
          </div>
        </div>
      </section>

      {/* Projects Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {filtered.map((proj) => (
          <article
            key={proj.id}
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-5 flex flex-col gap-4"
          >
            <div>
              <div className="flex items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-blue-700 dark:text-blue-400">
                  {proj.categoryLabelHe}
                </span>
                <span className="font-mono tabular-nums" dir="ltr">
                  {proj.boardSizeMm} · {proj.layerCount} layers · {proj.voltageSpec}
                </span>
              </div>
              <h4 className="text-base font-semibold text-slate-950 dark:text-white mt-1">
                {proj.titleHe}
              </h4>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5 leading-relaxed">
                {proj.subtitleHe}
              </p>
            </div>

            <ul className="space-y-1 text-xs text-slate-700 dark:text-slate-300 border-y border-slate-100 dark:border-slate-800 py-3">
              {proj.highlightsHe.map((h, i) => (
                <li key={i} className="leading-snug">
                  • {h}
                </li>
              ))}
            </ul>

            {/* Downloadable Sample Files */}
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              <span className="text-slate-500 dark:text-slate-400 ml-1">קבצים להורדה / בדיקה:</span>
              {proj.downloadAssets.map((asset) => (
                <button
                  key={asset.fileName}
                  type="button"
                  onClick={() => downloadTextFile(asset.fileName, asset.content)}
                  className="px-2 py-1 rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:border-blue-400 font-mono text-[10px] text-slate-700 dark:text-slate-200 flex items-center gap-1"
                  dir="ltr"
                >
                  <Download className="w-3 h-3" />
                  {asset.label}
                </button>
              ))}
            </div>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-2 mt-auto pt-1">
              <button
                type="button"
                onClick={() => onLoadFullProject(proj)}
                className="px-3.5 py-2 rounded-md bg-blue-700 hover:bg-blue-800 text-white text-xs font-semibold flex items-center gap-1.5 whitespace-nowrap"
              >
                <Play className="w-3.5 h-3.5" />
                טען פרויקט מלא
              </button>
              <button
                type="button"
                onClick={() => onOpenProjectGerber(proj)}
                className="px-2.5 py-2 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1 whitespace-nowrap"
              >
                <Layers className="w-3.5 h-3.5" />
                Gerber
              </button>
              <button
                type="button"
                onClick={() => onOpenProjectSpice(proj)}
                className="px-2.5 py-2 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1 whitespace-nowrap"
              >
                <Waves className="w-3.5 h-3.5" />
                SPICE
              </button>
              <button
                type="button"
                onClick={() => onLoadProjectDocOnly(proj)}
                className="px-2.5 py-2 rounded-md border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-1 whitespace-nowrap"
              >
                <FolderOpen className="w-3.5 h-3.5" />
                פתח מסמך
              </button>
            </div>
          </article>
        ))}

        {filtered.length === 0 && (
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-10 text-center text-xs text-slate-500">
            לא נמצאו פרויקטים התואמים לסינון.
          </div>
        )}
      </div>
    </div>
  );
}
