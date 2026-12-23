import type { VerificationStatus, FaultState } from './types';

export const STATUS_META: Record<
  VerificationStatus,
  {
    labelHe: string;
    labelEn: string;
    glyph: string;
    stroke: string;
    strokeDash?: string;
    textClass: string;
    bgClass: string;
    borderClass: string;
    dotColor: string;
  }
> = {
  VERIFIED: {
    labelHe: 'מאומת',
    labelEn: 'VERIFIED',
    glyph: '✓',
    stroke: '#047857',
    textClass: 'text-emerald-800 dark:text-emerald-300',
    bgClass: 'bg-emerald-50 dark:bg-emerald-950/50',
    borderClass: 'border-emerald-300 dark:border-emerald-800',
    dotColor: '#047857',
  },
  'REF-TOPOLOGY': {
    labelHe: 'טופולוגיית ייחוס',
    labelEn: 'REF-TOPOLOGY',
    glyph: '◈',
    stroke: '#0369a1',
    strokeDash: '7 3',
    textClass: 'text-sky-800 dark:text-sky-300',
    bgClass: 'bg-sky-50 dark:bg-sky-950/50',
    borderClass: 'border-sky-300 dark:border-sky-800',
    dotColor: '#0369a1',
  },
  LIKELY: {
    labelHe: 'סביר — לאימות',
    labelEn: 'LIKELY',
    glyph: '?',
    stroke: '#b45309',
    strokeDash: '6 3',
    textClass: 'text-amber-800 dark:text-amber-300',
    bgClass: 'bg-amber-50 dark:bg-amber-950/50',
    borderClass: 'border-amber-300 dark:border-amber-800',
    dotColor: '#b45309',
  },
  TBD: {
    labelHe: 'לא ידוע (TBD)',
    labelEn: 'TBD',
    glyph: '○',
    stroke: '#475569',
    strokeDash: '4 4',
    textClass: 'text-slate-700 dark:text-slate-300',
    bgClass: 'bg-slate-100 dark:bg-slate-800/70',
    borderClass: 'border-slate-300 dark:border-slate-700',
    dotColor: '#64748b',
  },
  FAULT: {
    labelHe: 'חשד לתקלה',
    labelEn: 'FAULT',
    glyph: '!',
    stroke: '#b91c1c',
    strokeDash: '5 2',
    textClass: 'text-red-800 dark:text-red-300',
    bgClass: 'bg-red-50 dark:bg-red-950/50',
    borderClass: 'border-red-300 dark:border-red-800',
    dotColor: '#b91c1c',
  },
};

export const FAULT_STATE_META: Record<
  FaultState,
  {
    label: string;
    className: string;
  }
> = {
  pending: {
    label: 'ממתין לבדיקה',
    className:
      'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  },
  inspecting: {
    label: 'בבדיקה',
    className:
      'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800',
  },
  ok: {
    label: 'תקין',
    className:
      'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800',
  },
  defect: {
    label: 'נמצא פגם',
    className:
      'bg-red-50 text-red-800 border-red-300 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800',
  },
};

export function formatVerificationLabel(status: VerificationStatus): string {
  const m = STATUS_META[status];
  return `${m.glyph} ${m.labelHe} · ${m.labelEn}`;
}
