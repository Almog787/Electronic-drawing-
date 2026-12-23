'use client';

import React from 'react';
import type { BoardDocument, SchematicSheetMeta, VerificationStatus } from '@/lib/types';

export interface SheetRenderProps {
  doc: BoardDocument;
  sheet: SchematicSheetMeta;
  selectedNet: string | null;
  selectedComponent: string | null;
  showStatusOverlays: boolean;
  showFaultFlags: boolean;
  onSelectNet: (netName: string) => void;
  onSelectComponent: (componentId: string) => void;
  onNavigateSheet: (sheetId: number) => void;
  checkedCount: number;
  totalChecks: number;
}

export function statusColor(status: VerificationStatus, isDark?: boolean) {
  switch (status) {
    case 'VERIFIED':
      return isDark ? '#34d399' : '#047857';
    case 'REF-TOPOLOGY':
      return isDark ? '#38bdf8' : '#0369a1';
    case 'LIKELY':
      return isDark ? '#fbbf24' : '#b45309';
    case 'FAULT':
      return isDark ? '#f87171' : '#b91c1c';
    default:
      return isDark ? '#94a3b8' : '#475569';
  }
}

export function SchematicFrame({
  doc,
  sheet,
  children,
}: {
  doc: BoardDocument;
  sheet: SchematicSheetMeta;
  children: React.ReactNode;
}) {
  return (
    <g>
      {/* Outer CAD drawing border */}
      <rect
        x={16}
        y={16}
        width={1168}
        height={688}
        fill="none"
        className="stroke-slate-400 dark:stroke-slate-600"
        strokeWidth={1.5}
      />
      <rect
        x={22}
        y={22}
        width={1156}
        height={676}
        fill="none"
        className="stroke-slate-300 dark:stroke-slate-700"
        strokeWidth={0.75}
      />

      {/* Coordinate zone ticks (A–D, 1–6) */}
      {['1', '2', '3', '4', '5', '6'].map((label, idx) => {
        const x = 115 + idx * 192;
        return (
          <g key={label} className="fill-slate-400 dark:fill-slate-500">
            <text x={x} y={13} textAnchor="middle" fontSize={9} fontFamily="var(--font-mono)">
              {label}
            </text>
            <line
              x1={x + 96}
              y1={16}
              x2={x + 96}
              y2={22}
              className="stroke-slate-300 dark:stroke-slate-700"
              strokeWidth={0.75}
            />
          </g>
        );
      })}
      {['A', 'B', 'C', 'D'].map((label, idx) => {
        const y = 105 + idx * 168;
        return (
          <text
            key={label}
            x={9}
            y={y}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize={9}
            fontFamily="var(--font-mono)"
            className="fill-slate-400 dark:fill-slate-500"
          >
            {label}
          </text>
        );
      })}

      {/* Sheet content */}
      {children}

      {/* Standard Engineering Title Block (bottom-right) */}
      <g transform="translate(740, 626)">
        <rect
          x={0}
          y={0}
          width={438}
          height={72}
          className="fill-white/95 dark:fill-slate-900/95 stroke-slate-500 dark:stroke-slate-500"
          strokeWidth={1.2}
        />
        <line x1={0} y1={28} x2={438} y2={28} className="stroke-slate-400 dark:stroke-slate-600" strokeWidth={0.8} />
        <line x1={296} y1={28} x2={296} y2={72} className="stroke-slate-400 dark:stroke-slate-600" strokeWidth={0.8} />
        <line x1={374} y1={28} x2={374} y2={72} className="stroke-slate-400 dark:stroke-slate-600" strokeWidth={0.8} />
        <line x1={0} y1={50} x2={296} y2={50} className="stroke-slate-400 dark:stroke-slate-600" strokeWidth={0.8} />

        <text
          x={10}
          y={18}
          fontSize={12.5}
          fontWeight={700}
          fontFamily="var(--font-mono)"
          className="fill-slate-900 dark:fill-slate-100"
        >
          {sheet.code}: {sheet.titleEn}
        </text>
        <text x={10} y={42} fontSize={10} fontFamily="var(--font-mono)" className="fill-slate-600 dark:fill-slate-300">
          {doc.manufacturer} {doc.partNumber} · PCB: {doc.pcbCode}
        </text>
        <text x={10} y={64} fontSize={9.5} fontFamily="var(--font-mono)" className="fill-slate-500 dark:fill-slate-400">
          Ctrl: {doc.controllerLabel} · Partial RE
        </text>

        <text x={335} y={42} textAnchor="middle" fontSize={8.5} fontFamily="var(--font-mono)" className="fill-slate-500 dark:fill-slate-400">
          STATUS
        </text>
        <text
          x={335}
          y={60}
          textAnchor="middle"
          fontSize={10.5}
          fontWeight={700}
          fontFamily="var(--font-mono)"
          fill={statusColor(sheet.status)}
        >
          {sheet.status}
        </text>

        <text x={406} y={42} textAnchor="middle" fontSize={8.5} fontFamily="var(--font-mono)" className="fill-slate-500 dark:fill-slate-400">
          SHEET
        </text>
        <text
          x={406}
          y={61}
          textAnchor="middle"
          fontSize={12}
          fontWeight={700}
          fontFamily="var(--font-mono)"
          className="fill-slate-900 dark:fill-slate-100"
        >
          {sheet.id} / {doc.sheets.length}
        </text>
      </g>

      {/* Legend (bottom-left) */}
      <g transform="translate(32, 650)">
        <rect
          x={0}
          y={0}
          width={620}
          height={42}
          rx={3}
          className="fill-slate-50/90 dark:fill-slate-900/90 stroke-slate-300 dark:stroke-slate-700"
          strokeWidth={0.9}
        />
        <text x={12} y={16} fontSize={8.5} fontWeight={600} fontFamily="var(--font-mono)" className="fill-slate-500 dark:fill-slate-400">
          LEGEND (Click any wire or block to inspect):
        </text>
        <g transform="translate(12, 29)" fontSize={9.2} fontFamily="var(--font-mono)">
          <line x1={0} y1={0} x2={16} y2={0} stroke="#047857" strokeWidth={2.5} />
          <text x={22} y={3} className="fill-slate-700 dark:fill-slate-300">VERIFIED</text>

          <line x1={88} y1={0} x2={106} y2={0} stroke="#0369a1" strokeWidth={2} strokeDasharray="6 2" />
          <text x={112} y={3} className="fill-slate-700 dark:fill-slate-300">REF-TOPOLOGY</text>

          <line x1={212} y1={0} x2={230} y2={0} stroke="#b45309" strokeWidth={2} strokeDasharray="4 2" />
          <text x={236} y={3} className="fill-slate-700 dark:fill-slate-300">LIKELY</text>

          <line x1={296} y1={0} x2={314} y2={0} stroke="#64748b" strokeWidth={1.8} strokeDasharray="3 3" />
          <text x={320} y={3} className="fill-slate-700 dark:fill-slate-300">TBD (Hidden)</text>

          <line x1={420} y1={0} x2={438} y2={0} stroke="#b91c1c" strokeWidth={2.5} />
          <text x={444} y={3} fill="#b91c1c" fontWeight={700}>FAULT FLAG</text>
        </g>
      </g>
    </g>
  );
}

