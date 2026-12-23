'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  AlertTriangle,
  ArrowUpLeft,
  ChevronDown,
  ChevronUp,
  Droplets,
  FlipVertical2,
  Layers,
  RotateCcw,
  ShieldAlert,
  Wrench,
  X,
} from 'lucide-react';
import type { BoardDocument } from '@/lib/types';
import { STATUS_META } from '@/lib/status-styles';
import {
  PCB_BOARD_D,
  PCB_BOARD_T,
  PCB_BOARD_W,
  PCB_HOLES,
  PCB_PARTS,
  type PcbPartSpec,
  type PcbSide,
} from '@/lib/pcb-3d-layout';
import {
  DIAGNOSTIC_FILTERS,
  DIAGNOSTIC_HOTSPOTS,
  RESULT_STATUS_META,
  buildDiagnosticStorageKey,
  matchesDiagnosticFilter,
  type DiagnosticBoardRevision,
  type DiagnosticFilterId,
  type DiagnosticHotspot,
  type DiagnosticResultStatus,
  type DiagnosticResultsMap,
  type FlukeProbePair,
  type FlukeProbePoint,
} from '@/lib/pcb-diagnostics';
import PcbDiagnosticsDrawer from './pcb-diagnostics-drawer';
import type { SimVisualState } from '@/lib/board-simulation';

interface Pcb3dViewerProps {
  doc: BoardDocument;
  isDark: boolean;
  onJumpToSheet: (sheetId: number, netName?: string) => void;
  onInspectComponentInSchematic: (componentId: string, sheetId: number) => void;
  simState?: SimVisualState | null;
  onOpenSimulation?: () => void;
  onToggleSimOverlay?: (active: boolean) => void;
}

type CameraPresetId = 'iso' | 'controller' | 'power' | 'enable' | 'edge' | 'can';

const CAMERA_PRESETS: Record<
  CameraPresetId,
  { label: string; pos: [number, number, number]; target: [number, number, number] }
> = {
  iso: { label: 'איזומטרי', pos: [4.2, 7.6, 8.2], target: [0.1, 0, 0.1] },
  controller: { label: 'צד בקר', pos: [0, 10.6, 0.5], target: [0, 0.1, 0] },
  power: { label: 'צד כוח', pos: [0, -10.6, -0.5], target: [0, -0.1, 0] },
  enable: { label: 'TLP293 / JST', pos: [2.4, 3.3, -3.5], target: [2.35, 0.1, -1.35] },
  edge: { label: 'גשר 0Ω ופאזות', pos: [-6.4, 4.6, 1.8], target: [-3.4, 0.1, -0.2] },
  can: { label: 'בקר ו-CAN', pos: [5.4, 5.2, 4.4], target: [2.8, 0.1, 0.6] },
};

const STATUS_HEX: Record<string, number> = {
  VERIFIED: 0x059669,
  'REF-TOPOLOGY': 0x0284c7,
  LIKELY: 0xd97706,
  TBD: 0x64748b,
  FAULT: 0xdc2626,
};

