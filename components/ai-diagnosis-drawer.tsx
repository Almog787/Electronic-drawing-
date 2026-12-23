'use client';

import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { AnimatePresence, motion } from 'motion/react';
import { ExternalLink, Globe, Loader2, Send, Sparkles, X } from 'lucide-react';
import type { BoardDocument } from '@/lib/types';

interface AiSource {
  url: string;
  title?: string;
}

interface AiDiagnosisDrawerProps {
  open: boolean;
  doc: BoardDocument;
  prompt: string;
  onPromptChange: (value: string) => void;
  onClose: () => void;
}

export default function AiDiagnosisDrawer({
  open,
  doc,
  prompt,
  onPromptChange,
  onClose,
}: AiDiagnosisDrawerProps) {
  const [deepMode, setDeepMode] = useState(true);
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const [sources, setSources] = useState<AiSource[]>([]);
  const [error, setError] = useState<string | null>(null);

  const buildBoardContext = () => {
    return [
      `מוצר: ${doc.title} (${doc.partNumber})`,
      `PCB: ${doc.pcbCode} | בקר: ${doc.controllerLabel}`,
      `דגלי תקלה: ${doc.faultFlags.map((f) => `${f.code}: ${f.title}`).join(' | ')}`,
      `קודי חירום: ${doc.emergencyCodes.map((e) => `${e.code} (${e.title})`).join(', ')}`,
    ].join('\n');
  };

  const runDiagnosis = async (queryText: string) => {
    const q = queryText.trim();
    if (!q || loading) return;
    setLoading(true);
    setError(null);
    setAnswer(null);
    setSources([]);

    try {
      const res = await fetch('/api/diagnose', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: q,
          boardContext: buildBoardContext(),
          deepMode,
        }),
      });

      if (res.status === 404) {
        setError(
          'ניתוח AI חי וחיפוש Google Search זמינים רק כשמערכת השרת פעילה (לא במצב אתר סטטי ב-GitHub Pages). כל כלי השרטוט, מפענח הקודים ובדיקות הרציפות פועלים באופן מלא ללא שרת.'
        );
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || `שגיאת שרת (${res.status})`);
        return;
      }

      setAnswer(data.text || '');
      setSources(Array.isArray(data.sources) ? data.sources : []);
    } catch {
      setError(
        'לא ניתן היה להתחבר לשירות האבחון המקוון. במצב GitHub Pages סטטי ניתן להמשיך להשתמש במפענח קודי השגיאה ובשרטוטים המקומיים.'
      );
    } finally {
      setLoading(false);
    }
  };

  const quickPrompts = [
    'נתח את כשל FAULT-FLAG-01: גשר 0 Ω על Ballast + כבל לא מקורי ונזק ל-TVS/Enable',
    'קבע סדר מדידות רציפות ומצב דיודה לפדי הקצה 2, 3, 4 ולפד מימין ל-N מול J1',
    'אמת את ההבדל בין LM5101 ל-LM5101B ואת משמעות הסימון L5101 AM',
    'הסבר כיצד לאבחן קוד שגיאה 0x22A0–0x22A3 ו-FAULT-FLAG-02 מתחת ל-R_SH3',
  ];

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.16 }}
            onClick={onClose}
            className="fixed inset-0 bg-slate-950/35 backdrop-blur-[1px] z-40 no-print"
          />
          <motion.aside
            initial={{ x: '-100%' }}
            animate={{ x: 0 }}
            exit={{ x: '-100%' }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-y-0 left-0 w-full max-w-xl bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 shadow-2xl z-50 flex flex-col no-print"
            aria-label="ניתוח AI ואחזור מפרטים"
          >
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-blue-700 dark:text-blue-400" />
                  <h2 className="text-sm font-semibold text-slate-900 dark:text-white">
                    אבחון תקלות מבוסס AI וחיפוש מפרטים
                  </h2>
                </div>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  מחובר ל-Google Search לאימות Datasheets עדכניים · כרטיס: {doc.partNumber}
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-md text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="סגור חלון AI"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4">
              {/* Quick Prompts */}
              <div className="space-y-2">
                <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  שאלות מהירות לכרטיס {doc.partNumber}:
                </div>
                <div className="grid grid-cols-1 gap-1.5">
                  {quickPrompts.map((qp) => (
                    <button
                      key={qp}
                      type="button"
                      onClick={() => {
                        onPromptChange(qp);
                        runDiagnosis(qp);
                      }}
                      className="text-right px-3 py-2 text-xs rounded-md border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-700 dark:text-slate-200 hover:border-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors"
                    >
                      {qp}
                    </button>
                  ))}
                </div>
              </div>

              {/* Error State */}
              {error && (
                <div className="p-3.5 rounded-md bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-800 dark:text-red-300 leading-relaxed">
                  {error}
                </div>
              )}

              {/* Loading State */}
              {loading && (
                <div className="py-10 flex flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400">
                  <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
                  <span className="text-xs">
                    {deepMode
                      ? 'מבצע ניתוח עומק וחיפוש בתיעוד רשמי...'
                      : 'מחפש ומנתח תשובה...'}
                  </span>
                </div>
              )}

              {/* Answer */}
              {answer && !loading && (
                <div className="space-y-4">
                  <div className="prose prose-sm dark:prose-invert max-w-none text-xs leading-relaxed bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700 rounded-lg p-4">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{answer}</ReactMarkdown>
                  </div>

                  {sources.length > 0 && (
                    <div className="space-y-2">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-600 dark:text-slate-300">
                        <Globe className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                        מקורות מאומתים מ-Google Search ({sources.length})
                      </div>
                      <div className="space-y-1.5">
                        {sources.map((src) => (
                          <a
                            key={src.url}
                            href={src.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center justify-between gap-2 px-3 py-2 rounded-md border border-slate-200 dark:border-slate-700 hover:border-blue-400 text-xs text-slate-700 dark:text-slate-200"
                          >
                            <span className="truncate">{src.title || src.url}</span>
                            <ExternalLink className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                          </a>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Composer */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                runDiagnosis(prompt);
              }}
              className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-2.5 bg-slate-50/70 dark:bg-slate-900"
            >
              <div className="flex items-center justify-between gap-2 text-xs">
                <label className="flex items-center gap-2 cursor-pointer text-slate-700 dark:text-slate-300">
                  <input
                    type="checkbox"
                    checked={deepMode}
                    onChange={(e) => setDeepMode(e.target.checked)}
                    className="rounded border-slate-300 text-blue-600 focus:ring-blue-500"
                  />
                  <span>מצב חשיבה מעמיק (Deep Reasoning)</span>
                </label>
                <span className="text-[11px] font-mono text-slate-400" dir="ltr">
                  Google Search ON
                </span>
              </div>

              <div className="flex gap-2">
                <textarea
                  value={prompt}
                  onChange={(e) => onPromptChange(e.target.value)}
                  rows={2}
                  placeholder="תאר תסמין, קוד שגיאה, או שאלה על רכיב..."
                  className="flex-1 px-3 py-2 text-xs bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-md text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/40 resize-none"
                />
                <button
                  type="submit"
                  disabled={loading || !prompt.trim()}
                  className="px-4 py-2 rounded-md bg-blue-700 hover:bg-blue-800 disabled:opacity-50 text-white text-xs font-medium flex items-center gap-1.5 self-end whitespace-nowrap"
                >
                  <Send className="w-3.5 h-3.5" />
                  שלח
                </button>
              </div>
            </form>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