export function WireNet({
  d,
  net,
  selectedNet,
  onSelectNet,
  strokeWidth = 2,
  color,
  dashed = false,
  label,
  labelX,
  labelY,
  labelAnchor = 'middle',
}: {
  d: string;
  net: string;
  selectedNet: string | null;
  onSelectNet: (netName: string) => void;
  strokeWidth?: number;
  color?: string;
  dashed?: boolean;
  label?: string;
  labelX?: number;
  labelY?: number;
  labelAnchor?: 'start' | 'middle' | 'end';
}) {
  const isSelected = selectedNet === net;
  const stroke = isSelected ? '#2563eb' : color || '#334155';

  return (
    <g
      onClick={(e) => {
        e.stopPropagation();
        onSelectNet(net);
      }}
      className="cursor-pointer group"
    >
      {/* Invisible wide hit-area for effortless probing */}
      <path d={d} fill="none" stroke="transparent" strokeWidth={12} />
      {isSelected && (
        <path
          d={d}
          fill="none"
          stroke="#60a5fa"
          strokeWidth={strokeWidth + 6}
          strokeOpacity={0.35}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      )}
      <path
        d={d}
        fill="none"
        stroke={stroke}
        strokeWidth={isSelected ? strokeWidth + 1.2 : strokeWidth}
        strokeDasharray={dashed ? '6 4' : undefined}
        strokeLinecap="round"
        strokeLinejoin="round"
        className={!color && !isSelected ? 'stroke-slate-700 dark:stroke-slate-300 group-hover:stroke-blue-600' : ''}
      />
      {label && labelX !== undefined && labelY !== undefined && (
        <text
          x={labelX}
          y={labelY}
          textAnchor={labelAnchor}
          fontSize={10}
          fontWeight={isSelected ? 700 : 600}
          fontFamily="var(--font-mono)"
          fill={isSelected ? '#2563eb' : undefined}
          className={!isSelected ? 'fill-slate-700 dark:fill-slate-300 group-hover:fill-blue-600' : ''}
        >
          {label}
        </text>
      )}
    </g>
  );
}