function makeLabelTexture(
  lines: string[],
  opts: {
    w?: number;
    h?: number;
    bg?: string;
    fg?: string;
    font?: string;
    lineGap?: number;
    pinDot?: 'tl' | 'tr' | 'bl' | 'none';
    round?: boolean;
    border?: string;
  } = {}
): THREE.CanvasTexture {
  const w = opts.w ?? 256;
  const h = opts.h ?? 256;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = opts.bg ?? '#181c24';
  ctx.fillRect(0, 0, w, h);

  if (opts.border) {
    ctx.strokeStyle = opts.border;
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, w - 8, h - 8);
  }

  if (opts.round) {
    // subtle brushed radial sheen for aluminum electrolytic caps
    const grad = ctx.createRadialGradient(w * 0.42, h * 0.38, w * 0.04, w * 0.5, h * 0.5, w * 0.52);
    grad.addColorStop(0, '#f3f6fa');
    grad.addColorStop(0.75, '#cfd6df');
    grad.addColorStop(1, '#9ca6b2');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // K-vent score lines on cap top
    ctx.strokeStyle = 'rgba(71,85,105,0.28)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(w * 0.16, h * 0.5);
    ctx.lineTo(w * 0.84, h * 0.5);
    ctx.stroke();

    // Blue-black polarity crescent band
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, w * 0.18, h);
  }

  ctx.fillStyle = opts.fg ?? '#d5dde7';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = opts.font ?? 'bold 34px monospace';
  const lineGap = opts.lineGap ?? Math.round(h / (lines.length + 1.4));
  const startY = h / 2 - ((lines.length - 1) * lineGap) / 2;
  lines.forEach((ln, i) => {
    ctx.fillText(ln, w / 2 + (opts.round ? w * 0.05 : 0), startY + i * lineGap);
  });

  if (opts.pinDot && opts.pinDot !== 'none') {
    ctx.fillStyle = '#e5e7eb';
    const px = opts.pinDot.includes('l') ? w * 0.15 : w * 0.85;
    const py = opts.pinDot.includes('t') ? h * 0.15 : h * 0.85;
    ctx.beginPath();
    ctx.arc(px, py, Math.min(w, h) * 0.055, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawWarningTriangle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  kind: 'hot' | 'esd' | 'hv',
  rotateRad = 0
) {
  ctx.save();
  ctx.translate(cx, cy);
  if (rotateRad) ctx.rotate(rotateRad);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 4;
  ctx.fillStyle = 'rgba(250,204,21,0.08)';
  ctx.beginPath();
  ctx.moveTo(0, -size);
  ctx.lineTo(size * 0.92, size * 0.65);
  ctx.lineTo(-size * 0.92, size * 0.65);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();

  ctx.strokeStyle = '#facc15';
  ctx.fillStyle = '#facc15';
  ctx.lineWidth = 3;
  if (kind === 'hv') {
    ctx.beginPath();
    ctx.moveTo(4, -size * 0.42);
    ctx.lineTo(-8, 4);
    ctx.lineTo(2, 4);
    ctx.lineTo(-5, size * 0.44);
    ctx.lineTo(9, -6);
    ctx.lineTo(-1, -6);
    ctx.closePath();
    ctx.fill();
  } else if (kind === 'hot') {
    for (const dx of [-10, 0, 10]) {
      ctx.beginPath();
      ctx.moveTo(dx, size * 0.34);
      ctx.bezierCurveTo(dx - 5, 4, dx + 5, -6, dx, -size * 0.25);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(-16, size * 0.42);
    ctx.lineTo(16, size * 0.42);
    ctx.stroke();
  } else {
    // ESD hand/symbol
    ctx.beginPath();
    ctx.moveTo(-12, 8);
    ctx.lineTo(-6, -12);
    ctx.lineTo(2, -14);
    ctx.lineTo(8, -4);
    ctx.lineTo(6, 12);
    ctx.stroke();
  }
  ctx.restore();
}

function drawViaField(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  cols: number,
  rows: number,
  step: number,
  color = '#d9be63'
) {
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const vx = x0 + c * step;
      const vy = y0 + r * step;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(vx, vy, 3.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#09301e';
      ctx.beginPath();
      ctx.arc(vx, vy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

// Helper: convert world (x, z) to canvas px on w x h texture
function toPx(x: number, z: number, w: number, h: number, flipZ = false): [number, number] {
  const u = (x + PCB_BOARD_W / 2) / PCB_BOARD_W;
  const v = flipZ ? 1 - (z + PCB_BOARD_D / 2) / PCB_BOARD_D : (z + PCB_BOARD_D / 2) / PCB_BOARD_D;
  return [u * w, v * h];
}

function createControllerSideTexture(): THREE.CanvasTexture {
  const w = 1536;
  const h = 848;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Rich glossy FR-4 green solder mask matching Photo 4
  ctx.fillStyle = '#117a45';
  ctx.fillRect(0, 0, w, h);

  // Subtle copper plane sheen bands underneath solder mask
  ctx.fillStyle = '#148c4f';
  ctx.fillRect(60, 48, 360, 620);
  ctx.fillRect(460, 90, 290, 560);
  ctx.fillRect(790, 120, 640, 540);

  // Fine horizontal & diagonal trace textures
  ctx.strokeStyle = 'rgba(10, 82, 46, 0.55)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 42; i++) {
    const yy = 40 + i * 19;
    ctx.beginPath();
    ctx.moveTo(110, yy);
    ctx.lineTo(1420, yy);
    ctx.stroke();
  }
  ctx.strokeStyle = '#1da35e';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 24; i++) {
    const xx = 680 + i * 32;
    ctx.beginPath();
    ctx.moveTo(xx, 110);
    ctx.lineTo(xx + 18, 290);
    ctx.stroke();
  }

  // Gold plated corner hole pads & yellow chassis ground icon
  for (const hInfo of PCB_HOLES) {
    const [hx, hy] = toPx(hInfo.x, hInfo.z, w, h);
    ctx.fillStyle = hInfo.x < -3.5 ? '#c79d38' : '#0f5c35';
    ctx.beginPath();
    ctx.arc(hx, hy, (hInfo.r / PCB_BOARD_W) * w * 1.65, 0, Math.PI * 2);
    ctx.fill();
  }

  // Yellow Chassis Ground symbol next to top-left gold hole
  const [gx, gy] = toPx(-3.55, -2.06, w, h);
  ctx.save();
  ctx.translate(gx, gy);
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(0, 0, 20, 0, Math.PI * 2);
  ctx.moveTo(0, -13);
  ctx.lineTo(0, 2);
  ctx.moveTo(-11, 2);
  ctx.lineTo(11, 2);
  ctx.moveTo(-7, 7);
  ctx.lineTo(7, 7);
  ctx.moveTo(-3, 12);
  ctx.lineTo(3, 12);
  ctx.stroke();
  ctx.restore();

  // Exact left edge silkscreen labels (2, V, 3, B, 4, N)
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 34px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const labels: Array<[string, number]> = [
    ['2', 1.46],
    ['V', 1.0],
    ['3', 0.56],
    ['B', 0.1],
    ['4', -0.36],
    ['N', -0.82],
  ];
  for (const [txt, zz] of labels) {
    const [lx, ly] = toPx(-3.36, zz, w, h);
    ctx.fillText(txt, lx, ly);
  }

  // 6 Stitched thermal via fields backing the 6 D2PAK inverter MOSFETs
  const viaCoords: Array<[number, number]> = [
    [-2.58, -1.46],
    [-2.58, -0.32],
    [-2.58, 0.72],
    [-1.48, -1.46],
    [-1.48, -0.32],
    [-1.48, 0.72],
  ];
  for (const [vx, vz] of viaCoords) {
    const [px, py] = toPx(vx, vz, w, h);
    drawViaField(ctx, px, py, 9, 7, 13, '#d7e3d4');
  }

  // Small yellow inspection dot on middle-right via field (visible in Photo 4!)
  const [dotX, dotY] = toPx(-0.85, 0.08, w, h);
  ctx.fillStyle = '#facc15';
  ctx.beginPath();
  ctx.arc(dotX, dotY, 13, 0, Math.PI * 2);
  ctx.fill();

  // White vertical sticker: TEST ICT OK (middle-top edge)
  const [ictX, ictY] = toPx(-0.46, -1.48, w, h);
  ctx.save();
  ctx.translate(ictX, ictY);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(-30, -108, 60, 216);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.strokeRect(-30, -108, 60, 216);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TEST   ICT   OK', 0, 2);
  ctx.restore();

  // White square barcode sticker: 79513240-O / 2025 / N°Sem. : 02
  const [lblX, lblY] = toPx(1.52, -1.52, w, h);
  ctx.save();
  ctx.translate(lblX, lblY);
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(-48, -62, 96, 124);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.strokeRect(-48, -62, 96, 124);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 17px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('79513240-O', 0, -24);
  ctx.font = 'bold 15px monospace';
  ctx.fillText('2025', 0, 0);
  ctx.fillText('N°Sem. : 02', 0, 24);
  ctx.restore();

  // Vertical yellow UL94V0 silkscreen
  const [ulX, ulY] = toPx(2.04, -0.82, w, h);
  ctx.save();
  ctx.translate(ulX, ulY);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 34px sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('UL94V0', 0, 0);
  ctx.restore();

  // 3 Yellow warning triangles right of 100uH inductor
  const [w1x, w1y] = toPx(1.68, 0.1, w, h);
  const [w2x, w2y] = toPx(1.68, 0.44, w, h);
  const [w3x, w3y] = toPx(1.68, 0.78, w, h);
  drawWarningTriangle(ctx, w1x, w1y, 32, 'hot', -Math.PI / 2);
  drawWarningTriangle(ctx, w2x, w2y, 32, 'esd', -Math.PI / 2);
  drawWarningTriangle(ctx, w3x, w3y, 32, 'hv', -Math.PI / 2);

  // Subtle silkscreen courtyard marks for the real 3D SMD arrays & caps (no fake painted black dots)
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.22)';
  ctx.lineWidth = 1.6;
  const drawZoneOutline = (x1: number, z1: number, x2: number, z2: number) => {
    const [px1, py1] = toPx(x1, z1, w, h);
    const [px2, py2] = toPx(x2, z2, w, h);
    ctx.strokeRect(Math.min(px1, px2), Math.min(py1, py2), Math.abs(px2 - px1), Math.abs(py2 - py1));
  };
  drawZoneOutline(0.5, -1.42, 0.8, -0.45);
  drawZoneOutline(3.08, -1.56, 3.92, -1.12);
  drawZoneOutline(2.4, 1.24, 3.22, 1.64);

  // Subtle PCB dashed outline for silicone glue zone along bottom-left caps
  ctx.fillStyle = 'rgba(241, 240, 232, 0.16)';
  ctx.fillRect(100, 620, 610, 195);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createPowerSideTexture(): THREE.CanvasTexture {
  const w = 1536;
  const h = 848;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Rich green solder mask matching Photo 3 (flipZ = true so +Z = screen top!)
  ctx.fillStyle = '#0e7844';
  ctx.fillRect(0, 0, w, h);

  // Heavy copper plane regions for inverter & shunts
  ctx.fillStyle = '#129152';
  ctx.fillRect(90, 90, 740, 660);
  ctx.fillRect(880, 120, 560, 600);

  // Dense copper trace texture on right side (Photo 3 shows rich routing!)
  ctx.strokeStyle = 'rgba(190, 232, 198, 0.25)';
  ctx.lineWidth = 2.6;
  for (let i = 0; i < 44; i++) {
    const yy = 60 + i * 17;
    ctx.beginPath();
    ctx.moveTo(860, yy);
    ctx.lineTo(1430, yy + ((i % 3) - 1) * 14);
    ctx.stroke();
  }

  // Gold plated corner mounting holes
  for (const hInfo of PCB_HOLES) {
    const [hx, hy] = toPx(hInfo.x, hInfo.z, w, h, true);
    ctx.fillStyle = hInfo.x < -3.5 ? '#c79d38' : '#0b5a34';
    ctx.beginPath();
    ctx.arc(hx, hy, (hInfo.r / PCB_BOARD_W) * w * 1.65, 0, Math.PI * 2);
    ctx.fill();
  }

  // Dense stitched thermal vias between inverter MOSFETs & Shunts
  const viaCols: Array<[number, number]> = [
    [-0.78, 1.32],
    [-0.78, 0.34],
    [-0.78, -0.66],
    [-2.78, 1.24],
    [-2.78, 0.24],
    [-2.78, -0.76],
  ];
  for (const [vx, vz] of viaCols) {
    const [px, py] = toPx(vx, vz, w, h, true);
    drawViaField(ctx, px, py, 3, 6, 14, '#e3d078');
  }

  // Silkscreen markings: I144-03H3-2.0.2 (Rev B) / I144-03H1-2.0.2 (Rev A)
  const [idX, idY] = toPx(-1.52, 2.02, w, h, true);
  ctx.save();
  ctx.translate(idX, idY);
  ctx.rotate(Math.PI);
  ctx.fillStyle = '#f8fafc';
  ctx.font = 'bold 23px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('I144-03H3 / H1-2.0.2', 0, 0);
  ctx.restore();

  // Two yellow warning triangles near I144-03H1-2.0.2 (High Voltage & Hot Surface)
  const [pw1x, pw1y] = toPx(-0.82, 1.72, w, h, true);
  const [pw2x, pw2y] = toPx(-1.32, 1.72, w, h, true);
  drawWarningTriangle(ctx, pw1x, pw1y, 30, 'hv', Math.PI);
  drawWarningTriangle(ctx, pw2x, pw2y, 30, 'hot', Math.PI);

  // Yellow ESD warning triangle on right side above LD33 E848
  const [esdX, esdY] = toPx(2.85, 0.42, w, h, true);
  drawWarningTriangle(ctx, esdX, esdY, 44, 'esd', 0);

  // White UL / board marking: E471143 / M1 709 / 94V-0 (Rev B)
  const [ttX, ttY] = toPx(1.22, -0.45, w, h, true);
  ctx.save();
  ctx.translate(ttX, ttY);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = '#f1f5f9';
  ctx.font = 'bold 18px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('E471143', 0, -24);
  ctx.fillText('M1 709', 0, -4);
  ctx.fillText('TTE2/E85416', 0, 16);
  ctx.fillText('94V-0', 0, 36);
  ctx.restore();

  // Subtle silkscreen courtyard marks for the real 3D power-side arrays (no fake painted black dots)
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.24)';
  ctx.lineWidth = 1.6;
  const drawPwrZone = (x1: number, z1: number, x2: number, z2: number) => {
    const [px1, py1] = toPx(x1, z1, w, h, true);
    const [px2, py2] = toPx(x2, z2, w, h, true);
    ctx.strokeRect(Math.min(px1, px2), Math.min(py1, py2), Math.abs(px2 - px1), Math.abs(py2 - py1));
  };
  drawPwrZone(1.06, -0.84, 1.64, -1.76);
  drawPwrZone(1.98, -1.24, 3.36, -1.86);
  drawPwrZone(0.32, 1.36, 1.84, 1.84);

  // V, B, N letters next to stator wire pads
  ctx.fillStyle = '#facc15';
  ctx.font = 'bold 30px monospace';
  ctx.textAlign = 'center';
  const [vx, vy] = toPx(-3.68, 1.24, w, h, true);
  const [bx, by] = toPx(-3.68, 0.34, w, h, true);
  const [nx, ny] = toPx(-3.68, -0.58, w, h, true);
  ctx.fillText('V', vx, vy);
  ctx.fillText('B', bx, by);
  ctx.fillText('N', nx, ny);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds the exact extruded PCB geometry matching Photos 3 & 4:
 * - Rounded motor-edge corners
 * - Top edge narrow notch beside TEST ICT OK
 * - Dual concave scalloped arc cutouts on the MCU/WE right corners
 * - Closed horizontal pill relief cutout + 7 circular mounting holes
 * - Cleanly separated material groups (0: FR-4 edge, 1: Controller +Y, 2: Power -Y)
 *   with exact planar UV coordinates
 */
function buildAccuratePcbGeometry(): THREE.BufferGeometry {
  const hw = PCB_BOARD_W / 2;
  const hd = PCB_BOARD_D / 2;
  const arcR = 0.78;
  const cr = 0.22;

  // Draw shape in (sx, sy) where sx = x and sy = -z
  // so after rotateX(-PI/2): (x = sx, y = sz, z = -sy)
  const s = new THREE.Shape();
  // Start bottom-left of Controller view (z = +hd, sy = -hd)
  s.moveTo(-hw + cr, -hd);
  s.lineTo(hw - arcR, -hd);
  // Bottom-right concave scalloped arc curving inward around (+hw, -hd)
  s.absarc(hw, -hd, arcR, Math.PI, Math.PI / 2, true);
  // Up right edge to top-right concave scalloped arc
  s.lineTo(hw, hd - arcR);
  // Top-right concave scalloped arc curving inward around (+hw, +hd)
  s.absarc(hw, hd, arcR, -Math.PI / 2, -Math.PI, true);
  // Left along top edge to narrow notch beside TEST ICT OK
  s.lineTo(0.84, hd);
  s.lineTo(0.84, hd - 0.36);
  s.lineTo(0.58, hd - 0.36);
  s.lineTo(0.58, hd);
  // Left to top-left rounded corner
  s.lineTo(-hw + cr, hd);
  s.absarc(-hw + cr, hd - cr, cr, Math.PI / 2, Math.PI, false);
  // Down left edge to bottom-left rounded corner
  s.lineTo(-hw, -hd + cr);
  s.absarc(-hw + cr, -hd + cr, cr, Math.PI, Math.PI * 1.5, false);

  // Circular through-holes
  for (const hInfo of PCB_HOLES) {
    const hole = new THREE.Path();
    hole.absarc(hInfo.x, -hInfo.z, hInfo.r, 0, Math.PI * 2, true);
    s.holes.push(hole);
  }

  // Closed horizontal pill cutout slot above TEST ICT OK (x in [-0.26, +0.40], z in [-2.22, -1.96])
  const slot = new THREE.Path();
  const sx1 = -0.26;
  const sx2 = 0.4;
  const sz1 = 1.96; // sy = -z
  const sz2 = 2.22;
  const sr = 0.1;
  slot.moveTo(sx1 + sr, sz1);
  slot.lineTo(sx2 - sr, sz1);
  slot.absarc(sx2 - sr, sz1 + sr, sr, -Math.PI / 2, 0, false);
  slot.lineTo(sx2, sz2 - sr);
  slot.absarc(sx2 - sr, sz2 - sr, sr, 0, Math.PI / 2, false);
  slot.lineTo(sx1 + sr, sz2);
  slot.absarc(sx1 + sr, sz2 - sr, sr, Math.PI / 2, Math.PI, false);
  slot.lineTo(sx1, sz1 + sr);
  slot.absarc(sx1 + sr, sz1 + sr, sr, Math.PI, Math.PI * 1.5, false);
  s.holes.push(slot);

  const raw = new THREE.ExtrudeGeometry(s, {
    depth: PCB_BOARD_T,
    bevelEnabled: false,
    curveSegments: 24,
  });
  raw.translate(0, 0, -PCB_BOARD_T / 2);
  raw.rotateX(-Math.PI / 2);

  // Partition triangles into 3 sorted groups: 0 = edge, 1 = +Y Controller, 2 = -Y Power
  const nonIdx = raw.index ? raw.toNonIndexed() : raw;
  nonIdx.computeVertexNormals();
  const posAttr = nonIdx.getAttribute('position') as THREE.BufferAttribute;
  const normAttr = nonIdx.getAttribute('normal') as THREE.BufferAttribute;

  const bucketPos: [number[], number[], number[]] = [[], [], []];
  const bucketNorm: [number[], number[], number[]] = [[], [], []];
  const bucketUv: [number[], number[], number[]] = [[], [], []];

  const triCount = posAttr.count / 3;
  for (let t = 0; t < triCount; t++) {
    const i0 = t * 3;
    const ny = (normAttr.getY(i0) + normAttr.getY(i0 + 1) + normAttr.getY(i0 + 2)) / 3;
    const bucketIdx = ny > 0.65 ? 1 : ny < -0.65 ? 2 : 0;

    for (let k = 0; k < 3; k++) {
      const vi = i0 + k;
      const x = posAttr.getX(vi);
      const y = posAttr.getY(vi);
      const z = posAttr.getZ(vi);
      bucketPos[bucketIdx].push(x, y, z);
      bucketNorm[bucketIdx].push(normAttr.getX(vi), normAttr.getY(vi), normAttr.getZ(vi));
      if (bucketIdx === 1) {
        // Controller (+Y): u left->right, v top(z=-hd)->bottom(z=+hd)
        bucketUv[bucketIdx].push((x + hw) / PCB_BOARD_W, 1 - (z + hd) / PCB_BOARD_D);
      } else if (bucketIdx === 2) {
        // Power (-Y): u left->right, v top(z=+hd)->bottom(z=-hd)
        bucketUv[bucketIdx].push((x + hw) / PCB_BOARD_W, (z + hd) / PCB_BOARD_D);
      } else {
        bucketUv[bucketIdx].push(0, 0);
      }
    }
  }

  raw.dispose();
  if (nonIdx !== raw) nonIdx.dispose();

  const mergedPos = [...bucketPos[0], ...bucketPos[1], ...bucketPos[2]];
  const mergedNorm = [...bucketNorm[0], ...bucketNorm[1], ...bucketNorm[2]];
  const mergedUv = [...bucketUv[0], ...bucketUv[1], ...bucketUv[2]];

  const finalGeo = new THREE.BufferGeometry();
  finalGeo.setAttribute('position', new THREE.Float32BufferAttribute(mergedPos, 3));
  finalGeo.setAttribute('normal', new THREE.Float32BufferAttribute(mergedNorm, 3));
  finalGeo.setAttribute('uv', new THREE.Float32BufferAttribute(mergedUv, 2));

  let offset = 0;
  for (let b = 0; b < 3; b++) {
    const count = bucketPos[b].length / 3;
    finalGeo.addGroup(offset, count, b);
    offset += count;
  }
  return finalGeo;
}

interface SharedPartResources {
  epoxyMat: THREE.MeshStandardMaterial;
  epoxyGlossMat: THREE.MeshStandardMaterial;
  metalMat: THREE.MeshStandardMaterial;
  darkMetalMat: THREE.MeshStandardMaterial;
  goldMat: THREE.MeshStandardMaterial;
  copperMat: THREE.MeshStandardMaterial;
  solderMat: THREE.MeshStandardMaterial;
  ceramicMat: THREE.MeshStandardMaterial;
  tantalumMat: THREE.MeshStandardMaterial;
  whitePlasticMat: THREE.MeshStandardMaterial;
  siliconeMat: THREE.MeshStandardMaterial;
  ferriteMat: THREE.MeshStandardMaterial;
  ferriteLightMat: THREE.MeshStandardMaterial;
  aluCanMat: THREE.MeshStandardMaterial;
  ledClearMat: THREE.MeshStandardMaterial;
  ledGreenMat: THREE.MeshStandardMaterial;
  ledRedMat: THREE.MeshStandardMaterial;
  unitBoxGeo: THREE.BoxGeometry;
}

function buildCompositePart(
  part: PcbPartSpec,
  shared: SharedPartResources,
  extraTextures: THREE.Texture[]
): THREE.Group {
  const g = new THREE.Group();

  // Lightweight pooled box helper to avoid creating hundreds of redundant BoxGeometries
  const addBox = (
    w: number,
    h: number,
    d: number,
    x: number,
    y: number,
    z: number,
    mat: THREE.Material,
    castShadow = false
  ) => {
    const m = new THREE.Mesh(shared.unitBoxGeo, mat);
    m.scale.set(w, h, d);
    m.position.set(x, y, z);
    if (castShadow) m.castShadow = true;
    g.add(m);
    return m;
  };

  const addTopDecal = (tex: THREE.CanvasTexture, w: number, d: number, y: number, rotZ = 0) => {
    extraTextures.push(tex);
    const mat = new THREE.MeshBasicMaterial({ map: tex });
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, d), mat);
    plane.rotation.x = -Math.PI / 2;
    plane.rotation.z = rotZ;
    plane.position.y = y;
    g.add(plane);
  };

  switch (part.kind) {
    case 'd2pak': {
      const tab = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.045, 0.72), shared.metalMat);
      tab.position.set(0, 0.022, -0.06);
      g.add(tab);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.17, 0.56), shared.epoxyMat);
      body.position.set(0, 0.11, 0.02);
      body.castShadow = true;
      g.add(body);
      for (const lx of [-0.2, 0, 0.2]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.036, 0.22), shared.metalMat);
        leg.position.set(lx, 0.025, 0.38);
        g.add(leg);
      }
      break;
    }
    case 'powerpak_so8': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.085, 0.42), shared.epoxyMat);
      body.position.set(0, 0.045, 0);
      g.add(body);
      for (const lx of [-0.15, -0.05, 0.05, 0.15]) {
        const p = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.025, 0.08), shared.metalMat);
        p.position.set(lx, 0.02, 0.23);
        const p2 = p.clone();
        p2.position.z = -0.23;
        g.add(p, p2);
      }
      if (part.marking) {
        addTopDecal(
          makeLabelTexture(part.marking, { w: 256, h: 192, bg: '#151921', fg: '#cbd5e1', font: 'bold 42px monospace', pinDot: 'tl' }),
          0.4,
          0.36,
          0.091
        );
      }
      break;
    }
    case 'diode_smc': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.15, 0.34), shared.epoxyMat);
      body.position.set(0, 0.09, 0);
      body.castShadow = true;
      g.add(body);
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.154, 0.344), shared.metalMat);
      band.position.set(-0.16, 0.09, 0);
      g.add(band);
      for (const sx of [-0.3, 0.3]) {
        const end = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.2), shared.metalMat);
        end.position.set(sx, 0.045, 0);
        g.add(end);
      }
      if (part.marking) {
        addTopDecal(
          makeLabelTexture(part.marking, { w: 256, h: 160, bg: '#161a22', fg: '#e2e8f0', font: 'bold 40px monospace' }),
          0.32,
          0.26,
          0.169
        );
      }
      break;
    }
    case 'mlcc': {
      for (const dz of [-0.12, 0.12]) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.11, 0.16), shared.ceramicMat);
        cap.position.set(0, 0.065, dz);
        g.add(cap);
        for (const sx of [-0.14, 0.14]) {
          const term = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.112, 0.164), shared.metalMat);
          term.position.set(sx, 0.065, dz);
          g.add(term);
        }
      }
      break;
    }
    case 'tantalum': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.13, 0.22), shared.tantalumMat);
      body.position.set(0, 0.075, 0);
      g.add(body);
      const pol = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.134, 0.224), shared.ceramicMat);
      pol.position.set(-0.12, 0.075, 0);
      g.add(pol);
      for (const sx of [-0.19, 0.19]) {
        const term = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 0.18), shared.metalMat);
        term.position.set(sx, 0.045, 0);
        g.add(term);
      }
      break;
    }
    case 'shunt_u': {
      const plate = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.065, 0.56), shared.copperMat);
      plate.position.set(0, 0.04, 0);
      g.add(plate);
      // Center U-shaped cutout illusion
      const recess = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.07, 0.34), shared.darkMetalMat);
      recess.position.set(0, 0.044, -0.08);
      g.add(recess);
      if (part.marking) {
        addTopDecal(
          makeLabelTexture(['0.001Ω 1%'], { w: 256, h: 96, bg: '#b06d3c', fg: '#fffbeb', font: 'bold 38px monospace' }),
          0.54,
          0.16,
          0.076
        );
      }
      break;
    }
    case 'qfn': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.078, 0.38), shared.epoxyMat);
      body.position.set(0, 0.042, 0);
      g.add(body);
      if (part.marking) {
        addTopDecal(
          makeLabelTexture(part.marking, { w: 256, h: 256, bg: '#151921', fg: '#cbd5e1', font: 'bold 42px monospace', pinDot: 'tl' }),
          0.34,
          0.34,
          0.084
        );
      } else {
        const pinDot = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.01, 10), shared.whitePlasticMat);
        pinDot.position.set(-0.11, 0.082, -0.11);
        g.add(pinDot);
      }
      break;
    }
    case 'soic': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.1, 0.3), shared.epoxyMat);
      body.position.set(0, 0.065, 0);
      body.castShadow = true;
      g.add(body);
      for (let i = -1.5; i <= 1.5; i += 1) {
        for (const sz of [-0.18, 0.18]) {
          const pin = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.028, 0.09), shared.metalMat);
          pin.position.set(i * 0.105, 0.022, sz);
          g.add(pin);
        }
      }
      if (part.marking) {
        addTopDecal(
          makeLabelTexture(part.marking, { w: 256, h: 160, bg: '#151921', fg: '#b8c4d4', font: 'bold 34px monospace', pinDot: 'tl' }),
          0.4,
          0.26,
          0.117
        );
      }
      break;
    }
    case 'tssop': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.085, 0.27), shared.epoxyMat);
      body.position.set(0, 0.056, 0);
      g.add(body);
      for (let i = -3; i <= 3; i += 1) {
        for (const sz of [-0.165, 0.165]) {
          const pin = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.024, 0.08), shared.metalMat);
          pin.position.set(i * 0.06, 0.02, sz);
          g.add(pin);
        }
      }
      if (part.marking) {
        addTopDecal(
          makeLabelTexture(part.marking, { w: 256, h: 160, bg: '#181d26', fg: '#cbd5e1', font: 'bold 34px monospace', pinDot: 'tl' }),
          0.42,
          0.23,
          0.101
        );
      }
      break;
    }
    case 'tqfp100': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.14, 0.105, 1.14), shared.epoxyMat);
      body.position.set(0, 0.068, 0);
      body.castShadow = true;
      g.add(body);
      for (let i = -9; i <= 9; i += 1) {
        const off = i * 0.055;
        const pN = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.024, 0.12), shared.metalMat);
        pN.position.set(off, 0.02, -0.62);
        const pS = pN.clone();
        pS.position.z = 0.62;
        const pW = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.024, 0.026), shared.metalMat);
        pW.position.set(-0.62, 0.02, off);
        const pE = pW.clone();
        pE.position.x = 0.62;
        g.add(pN, pS, pW, pE);
      }
      if (part.marking) {
        addTopDecal(
          makeLabelTexture(part.marking, {
            w: 512,
            h: 512,
            bg: '#1c2028',
            fg: '#cbd5e1',
            font: 'bold 42px monospace',
            lineGap: 68,
            pinDot: 'tr',
          }),
          1.08,
          1.08,
          0.123
        );
      }
      break;
    }
    case 'crystal': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.095, 0.25), shared.darkMetalMat);
      body.position.set(0, 0.055, 0);
      g.add(body);
      for (const sx of [-0.19, 0.19]) {
        for (const sz of [-0.09, 0.09]) {
          const pad = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.03, 0.07), shared.goldMat);
          pad.position.set(sx, 0.02, sz);
          g.add(pad);
        }
      }
      if (part.marking) {
        addTopDecal(
          makeLabelTexture(part.marking, { w: 256, h: 128, bg: '#20242c', fg: '#d1d5db', font: 'bold 34px monospace' }),
          0.42,
          0.22,
          0.105
        );
      }
      break;
    }
    case 'ldo_sot223': {
      const tab = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.14), shared.metalMat);
      tab.position.set(0, 0.02, -0.2);
      g.add(tab);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.11, 0.28), shared.epoxyMat);
      body.position.set(0, 0.068, 0);
      g.add(body);
      for (const lx of [-0.16, 0, 0.16]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.028, 0.14), shared.metalMat);
        leg.position.set(lx, 0.02, 0.19);
        g.add(leg);
      }
      if (part.marking) {
        addTopDecal(
          makeLabelTexture(part.marking, { w: 256, h: 160, bg: '#151920', fg: '#cbd5e1', font: 'bold 44px monospace' }),
          0.44,
          0.24,
          0.125
        );
      }
      break;
    }
    case 'ecap_lg': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.08, 0.96), shared.epoxyMat);
      base.position.set(0, 0.04, 0);
      g.add(base);
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.96, 28), shared.aluCanMat);
      can.position.set(0, 0.56, 0);
      can.castShadow = true;
      g.add(can);
      if (part.marking) {
        const capTex = makeLabelTexture(part.marking, {
          w: 256,
          h: 256,
          fg: '#1e293b',
          font: 'bold 40px monospace',
          lineGap: 52,
          round: true,
        });
        extraTextures.push(capTex);
        const capTop = new THREE.Mesh(
          new THREE.CircleGeometry(0.445, 28),
          new THREE.MeshBasicMaterial({ map: capTex })
        );
        capTop.rotation.x = -Math.PI / 2;
        capTop.rotation.z = Math.PI / 2;
        capTop.position.y = 1.044;
        g.add(capTop);
      }
      // Realistic white silicone anti-vibration bead hugging the upper rim of the cap bank
      const glue = new THREE.Mesh(new THREE.SphereGeometry(0.32, 14, 10), shared.siliconeMat);
      glue.scale.set(1.45, 0.55, 0.85);
      glue.position.set(0, 0.14, -0.44);
      g.add(glue);
      break;
    }
    case 'ecap_sm': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.56), shared.epoxyMat);
      base.position.set(0, 0.03, 0);
      g.add(base);
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.265, 0.56, 24), shared.aluCanMat);
      can.position.set(0, 0.34, 0);
      can.castShadow = true;
      g.add(can);
      if (part.marking) {
        const capTex = makeLabelTexture(part.marking, {
          w: 256,
          h: 256,
          fg: '#1e293b',
          font: 'bold 44px monospace',
          lineGap: 54,
          round: true,
        });
        extraTextures.push(capTex);
        const capTop = new THREE.Mesh(
          new THREE.CircleGeometry(0.255, 24),
          new THREE.MeshBasicMaterial({ map: capTex })
        );
        capTop.rotation.x = -Math.PI / 2;
        capTop.rotation.z = -Math.PI / 2;
        capTop.position.y = 0.624;
        g.add(capTop);
      }
      break;
    }
    case 'inductor': {
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.44, 0.84), shared.ferriteLightMat);
      core.position.set(0, 0.24, 0);
      core.castShadow = true;
      g.add(core);
      const padL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.06, 0.58), shared.metalMat);
      padL.position.set(-0.4, 0.03, 0);
      const padR = padL.clone();
      padR.position.x = 0.4;
      g.add(padL, padR);
      if (part.marking) {
        addTopDecal(
          makeLabelTexture(part.marking, {
            w: 256,
            h: 256,
            bg: '#8a9199',
            fg: '#374151',
            font: 'bold 42px monospace',
            lineGap: 58,
          }),
          0.78,
          0.78,
          0.464,
          Math.PI / 2
        );
      }
      break;
    }
    case 'inductor_sm': {
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.32), shared.ferriteMat);
      core.position.set(0, 0.09, 0);
      g.add(core);
      break;
    }
    case 'transformer': {
      const bobbin = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.14, 0.64), shared.epoxyMat);
      bobbin.position.set(0, 0.08, 0);
      g.add(bobbin);
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.34, 0.58), shared.epoxyMat);
      core.position.set(0, 0.3, 0);
      core.castShadow = true;
      g.add(core);
      for (const lx of [-0.24, 0, 0.24]) {
        for (const lz of [-0.36, 0.36]) {
          const pin = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.14), shared.metalMat);
          pin.position.set(lx, 0.025, lz);
          g.add(pin);
        }
      }
      if (part.marking) {
        addTopDecal(
          makeLabelTexture(part.marking, {
            w: 256,
            h: 192,
            bg: '#16181e',
            fg: '#e5e7eb',
            font: 'bold 34px monospace',
            lineGap: 48,
          }),
          0.66,
          0.52,
          0.474
        );
      }
      break;
    }
    case 'opto_so4': {
      // Verified BLACK epoxy Toshiba TLP293 (235 / P293 BLTB)
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.125, 0.28), shared.epoxyGlossMat);
      body.position.set(0, 0.08, 0);
      g.add(body);
      for (const lx of [-0.1, 0.1]) {
        for (const lz of [-0.19, 0.19]) {
          const pin = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.028, 0.11), shared.metalMat);
          pin.position.set(lx, 0.02, lz);
          g.add(pin);
        }
      }
      if (part.marking) {
        addTopDecal(
          makeLabelTexture(part.marking, {
            w: 256,
            h: 160,
            bg: '#12151a',
            fg: '#cbd5e1',
            font: 'bold 34px monospace',
            lineGap: 50,
          }),
          0.35,
          0.25,
          0.145
        );
      }
      break;
    }
    case 'header_2x10': {
      // Half-shrouded black 2x10 header with bright gold pins
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 1.62), shared.epoxyMat);
      base.position.set(0, 0.06, 0);
      g.add(base);
      const wall1 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 1.62), shared.epoxyMat);
      wall1.position.set(-0.2, 0.24, 0);
      const wall2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.44, 1.62), shared.epoxyMat);
      wall2.position.set(0.2, 0.24, 0);
      const end1 = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.44, 0.08), shared.epoxyMat);
      end1.position.set(0, 0.24, -0.78);
      const end2 = end1.clone();
      end2.position.z = 0.78;
      g.add(wall1, wall2, end1, end2);

      for (let r = 0; r < 10; r++) {
        for (const cx of [-0.085, 0.085]) {
          const pin = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.56, 0.036), shared.goldMat);
          pin.position.set(cx, 0.3, -0.64 + r * 0.142);
          g.add(pin);
        }
      }
      break;
    }
    case 'usb_micro': {
      const shell = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.22, 0.48), shared.metalMat);
      shell.position.set(0, 0.12, 0);
      shell.castShadow = true;
      g.add(shell);
      const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.08), shared.epoxyMat);
      mouth.position.set(0, 0.12, 0.22);
      g.add(mouth);
      break;
    }
    case 'jst_white': {
      const pins = part.pinCount ?? 5;
      const bodyW = pins === 4 ? 0.56 : 0.66;
      addBox(bodyW, 0.32, 0.08, 0, 0.16, -0.18, shared.whitePlasticMat, true);
      addBox(0.07, 0.32, 0.42, -(bodyW / 2 - 0.035), 0.16, 0, shared.whitePlasticMat);
      addBox(0.07, 0.32, 0.42, bodyW / 2 - 0.035, 0.16, 0, shared.whitePlasticMat);
      addBox(bodyW, 0.08, 0.42, 0, 0.04, 0, shared.whitePlasticMat);
      const pitch = 0.095;
      const startX = -((pins - 1) * pitch) / 2;
      for (let i = 0; i < pins; i++) {
        addBox(0.025, 0.22, 0.025, startX + i * pitch, 0.15, 0.04, shared.goldMat);
      }
      break;
    }
    case 'edge_pad': {
      const isWire = part.id === 'pad-v' || part.id === 'pad-b' || part.id === 'pad-n';
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.035, 22), shared.solderMat);
      pad.position.set(0, 0.018, 0);
      g.add(pad);
      if (isWire) {
        const mound = new THREE.Mesh(new THREE.SphereGeometry(0.18, 14, 10), shared.solderMat);
        mound.scale.set(1.1, 0.58, 1.1);
        mound.position.set(0, 0.06, 0);
        g.add(mound);
      } else if (part.id === 'pad-4') {
        // Plated through-hole ring visible in Photo 4
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.08, 0.17, 20), shared.goldMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.y = 0.04;
        g.add(ring);
      }
      break;
    }
    case 'solder_pad_pair': {
      addBox(0.11, 0.022, 0.13, -0.09, 0.012, 0, shared.solderMat);
      addBox(0.11, 0.022, 0.13, 0.09, 0.012, 0, shared.solderMat);
      break;
    }
    case 'sot23_5': {
      addBox(0.24, 0.085, 0.16, 0, 0.052, 0, shared.epoxyMat);
      for (const lx of [-0.075, 0, 0.075]) {
        addBox(0.032, 0.022, 0.065, lx, 0.015, 0.105, shared.metalMat);
      }
      for (const lx of [-0.075, 0.075]) {
        addBox(0.032, 0.022, 0.065, lx, 0.015, -0.105, shared.metalMat);
      }
      break;
    }
    case 'sot23': {
      addBox(0.22, 0.075, 0.13, 0, 0.048, 0, shared.epoxyGlossMat);
      // 2 leads on one side, 1 lead on opposite side
      addBox(0.032, 0.02, 0.06, -0.068, 0.014, 0.088, shared.metalMat);
      addBox(0.032, 0.02, 0.06, 0.068, 0.014, 0.088, shared.metalMat);
      addBox(0.032, 0.02, 0.06, 0, 0.014, -0.088, shared.metalMat);
      if (part.marking) {
        addTopDecal(
          makeLabelTexture(part.marking, { w: 128, h: 64, bg: '#131720', fg: '#e2e8f0', font: 'bold 34px monospace' }),
          0.17,
          0.1,
          0.088
        );
      }
      break;
    }
    case 'led_smd': {
      // Translucent bi-color CiA 301 Status LED (RUN green / ERR red)
      addBox(0.18, 0.035, 0.13, 0, 0.018, 0, shared.whitePlasticMat);
      addBox(0.04, 0.052, 0.132, -0.092, 0.026, 0, shared.metalMat);
      addBox(0.04, 0.052, 0.132, 0.092, 0.026, 0, shared.metalMat);
      addBox(0.052, 0.03, 0.052, -0.032, 0.046, 0, shared.ledGreenMat);
      addBox(0.052, 0.03, 0.052, 0.032, 0.046, 0, shared.ledRedMat);
      addBox(0.16, 0.055, 0.115, 0, 0.062, 0, shared.ledClearMat);
      break;
    }
    case 'cap_smd': {
      const sz = part.size ?? 'sm';
      const dim =
        sz === 'xs'
          ? { l: 0.115, w: 0.065, h: 0.048, cap: 0.028 }
          : sz === 'md'
          ? { l: 0.175, w: 0.105, h: 0.072, cap: 0.038 }
          : sz === 'lg'
          ? { l: 0.22, w: 0.135, h: 0.09, cap: 0.044 }
          : { l: 0.14, w: 0.085, h: 0.056, cap: 0.032 };
      addBox(dim.l, dim.h, dim.w, 0, dim.h / 2 + 0.004, 0, shared.ceramicMat);
      addBox(dim.cap, dim.h + 0.004, dim.w + 0.004, -(dim.l / 2 + dim.cap * 0.18), dim.h / 2 + 0.004, 0, shared.metalMat);
      addBox(dim.cap, dim.h + 0.004, dim.w + 0.004, dim.l / 2 + dim.cap * 0.18, dim.h / 2 + 0.004, 0, shared.metalMat);
      break;
    }
    case 'res_smd': {
      const sz = part.size ?? 'md';
      const dim =
        sz === 'xs'
          ? { l: 0.115, w: 0.068, h: 0.042, cap: 0.026 }
          : sz === 'sm'
          ? { l: 0.145, w: 0.086, h: 0.05, cap: 0.032 }
          : { l: 0.18, w: 0.11, h: 0.06, cap: 0.042 };
      addBox(dim.l, dim.h, dim.w, 0, dim.h / 2 + 0.005, 0, shared.epoxyMat);
      addBox(dim.cap, dim.h + 0.004, dim.w + 0.004, -(dim.l / 2 + dim.cap * 0.14), dim.h / 2 + 0.005, 0, shared.metalMat);
      addBox(dim.cap, dim.h + 0.004, dim.w + 0.004, dim.l / 2 + dim.cap * 0.14, dim.h / 2 + 0.005, 0, shared.metalMat);
      if (part.marking) {
        addTopDecal(
          makeLabelTexture(part.marking, { w: 128, h: 64, bg: '#151921', fg: '#e2e8f0', font: 'bold 34px monospace' }),
          dim.l * 0.8,
          dim.w * 0.84,
          dim.h + 0.009
        );
      }
      break;
    }
    case 'res_smd_lg': {
      // Large 1206/2512 dark precision/power resistor for 2x4 array & bottom divider bank
      addBox(0.24, 0.075, 0.145, 0, 0.042, 0, shared.epoxyGlossMat);
      addBox(0.05, 0.079, 0.149, -0.125, 0.042, 0, shared.metalMat);
      addBox(0.05, 0.079, 0.149, 0.125, 0.042, 0, shared.metalMat);
      if (part.marking) {
        addTopDecal(
          makeLabelTexture(part.marking, { w: 128, h: 64, bg: '#12151c', fg: '#e5e7eb', font: 'bold 34px monospace' }),
          0.19,
          0.12,
          0.082
        );
      }
      break;
    }
    case 'diode_sm': {
      addBox(0.22, 0.075, 0.13, 0, 0.044, 0, shared.epoxyGlossMat);
      addBox(0.035, 0.078, 0.134, -0.07, 0.044, 0, shared.metalMat);
      addBox(0.04, 0.04, 0.08, -0.125, 0.024, 0, shared.metalMat);
      addBox(0.04, 0.04, 0.08, 0.125, 0.024, 0, shared.metalMat);
      if (part.marking) {
        addTopDecal(
          makeLabelTexture(part.marking, { w: 128, h: 64, bg: '#12151a', fg: '#cbd5e1', font: 'bold 32px monospace' }),
          0.15,
          0.1,
          0.084
        );
      }
      break;
    }
    case 'tvs_sm': {
      addBox(0.24, 0.085, 0.15, 0, 0.05, 0, shared.epoxyGlossMat);
      addBox(0.028, 0.088, 0.154, -0.075, 0.05, 0, shared.goldMat);
      addBox(0.028, 0.088, 0.154, 0.075, 0.05, 0, shared.goldMat);
      addBox(0.045, 0.045, 0.09, -0.135, 0.026, 0, shared.metalMat);
      addBox(0.045, 0.045, 0.09, 0.135, 0.026, 0, shared.metalMat);
      break;
    }
    case 'fuse_smd': {
      // Gold/yellow SMD fuse E / 630mA (below MRC914)
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.09, 0.2), shared.goldMat);
      body.position.set(0, 0.05, 0);
      g.add(body);
      for (const sx of [-0.2, 0.2]) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.094, 0.204), shared.metalMat);
        cap.position.set(sx, 0.05, 0);
        g.add(cap);
      }
      addTopDecal(
        makeLabelTexture(part.marking || ['E', '630mA'], {
          w: 256,
          h: 128,
          bg: '#d9a520',
          fg: '#1e1b18',
          font: 'bold 40px monospace',
          lineGap: 48,
        }),
        0.31,
        0.16,
        0.098
      );
      break;
    }
  }

  return g;
}