export function BlockNode({
  x,
  y,
  w,
  h,
  title,
  lines = [],
  status = 'VERIFIED',
  componentId,
  selectedComponent,
  showStatusOverlays,
  onSelect,
  onDoubleClickSheet,
  onNavigateSheet,
  fillClass,
}: {
  x: number;
  y: number;
  w: number;
  h: number;
  title: string;
  lines?: string[];
  status?: VerificationStatus;
  componentId?: string;
  selectedComponent?: string | null;
  showStatusOverlays: boolean;
  onSelect?: () => void;
  onDoubleClickSheet?: number;
  onNavigateSheet?: (sheetId: number) => void;
  fillClass?: string;
}) {
  const isSelected = Boolean(componentId && selectedComponent === componentId);
  const stroke = isSelected ? '#2563eb' : statusColor(status);
  const isDashed = status === 'TBD' || status === 'LIKELY' || status === 'REF-TOPOLOGY';

  return (
    <g
      onClick={(e) => {
        e.stopPropagation();
        if (onSelect) onSelect();
        else if (onDoubleClickSheet && onNavigateSheet) onNavigateSheet(onDoubleClickSheet);
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        if (onDoubleClickSheet && onNavigateSheet) onNavigateSheet(onDoubleClickSheet);
      }}
      className="cursor-pointer group"
    >
      <rect
        x={x}
        y={y}
        width={w}
        height={h}
        rx={4}
        className={
          fillClass ||
          'fill-white dark:fill-slate-900 group-hover:fill-blue-50/70 dark:group-hover:fill-slate-800'
        }
        stroke={showStatusOverlays || isSelected ? stroke : '#64748b'}
        strokeWidth={isSelected ? 2.5 : 1.5}
        strokeDasharray={isDashed && !isSelected ? '6 3' : undefined}
      />
      {showStatusOverlays && (
        <text
          x={x + w - 8}
          y={y + 13}
          textAnchor="end"
          fontSize={8.5}
          fontWeight={700}
          fontFamily="var(--font-mono)"
          fill={statusColor(status)}
        >
          [{status}]
        </text>
      )}
      <text
        x={x + 10}
        y={y + (showStatusOverlays ? 25 : 21)}
        fontSize={11.5}
        fontWeight={700}
        fontFamily="var(--font-mono)"
        className="fill-slate-900 dark:fill-slate-100"
      >
        {title}
      </text>
      {lines.map((line, i) => (
        <text
          key={i}
          x={x + 10}
          y={y + (showStatusOverlays ? 41 : 37) + i * 14.5}
          fontSize={9.8}
          fontFamily="var(--font-mono)"
          className="fill-slate-600 dark:fill-slate-300"
        >
          {line}
        </text>
      ))}
    </g>
  );
}

export function FaultFlagMarker({
  x,
  y,
  label,
  sublabel,
  show,
  onClick,
}: {
  x: number;
  y: number;
  label: string;
  sublabel: string;
  show: boolean;
  onClick?: () => void;
}) {
  if (!show) return null;
  return (
    <g
      transform={`translate(${x}, ${y})`}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      className="cursor-pointer"
    >
      <rect
        x={0}
        y={0}
        width={176}
        height={38}
        rx={3}
        fill="#fef2f2"
        stroke="#b91c1c"
        strokeWidth={1.6}
      />
      <polygon points="10,27 20,9 30,27" fill="#b91c1c" />
      <text x={20} y={24.5} textAnchor="middle" fontSize={12} fontWeight={700} fill="#ffffff">
        !
      </text>
      <text x={36} y={16} fontSize={10} fontWeight={700} fontFamily="var(--font-mono)" fill="#991b1b">
        {label}
      </text>
      <text x={36} y={30} fontSize={8.8} fontFamily="var(--font-mono)" fill="#b91c1c">
        {sublabel}
      </text>
    </g>
  );
}

export function NetTag({
  x,
  y,
  net,
  selectedNet,
  onSelectNet,
  align = 'left',
}: {
  x: number;
  y: number;
  net: string;
  selectedNet: string | null;
  onSelectNet: (netName: string) => void;
  align?: 'left' | 'right';
}) {
  const isSelected = selectedNet === net;
  const width = Math.max(66, net.length * 6.8 + 16);
  const bx = align === 'right' ? x - width : x;
  return (
    <g
      transform={`translate(${bx}, ${y - 10})`}
      onClick={(e) => {
        e.stopPropagation();
        onSelectNet(net);
      }}
      className="cursor-pointer"
    >
      <polygon
        points={
          align === 'left'
            ? `0,10 8,0 ${width},0 ${width},20 8,20`
            : `0,0 ${width - 8},0 ${width},10 ${width - 8},20 0,20`
        }
        fill={isSelected ? '#2563eb' : '#eff6ff'}
        stroke={isSelected ? '#1d4ed8' : '#3b82f6'}
        strokeWidth={1.1}
      />
      <text
        x={width / 2 + (align === 'left' ? 3 : -3)}
        y={13.5}
        textAnchor="middle"
        fontSize={9.2}
        fontWeight={700}
        fontFamily="var(--font-mono)"
        fill={isSelected ? '#ffffff' : '#1e40af'}
      >
        {net}
      </text>
    </g>
  );
}

export function GroundSymbol({ x, y, label = 'GND_PWR' }: { x: number; y: number; label?: string }) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <line x1={0} y1={0} x2={0} y2={10} className="stroke-slate-700 dark:stroke-slate-300" strokeWidth={1.8} />
      <line x1={-12} y1={10} x2={12} y2={10} className="stroke-slate-700 dark:stroke-slate-300" strokeWidth={2} />
      <line x1={-8} y1={15} x2={8} y2={15} className="stroke-slate-700 dark:stroke-slate-300" strokeWidth={1.6} />
      <line x1={-4} y1={20} x2={4} y2={20} className="stroke-slate-700 dark:stroke-slate-300" strokeWidth={1.4} />
      <text
        x={0}
        y={32}
        textAnchor="middle"
        fontSize={8.8}
        fontWeight={600}
        fontFamily="var(--font-mono)"
        className="fill-slate-600 dark:fill-slate-400"
      >
        {label}
      </text>
    </g>
  );
}