export default function Pcb3dViewer({
  doc,
  isDark,
  onJumpToSheet,
  onInspectComponentInSchematic,
  simState = null,
  onOpenSimulation,
  onToggleSimOverlay,
}: Pcb3dViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [viewMode, setViewMode] = useState<'hardware' | 'diagnostics'>('hardware');
  const [boardSide, setBoardSide] = useState<'controller' | 'power'>('controller');
  const [diagFilter, setDiagFilter] = useState<DiagnosticFilterId>('all');
  const [boardRevision, setBoardRevision] = useState<DiagnosticBoardRevision>('I144-03H3');
  const [diagResults, setDiagResults] = useState<DiagnosticResultsMap>({});
  const [selectedHotspotId, setSelectedHotspotId] = useState<string | null>('P01');
  const [selectedProbePairIdx, setSelectedProbePairIdx] = useState<number>(0);

  const [selectedPartId, setSelectedPartId] = useState<string | null>('u-mcu');
  const [hoverInfo, setHoverInfo] = useState<{ label: string; designator: string } | null>(null);
  const [preset, setPreset] = useState<CameraPresetId>('iso');
  const [explode, setExplode] = useState(0);
  const [showThermalPaste, setShowThermalPaste] = useState(true);
  const [showStatusRings, setShowStatusRings] = useState(false);
  const [showFaultHighlights, setShowFaultHighlights] = useState(true);
  const [dockOpen, setDockOpen] = useState(true);
  const [webglError, setWebglError] = useState<string | null>(null);

  const viewModeRef = useRef<'hardware' | 'diagnostics'>(viewMode);
  useEffect(() => {
    viewModeRef.current = viewMode;
  }, [viewMode]);

  const visibleHotspotIds = useMemo(() => {
    const ids = new Set<string>();
    for (const h of DIAGNOSTIC_HOTSPOTS) {
      if (matchesDiagnosticFilter(h, diagFilter)) ids.add(h.id);
    }
    return ids;
  }, [diagFilter]);

  const readRevisionResults = (rev: DiagnosticBoardRevision): DiagnosticResultsMap => {
    try {
      const raw = window.localStorage.getItem(buildDiagnosticStorageKey(rev));
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch {
      return {};
    }
  };

  useEffect(() => {
    queueMicrotask(() => {
      setDiagResults(readRevisionResults('I144-03H3'));
    });
  }, []);

  const persistDiagResults = (rev: DiagnosticBoardRevision, next: DiagnosticResultsMap) => {
    try {
      window.localStorage.setItem(buildDiagnosticStorageKey(rev), JSON.stringify(next));
    } catch {
      // ignore storage quota errors
    }
  };

  const handleChangeRevision = (rev: DiagnosticBoardRevision) => {
    setBoardRevision(rev);
    setDiagResults(readRevisionResults(rev));
  };

  const handleUpdateDiagStatus = (hotspotId: string, status: DiagnosticResultStatus) => {
    setDiagResults((prev) => {
      const current = prev[hotspotId] || { status: 'untested' as DiagnosticResultStatus, note: '' };
      const next: DiagnosticResultsMap = {
        ...prev,
        [hotspotId]: { ...current, status, updatedAt: new Date().toISOString() },
      };
      persistDiagResults(boardRevision, next);
      return next;
    });
  };

  const handleUpdateDiagNote = (hotspotId: string, note: string) => {
    setDiagResults((prev) => {
      const current = prev[hotspotId] || { status: 'untested' as DiagnosticResultStatus, note: '' };
      const next: DiagnosticResultsMap = {
        ...prev,
        [hotspotId]: { ...current, note, updatedAt: new Date().toISOString() },
      };
      persistDiagResults(boardRevision, next);
      return next;
    });
  };

  const handleResetRevision = () => {
    setDiagResults({});
    persistDiagResults(boardRevision, {});
  };

  const selectedPart = useMemo(
    () => PCB_PARTS.find((p) => p.id === selectedPartId) || null,
    [selectedPartId]
  );

  const linkedDocComp = useMemo(() => {
    if (!selectedPart?.componentId) return null;
    return doc.components[selectedPart.componentId] || null;
  }, [doc.components, selectedPart]);

  const sceneCtrlRef = useRef<{
    setCameraPreset: (id: CameraPresetId) => void;
    flipToSide: (side: 'controller' | 'power') => void;
    focusPart: (part: PcbPartSpec) => void;
    focusHotspot: (h: DiagnosticHotspot, pairIdx?: number) => void;
    setExplodeTarget: (val: number) => void;
    setThermalVisible: (v: boolean) => void;
    setStatusRingsVisible: (v: boolean) => void;
    setFaultHighlightsVisible: (v: boolean) => void;
    setSelectedId: (id: string | null) => void;
    setThemeDark: (dark: boolean) => void;
    syncDiagnostics: (opts: {
      active: boolean;
      visibleIds: Set<string>;
      selectedId: string | null;
      probePairIdx: number;
      results: DiagnosticResultsMap;
    }) => void;
    syncSimulation: (sim: SimVisualState | null) => void;
  } | null>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      const testCanvas = document.createElement('canvas');
      const testGl = testCanvas.getContext('webgl2') || testCanvas.getContext('webgl');
      if (!testGl) {
        queueMicrotask(() => setWebglError('הדפדפן אינו תומך ב-WebGL לצפייה בתלת-ממד.'));
        return;
      }

      const dbg = testGl.getExtension('WEBGL_debug_renderer_info');
      const rendererStr = dbg ? String(testGl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
      const isSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rendererStr);

      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(container.clientWidth || 800, container.clientHeight || 560);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.1;
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const bgHex = isDark ? 0x0b1019 : 0xeef2f6;
      scene.background = new THREE.Color(bgHex);
      scene.fog = new THREE.Fog(bgHex, 20, 42);

      const pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      const envRT = pmrem.fromScene(roomEnv, 0.04);
      scene.environment = envRT.texture;
      scene.environmentIntensity = 0.78;
      roomEnv.dispose();
      pmrem.dispose();

      const camera = new THREE.PerspectiveCamera(
        36,
        (container.clientWidth || 800) / (container.clientHeight || 560),
        0.1,
        100
      );
      camera.position.set(...CAMERA_PRESETS.iso.pos);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.07;
      controls.minDistance = 2.4;
      controls.maxDistance = 19;
      controls.maxPolarAngle = Math.PI;
      controls.target.set(...CAMERA_PRESETS.iso.target);
      controls.update();

      const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x475569, 1.0);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xfff7e6, 2.0);
      keyLight.position.set(7, 12, 6);
      keyLight.castShadow = !isSoftwareGl;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 28;
      const d = 7;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
      scene.add(keyLight);

      const botLight = new THREE.DirectionalLight(0xdbeafe, 1.35);
      botLight.position.set(-6, -11, -4);
      scene.add(botLight);

      // Subtle bench plane beneath PCB
      const floorGeo = new THREE.PlaneGeometry(46, 46);
      const floorMat = new THREE.MeshStandardMaterial({
        color: isDark ? 0x0f1623 : 0xdce3ec,
        roughness: 0.92,
        metalness: 0.0,
      });
      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -2.25;
      floor.receiveShadow = true;
      scene.add(floor);

      const shCanvas = document.createElement('canvas');
      shCanvas.width = 256;
      shCanvas.height = 256;
      const sctx = shCanvas.getContext('2d')!;
      const grad = sctx.createRadialGradient(128, 128, 22, 128, 128, 124);
      grad.addColorStop(0, 'rgba(2, 6, 23, 0.3)');
      grad.addColorStop(0.7, 'rgba(2, 6, 23, 0.08)');
      grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
      sctx.fillStyle = grad;
      sctx.fillRect(0, 0, 256, 256);
      const shTex = new THREE.CanvasTexture(shCanvas);
      const shPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(12.2, 8.2),
        new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false })
      );
      shPlane.rotation.x = -Math.PI / 2;
      shPlane.position.y = -2.24;
      scene.add(shPlane);

      // High-res accurate dual-sided PCB silhouette & textures
      const ctrlTex = createControllerSideTexture();
      const powerTex = createPowerSideTexture();
      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      ctrlTex.anisotropy = maxAniso;
      powerTex.anisotropy = maxAniso;

      const boardEdgeMat = new THREE.MeshStandardMaterial({
        color: 0x3b583e,
        roughness: 0.72,
        metalness: 0.06,
      });
      const boardCtrlMat = new THREE.MeshStandardMaterial({
        map: ctrlTex,
        roughness: 0.36,
        metalness: 0.14,
      });
      const boardPowerMat = new THREE.MeshStandardMaterial({
        map: powerTex,
        roughness: 0.38,
        metalness: 0.14,
      });

      const boardGeo = buildAccuratePcbGeometry();
      const boardMesh = new THREE.Mesh(boardGeo, [boardEdgeMat, boardCtrlMat, boardPowerMat]);
      boardMesh.castShadow = true;
      boardMesh.receiveShadow = true;
      scene.add(boardMesh);

      const shared: SharedPartResources = {
        epoxyMat: new THREE.MeshStandardMaterial({ color: 0x171a21, roughness: 0.54, metalness: 0.06 }),
        epoxyGlossMat: new THREE.MeshStandardMaterial({ color: 0x111419, roughness: 0.32, metalness: 0.08 }),
        metalMat: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.22, metalness: 0.9 }),
        darkMetalMat: new THREE.MeshStandardMaterial({ color: 0x333942, roughness: 0.28, metalness: 0.8 }),
        goldMat: new THREE.MeshStandardMaterial({ color: 0xe0b649, roughness: 0.24, metalness: 0.92 }),
        copperMat: new THREE.MeshStandardMaterial({ color: 0xbe7b46, roughness: 0.32, metalness: 0.85 }),
        solderMat: new THREE.MeshStandardMaterial({ color: 0xc0cad4, roughness: 0.3, metalness: 0.84 }),
        ceramicMat: new THREE.MeshStandardMaterial({ color: 0xa26c3f, roughness: 0.44, metalness: 0.04 }),
        tantalumMat: new THREE.MeshStandardMaterial({ color: 0xe2c374, roughness: 0.46, metalness: 0.05 }),
        whitePlasticMat: new THREE.MeshStandardMaterial({ color: 0xeeece4, roughness: 0.52, metalness: 0.02 }),
        siliconeMat: new THREE.MeshStandardMaterial({
          color: 0xeae6d8,
          roughness: 0.72,
          metalness: 0.0,
          transparent: true,
          opacity: 0.88,
        }),
        ferriteMat: new THREE.MeshStandardMaterial({ color: 0x2f343d, roughness: 0.65, metalness: 0.16 }),
        ferriteLightMat: new THREE.MeshStandardMaterial({ color: 0x8a9199, roughness: 0.58, metalness: 0.22 }),
        aluCanMat: new THREE.MeshStandardMaterial({ color: 0xd9e1e8, roughness: 0.22, metalness: 0.9 }),
        ledClearMat: new THREE.MeshStandardMaterial({
          color: 0xe2e8f0,
          roughness: 0.16,
          metalness: 0.05,
          transparent: true,
          opacity: 0.55,
          depthWrite: false,
        }),
        ledGreenMat: new THREE.MeshStandardMaterial({
          color: 0x16a34a,
          emissive: 0x22c55e,
          emissiveIntensity: 0.55,
          roughness: 0.3,
        }),
        ledRedMat: new THREE.MeshStandardMaterial({
          color: 0xdc2626,
          emissive: 0xef4444,
          emissiveIntensity: 0.3,
          roughness: 0.3,
        }),
        unitBoxGeo: new THREE.BoxGeometry(1, 1, 1),
      };

      const thermalPasteMat = new THREE.MeshStandardMaterial({
        color: 0x9ca1a6,
        roughness: 0.84,
        metalness: 0.02,
      });

      // Stator Phase Wires V (Green), B (White), N (Black XLPE) emerging from left Power Side edge
      const wireDefs = [
        { z: 1.0, color: 0x059669 }, // V - Green
        { z: 0.1, color: 0xf8fafc }, // B - White
        { z: -0.82, color: 0x18181b }, // N - Black
      ];
      for (const wd of wireDefs) {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(-3.62, -PCB_BOARD_T / 2 - 0.03, wd.z),
          new THREE.Vector3(-4.2, -PCB_BOARD_T / 2 - 0.2, wd.z + 0.04),
          new THREE.Vector3(-4.85, -PCB_BOARD_T / 2 - 0.04, wd.z + 0.18),
        ]);
        const wireMat = new THREE.MeshStandardMaterial({ color: wd.color, roughness: 0.5, metalness: 0.04 });
        const wireMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.105, 12, false), wireMat);
        wireMesh.castShadow = true;
        scene.add(wireMesh);
      }

      // FAULT-FLAG-01: Black arching 0 Ω shorting bridge wire on Controller Side connecting PAD_3 <-> PAD_1 over PAD_4
      const bridgeCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-3.98, PCB_BOARD_T / 2 + 0.06, 0.56),
        new THREE.Vector3(-4.04, PCB_BOARD_T / 2 + 0.36, -0.36),
        new THREE.Vector3(-3.98, PCB_BOARD_T / 2 + 0.06, -1.32),
      ]);
      const bridgeMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.42, metalness: 0.15 });
      const bridgeJumperMesh = new THREE.Mesh(new THREE.TubeGeometry(bridgeCurve, 22, 0.058, 10, false), bridgeMat);
      bridgeJumperMesh.castShadow = true;
      bridgeJumperMesh.visible = true;
      scene.add(bridgeJumperMesh);

      // FAULT-FLAG-02: Subtle black scorch / soot tint on white 4-pin JST pins (j-jst-1)
      const scorchMat = new THREE.MeshBasicMaterial({
        color: 0x18100d,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
      });
      const scorchTintMesh = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.18), scorchMat);
      scorchTintMesh.position.set(1.28, PCB_BOARD_T / 2 + 0.18, 2.04);
      scorchTintMesh.visible = true;
      scene.add(scorchTintMesh);

      // Live Simulation 3D Additions (External Ballast 2.2Ω, Bulk Cap 1000µF/A, CAN 120Ω, Status LED glow)
      const simAddedGroup = new THREE.Group();
      scene.add(simAddedGroup);

      // External Ballast Resistor (2.2Ω / 50W gold anodized housing off PAD 1 & PAD 2)
      const ballastGroup = new THREE.Group();
      const ballastMat = new THREE.MeshStandardMaterial({ color: 0xd99b26, roughness: 0.36, metalness: 0.72 });
      const ballastBody = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.42, 1.56), ballastMat);
      ballastBody.position.set(-5.05, PCB_BOARD_T / 2 + 0.21, 0.08);
      ballastBody.castShadow = true;
      ballastGroup.add(ballastBody);
      for (const fz of [-0.55, -0.25, 0.05, 0.35, 0.65]) {
        const fin = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.05, 0.12), ballastMat);
        fin.position.set(-5.05, PCB_BOARD_T / 2 + 0.44, fz);
        ballastGroup.add(fin);
      }
      const bLead1 = new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(-3.98, PCB_BOARD_T / 2 + 0.06, -1.32),
            new THREE.Vector3(-4.52, PCB_BOARD_T / 2 + 0.35, -0.98),
            new THREE.Vector3(-4.72, PCB_BOARD_T / 2 + 0.22, -0.68),
          ]),
          14,
          0.04,
          8,
          false
        ),
        new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.45 })
      );
      const bLead2 = new THREE.Mesh(
        new THREE.TubeGeometry(
          new THREE.CatmullRomCurve3([
            new THREE.Vector3(-3.98, PCB_BOARD_T / 2 + 0.06, 1.46),
            new THREE.Vector3(-4.56, PCB_BOARD_T / 2 + 0.32, 1.15),
            new THREE.Vector3(-4.72, PCB_BOARD_T / 2 + 0.22, 0.85),
          ]),
          14,
          0.04,
          8,
          false
        ),
        new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 })
      );
      ballastGroup.add(bLead1, bLead2);
      ballastGroup.visible = false;
      simAddedGroup.add(ballastGroup);

      // External Bulk Capacitor (1000µF/A blue cylinder near PAD 2/3)
      const extCapGroup = new THREE.Group();
      const extCapBody = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.42, 1.25, 22),
        new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.38, metalness: 0.15 })
      );
      extCapBody.position.set(-4.92, PCB_BOARD_T / 2 + 0.62, 1.86);
      extCapBody.castShadow = true;
      const extCapTop = new THREE.Mesh(
        new THREE.CylinderGeometry(0.39, 0.39, 0.04, 22),
        shared.aluCanMat
      );
      extCapTop.position.set(-4.92, PCB_BOARD_T / 2 + 1.26, 1.86);
      extCapGroup.add(extCapBody, extCapTop);
      extCapGroup.visible = false;
      simAddedGroup.add(extCapGroup);

      // External CAN 120Ω Terminator beside WE 760390014
      const canTermGroup = new THREE.Group();
      const canTermBody = new THREE.Mesh(
        new THREE.BoxGeometry(0.56, 0.26, 0.32),
        new THREE.MeshStandardMaterial({ color: 0x0284c7, roughness: 0.42, metalness: 0.1 })
      );
      canTermBody.position.set(4.82, PCB_BOARD_T / 2 + 0.14, 1.0);
      canTermGroup.add(canTermBody);
      canTermGroup.visible = false;
      simAddedGroup.add(canTermGroup);

      // Live glowing CiA 301 LED bead floating slightly on top of LED_STATUS (3.46, 0.56)
      const simLedMat = new THREE.MeshBasicMaterial({
        color: 0x22c55e,
        transparent: true,
        opacity: 0.95,
      });
      const simLedMesh = new THREE.Mesh(new THREE.SphereGeometry(0.095, 14, 12), simLedMat);
      simLedMesh.position.set(3.46, PCB_BOARD_T / 2 + 0.15, 0.56);
      simLedMesh.visible = false;
      simAddedGroup.add(simLedMesh);

      // Build clickable PCB parts & optional irregular grey thermal paste smears
      const extraTextures: THREE.Texture[] = [];
      const partGroups = new Map<
        string,
        {
          group: THREE.Group;
          baseY: number;
          lift: number;
          spec: PcbPartSpec;
          highlightObj: THREE.Object3D;
          highlightMat: THREE.MeshBasicMaterial;
          highlightBaseY: number;
          isSimHidden: boolean;
          isPulsingHighlight: boolean;
        }
      >();
      const pickMeshes: THREE.Object3D[] = [];
      const thermalPasteItems: Array<{ mesh: THREE.Mesh; baseY: number; lift: number }> = [];
      const tmpBox = new THREE.Box3();
      const tmpSize = new THREE.Vector3();
      const tmpCenter = new THREE.Vector3();

      // Shared tight circular rings for round parts (edge pads & cylindrical e-caps)
      const roundEdgePadRingGeo = new THREE.RingGeometry(0.255, 0.305, 28);
      const roundEcapLgRingGeo = new THREE.RingGeometry(0.5, 0.56, 32);
      const roundEcapSmRingGeo = new THREE.RingGeometry(0.295, 0.345, 28);

      for (const spec of PCB_PARTS) {
        const group = buildCompositePart(spec, shared, extraTextures);
        // Measure exact local footprint BEFORE applying world position/rotation
        tmpBox.setFromObject(group);
        tmpBox.getSize(tmpSize);
        tmpBox.getCenter(tmpCenter);

        const dirY = spec.side === 'controller' ? 1 : -1;
        const baseY = dirY * (PCB_BOARD_T / 2);
        group.position.set(spec.x, baseY, spec.z);
        group.rotation.y = spec.rotY || 0;
        if (spec.side === 'power') {
          group.rotation.x = Math.PI;
        }
        scene.add(group);

        // Realistic irregular grey thermal paste cap over D2PAK MOSFETs (toggleable!)
        if (spec.hasThermalPaste) {
          const pasteShape = new THREE.Shape();
          pasteShape.moveTo(-0.31, -0.22);
          pasteShape.lineTo(0.28, -0.24);
          pasteShape.lineTo(0.32, 0.18);
          pasteShape.lineTo(0.16, 0.25);
          pasteShape.lineTo(-0.27, 0.21);
          pasteShape.closePath();
          const pasteGeo = new THREE.ExtrudeGeometry(pasteShape, {
            depth: 0.055,
            bevelEnabled: true,
            bevelThickness: 0.015,
            bevelSize: 0.015,
            bevelSegments: 2,
          });
          pasteGeo.rotateX(Math.PI / 2);
          const pasteMesh = new THREE.Mesh(pasteGeo, thermalPasteMat);
          const pBaseY = baseY - 0.19;
          pasteMesh.position.set(spec.x, pBaseY, spec.z);
          pasteMesh.rotation.y = spec.rotY || 0;
          scene.add(pasteMesh);
          thermalPasteItems.push({ mesh: pasteMesh, baseY: pBaseY, lift: (spec.explodeLift || 0.3) + 0.38 });
        }

        // Exact rotation-aware footprint highlight (tight ring for round parts, 4-bar perimeter frame for rectangular parts)
        const highlightColor = STATUS_HEX[spec.status] || 0x64748b;
        const highlightMat = new THREE.MeshBasicMaterial({
          color: highlightColor,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.85,
          depthWrite: false,
        });

        let highlightObj: THREE.Object3D;
        let highlightBaseY = baseY;
        const isCircular = spec.kind === 'edge_pad' || spec.kind === 'ecap_lg' || spec.kind === 'ecap_sm';

        if (isCircular) {
          const rGeo =
            spec.kind === 'ecap_lg'
              ? roundEcapLgRingGeo
              : spec.kind === 'ecap_sm'
              ? roundEcapSmRingGeo
              : roundEdgePadRingGeo;
          const ring = new THREE.Mesh(rGeo, highlightMat);
          ring.rotation.x = -Math.PI / 2;
          highlightBaseY = baseY + dirY * 0.018;
          ring.position.set(spec.x, highlightBaseY, spec.z);
          ring.visible = false;
          ring.userData.partId = spec.id;
          scene.add(ring);
          pickMeshes.push(ring);
          highlightObj = ring;
        } else {
          const frame = new THREE.Group();
          const maxSpan = Math.max(tmpSize.x, tmpSize.z, 0.1);
          const margin = maxSpan > 0.45 ? 0.036 : 0.022;
          const barW = maxSpan > 0.5 ? 0.034 : maxSpan > 0.25 ? 0.024 : 0.018;
          const barH = 0.016;
          const fy = 0.016;

          const minX = tmpBox.min.x - margin;
          const maxX = tmpBox.max.x + margin;
          const minZ = tmpBox.min.z - margin;
          const maxZ = tmpBox.max.z + margin;
          const fw = Math.max(maxX - minX, 0.08);
          const fd = Math.max(maxZ - minZ, 0.08);
          const cx = (minX + maxX) * 0.5;
          const cz = (minZ + maxZ) * 0.5;

          const addBar = (bw: number, bd: number, bx: number, bz: number) => {
            const bar = new THREE.Mesh(shared.unitBoxGeo, highlightMat);
            bar.scale.set(bw, barH, bd);
            bar.position.set(bx, fy, bz);
            bar.userData.partId = spec.id;
            frame.add(bar);
            pickMeshes.push(bar);
          };

          // North, South, West, East crisp perimeter bars hugging exact footprint + pins
          addBar(fw + barW, barW, cx, minZ);
          addBar(fw + barW, barW, cx, maxZ);
          addBar(barW, fd, minX, cz);
          addBar(barW, fd, maxX, cz);

          frame.position.set(spec.x, baseY, spec.z);
          frame.rotation.y = spec.rotY || 0;
          if (spec.side === 'power') {
            frame.rotation.x = Math.PI;
          }
          frame.visible = false;
          scene.add(frame);
          highlightObj = frame;
        }

        group.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            obj.userData.partId = spec.id;
            pickMeshes.push(obj);
          }
        });

        partGroups.set(spec.id, {
          group,
          baseY,
          lift: spec.explodeLift || 0.25,
          spec,
          highlightObj,
          highlightMat,
          highlightBaseY,
          isSimHidden: false,
          isPulsingHighlight: false,
        });
      }

      // Build 3D Diagnostic Hotspot Pins + Pulsing Halos + Crisp Label Sprites
      const diagGroup = new THREE.Group();
      diagGroup.visible = false;
      scene.add(diagGroup);
      const hotspotPickMeshes: THREE.Object3D[] = [];
      const hotspotEntries = new Map<
        string,
        {
          spec: DiagnosticHotspot;
          root: THREE.Group;
          halo: THREE.Mesh;
          pinMat: THREE.MeshStandardMaterial;
          haloMat: THREE.MeshBasicMaterial;
          headMat: THREE.MeshStandardMaterial;
          sprite: THREE.Sprite;
          baseColor: number;
          isSelected: boolean;
        }
      >();

      const makeBadgeSpriteTex = (id: string, colorHex: number): THREE.CanvasTexture => {
        const c = document.createElement('canvas');
        c.width = 128;
        c.height = 64;
        const cx = c.getContext('2d')!;
        const hexStr = '#' + colorHex.toString(16).padStart(6, '0');
        cx.fillStyle = hexStr;
        cx.beginPath();
        cx.roundRect(6, 6, 116, 52, 12);
        cx.fill();
        cx.strokeStyle = '#ffffff';
        cx.lineWidth = 4;
        cx.stroke();
        cx.fillStyle = '#ffffff';
        cx.font = 'bold 30px monospace';
        cx.textAlign = 'center';
        cx.textBaseline = 'middle';
        cx.fillText(id, 64, 33);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
      };

      for (const h of DIAGNOSTIC_HOTSPOTS) {
        const dirY = h.side === 'controller' ? 1 : -1;
        const surfY = dirY * (PCB_BOARD_T / 2);
        const stemH = h.yOffset ?? 0.44;
        const root = new THREE.Group();
        root.position.set(h.x, surfY, h.z);

        const haloMat = new THREE.MeshBasicMaterial({
          color: h.colorHex,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.65,
          depthWrite: false,
        });
        const halo = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.34, 28), haloMat);
        halo.rotation.x = -Math.PI / 2;
        halo.position.y = dirY * 0.03;
        halo.userData.hotspotId = h.id;
        root.add(halo);
        hotspotPickMeshes.push(halo);

        const pinMat = new THREE.MeshStandardMaterial({
          color: h.colorHex,
          emissive: h.colorHex,
          emissiveIntensity: 0.45,
          roughness: 0.3,
          metalness: 0.2,
        });
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.018, stemH, 10), pinMat);
        stem.position.y = dirY * (stemH / 2 + 0.02);
        stem.userData.hotspotId = h.id;
        root.add(stem);
        hotspotPickMeshes.push(stem);

        const headMat = new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: h.colorHex,
          emissiveIntensity: 0.85,
          roughness: 0.2,
          metalness: 0.1,
        });
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 12), headMat);
        head.position.y = dirY * (stemH + 0.06);
        head.userData.hotspotId = h.id;
        root.add(head);
        hotspotPickMeshes.push(head);

        const badgeTex = makeBadgeSpriteTex(h.id, h.colorHex);
        extraTextures.push(badgeTex);
        const spriteMat = new THREE.SpriteMaterial({
          map: badgeTex,
          transparent: true,
          depthTest: false,
        });
        const sprite = new THREE.Sprite(spriteMat);
        sprite.scale.set(0.66, 0.33, 1);
        sprite.position.y = dirY * (stemH + 0.32);
        sprite.renderOrder = 20;
        sprite.userData.hotspotId = h.id;
        root.add(sprite);
        hotspotPickMeshes.push(sprite);

        diagGroup.add(root);
        hotspotEntries.set(h.id, {
          spec: h,
          root,
          halo,
          pinMat,
          haloMat,
          headMat,
          sprite,
          baseColor: h.colorHex,
          isSelected: false,
        });
      }

      // Build 3D Fluke Multimeter Probes (RED + & BLACK COM) + Contact Rings + Arch + Value Badge
      const makeTipSpriteTex = (prefix: string, tag: string, bg: string, border: string): THREE.CanvasTexture => {
        const c = document.createElement('canvas');
        c.width = 256;
        c.height = 72;
        const cx = c.getContext('2d')!;
        cx.fillStyle = bg;
        cx.beginPath();
        cx.roundRect(6, 6, 244, 60, 14);
        cx.fill();
        cx.strokeStyle = border;
        cx.lineWidth = 4;
        cx.stroke();
        cx.fillStyle = '#ffffff';
        cx.font = 'bold 26px monospace';
        cx.textAlign = 'center';
        cx.textBaseline = 'middle';
        cx.fillText(`${prefix} ${tag}`, 128, 37);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
      };

      const makeDialSpriteTex = (mode: string, reading: string): THREE.CanvasTexture => {
        const c = document.createElement('canvas');
        c.width = 360;
        c.height = 84;
        const cx = c.getContext('2d')!;
        cx.fillStyle = '#0f172a';
        cx.beginPath();
        cx.roundRect(6, 6, 348, 72, 16);
        cx.fill();
        cx.strokeStyle = '#f59e0b';
        cx.lineWidth = 4;
        cx.stroke();
        cx.fillStyle = '#fbbf24';
        cx.font = 'bold 22px monospace';
        cx.textAlign = 'center';
        cx.textBaseline = 'middle';
        cx.fillText(mode, 180, 28);
        cx.fillStyle = '#e2e8f0';
        cx.font = 'bold 21px sans-serif';
        cx.fillText(reading.slice(0, 26), 180, 56);
        const t = new THREE.CanvasTexture(c);
        t.colorSpace = THREE.SRGBColorSpace;
        return t;
      };

      const buildFlukeProbeMesh = (bodyHex: number, accentHex: number): THREE.Group => {
        const pg = new THREE.Group();
        const bodyMat = new THREE.MeshStandardMaterial({ color: bodyHex, roughness: 0.42, metalness: 0.08 });
        const gripMat = new THREE.MeshStandardMaterial({ color: accentHex, roughness: 0.55, metalness: 0.05 });

        // Sharp stainless needle pointing straight into (0, 0, 0) along +Y handle
        const needle = new THREE.Mesh(new THREE.ConeGeometry(0.03, 0.34, 14), shared.metalMat);
        needle.rotation.x = Math.PI;
        needle.position.y = 0.17;
        pg.add(needle);

        // Steel shaft
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.03, 0.3, 12), shared.metalMat);
        shaft.position.y = 0.48;
        pg.add(shaft);

        // Tapered insulated collar
        const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.05, 0.24, 16), bodyMat);
        collar.position.y = 0.72;
        pg.add(collar);

        // Fluke safety finger guard flange
        const guard = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.06, 20), gripMat);
        guard.position.y = 0.87;
        pg.add(guard);

        // Ergonomic handle barrel
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.092, 0.105, 0.96, 18), bodyMat);
        handle.position.y = 1.38;
        handle.castShadow = true;
        pg.add(handle);

        // Top boot / strain relief
        const boot = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.075, 0.28, 12), gripMat);
        boot.position.y = 1.98;
        pg.add(boot);

        return pg;
      };

      const flukeGroup = new THREE.Group();
      flukeGroup.visible = false;
      diagGroup.add(flukeGroup);

      const redProbeAnchor = new THREE.Group();
      const redProbeModel = buildFlukeProbeMesh(0xdc2626, 0x991b1b);
      redProbeAnchor.add(redProbeModel);
      const redRingMat = new THREE.MeshBasicMaterial({
        color: 0xef4444,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      });
      const redRing = new THREE.Mesh(new THREE.RingGeometry(0.038, 0.072, 24), redRingMat);
      redRing.rotation.x = -Math.PI / 2;
      redProbeAnchor.add(redRing);
      const redTipSpriteMat = new THREE.SpriteMaterial({ transparent: true, depthTest: false });
      const redTipSprite = new THREE.Sprite(redTipSpriteMat);
      redTipSprite.scale.set(0.84, 0.24, 1);
      redTipSprite.renderOrder = 30;
      redProbeAnchor.add(redTipSprite);
      flukeGroup.add(redProbeAnchor);

      const blkProbeAnchor = new THREE.Group();
      const blkProbeModel = buildFlukeProbeMesh(0x1e293b, 0x38bdf8);
      blkProbeAnchor.add(blkProbeModel);
      const blkRingMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
      });
      const blkRing = new THREE.Mesh(new THREE.RingGeometry(0.038, 0.072, 24), blkRingMat);
      blkRing.rotation.x = -Math.PI / 2;
      blkProbeAnchor.add(blkRing);
      const blkTipSpriteMat = new THREE.SpriteMaterial({ transparent: true, depthTest: false });
      const blkTipSprite = new THREE.Sprite(blkTipSpriteMat);
      blkTipSprite.scale.set(0.84, 0.24, 1);
      blkTipSprite.renderOrder = 30;
      blkProbeAnchor.add(blkTipSprite);
      flukeGroup.add(blkProbeAnchor);

      // Connecting arch line between RED & BLACK tips
      const archGeo = new THREE.BufferGeometry();
      archGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(25 * 3), 3));
      const archMat = new THREE.LineBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.92 });
      const archLine = new THREE.Line(archGeo, archMat);
      archLine.renderOrder = 25;
      flukeGroup.add(archLine);

      const dialSpriteMat = new THREE.SpriteMaterial({ transparent: true, depthTest: false });
      const dialSprite = new THREE.Sprite(dialSpriteMat);
      dialSprite.scale.set(1.42, 0.34, 1);
      dialSprite.renderOrder = 32;
      flukeGroup.add(dialSprite);

      let activeRedTex: THREE.CanvasTexture | null = null;
      let activeBlkTex: THREE.CanvasTexture | null = null;
      let activeDialTex: THREE.CanvasTexture | null = null;
      let lastProbeKey = '';

      const redTipGoal = new THREE.Vector3();
      const blkTipGoal = new THREE.Vector3();
      const redTipCur = new THREE.Vector3();
      const blkTipCur = new THREE.Vector3();
      let probeMoving = false;
      let probeDirY = 1;

      const updateFlukeArch = (pRed: THREE.Vector3, pBlk: THREE.Vector3, dirY: number) => {
        const mid = new THREE.Vector3().addVectors(pRed, pBlk).multiplyScalar(0.5);
        const span = pRed.distanceTo(pBlk);
        const lift = dirY * (0.48 + Math.min(span * 0.24, 0.85));
        mid.y += lift;

        const posArr = (archGeo.getAttribute('position') as THREE.BufferAttribute).array as Float32Array;
        const segs = 24;
        for (let i = 0; i <= segs; i++) {
          const t = i / segs;
          const u = 1 - t;
          const x = u * u * pRed.x + 2 * u * t * mid.x + t * t * pBlk.x;
          const y = u * u * pRed.y + 2 * u * t * mid.y + t * t * pBlk.y;
          const z = u * u * pRed.z + 2 * u * t * mid.z + t * t * pBlk.z;
          posArr[i * 3] = x;
          posArr[i * 3 + 1] = y;
          posArr[i * 3 + 2] = z;
        }
        archGeo.getAttribute('position').needsUpdate = true;
        dialSprite.position.set(mid.x, mid.y + dirY * 0.16, mid.z);
      };

      const tmpProbeDir = new THREE.Vector3();
      const tmpUpAxis = new THREE.Vector3(0, 1, 0);

      // Resolves exact world-space metal pin/tab/pad position using Three.js localToWorld
      // so rotated (rotY) and Power-side flipped (rotation.x = PI) components land with 0 error.
      const resolveProbePointWorld = (
        pt: FlukeProbePoint,
        side: PcbSide,
        out: THREE.Vector3
      ): THREE.Vector3 => {
        const dirY = side === 'controller' ? 1 : -1;
        if (pt.partId && pt.local) {
          const entry = partGroups.get(pt.partId);
          if (entry) {
            if (entry.spec.side === side) {
              entry.group.updateMatrixWorld(true);
              out.set(pt.local[0], pt.local[1], pt.local[2]);
              return entry.group.localToWorld(out);
            }
            // Cross-side through-hole edge pad: mirror Y onto the requested board face
            const surfY = dirY * (PCB_BOARD_T / 2);
            return out.set(entry.spec.x + pt.local[0], surfY + dirY * pt.local[1], entry.spec.z + pt.local[2]);
          }
        }
        const surfY = dirY * (PCB_BOARD_T / 2);
        return out.set(pt.x, surfY + dirY * (pt.yOffset ?? 0.045), pt.z);
      };

      const orientProbeOutward = (
        model: THREE.Group,
        tipSprite: THREE.Sprite,
        from: THREE.Vector3,
        other: THREE.Vector3,
        dirY: number
      ) => {
        let dx = from.x - other.x;
        let dz = from.z - other.z;
        const len = Math.hypot(dx, dz);
        if (len < 0.01) {
          dx = 1;
          dz = 0;
        } else {
          dx /= len;
          dz /= len;
        }
        const tiltRad = 0.42; // ~24 deg outward tilt so tips fit tightly between tall connectors
        tmpProbeDir
          .set(dx * Math.sin(tiltRad), dirY * Math.cos(tiltRad), dz * Math.sin(tiltRad))
          .normalize();
        model.quaternion.setFromUnitVectors(tmpUpAxis, tmpProbeDir);
        // Push floating '+' / 'COM' badges outward along probe axis so close SMD pins never overlap
        const badgeOut = len < 0.45 ? 0.56 : 0.42;
        tipSprite.position.set(dx * badgeOut, dirY * 1.18, dz * badgeOut);
      };

      let activeHighlightId: string | null = 'u-mcu';
      let statusRingsVisible = false;
      let faultHighlightsVisible = true;
      let diagnosticsActive = false;
      let activeDiagVisibleIds = new Set<string>(DIAGNOSTIC_HOTSPOTS.map((x) => x.id));
      let activeDiagSelectedId: string | null = 'P01';
      let activeProbePairIdx = 0;
      let activeDiagResults: DiagnosticResultsMap = {};
      let activeSimState: SimVisualState | null = null;

      const applyBoardDimming = (dim: boolean) => {
        const tint = dim ? 0x9aa4b2 : 0xffffff;
        boardCtrlMat.color.setHex(tint);
        boardPowerMat.color.setHex(tint);
      };

      const syncHighlightAndRings = () => {
        const simOn = Boolean(activeSimState && activeSimState.active);
        bridgeJumperMesh.visible = simOn
          ? activeSimState!.bridgeJumperPresent
          : faultHighlightsVisible || diagnosticsActive;
        scorchTintMesh.visible = simOn
          ? activeSimState!.jstSootActive
          : faultHighlightsVisible || diagnosticsActive;
        diagGroup.visible = diagnosticsActive;
        applyBoardDimming(diagnosticsActive);

        ballastGroup.visible = Boolean(simOn && activeSimState!.addedBallast);
        extCapGroup.visible = Boolean(simOn && activeSimState!.addedBulkCap);
        canTermGroup.visible = Boolean(simOn && activeSimState!.addedCanTerm);
        if (simOn && activeSimState!.ledColor !== 'off') {
          simLedMesh.visible = true;
          simLedMat.color.setHex(
            activeSimState!.ledColor === 'green'
              ? 0x22c55e
              : activeSimState!.ledColor === 'red'
              ? 0xef4444
              : 0xf59e0b
          );
        } else {
          simLedMesh.visible = false;
        }

        const simHiddenSet = new Set<string>(simOn ? activeSimState!.hiddenPartIds : []);
        const simHotSet = new Set<string>(simOn ? activeSimState!.hotPartIds : []);
        const simShortSet = new Set<string>(simOn ? activeSimState!.shortedPartIds : []);

        const selectedHotspotPartIds = new Set<string>();
        if (diagnosticsActive && activeDiagSelectedId) {
          const entry = hotspotEntries.get(activeDiagSelectedId);
          if (entry) {
            for (const pid of entry.spec.partIds) selectedHotspotPartIds.add(pid);
          }
        }

        for (const [id, item] of partGroups.entries()) {
          const isSimHidden = simHiddenSet.has(id);
          const isSimShort = simShortSet.has(id);
          const isSimHot = simHotSet.has(id);
          item.group.visible = !isSimHidden;
          item.isSimHidden = isSimHidden;

          const isSel = !diagnosticsActive && id === activeHighlightId;
          const isDiagPart = diagnosticsActive && selectedHotspotPartIds.has(id);
          const isFaultFocus = !diagnosticsActive && Boolean(faultHighlightsVisible && item.spec.isFieldFault);
          const mat = item.highlightMat;

          if (isSimShort || isSimHot) {
            mat.color.setHex(isSimShort ? 0xef4444 : 0xf97316);
            mat.opacity = 0.98;
            item.highlightObj.visible = true;
            item.isPulsingHighlight = true;
          } else if (isSimHidden) {
            mat.color.setHex(0xf59e0b);
            mat.opacity = 0.92;
            item.highlightObj.visible = true;
            item.isPulsingHighlight = false;
          } else if (isDiagPart) {
            // Vivid red for known field-fault parts; electric cyan for healthy/test targets on dimmed board
            mat.color.setHex(item.spec.isFieldFault ? 0xef4444 : 0x38bdf8);
            mat.opacity = 0.96;
            item.highlightObj.visible = true;
            item.isPulsingHighlight = true;
          } else if (isSel) {
            mat.color.setHex(0x2563eb);
            mat.opacity = 0.96;
            item.highlightObj.visible = true;
            item.isPulsingHighlight = false;
          } else if (isFaultFocus) {
            mat.color.setHex(0xdc2626);
            mat.opacity = 0.92;
            item.highlightObj.visible = true;
            item.isPulsingHighlight = true;
          } else {
            mat.color.setHex(STATUS_HEX[item.spec.status] || 0x64748b);
            mat.opacity = 0.58;
            item.highlightObj.visible = !diagnosticsActive && statusRingsVisible;
            item.isPulsingHighlight = false;
          }

          if (isSimHidden) {
            item.highlightObj.position.y = item.highlightBaseY;
          }
        }

        // Sync 3D diagnostic beacons
        for (const [hid, ent] of hotspotEntries.entries()) {
          const visible = diagnosticsActive && activeDiagVisibleIds.has(hid);
          ent.root.visible = visible;
          if (!visible) continue;
          const resStatus = activeDiagResults[hid]?.status || 'untested';
          const color =
            resStatus === 'untested' ? ent.baseColor : RESULT_STATUS_META[resStatus].colorHex;
          ent.isSelected = hid === activeDiagSelectedId;
          ent.pinMat.color.setHex(color);
          ent.pinMat.emissive.setHex(color);
          ent.pinMat.emissiveIntensity = ent.isSelected ? 0.95 : 0.45;
          ent.headMat.emissive.setHex(color);
          ent.headMat.emissiveIntensity = ent.isSelected ? 1.3 : 0.75;
          ent.haloMat.color.setHex(color);
          ent.haloMat.opacity = ent.isSelected ? 0.92 : 0.55;
          const s = ent.isSelected ? 1.24 : 1.0;
          ent.sprite.scale.set(0.66 * s, 0.33 * s, 1);
        }

        // Sync 3D Fluke Multimeter Probes onto active hotspot measurement pair
        const selEntry = activeDiagSelectedId ? hotspotEntries.get(activeDiagSelectedId) : null;
        const pairList: FlukeProbePair[] = selEntry?.spec.flukeProbes || [];
        const safeIdx = pairList.length > 0 ? Math.min(activeProbePairIdx, pairList.length - 1) : 0;
        const activePair = pairList[safeIdx] || null;

        if (diagnosticsActive && selEntry && activePair && selEntry.root.visible) {
          flukeGroup.visible = true;
          const dirY = selEntry.spec.side === 'controller' ? 1 : -1;
          probeDirY = dirY;

          resolveProbePointWorld(activePair.red, selEntry.spec.side, redTipGoal);
          resolveProbePointWorld(activePair.black, selEntry.spec.side, blkTipGoal);

          const key = `${selEntry.spec.id}:${activePair.id}`;
          if (key !== lastProbeKey) {
            const firstSnap = lastProbeKey === '';
            lastProbeKey = key;

            if (activeRedTex) activeRedTex.dispose();
            activeRedTex = makeTipSpriteTex('+', activePair.red.shortTag, '#b91c1c', '#fecaca');
            redTipSpriteMat.map = activeRedTex;
            redTipSpriteMat.needsUpdate = true;

            if (activeBlkTex) activeBlkTex.dispose();
            activeBlkTex = makeTipSpriteTex('COM', activePair.black.shortTag, '#0f172a', '#38bdf8');
            blkTipSpriteMat.map = activeBlkTex;
            blkTipSpriteMat.needsUpdate = true;

            if (activeDialTex) activeDialTex.dispose();
            activeDialTex = makeDialSpriteTex(activePair.dialMode, activePair.expectedRead);
            dialSpriteMat.map = activeDialTex;
            dialSpriteMat.needsUpdate = true;

            orientProbeOutward(redProbeModel, redTipSprite, redTipGoal, blkTipGoal, dirY);
            orientProbeOutward(blkProbeModel, blkTipSprite, blkTipGoal, redTipGoal, dirY);
            redRing.position.y = dirY * 0.006;
            blkRing.position.y = dirY * 0.006;

            if (firstSnap || isSoftwareGl) {
              redTipCur.copy(redTipGoal);
              blkTipCur.copy(blkTipGoal);
              redProbeAnchor.position.copy(redTipCur);
              blkProbeAnchor.position.copy(blkTipCur);
              updateFlukeArch(redTipCur, blkTipCur, dirY);
              probeMoving = false;
            } else {
              probeMoving = true;
            }
          } else {
            // Re-sync orientation & position when explode changes while staying on same probe pair
            orientProbeOutward(redProbeModel, redTipSprite, redTipGoal, blkTipGoal, dirY);
            orientProbeOutward(blkProbeModel, blkTipSprite, blkTipGoal, redTipGoal, dirY);
            if (!probeMoving) {
              redTipCur.copy(redTipGoal);
              blkTipCur.copy(blkTipGoal);
              redProbeAnchor.position.copy(redTipCur);
              blkProbeAnchor.position.copy(blkTipCur);
              updateFlukeArch(redTipCur, blkTipCur, dirY);
            }
          }
        } else {
          flukeGroup.visible = false;
          probeMoving = false;
        }
      };
      syncHighlightAndRings();

      let rafId = 0;
      let timerId = 0;
      let disposed = false;
      let pendingRender = false;
      let explodeTarget = 0;
      let explodeCurrent = 0;

      const camGoalPos = new THREE.Vector3(...CAMERA_PRESETS.iso.pos);
      const camGoalTarget = new THREE.Vector3(...CAMERA_PRESETS.iso.target);
      let isTransitioning = false;
      let prevTime = performance.now();

      const raycaster = new THREE.Raycaster();
      const pointer = new THREE.Vector2();

      const updateExplodePositions = (val: number) => {
        for (const item of partGroups.values()) {
          const dirY = item.spec.side === 'controller' ? 1 : -1;
          const dy = dirY * item.lift * val * 1.45;
          item.group.position.y = item.baseY + dy;
          item.highlightObj.position.y = item.isSimHidden ? item.highlightBaseY : item.highlightBaseY + dy;
        }
        for (const tp of thermalPasteItems) {
          tp.mesh.position.y = tp.baseY - tp.lift * val * 1.45;
        }
        if (diagnosticsActive && flukeGroup.visible && activeDiagSelectedId) {
          const selEntry = hotspotEntries.get(activeDiagSelectedId);
          const pairList = selEntry?.spec.flukeProbes || [];
          const activePair = pairList[Math.min(activeProbePairIdx, Math.max(pairList.length - 1, 0))];
          if (selEntry && activePair) {
            resolveProbePointWorld(activePair.red, selEntry.spec.side, redTipGoal);
            resolveProbePointWorld(activePair.black, selEntry.spec.side, blkTipGoal);
            redTipCur.copy(redTipGoal);
            blkTipCur.copy(blkTipGoal);
            redProbeAnchor.position.copy(redTipCur);
            blkProbeAnchor.position.copy(blkTipCur);
            updateFlukeArch(redTipCur, blkTipCur, probeDirY);
          }
        }
      };

      const renderFrame = () => {
        if (disposed) return;
        pendingRender = false;

        const now = performance.now();
        const dt = Math.min((now - prevTime) / 1000, 0.05);
        prevTime = now;

        let keepGoing = false;

        if (isTransitioning) {
          camera.position.x = THREE.MathUtils.damp(camera.position.x, camGoalPos.x, 7.5, dt);
          camera.position.y = THREE.MathUtils.damp(camera.position.y, camGoalPos.y, 7.5, dt);
          camera.position.z = THREE.MathUtils.damp(camera.position.z, camGoalPos.z, 7.5, dt);
          controls.target.x = THREE.MathUtils.damp(controls.target.x, camGoalTarget.x, 7.5, dt);
          controls.target.y = THREE.MathUtils.damp(controls.target.y, camGoalTarget.y, 7.5, dt);
          controls.target.z = THREE.MathUtils.damp(controls.target.z, camGoalTarget.z, 7.5, dt);
          if (
            camera.position.distanceTo(camGoalPos) < 0.03 &&
            controls.target.distanceTo(camGoalTarget) < 0.02
          ) {
            isTransitioning = false;
          } else {
            keepGoing = true;
          }
        }

        if (Math.abs(explodeCurrent - explodeTarget) > 0.002) {
          explodeCurrent = THREE.MathUtils.damp(explodeCurrent, explodeTarget, 8.5, dt);
          updateExplodePositions(explodeCurrent);
          keepGoing = true;
        } else if (explodeCurrent !== explodeTarget) {
          explodeCurrent = explodeTarget;
          updateExplodePositions(explodeCurrent);
        }

        if (controls.update()) {
          keepGoing = true;
        }

        if (probeMoving && flukeGroup.visible) {
          redTipCur.x = THREE.MathUtils.damp(redTipCur.x, redTipGoal.x, 10, dt);
          redTipCur.y = THREE.MathUtils.damp(redTipCur.y, redTipGoal.y, 10, dt);
          redTipCur.z = THREE.MathUtils.damp(redTipCur.z, redTipGoal.z, 10, dt);
          blkTipCur.x = THREE.MathUtils.damp(blkTipCur.x, blkTipGoal.x, 10, dt);
          blkTipCur.y = THREE.MathUtils.damp(blkTipCur.y, blkTipGoal.y, 10, dt);
          blkTipCur.z = THREE.MathUtils.damp(blkTipCur.z, blkTipGoal.z, 10, dt);
          redProbeAnchor.position.copy(redTipCur);
          blkProbeAnchor.position.copy(blkTipCur);
          updateFlukeArch(redTipCur, blkTipCur, probeDirY);
          if (redTipCur.distanceTo(redTipGoal) < 0.012 && blkTipCur.distanceTo(blkTipGoal) < 0.012) {
            redTipCur.copy(redTipGoal);
            blkTipCur.copy(blkTipGoal);
            redProbeAnchor.position.copy(redTipCur);
            blkProbeAnchor.position.copy(blkTipCur);
            updateFlukeArch(redTipCur, blkTipCur, probeDirY);
            probeMoving = false;
          } else {
            keepGoing = true;
          }
        }

        // Gentle pulsing halo, probe contact-ring & active fault/diagnostic footprint frames on hardware WebGL
        if ((diagnosticsActive || faultHighlightsVisible || activeSimState?.active) && !isSoftwareGl) {
          const t = now * 0.004;
          let anyPulse = false;
          for (const item of partGroups.values()) {
            if (!item.highlightObj.visible || !item.isPulsingHighlight) continue;
            const wave = 0.5 + 0.5 * Math.sin(t * 1.25);
            item.highlightMat.opacity = 0.62 + wave * 0.36;
            anyPulse = true;
          }
          if (diagnosticsActive) {
            for (const ent of hotspotEntries.values()) {
              if (!ent.root.visible) continue;
              const wave = 0.5 + 0.5 * Math.sin(t + (ent.isSelected ? 0 : ent.spec.x));
              const sc = ent.isSelected ? 1.15 + wave * 0.45 : 0.92 + wave * 0.25;
              ent.halo.scale.set(sc, sc, 1);
              ent.haloMat.opacity = ent.isSelected ? 0.5 + wave * 0.45 : 0.3 + wave * 0.32;
            }
            if (flukeGroup.visible) {
              const pWave = 0.5 + 0.5 * Math.sin(t * 1.45);
              const rSc = 0.92 + pWave * 0.42;
              redRing.scale.set(rSc, rSc, 1);
              blkRing.scale.set(rSc, rSc, 1);
              redRingMat.opacity = 0.55 + pWave * 0.45;
              blkRingMat.opacity = 0.55 + pWave * 0.45;
            }
            anyPulse = true;
          }
          if (anyPulse) keepGoing = true;
        }

        // Live blinking Status LED on hardware GPU while simulation is active
        if (activeSimState?.active && !isSoftwareGl && simLedMesh.visible) {
          const pat = activeSimState.ledPattern;
          const phase = now % 1400;
          let lit = true;
          if (pat === 'blink_2_5hz') lit = phase % 400 < 200;
          else if (pat === 'single_flash') lit = phase < 200;
          else if (pat === 'double_flash') lit = phase < 200 || (phase >= 400 && phase < 600);
          else if (pat === 'triple_flash') lit = phase < 200 || (phase >= 400 && phase < 600) || (phase >= 800 && phase < 1000);
          else if (pat === 'flicker') lit = phase % 100 < 50;
          simLedMat.opacity = lit ? 0.98 : 0.14;
          const ls = lit ? 1.15 : 0.72;
          simLedMesh.scale.set(ls, ls, ls);
          keepGoing = true;
        }

        renderer.render(scene, camera);

        if (keepGoing) {
          if (isSoftwareGl) {
            const gl = renderer.getContext() as WebGL2RenderingContext;
            const sync =
              typeof gl.fenceSync === 'function' ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
            const poll = () => {
              if (disposed) return;
              if (sync) {
                const status = gl.clientWaitSync(sync, 0, 0);
                if (status === gl.TIMEOUT_EXPIRED) {
                  timerId = window.setTimeout(poll, 16);
                  return;
                }
                gl.deleteSync(sync);
              }
              requestRender();
            };
            timerId = window.setTimeout(poll, 16);
          } else {
            requestRender();
          }
        }
      };

      const requestRender = () => {
        if (disposed || pendingRender) return;
        pendingRender = true;
        rafId = window.requestAnimationFrame(renderFrame);
      };

      controls.addEventListener('change', requestRender);
      controls.addEventListener('start', () => {
        isTransitioning = false;
      });

      let downPos = { x: 0, y: 0 };
      let lastHoverTs = 0;

      const pickHotspotAt = (clientX: number, clientY: number): DiagnosticHotspot | null => {
        if (!diagnosticsActive) return null;
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(hotspotPickMeshes, false);
        for (const h of hits) {
          const hid = h.object.userData.hotspotId as string | undefined;
          if (hid) {
            const ent = hotspotEntries.get(hid);
            if (ent && ent.root.visible) return ent.spec;
          }
        }
        return null;
      };

      const pickAt = (clientX: number, clientY: number): PcbPartSpec | null => {
        const rect = renderer.domElement.getBoundingClientRect();
        pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
        pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
        raycaster.setFromCamera(pointer, camera);
        const hits = raycaster.intersectObjects(pickMeshes, false);
        for (const h of hits) {
          if (!h.object.visible) continue;
          const partId = h.object.userData.partId as string | undefined;
          if (partId) {
            const entry = partGroups.get(partId);
            if (entry) return entry.spec;
          }
        }
        return null;
      };

      const onPointerDown = (e: PointerEvent) => {
        downPos = { x: e.clientX, y: e.clientY };
      };
      const onPointerUp = (e: PointerEvent) => {
        if (Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 6) return;
        const hHit = pickHotspotAt(e.clientX, e.clientY);
        if (hHit) {
          setSelectedHotspotId(hHit.id);
          setSelectedProbePairIdx(0);
          setBoardSide(hHit.side);
          activeDiagSelectedId = hHit.id;
          activeProbePairIdx = 0;
          const dirY = hHit.side === 'controller' ? 1 : -1;
          camGoalTarget.set(hHit.x, dirY * 0.3, hHit.z);
          camGoalPos.set(hHit.x + 1.1, dirY * 4.1, hHit.z + (hHit.z < 0 ? -2.7 : 2.7));
          isTransitioning = true;
          syncHighlightAndRings();
          requestRender();
          return;
        }
        if (diagnosticsActive) return;
        const hit = pickAt(e.clientX, e.clientY);
        if (hit) {
          setSelectedPartId(hit.id);
          activeHighlightId = hit.id;
          syncHighlightAndRings();
          requestRender();
        }
      };
      const onPointerMove = (e: PointerEvent) => {
        const now = performance.now();
        if (now - lastHoverTs < 65) return;
        lastHoverTs = now;
        if (diagnosticsActive) {
          const hHit = pickHotspotAt(e.clientX, e.clientY);
          renderer.domElement.style.cursor = hHit ? 'pointer' : 'grab';
          setHoverInfo(hHit ? { label: hHit.title, designator: hHit.id } : null);
          return;
        }
        const hit = pickAt(e.clientX, e.clientY);
        renderer.domElement.style.cursor = hit ? 'pointer' : 'grab';
        if (hit) {
          setHoverInfo({ label: hit.label, designator: hit.designator });
        } else {
          setHoverInfo(null);
        }
      };

      renderer.domElement.addEventListener('pointerdown', onPointerDown);
      renderer.domElement.addEventListener('pointerup', onPointerUp);
      renderer.domElement.addEventListener('pointermove', onPointerMove);

      const onResize = () => {
        if (!container || disposed) return;
        const cw = container.clientWidth || 800;
        const ch = container.clientHeight || 560;
        camera.aspect = cw / ch;
        camera.updateProjectionMatrix();
        renderer.setSize(cw, ch);
        requestRender();
      };
      window.addEventListener('resize', onResize);
      const ro = new ResizeObserver(onResize);
      ro.observe(container);

      sceneCtrlRef.current = {
        setCameraPreset: (id) => {
          const p = CAMERA_PRESETS[id];
          camGoalPos.set(...p.pos);
          camGoalTarget.set(...p.target);
          isTransitioning = true;
          requestRender();
        },
        flipToSide: (side) => {
          const targetPreset = side === 'power' ? CAMERA_PRESETS.power : CAMERA_PRESETS.controller;
          camGoalPos.set(...targetPreset.pos);
          camGoalTarget.set(...targetPreset.target);
          isTransitioning = true;
          requestRender();
        },
        focusPart: (part) => {
          const dirY = part.side === 'controller' ? 1 : -1;
          camGoalTarget.set(part.x, dirY * 0.25, part.z);
          camGoalPos.set(part.x + 1.2, dirY * 3.8, part.z + (part.z < 0 ? -2.4 : 2.4));
          isTransitioning = true;
          requestRender();
        },
        focusHotspot: (h, pairIdx = 0) => {
          const dirY = h.side === 'controller' ? 1 : -1;
          const pair = h.flukeProbes?.[pairIdx] || h.flukeProbes?.[0];
          let tx = h.x;
          let tz = h.z;
          let span = 0;
          if (pair) {
            const pR = resolveProbePointWorld(pair.red, h.side, new THREE.Vector3());
            const pB = resolveProbePointWorld(pair.black, h.side, new THREE.Vector3());
            tx = (pR.x + pB.x) * 0.5;
            tz = (pR.z + pB.z) * 0.5;
            span = Math.hypot(pR.x - pB.x, pR.z - pB.z);
          }
          const distScale = Math.max(0.85, Math.min(1.8, 0.85 + span * 0.3));
          camGoalTarget.set(tx, dirY * 0.28, tz);
          camGoalPos.set(
            tx + 0.95 * distScale,
            dirY * 3.55 * distScale,
            tz + (tz < 0 ? -2.35 : 2.35) * distScale
          );
          isTransitioning = true;
          requestRender();
        },
        setExplodeTarget: (val) => {
          explodeTarget = val;
          requestRender();
        },
        setThermalVisible: (v) => {
          for (const tp of thermalPasteItems) tp.mesh.visible = v;
          requestRender();
        },
        setStatusRingsVisible: (v) => {
          statusRingsVisible = v;
          syncHighlightAndRings();
          requestRender();
        },
        setFaultHighlightsVisible: (v) => {
          faultHighlightsVisible = v;
          syncHighlightAndRings();
          requestRender();
        },
        setSelectedId: (id) => {
          activeHighlightId = id;
          syncHighlightAndRings();
          requestRender();
        },
        setThemeDark: (dark) => {
          const nextBg = dark ? 0x0b1019 : 0xeef2f6;
          scene.background = new THREE.Color(nextBg);
          scene.fog = new THREE.Fog(nextBg, 20, 42);
          floorMat.color.setHex(dark ? 0x0f1623 : 0xdce3ec);
          requestRender();
        },
        syncDiagnostics: ({ active, visibleIds, selectedId, probePairIdx, results }) => {
          diagnosticsActive = active;
          activeDiagVisibleIds = visibleIds;
          activeDiagSelectedId = selectedId;
          activeProbePairIdx = probePairIdx;
          activeDiagResults = results;
          syncHighlightAndRings();
          requestRender();
        },
        syncSimulation: (sim) => {
          activeSimState = sim;
          syncHighlightAndRings();
          requestRender();
        },
      };

      requestRender();

      return () => {
        disposed = true;
        window.cancelAnimationFrame(rafId);
        window.clearTimeout(timerId);
        ro.disconnect();
        window.removeEventListener('resize', onResize);
        renderer.domElement.removeEventListener('pointerdown', onPointerDown);
        renderer.domElement.removeEventListener('pointerup', onPointerUp);
        renderer.domElement.removeEventListener('pointermove', onPointerMove);
        controls.dispose();
        const disposedGeos = new Set<THREE.BufferGeometry>();
        const disposedMats = new Set<THREE.Material>();
        scene.traverse((obj) => {
          const anyObj = obj as THREE.Mesh | THREE.Line | THREE.Sprite;
          if ((obj as THREE.Mesh).isMesh || (obj as THREE.Line).isLine) {
            const geom = (anyObj as THREE.Mesh | THREE.Line).geometry;
            if (geom && !disposedGeos.has(geom)) {
              disposedGeos.add(geom);
              geom.dispose();
            }
          }
          if ((obj as THREE.Mesh).isMesh || (obj as THREE.Line).isLine || (obj as THREE.Sprite).isSprite) {
            const rawMat = anyObj.material;
            const mats = Array.isArray(rawMat) ? rawMat : [rawMat];
            for (const m of mats) {
              if (m && !disposedMats.has(m)) {
                disposedMats.add(m);
                m.dispose();
              }
            }
          }
        });
        if (activeRedTex) activeRedTex.dispose();
        if (activeBlkTex) activeBlkTex.dispose();
        if (activeDialTex) activeDialTex.dispose();
        for (const t of extraTextures) t.dispose();
        ctrlTex.dispose();
        powerTex.dispose();
        shTex.dispose();
        envRT.dispose();
        renderer.dispose();
        sceneCtrlRef.current = null;
      };
    } catch {
      queueMicrotask(() => setWebglError('לא ניתן לאתחל את תצוגת ה-3D בדפדפן זה.'));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    sceneCtrlRef.current?.setThemeDark(isDark);
  }, [isDark]);

  useEffect(() => {
    sceneCtrlRef.current?.setExplodeTarget(explode);
  }, [explode]);

  useEffect(() => {
    sceneCtrlRef.current?.setThermalVisible(showThermalPaste);
  }, [showThermalPaste]);

  useEffect(() => {
    sceneCtrlRef.current?.setStatusRingsVisible(showStatusRings);
  }, [showStatusRings]);

  useEffect(() => {
    sceneCtrlRef.current?.setFaultHighlightsVisible(showFaultHighlights);
  }, [showFaultHighlights]);

  useEffect(() => {
    sceneCtrlRef.current?.setSelectedId(selectedPartId);
  }, [selectedPartId]);

  useEffect(() => {
    sceneCtrlRef.current?.syncDiagnostics({
      active: viewMode === 'diagnostics',
      visibleIds: visibleHotspotIds,
      selectedId: selectedHotspotId,
      probePairIdx: selectedProbePairIdx,
      results: diagResults,
    });
  }, [viewMode, visibleHotspotIds, selectedHotspotId, selectedProbePairIdx, diagResults]);

  useEffect(() => {
    sceneCtrlRef.current?.syncSimulation(simState || null);
  }, [simState]);

  const handlePresetClick = (id: CameraPresetId) => {
    setPreset(id);
    if (id === 'power') setBoardSide('power');
    if (id === 'controller') setBoardSide('controller');
    sceneCtrlRef.current?.setCameraPreset(id);
  };

  const handleFlipBoard = () => {
    const nextSide = boardSide === 'controller' ? 'power' : 'controller';
    setBoardSide(nextSide);
    setPreset(nextSide);
    sceneCtrlRef.current?.flipToSide(nextSide);
  };

  const handleSelectHotspot = (hotspot: DiagnosticHotspot) => {
    setSelectedHotspotId(hotspot.id);
    setSelectedProbePairIdx(0);
    setBoardSide(hotspot.side);
    setPreset(hotspot.side);
    sceneCtrlRef.current?.focusHotspot(hotspot, 0);
  };

  const handleSelectProbePair = (idx: number) => {
    setSelectedProbePairIdx(idx);
    const target = DIAGNOSTIC_HOTSPOTS.find((h) => h.id === selectedHotspotId) || DIAGNOSTIC_HOTSPOTS[0];
    setBoardSide(target.side);
    sceneCtrlRef.current?.focusHotspot(target, idx);
  };

  const handleToggleViewMode = (mode: 'hardware' | 'diagnostics') => {
    setViewMode(mode);
    if (mode === 'diagnostics') {
      const target = DIAGNOSTIC_HOTSPOTS.find((h) => h.id === selectedHotspotId) || DIAGNOSTIC_HOTSPOTS[0];
      setBoardSide(target.side);
      sceneCtrlRef.current?.focusHotspot(target, selectedProbePairIdx);
    }
  };

  const activeDiagHotspot = useMemo(
    () => DIAGNOSTIC_HOTSPOTS.find((h) => h.id === selectedHotspotId) || DIAGNOSTIC_HOTSPOTS[0],
    [selectedHotspotId]
  );
  const activeDiagPair =
    activeDiagHotspot.flukeProbes?.[Math.min(selectedProbePairIdx, Math.max(0, (activeDiagHotspot.flukeProbes?.length || 1) - 1))] || null;

  return (
    <div className="space-y-3">
      {/* Compact Controls Header Strip */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-4 py-3 space-y-2.5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              מודל תלת-ממד אינטראקטיבי — Crouzet SQ75 / SMi22 (80350001)
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono" dir="ltr">
              Controller Side: {doc.controllerLabel} (+Y) · Power Side: {boardRevision} (-Y)
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Mode Toggle: Hardware vs Diagnostics */}
            <div className="inline-flex rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 p-0.5 text-xs">
              <button
                type="button"
                onClick={() => handleToggleViewMode('hardware')}
                className={`px-3 py-1.5 rounded-md font-medium flex items-center gap-1.5 transition-colors ${
                  viewMode === 'hardware'
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                <Wrench className="w-3.5 h-3.5" />
                רגיל (Hardware)
              </button>
              <button
                type="button"
                onClick={() => handleToggleViewMode('diagnostics')}
                className={`px-3 py-1.5 rounded-md font-medium flex items-center gap-1.5 transition-colors ${
                  viewMode === 'diagnostics'
                    ? 'bg-red-700 text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-red-700 dark:hover:text-red-400'
                }`}
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                תקלות ובדיקות (Diagnostics)
              </button>
            </div>

            {/* Smooth 180° Flip Board Button */}
            <button
              type="button"
              onClick={handleFlipBoard}
              className="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-medium text-slate-800 dark:text-slate-100 flex items-center gap-1.5 transition-colors"
            >
              <FlipVertical2 className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              <span>
                הפוך ל{boardSide === 'controller' ? 'צד כוח (I144-03H3/H1)' : 'צד בקר (79513240-O)'}
              </span>
            </button>
          </div>
        </div>

        {/* Filter Chips Bar (Diagnostics Mode) */}
        {viewMode === 'diagnostics' && (
          <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100 dark:border-slate-800">
            {DIAGNOSTIC_FILTERS.map((f) => {
              const active = diagFilter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setDiagFilter(f.id)}
                  className={`px-2.5 py-1 rounded-md border text-[11px] font-medium flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                    active
                      ? f.activeClass
                      : 'bg-white dark:bg-slate-800/70 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'
                  }`}
                >
                  <span className={`w-2 h-2 rounded-full ${active ? 'bg-white' : f.dotClass}`} />
                  {f.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Permanent Safety Banner (Diagnostics Mode) */}
      {viewMode === 'diagnostics' && (
        <div className="rounded-lg border border-red-300 dark:border-red-900 bg-red-50 dark:bg-red-950/60 px-4 py-2.5 flex items-start gap-2.5 text-xs text-red-900 dark:text-red-200">
          <AlertTriangle className="w-4 h-4 text-red-700 dark:text-red-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">
            <strong>אזהרת בטיחות לפני בדיקה: </strong>
            חובה להסיר את הגשר המקצר (<span className="font-mono font-bold" dir="ltr">0 Ω</span>) בין פד{' '}
            <span className="font-mono font-bold" dir="ltr">3</span> לפד{' '}
            <span className="font-mono font-bold" dir="ltr">1</span> לפני כל מדידה או חיבור מתח. הדלקה ראשונה רק עם ספק מוגבל זרם (
            <span className="font-mono font-bold" dir="ltr">24V</span>, הגבלת{' '}
            <span className="font-mono font-bold" dir="ltr">0.5A–1A</span>).
          </p>
        </div>
      )}

      {/* Compact Live Simulation Sync Banner */}
      {simState && (
        <div className="rounded-lg border border-blue-300 dark:border-blue-800 bg-blue-50 dark:bg-blue-950/50 px-4 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-blue-950 dark:text-blue-100">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                simState.ledColor === 'green'
                  ? 'bg-emerald-500'
                  : simState.ledColor === 'red'
                  ? 'bg-red-500'
                  : simState.ledColor === 'amber'
                  ? 'bg-amber-500'
                  : 'bg-slate-400'
              }`}
            />
            <strong>סימולציה חיה מחוברת ל-3D:</strong>
            <span className="font-mono font-bold" dir="ltr">
              {simState.vinActual.toFixed(1)}V · {simState.currentDrawA.toFixed(2)}A
              {simState.currentLimited ? ' (CC)' : ''}
            </span>
            <span className="text-blue-800 dark:text-blue-300">
              {simState.hiddenPartIds.length > 0 && `הוסרו ${simState.hiddenPartIds.length} רכיבים (מסומנים בכתום) · `}
              {simState.shortedPartIds.length > 0 && `קצר מסומן באדום · `}
              {simState.ledLabelHe}
            </span>
          </div>
          <div className="flex items-center gap-2">
            {onOpenSimulation && (
              <button
                type="button"
                onClick={onOpenSimulation}
                className="px-2.5 py-1 rounded bg-blue-700 hover:bg-blue-800 text-white text-[11px] font-medium"
              >
                שנה סימולציה
              </button>
            )}
            {onToggleSimOverlay && (
              <button
                type="button"
                onClick={() => onToggleSimOverlay(false)}
                className="px-2 py-1 rounded border border-blue-300 dark:border-blue-700 text-[11px] hover:bg-blue-100 dark:hover:bg-blue-900"
              >
                נתק מ-3D
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Layout: 3D Stage + Optional Diagnostics Side Drawer */}
      <div className="flex flex-col lg:flex-row gap-3 items-stretch">
        <div className="relative flex-1 min-w-0 h-[calc(100vh-238px)] min-h-[540px] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-[#eef2f6] dark:bg-[#0b1019]">
          {webglError ? (
            <div className="w-full h-full flex items-center justify-center p-8 text-center">
              <div className="max-w-md space-y-2">
                <AlertTriangle className="w-8 h-8 text-amber-600 mx-auto" />
                <div className="text-sm font-semibold text-slate-900 dark:text-white">{webglError}</div>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  ניתן להמשיך לעבוד באופן מלא עם השרטוטים הדו-ממדיים (8 גיליונות) וטבלאות האימות.
                </p>
              </div>
            </div>
          ) : (
            <div ref={containerRef} className="w-full h-full" />
          )}

          {/* Lightweight Hover Label */}
          {hoverInfo && !webglError && (
            <div className="absolute top-3 left-3 pointer-events-none px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs shadow-sm">
              <span className="font-mono font-bold text-blue-700 dark:text-blue-400" dir="ltr">
                {hoverInfo.designator}
              </span>
              <span className="mx-1.5 text-slate-300 dark:text-slate-600">·</span>
              <span className="text-slate-800 dark:text-slate-200">{hoverInfo.label}</span>
            </div>
          )}

          {/* Compact Fluke Probe Legend Strip (Diagnostics Mode, no backdrop-blur) */}
          {viewMode === 'diagnostics' && activeDiagPair && !webglError && (
            <div className="absolute top-3 right-3 max-w-[calc(100%-24px)] rounded-lg border border-amber-400/80 dark:border-amber-600/80 bg-white dark:bg-slate-900 px-3 py-2 shadow-md text-[11px] space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="font-mono font-bold text-slate-900 dark:text-white" dir="ltr">
                  {activeDiagHotspot.id}
                </span>
                <span className="px-1.5 py-0.5 rounded bg-amber-500 text-slate-950 font-mono text-[10px] font-bold" dir="ltr">
                  {activeDiagPair.dialMode}
                </span>
                <span className="font-semibold text-emerald-700 dark:text-emerald-400 font-mono" dir="ltr">
                  {activeDiagPair.expectedRead}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2.5 text-[10px]">
                <span className="flex items-center gap-1 text-red-700 dark:text-red-300 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-red-600 inline-block" />
                  + אדום: <strong className="font-mono" dir="ltr">{activeDiagPair.red.shortTag}</strong>
                </span>
                <span className="flex items-center gap-1 text-slate-800 dark:text-slate-200 font-medium">
                  <span className="w-2.5 h-2.5 rounded-full bg-slate-900 border border-sky-400 inline-block" />
                  COM שחור: <strong className="font-mono" dir="ltr">{activeDiagPair.black.shortTag}</strong>
                </span>
              </div>
            </div>
          )}

          {/* Selected Component Detail Card (Hardware Mode only) */}
          {viewMode === 'hardware' && selectedPart && !webglError && (
            <div className="absolute top-3 right-3 w-[290px] max-w-[calc(100%-24px)] rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-3.5 shadow-md space-y-2.5">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400" dir="ltr">
                    {selectedPart.designator} · {selectedPart.side === 'power' ? 'POWER SIDE (-Y)' : 'CONTROLLER SIDE (+Y)'}
                  </div>
                  <div className="text-xs font-bold text-slate-900 dark:text-white leading-snug mt-0.5">
                    {selectedPart.label}
                  </div>
                <div className={`text-[11px] font-medium mt-0.5 ${STATUS_META[selectedPart.status].textClass}`}>
                  {STATUS_META[selectedPart.status].glyph} {STATUS_META[selectedPart.status].labelHe} ({selectedPart.status})
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPartId(null)}
                className="p-1 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                aria-label="סגור חלונית רכיב"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {linkedDocComp?.description || selectedPart.summaryHe}
            </p>

            {linkedDocComp?.warning && (
              <div className="p-2 rounded bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-900 text-[11px] text-amber-800 dark:text-amber-300">
                {linkedDocComp.warning}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => sceneCtrlRef.current?.focusPart(selectedPart)}
                className="px-2.5 py-1 text-[11px] font-medium rounded border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-800 dark:text-slate-200 hover:border-blue-400"
              >
                מקד מצלמה
              </button>
              <button
                type="button"
                onClick={() => {
                  if (selectedPart.componentId && doc.components[selectedPart.componentId]) {
                    onInspectComponentInSchematic(selectedPart.componentId, selectedPart.sheetId);
                  } else {
                    onJumpToSheet(selectedPart.sheetId, selectedPart.netName);
                  }
                }}
                className="px-2.5 py-1 text-[11px] font-medium rounded bg-blue-700 hover:bg-blue-800 text-white flex items-center gap-1"
              >
                <ArrowUpLeft className="w-3 h-3" />
                פתח בגיליון {selectedPart.sheetId}
              </button>
            </div>
          </div>
        )}

        {/* Single Sleek Collapsible Bottom Control Dock */}
        {!webglError && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[920px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 shadow-lg overflow-hidden">
            <div className="px-3 py-2 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1">
                {(Object.keys(CAMERA_PRESETS) as CameraPresetId[]).map((id) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handlePresetClick(id)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                      preset === id
                        ? 'bg-blue-700 text-white'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {CAMERA_PRESETS[id].label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => {
                    setExplode(0);
                    handlePresetClick('iso');
                  }}
                  className="p-1.5 rounded-md text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  title="אפס מבט"
                  aria-label="אפס מבט"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              </div>

              <button
                type="button"
                onClick={() => setDockOpen((o) => !o)}
                className="px-2 py-1 text-[11px] font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white flex items-center gap-1 whitespace-nowrap"
              >
                שכבות ופירוק
                {dockOpen ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
              </button>
            </div>

            {dockOpen && (
              <div className="px-3.5 py-2.5 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4 text-xs">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setShowThermalPaste((v) => !v)}
                    className={`px-2.5 py-1 rounded border flex items-center gap-1.5 transition-colors ${
                      showThermalPaste
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <Droplets className="w-3.5 h-3.5" />
                    משחה תרמית
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowFaultHighlights((v) => !v)}
                    className={`px-2.5 py-1 rounded border flex items-center gap-1.5 transition-colors ${
                      showFaultHighlights
                        ? 'bg-red-700 text-white border-red-700'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    מוקדי כשל (FLAG 01–03)
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowStatusRings((v) => !v)}
                    className={`px-2.5 py-1 rounded border flex items-center gap-1.5 transition-colors ${
                      showStatusRings
                        ? 'bg-sky-700 text-white border-sky-700'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5" />
                    מסגרות סטטוס
                  </button>
                </div>

                <label className="flex items-center gap-2.5 min-w-[210px]">
                  <span className="text-slate-600 dark:text-slate-300 whitespace-nowrap">מבט מפורק</span>
                  <input
                    type="range"
                    min={0}
                    max={1}
                    step={0.02}
                    value={explode}
                    onChange={(e) => setExplode(parseFloat(e.target.value))}
                    className="w-28 accent-blue-700"
                  />
                  <span className="font-mono text-[11px] tabular-nums w-8 text-slate-500 dark:text-slate-400" dir="ltr">
                    {Math.round(explode * 100)}%
                  </span>
                </label>
              </div>
            )}
          </div>
        )}
        </div>

        {/* Diagnostics Side Drawer */}
        {viewMode === 'diagnostics' && (
          <PcbDiagnosticsDrawer
            boardRevision={boardRevision}
            onChangeRevision={handleChangeRevision}
            selectedHotspotId={selectedHotspotId}
            onSelectHotspot={handleSelectHotspot}
            selectedProbePairIdx={selectedProbePairIdx}
            onSelectProbePair={handleSelectProbePair}
            results={diagResults}
            onUpdateStatus={handleUpdateDiagStatus}
            onUpdateNote={handleUpdateDiagNote}
            onResetRevision={handleResetRevision}
            visibleHotspotIds={visibleHotspotIds}
            onJumpToSheet={onJumpToSheet}
          />
        )}
      </div>
    </div>
  );
}