export function MosfetSymbol({
  x,
  y,
  label,
  sublabel,
  onClick,
}: {
  x: number;
  y: number;
  label: string;
  sublabel?: string;
  onClick?: () => void;
}) {
  return (
    <g
      transform={`translate(${x}, ${y})`}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      className="cursor-pointer"
    >
      {/* Box dashed [TBD] */}
      <rect
        x={-22}
        y={-28}
        width={68}
        height={56}
        rx={3}
        fill="none"
        stroke="#64748b"
        strokeWidth={1}
        strokeDasharray="3 3"
      />
      {/* Gate */}
      <line x1={-28} y1={0} x2={-8} y2={0} className="stroke-slate-700 dark:stroke-slate-300" strokeWidth={1.6} />
      <line x1={-8} y1={-14} x2={-8} y2={14} className="stroke-slate-800 dark:stroke-slate-200" strokeWidth={2} />
      {/* Channel */}
      <line x1={-3} y1={-15} x2={-3} y2={-7} className="stroke-slate-800 dark:stroke-slate-200" strokeWidth={2.2} />
      <line x1={-3} y1={-4} x2={-3} y2={4} className="stroke-slate-800 dark:stroke-slate-200" strokeWidth={2.2} />
      <line x1={-3} y1={7} x2={-3} y2={15} className="stroke-slate-800 dark:stroke-slate-200" strokeWidth={2.2} />
      {/* Drain */}
      <polyline points="-3,-11 10,-11 10,-28" fill="none" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth={1.6} />
      {/* Source */}
      <polyline points="-3,11 10,11 10,28" fill="none" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth={1.6} />
      <polyline points="-3,0 10,0 10,11" fill="none" className="stroke-slate-700 dark:stroke-slate-300" strokeWidth={1.3} />
      {/* Body diode hint */}
      <line x1={18} y1={-11} x2={18} y2={11} className="stroke-slate-500 dark:stroke-slate-400" strokeWidth={1} />
      <polygon points="14,3 22,3 18,-4" className="fill-slate-500 dark:fill-slate-400" />
      <text x={26} y={-4} fontSize={9.2} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
        {label}
      </text>
      {sublabel && (
        <text x={26} y={8} fontSize={8} fontFamily="var(--font-mono)" className="fill-slate-500 dark:fill-slate-400">
          {sublabel}
        </text>
      )}
    </g>
  );
}

export function ElectrolyticCap({
  x,
  y,
  label,
  value,
}: {
  x: number;
  y: number;
  label: string;
  value: string;
}) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      <line x1={0} y1={-24} x2={0} y2={-5} className="stroke-slate-700 dark:stroke-slate-300" strokeWidth={1.6} />
      <line x1={-11} y1={-5} x2={11} y2={-5} className="stroke-slate-800 dark:stroke-slate-200" strokeWidth={2.2} />
      <path d="M -11,5 Q 0,0 11,5" fill="none" className="stroke-slate-800 dark:stroke-slate-200" strokeWidth={2} />
      <line x1={0} y1={3} x2={0} y2={24} className="stroke-slate-700 dark:stroke-slate-300" strokeWidth={1.6} />
      <text x={8} y={-11} fontSize={10} fontWeight={700} className="fill-slate-700 dark:fill-slate-300">
        +
      </text>
      <text x={15} y={-2} fontSize={8.8} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-800 dark:fill-slate-200">
        {label}
      </text>
      <text x={15} y={9} fontSize={8.2} fontFamily="var(--font-mono)" className="fill-emerald-700 dark:fill-emerald-400">
        {value}
      </text>
    </g>
  );
}

export function ShuntResistor({
  x,
  y,
  label,
  onClick,
  highlighted,
}: {
  x: number;
  y: number;
  label: string;
  onClick?: () => void;
  highlighted?: boolean;
}) {
  return (
    <g
      transform={`translate(${x}, ${y})`}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
      className="cursor-pointer"
    >
      <line x1={0} y1={-22} x2={0} y2={-12} className="stroke-slate-700 dark:stroke-slate-300" strokeWidth={2} />
      <rect
        x={-8}
        y={-12}
        width={16}
        height={24}
        fill={highlighted ? '#fef2f2' : '#f8fafc'}
        stroke={highlighted ? '#b91c1c' : '#b45309'}
        strokeWidth={1.8}
      />
      <line x1={0} y1={12} x2={0} y2={22} className="stroke-slate-700 dark:stroke-slate-300" strokeWidth={2} />
      <text x={14} y={-1} fontSize={9.2} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
        {label}
      </text>
      <text x={14} y={10} fontSize={7.8} fontFamily="var(--font-mono)" className="fill-amber-700 dark:fill-amber-400">
        [mΩ TBD]
      </text>
    </g>
  );
}
