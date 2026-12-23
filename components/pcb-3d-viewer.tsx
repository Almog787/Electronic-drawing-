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
  Layers,
  RotateCcw,
  Thermometer,
  X,
} from 'lucide-react';
import type { BoardDocument } from '@/lib/types';
import { STATUS_META } from '@/lib/status-styles';
import {
  PCB_BOARD_D,
  PCB_BOARD_T,
  PCB_BOARD_W,
  PCB_PARTS,
  THERMAL_PAD_RECTS,
  type PcbPartSpec,
} from '@/lib/pcb-3d-layout';

interface Pcb3dViewerProps {
  doc: BoardDocument;
  isDark: boolean;
  onJumpToSheet: (sheetId: number, netName?: string) => void;
  onInspectComponentInSchematic: (componentId: string, sheetId: number) => void;
}

type CameraPresetId = 'iso' | 'power' | 'controller' | 'faults' | 'can';

const CAMERA_PRESETS: Record<
  CameraPresetId,
  { label: string; pos: [number, number, number]; target: [number, number, number] }
> = {
  iso: { label: 'איזומטרי', pos: [6.8, 6.2, 7.6], target: [0, 0, 0] },
  power: { label: 'צד כוח', pos: [0, 9.6, 1.35], target: [0, 0.1, 0] },
  controller: { label: 'צד בקר', pos: [0, -9.6, 1.35], target: [0, -0.1, 0] },
  faults: { label: 'אזורי תקלה', pos: [1.8, 5.2, -5.6], target: [0.8, 0.25, -1.6] },
  can: { label: 'CAN מבודד', pos: [3.2, -4.4, 4.4], target: [2.2, -0.2, 1.45] },
};

const STATUS_HEX: Record<string, number> = {
  VERIFIED: 0x059669,
  'REF-TOPOLOGY': 0x0284c7,
  LIKELY: 0xd97706,
  TBD: 0x64748b,
  FAULT: 0xdc2626,
};

function createPowerSideTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 728;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // FR-4 dark green solder mask base
  ctx.fillStyle = '#0f5434';
  ctx.fillRect(0, 0, w, h);

  // Subtle internal copper ground/power plane sheen regions
  ctx.fillStyle = '#156a43';
  ctx.fillRect(42, 78, w - 84, 150);
  ctx.fillRect(110, 260, w - 220, 250);
  ctx.fillRect(88, 520, w - 176, 118);

  // Fine copper trace hints
  ctx.strokeStyle = '#1b8252';
  ctx.lineWidth = 5;
  for (let i = 0; i < 18; i++) {
    const x = 140 + i * 44;
    ctx.beginPath();
    ctx.moveTo(x, 228);
    ctx.lineTo(x, 275);
    ctx.stroke();
  }

  // Dense thermal/current via arrays around the 3x2 MOSFET matrix
  ctx.fillStyle = '#d4af37';
  const viaRows = [290, 320, 390, 420, 480];
  for (const ry of viaRows) {
    for (let rx = 180; rx <= 840; rx += 22) {
      ctx.beginPath();
      ctx.arc(rx, ry, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#092e1d';
      ctx.beginPath();
      ctx.arc(rx, ry, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d4af37';
    }
  }

  // Mounting hole copper rings at 4 corners
  const holes = [
    [48, 48],
    [w - 48, 48],
    [48, h - 48],
    [w - 48, h - 48],
  ];
  for (const [hx, hy] of holes) {
    ctx.fillStyle = '#c8a951';
    ctx.beginPath();
    ctx.arc(hx, hy, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0b1220';
    ctx.beginPath();
    ctx.arc(hx, hy, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  // Silkscreen markings (white)
  ctx.fillStyle = '#e5e7eb';
  ctx.font = 'bold 20px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('V', 228, 30);
  ctx.fillText('B', 512, 30);
  ctx.fillText('N', 796, 30);

  ctx.font = 'bold 18px monospace';
  ctx.fillText('2', 160, 74);
  ctx.fillText('3', 385, 74);
  ctx.fillText('4', 608, 74);

  // Yellow chassis ground icon right of N
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(892, 40);
  ctx.lineTo(892, 56);
  ctx.moveTo(878, 56);
  ctx.lineTo(906, 56);
  ctx.moveTo(883, 62);
  ctx.lineTo(901, 62);
  ctx.moveTo(888, 68);
  ctx.lineTo(896, 68);
  ctx.stroke();

  // Board ID silkscreen
  ctx.fillStyle = '#f1f5f9';
  ctx.textAlign = 'left';
  ctx.font = 'bold 22px monospace';
  ctx.fillText('I144-03H1-2.0.2', 52, h - 28);
  ctx.font = 'bold 16px monospace';
  ctx.fillText('UL94V0', 310, h - 28);
  ctx.textAlign = 'right';
  ctx.fillText('TTE2 / TTEMLB-A / E85416 / 94V-0', w - 52, h - 28);

  // Subtle dashed silkscreen zones
  ctx.strokeStyle = 'rgba(241,245,249,0.5)';
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  ctx.strokeRect(130, 560, 760, 108);
  ctx.setLineDash([]);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createControllerSideTexture(): THREE.CanvasTexture {
  const w = 1024;
  const h = 728;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // FR-4 dark green solder mask
  ctx.fillStyle = '#0d4a2d';
  ctx.fillRect(0, 0, w, h);

  // Copper routing grid texture
  ctx.strokeStyle = '#14663f';
  ctx.lineWidth = 2;
  for (let i = 0; i < 36; i++) {
    const y = 70 + i * 16;
    ctx.beginPath();
    ctx.moveTo(280, y);
    ctx.lineTo(860, y);
    ctx.stroke();
  }

  // Isolation barrier lines (CAN island bottom-right)
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 7]);
  ctx.strokeRect(695, 455, 285, 225);
  ctx.setLineDash([]);

  ctx.fillStyle = '#e0f2fe';
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('2500 VAC CAN ISOLATION', 838, 444);

  // Yellow safety icons between power bank & controller
  const drawWarning = (cx: number, cy: number, title: string, sym: string) => {
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(cx, cy - 22);
    ctx.lineTo(cx + 22, cy + 16);
    ctx.lineTo(cx - 22, cy + 16);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(sym, cx, cy + 12);
    ctx.fillStyle = '#facc15';
    ctx.font = 'bold 11px monospace';
    ctx.fillText(title, cx, cy + 31);
  };
  drawWarning(385, 595, 'ESD', '!');
  drawWarning(445, 595, 'HIGH V', '⚡');
  drawWarning(505, 595, 'HOT', '~');

  // White controller barcode sticker 79513240-O
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(428, 36, 285, 76);
  ctx.strokeStyle = '#cbd5e1';
  ctx.lineWidth = 2;
  ctx.strokeRect(428, 36, 285, 76);
  ctx.fillStyle = '#0f172a';
  ctx.textAlign = 'left';
  ctx.font = 'bold 20px monospace';
  ctx.fillText('79513240-O', 442, 66);
  ctx.font = '14px monospace';
  ctx.fillText('2025 · N°Sem. : 02', 442, 92);

  // TEST ICT OK sticker
  ctx.fillStyle = '#ecfdf5';
  ctx.fillRect(728, 42, 128, 46);
  ctx.strokeStyle = '#047857';
  ctx.strokeRect(728, 42, 128, 46);
  ctx.fillStyle = '#047857';
  ctx.font = 'bold 14px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('TEST ICT OK', 792, 71);

  // Label hints
  ctx.fillStyle = '#cbd5e1';
  ctx.textAlign = 'left';
  ctx.font = 'bold 14px monospace';
  ctx.fillText('DC-BUS 3×160µF/100V', 68, h - 28);
  ctx.fillText('dsPIC33EP512MU810', 550, 224);
  ctx.fillText('SN6501 → WE 760390014', 708, 698);

  // Mounting hole rings
  const holes = [
    [48, 48],
    [w - 48, 48],
    [48, h - 48],
    [w - 48, h - 48],
  ];
  for (const [hx, hy] of holes) {
    ctx.fillStyle = '#c8a951';
    ctx.beginPath();
    ctx.arc(hx, hy, 22, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0b1220';
    ctx.beginPath();
    ctx.arc(hx, hy, 12, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildCompositePart(
  part: PcbPartSpec,
  shared: {
    epoxyMat: THREE.MeshStandardMaterial;
    metalMat: THREE.MeshStandardMaterial;
    goldMat: THREE.MeshStandardMaterial;
    copperMat: THREE.MeshStandardMaterial;
    solderMat: THREE.MeshStandardMaterial;
    ceramicMat: THREE.MeshStandardMaterial;
    whitePlasticMat: THREE.MeshStandardMaterial;
    faultRedMat: THREE.MeshStandardMaterial;
    charredMat: THREE.MeshStandardMaterial;
    siliconeMat: THREE.MeshStandardMaterial;
    ferriteMat: THREE.MeshStandardMaterial;
    aluCanMat: THREE.MeshStandardMaterial;
  }
): THREE.Group {
  const g = new THREE.Group();

  switch (part.kind) {
    case 'd2pak': {
      // Metallic drain tab + beveled epoxy body + 3 gull-wing leads
      const tab = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.05, 0.78), shared.metalMat);
      tab.position.set(0, 0.025, -0.08);
      g.add(tab);

      const body = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.2, 0.62), shared.epoxyMat);
      body.position.set(0, 0.13, 0.03);
      body.castShadow = true;
      g.add(body);

      for (const lx of [-0.22, 0, 0.22]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.04, 0.24), shared.metalMat);
        leg.position.set(lx, 0.03, 0.42);
        g.add(leg);
      }
      break;
    }
    case 'diode_smc': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.17, 0.36), shared.epoxyMat);
      body.position.set(0, 0.1, 0);
      body.castShadow = true;
      g.add(body);

      // Cathode silver band
      const band = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.174, 0.364), shared.metalMat);
      band.position.set(-0.16, 0.1, 0);
      g.add(band);

      for (const sx of [-0.31, 0.31]) {
        const end = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.22), shared.metalMat);
        end.position.set(sx, 0.05, 0);
        g.add(end);
      }
      break;
    }
    case 'mlcc': {
      for (const dz of [-0.14, 0.14]) {
        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.18), shared.ceramicMat);
        cap.position.set(0, 0.07, dz);
        g.add(cap);
        for (const sx of [-0.16, 0.16]) {
          const term = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.122, 0.184), shared.metalMat);
          term.position.set(sx, 0.07, dz);
          g.add(term);
        }
      }
      break;
    }
    case 'shunt_u': {
      // U-shaped metallic current-sense resistor
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.08, 0.18), shared.copperMat);
      bridge.position.set(0, 0.09, 0.09);
      g.add(bridge);
      for (const sx of [-0.28, 0.28]) {
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.08, 0.3), shared.solderMat);
        foot.position.set(sx, 0.04, -0.02);
        g.add(foot);
      }
      break;
    }
    case 'qfn': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.08, 0.34), shared.epoxyMat);
      body.position.set(0, 0.045, 0);
      g.add(body);
      const pinDot = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.01, 10), shared.whitePlasticMat);
      pinDot.position.set(-0.1, 0.088, -0.1);
      g.add(pinDot);
      break;
    }
    case 'microfet': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.075, 0.28), shared.epoxyMat);
      body.position.set(0, 0.04, 0);
      g.add(body);
      for (const sx of [-0.19, 0.19]) {
        const pad = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.03, 0.22), shared.metalMat);
        pad.position.set(sx, 0.02, 0);
        g.add(pad);
      }
      break;
    }
    case 'soic': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.11, 0.32), shared.epoxyMat);
      body.position.set(0, 0.07, 0);
      body.castShadow = true;
      g.add(body);
      for (let i = -1.5; i <= 1.5; i += 1) {
        for (const sz of [-0.19, 0.19]) {
          const pin = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.03, 0.09), shared.metalMat);
          pin.position.set(i * 0.11, 0.025, sz);
          g.add(pin);
        }
      }
      break;
    }
    case 'tssop': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.09, 0.28), shared.epoxyMat);
      body.position.set(0, 0.06, 0);
      g.add(body);
      for (let i = -3; i <= 3; i += 1) {
        for (const sz of [-0.17, 0.17]) {
          const pin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.025, 0.08), shared.metalMat);
          pin.position.set(i * 0.062, 0.02, sz);
          g.add(pin);
        }
      }
      break;
    }
    case 'tqfp100': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.11, 1.18), shared.epoxyMat);
      body.position.set(0, 0.07, 0);
      body.castShadow = true;
      g.add(body);
      // Pin-1 dimple
      const dot = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.015, 12), shared.whitePlasticMat);
      dot.position.set(-0.44, 0.128, -0.44);
      g.add(dot);
      // 4-side lead banks (visualized cleanly as crisp notched metallic strips)
      for (let i = -5; i <= 5; i += 1) {
        const off = i * 0.09;
        const pN = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.028, 0.14), shared.metalMat);
        pN.position.set(off, 0.022, -0.64);
        const pS = pN.clone();
        pS.position.z = 0.64;
        const pW = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.028, 0.038), shared.metalMat);
        pW.position.set(-0.64, 0.022, off);
        const pE = pW.clone();
        pE.position.x = 0.64;
        g.add(pN, pS, pW, pE);
      }
      break;
    }
    case 'crystal': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.1, 0.28), shared.metalMat);
      base.position.set(0, 0.06, 0);
      g.add(base);
      const top = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.04, 0.22), shared.aluCanMat);
      top.position.set(0, 0.12, 0);
      g.add(top);
      break;
    }
    case 'ldo_sot223': {
      const tab = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.14), shared.metalMat);
      tab.position.set(0, 0.02, -0.2);
      g.add(tab);
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.12, 0.28), shared.epoxyMat);
      body.position.set(0, 0.07, 0);
      g.add(body);
      for (const lx of [-0.16, 0, 0.16]) {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.03, 0.14), shared.metalMat);
        leg.position.set(lx, 0.02, 0.19);
        g.add(leg);
      }
      break;
    }
    case 'sot23_5': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.09, 0.18), shared.epoxyMat);
      body.position.set(0, 0.055, 0);
      g.add(body);
      for (const lx of [-0.09, 0, 0.09]) {
        const l1 = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.025, 0.08), shared.metalMat);
        l1.position.set(lx, 0.02, 0.12);
        g.add(l1);
      }
      for (const lx of [-0.09, 0.09]) {
        const l2 = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.025, 0.08), shared.metalMat);
        l2.position.set(lx, 0.02, -0.12);
        g.add(l2);
      }
      break;
    }
    case 'ecap_lg': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.08, 1.06), shared.epoxyMat);
      base.position.set(0, 0.04, 0);
      g.add(base);
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.49, 0.49, 1.12, 24), shared.aluCanMat);
      can.position.set(0, 0.64, 0);
      can.castShadow = true;
      g.add(can);
      // Polarity black crescent marker bar
      const pol = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.02, 0.72), shared.epoxyMat);
      pol.position.set(-0.24, 1.21, 0);
      g.add(pol);
      // Silicone vibration anchor bead at base
      const glue = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), shared.siliconeMat);
      glue.scale.set(1.2, 0.65, 1.1);
      glue.position.set(0.44, 0.14, 0.36);
      g.add(glue);
      break;
    }
    case 'ecap_sm': {
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.06, 0.56), shared.epoxyMat);
      base.position.set(0, 0.03, 0);
      g.add(base);
      const can = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.62, 20), shared.aluCanMat);
      can.position.set(0, 0.37, 0);
      can.castShadow = true;
      g.add(can);
      break;
    }
    case 'inductor': {
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.56, 0.95), shared.ferriteMat);
      core.position.set(0, 0.3, 0);
      core.castShadow = true;
      g.add(core);
      const padL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.06, 0.65), shared.metalMat);
      padL.position.set(-0.46, 0.03, 0);
      const padR = padL.clone();
      padR.position.x = 0.46;
      g.add(padL, padR);
      break;
    }
    case 'transformer': {
      // WE 760390014 Push-Pull SMD Transformer
      const bobbin = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.16, 0.72), shared.epoxyMat);
      bobbin.position.set(0, 0.1, 0);
      g.add(bobbin);
      const core = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.38, 0.64), shared.ferriteMat);
      core.position.set(0, 0.35, 0);
      core.castShadow = true;
      g.add(core);
      for (const lx of [-0.26, 0, 0.26]) {
        for (const lz of [-0.42, 0.42]) {
          const pin = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.04, 0.16), shared.metalMat);
          pin.position.set(lx, 0.03, lz);
          g.add(pin);
        }
      }
      break;
    }
    case 'opto_so4': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.34), shared.whitePlasticMat);
      body.position.set(0, 0.09, 0);
      g.add(body);
      for (const lx of [-0.1, 0.1]) {
        for (const lz of [-0.22, 0.22]) {
          const pin = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.03, 0.12), shared.metalMat);
          pin.position.set(lx, 0.02, lz);
          g.add(pin);
        }
      }
      break;
    }
    case 'header_2x10': {
      const shroud = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.34, 1.56), shared.epoxyMat);
      shroud.position.set(0, 0.17, 0);
      shroud.castShadow = true;
      g.add(shroud);
      for (let r = 0; r < 10; r++) {
        for (const cx of [-0.09, 0.09]) {
          const pin = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.56, 0.038), shared.goldMat);
          pin.position.set(cx, 0.32, -0.63 + r * 0.14);
          g.add(pin);
        }
      }
      break;
    }
    case 'usb_micro': {
      const shell = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.26, 0.52), shared.metalMat);
      shell.position.set(0, 0.14, 0);
      shell.castShadow = true;
      g.add(shell);
      const mouth = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.12, 0.08), shared.epoxyMat);
      mouth.position.set(0, 0.14, 0.24);
      g.add(mouth);
      break;
    }
    case 'jst_white': {
      const housing = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.3, 0.42), shared.whitePlasticMat);
      housing.position.set(0, 0.15, 0);
      housing.castShadow = true;
      g.add(housing);
      for (const lx of [-0.14, 0, 0.14]) {
        const pin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.2, 0.03), shared.goldMat);
        pin.position.set(lx, 0.14, 0.04);
        g.add(pin);
      }
      break;
    }
    case 'edge_pad': {
      const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.04, 24), shared.solderMat);
      pad.position.set(0, 0.02, 0);
      g.add(pad);
      if (part.id === 'pad-3') {
        // Solder mound showing overheating / bridge anchor
        const mound = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), shared.solderMat);
        mound.scale.set(1.15, 0.55, 1.15);
        mound.position.set(0, 0.08, 0);
        g.add(mound);
      }
      break;
    }
    case 'jumper_fault': {
      // Curved black heat-shrink shorting jumper bridge from Pad 3 (-1.67) over Pad 4 (0) to Pad N (+1.66)
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.67, 0.1, 0),
        new THREE.Vector3(-1.35, 0.56, -0.04),
        new THREE.Vector3(0, 0.68, -0.05),
        new THREE.Vector3(1.35, 0.56, -0.04),
        new THREE.Vector3(1.66, 0.1, 0),
      ]);
      const wire = new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.095, 12, false), shared.epoxyMat);
      wire.castShadow = true;
      g.add(wire);
      // Red danger stripes on the heat-shrink sleeve
      for (const t of [0.35, 0.5, 0.65]) {
        const pt = curve.getPoint(t);
        const ring = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), shared.faultRedMat);
        ring.scale.set(0.6, 1, 1);
        ring.position.copy(pt);
        g.add(ring);
      }
      break;
    }
    case 'ic_fault': {
      // Suspect charred/glossy black SMD IC under right shunt
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.1, 0.36), shared.charredMat);
      body.position.set(0, 0.055, 0);
      g.add(body);
      // Blister/glossy defect bubble
      const blister = new THREE.Mesh(new THREE.SphereGeometry(0.085, 14, 10), shared.faultRedMat);
      blister.scale.set(1.2, 0.4, 1.0);
      blister.position.set(0.03, 0.11, -0.02);
      g.add(blister);
      break;
    }
    case 'ic_hidden': {
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.12, 0.56), shared.epoxyMat);
      body.position.set(0, 0.06, 0);
      g.add(body);
      // Grey thermal paste smear partially covering it
      const paste = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), shared.siliconeMat);
      paste.scale.set(1.25, 0.25, 0.9);
      paste.position.set(0.12, 0.14, 0.08);
      g.add(paste);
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
}: Pcb3dViewerProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [selectedPartId, setSelectedPartId] = useState<string | null>('br-short-01');
  const [hoverInfo, setHoverInfo] = useState<{ label: string; designator: string } | null>(null);
  const [preset, setPreset] = useState<CameraPresetId>('iso');
  const [explode, setExplode] = useState(0);
  const [showThermalPads, setShowThermalPads] = useState(true);
  const [showFaultMarkers, setShowFaultMarkers] = useState(true);
  const [showStatusRings, setShowStatusRings] = useState(true);
  const [dockOpen, setDockOpen] = useState(true);
  const [webglError, setWebglError] = useState<string | null>(null);

  const selectedPart = useMemo(
    () => PCB_PARTS.find((p) => p.id === selectedPartId) || null,
    [selectedPartId]
  );

  const linkedDocComp = useMemo(() => {
    if (!selectedPart?.componentId) return null;
    return doc.components[selectedPart.componentId] || null;
  }, [doc.components, selectedPart]);

  // Refs synced to Three.js scene loop without re-creating renderer
  const sceneCtrlRef = useRef<{
    setCameraPreset: (id: CameraPresetId) => void;
    focusPart: (part: PcbPartSpec) => void;
    setExplodeTarget: (val: number) => void;
    setThermalVisible: (v: boolean) => void;
    setFaultVisible: (v: boolean) => void;
    setStatusRingsVisible: (v: boolean) => void;
    setSelectedId: (id: string | null) => void;
    setThemeDark: (dark: boolean) => void;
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

      // Detect software WebGL strictly for rendering cost tuning (never change scene content)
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
      renderer.toneMappingExposure = 1.12;
      renderer.shadowMap.enabled = !isSoftwareGl;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      const scene = new THREE.Scene();
      const bgHex = isDark ? 0x0b1019 : 0xeef2f6;
      scene.background = new THREE.Color(bgHex);
      scene.fog = new THREE.Fog(bgHex, 18, 38);

      // Studio environment reflections (PMREM + RoomEnvironment) on every device
      const pmrem = new THREE.PMREMGenerator(renderer);
      const roomEnv = new RoomEnvironment();
      const envRT = pmrem.fromScene(roomEnv, 0.04);
      scene.environment = envRT.texture;
      scene.environmentIntensity = 0.72;
      roomEnv.dispose();
      pmrem.dispose();

      const camera = new THREE.PerspectiveCamera(
        38,
        (container.clientWidth || 800) / (container.clientHeight || 560),
        0.1,
        100
      );
      camera.position.set(...CAMERA_PRESETS.iso.pos);

      const controls = new OrbitControls(camera, renderer.domElement);
      controls.enableDamping = !isSoftwareGl;
      controls.dampingFactor = 0.07;
      controls.minDistance = 2.6;
      controls.maxDistance = 18;
      controls.maxPolarAngle = Math.PI; // Allow orbiting cleanly underneath to view Controller side!
      controls.target.set(0, 0, 0);
      controls.update();

      // Lighting rig: warm key light + cool sky/ground fill + crisp rim light
      const hemiLight = new THREE.HemisphereLight(0xdbeafe, 0x334155, 0.95);
      scene.add(hemiLight);

      const keyLight = new THREE.DirectionalLight(0xfff4e0, 2.0);
      keyLight.position.set(7, 11, 6);
      keyLight.castShadow = !isSoftwareGl;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 2;
      keyLight.shadow.camera.far = 26;
      const d = 6.5;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
      scene.add(keyLight);

      const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.9);
      rimLight.position.set(-7, -8, -5);
      scene.add(rimLight);

      // Grounding bench shadow receiver plane (sits below bottom-side caps)
      const floorGeo = new THREE.PlaneGeometry(42, 42);
      const floorMat = new THREE.MeshStandardMaterial({
        color: isDark ? 0x0f1623 : 0xdce3ec,
        roughness: 0.92,
        metalness: 0.0,
      });
      const floor = new THREE.Mesh(floorGeo, floorMat);
      floor.rotation.x = -Math.PI / 2;
      floor.position.y = -2.45;
      floor.receiveShadow = true;
      scene.add(floor);

      // Soft contact shadow decal directly beneath PCB
      const shCanvas = document.createElement('canvas');
      shCanvas.width = 256;
      shCanvas.height = 256;
      const sctx = shCanvas.getContext('2d')!;
      const grad = sctx.createRadialGradient(128, 128, 22, 128, 128, 124);
      grad.addColorStop(0, 'rgba(2, 6, 23, 0.34)');
      grad.addColorStop(0.7, 'rgba(2, 6, 23, 0.1)');
      grad.addColorStop(1, 'rgba(2, 6, 23, 0)');
      sctx.fillStyle = grad;
      sctx.fillRect(0, 0, 256, 256);
      const shTex = new THREE.CanvasTexture(shCanvas);
      const shPlane = new THREE.Mesh(
        new THREE.PlaneGeometry(11.5, 8.6),
        new THREE.MeshBasicMaterial({ map: shTex, transparent: true, depthWrite: false })
      );
      shPlane.rotation.x = -Math.PI / 2;
      shPlane.position.y = -2.44;
      scene.add(shPlane);

      // Procedural Board Textures
      const powerTex = createPowerSideTexture();
      const ctrlTex = createControllerSideTexture();
      const maxAniso = renderer.capabilities.getMaxAnisotropy();
      powerTex.anisotropy = maxAniso;
      ctrlTex.anisotropy = maxAniso;

      const boardEdgeMat = new THREE.MeshStandardMaterial({
        color: 0x3b4d3b,
        roughness: 0.72,
        metalness: 0.08,
      });
      const boardTopMat = new THREE.MeshStandardMaterial({
        map: powerTex,
        roughness: 0.42,
        metalness: 0.12,
      });
      const boardBotMat = new THREE.MeshStandardMaterial({
        map: ctrlTex,
        roughness: 0.44,
        metalness: 0.1,
      });

      const boardMesh = new THREE.Mesh(
        new THREE.BoxGeometry(PCB_BOARD_W, PCB_BOARD_T, PCB_BOARD_D),
        [boardEdgeMat, boardEdgeMat, boardTopMat, boardBotMat, boardEdgeMat, boardEdgeMat]
      );
      boardMesh.castShadow = true;
      boardMesh.receiveShadow = true;
      scene.add(boardMesh);

      // Shared PBR Materials for PCB parts
      const shared = {
        epoxyMat: new THREE.MeshStandardMaterial({ color: 0x16191f, roughness: 0.56, metalness: 0.06 }),
        metalMat: new THREE.MeshStandardMaterial({ color: 0xc9d1d9, roughness: 0.24, metalness: 0.9 }),
        goldMat: new THREE.MeshStandardMaterial({ color: 0xdcb347, roughness: 0.26, metalness: 0.92 }),
        copperMat: new THREE.MeshStandardMaterial({ color: 0xc97b42, roughness: 0.28, metalness: 0.88 }),
        solderMat: new THREE.MeshStandardMaterial({ color: 0xbac4ce, roughness: 0.34, metalness: 0.82 }),
        ceramicMat: new THREE.MeshStandardMaterial({ color: 0x9c6438, roughness: 0.42, metalness: 0.05 }),
        whitePlasticMat: new THREE.MeshStandardMaterial({ color: 0xe9ecf0, roughness: 0.55, metalness: 0.02 }),
        faultRedMat: new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4, metalness: 0.08 }),
        charredMat: new THREE.MeshStandardMaterial({ color: 0x231615, roughness: 0.22, metalness: 0.16 }),
        siliconeMat: new THREE.MeshStandardMaterial({
          color: 0xd6d3d1,
          roughness: 0.65,
          metalness: 0.0,
          transparent: true,
          opacity: 0.86,
        }),
        ferriteMat: new THREE.MeshStandardMaterial({ color: 0x4b5563, roughness: 0.68, metalness: 0.2 }),
        aluCanMat: new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.22, metalness: 0.88 }),
      };

      // Stator Phase Wires V (Green), B (White), N (Black) curving out from top power edge
      const wireDefs = [
        { x: -2.0, color: 0x16a34a },
        { x: 0, color: 0xf8fafc },
        { x: 2.0, color: 0x18181b },
      ];
      for (const wd of wireDefs) {
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(wd.x, PCB_BOARD_T / 2 + 0.04, -2.55),
          new THREE.Vector3(wd.x, PCB_BOARD_T / 2 + 0.28, -3.1),
          new THREE.Vector3(wd.x + (wd.x === 0 ? 0.08 : wd.x * 0.1), PCB_BOARD_T / 2 + 0.08, -3.72),
        ]);
        const wireMat = new THREE.MeshStandardMaterial({ color: wd.color, roughness: 0.52, metalness: 0.05 });
        const wireMesh = new THREE.Mesh(new THREE.TubeGeometry(curve, 18, 0.11, 12, false), wireMat);
        wireMesh.castShadow = true;
        scene.add(wireMesh);
      }

      // Build clickable PCB parts
      const partGroups = new Map<string, { group: THREE.Group; baseY: number; lift: number; spec: PcbPartSpec; ring: THREE.Mesh }>();
      const pickMeshes: THREE.Object3D[] = [];
      const faultMeshes: THREE.Object3D[] = [];
      const statusRingMeshes: THREE.Mesh[] = [];

      for (const spec of PCB_PARTS) {
        const group = buildCompositePart(spec, shared);
        const dirY = spec.side === 'power' ? 1 : -1;
        const baseY = dirY * (PCB_BOARD_T / 2);
        group.position.set(spec.x, baseY, spec.z);
        group.rotation.y = spec.rotY || 0;
        if (spec.side === 'controller') {
          group.rotation.x = Math.PI;
        }
        scene.add(group);

        // Thin status outline ring resting just above board face
        const ringGeo = new THREE.RingGeometry(0.42, 0.47, 28);
        const ringColor = STATUS_HEX[spec.status] || 0x64748b;
        const ringMat = new THREE.MeshBasicMaterial({
          color: ringColor,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: spec.status === 'FAULT' ? 0.92 : 0.48,
        });
        const ring = new THREE.Mesh(ringGeo, ringMat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(spec.x, baseY + dirY * 0.015, spec.z);
        const ringScale =
          spec.kind === 'jumper_fault'
            ? [4.1, 0.95, 1]
            : spec.kind === 'tqfp100'
            ? [1.85, 1.85, 1]
            : spec.kind === 'header_2x10'
            ? [0.95, 2.0, 1]
            : spec.kind === 'ecap_lg'
            ? [1.3, 1.3, 1]
            : spec.kind === 'd2pak'
            ? [1.28, 1.18, 1]
            : spec.kind === 'transformer'
            ? [1.35, 1.18, 1]
            : [0.85, 0.85, 1];
        ring.scale.set(ringScale[0], ringScale[1], ringScale[2]);
        scene.add(ring);
        statusRingMeshes.push(ring);

        if (spec.isFaultMarker) {
          faultMeshes.push(ring);
          if (spec.kind === 'jumper_fault') faultMeshes.push(group);
        }

        // Invisible click proxy box covering component bounds cleanly for accurate raycasting
        group.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            obj.userData.partId = spec.id;
            pickMeshes.push(obj);
          }
        });
        ring.userData.partId = spec.id;
        pickMeshes.push(ring);

        partGroups.set(spec.id, { group, baseY, lift: spec.explodeLift || 0.25, spec, ring });
      }

      // Toggleable grey thermal pads on Power side (+Y)
      const thermalGroup = new THREE.Group();
      const thermalMat = new THREE.MeshStandardMaterial({
        color: 0x9ca3af,
        roughness: 0.78,
        metalness: 0.02,
        transparent: true,
        opacity: 0.54,
      });
      const thermalItems: Array<{ mesh: THREE.Mesh; baseY: number }> = [];
      for (const tp of THERMAL_PAD_RECTS) {
        const mesh = new THREE.Mesh(new THREE.BoxGeometry(tp.w, 0.14, tp.d), thermalMat);
        const baseY = PCB_BOARD_T / 2 + 0.34;
        mesh.position.set(tp.x, baseY, tp.z);
        thermalGroup.add(mesh);
        thermalItems.push({ mesh, baseY });
      }
      scene.add(thermalGroup);

      // Highlight box helper for selected part
      let activeHighlightId: string | null = 'br-short-01';
      const applyHighlight = () => {
        for (const [id, item] of partGroups.entries()) {
          const isSel = id === activeHighlightId;
          const mat = item.ring.material as THREE.MeshBasicMaterial;
          if (isSel) {
            mat.color.setHex(0x2563eb);
            mat.opacity = 1.0;
          } else {
            mat.color.setHex(STATUS_HEX[item.spec.status] || 0x64748b);
            mat.opacity = item.spec.status === 'FAULT' ? 0.92 : 0.45;
          }
        }
      };
      applyHighlight();

      // Pre-allocated animation state & on-demand coalesced rendering loop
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
          const dirY = item.spec.side === 'power' ? 1 : -1;
          item.group.position.y = item.baseY + dirY * item.lift * val * 1.45;
        }
        for (const tp of thermalItems) {
          tp.mesh.position.y = tp.baseY + 1.35 * val;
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

        renderer.render(scene, camera);

        if (keepGoing) {
          if (isSoftwareGl) {
            const gl = renderer.getContext() as WebGL2RenderingContext;
            const sync = typeof gl.fenceSync === 'function' ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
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

      // Pointer raycasting for click selection and hover label
      let downPos = { x: 0, y: 0 };
      let lastHoverTs = 0;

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
        const hit = pickAt(e.clientX, e.clientY);
        if (hit) {
          setSelectedPartId(hit.id);
          activeHighlightId = hit.id;
          applyHighlight();
          requestRender();
        }
      };
      const onPointerMove = (e: PointerEvent) => {
        const now = performance.now();
        if (now - lastHoverTs < 65) return;
        lastHoverTs = now;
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

      let faultMarkersVisible = true;
      let statusRingsVisible = true;
      const syncRingVisibility = () => {
        for (const r of statusRingMeshes) {
          const isFault = r.userData.partId === 'br-short-01' || r.userData.partId === 'u-sh-fault';
          r.visible = statusRingsVisible || (faultMarkersVisible && isFault);
        }
      };

      // Expose imperative controllers
      sceneCtrlRef.current = {
        setCameraPreset: (id) => {
          const p = CAMERA_PRESETS[id];
          camGoalPos.set(...p.pos);
          camGoalTarget.set(...p.target);
          isTransitioning = true;
          requestRender();
        },
        focusPart: (part) => {
          const dirY = part.side === 'power' ? 1 : -1;
          camGoalTarget.set(part.x, dirY * 0.25, part.z);
          camGoalPos.set(part.x + 1.4, dirY * 4.2, part.z + (part.z < 0 ? -2.8 : 2.8));
          isTransitioning = true;
          requestRender();
        },
        setExplodeTarget: (val) => {
          explodeTarget = val;
          requestRender();
        },
        setThermalVisible: (v) => {
          thermalGroup.visible = v;
          requestRender();
        },
        setFaultVisible: (v) => {
          faultMarkersVisible = v;
          for (const m of faultMeshes) m.visible = v;
          syncRingVisibility();
          requestRender();
        },
        setStatusRingsVisible: (v) => {
          statusRingsVisible = v;
          syncRingVisibility();
          requestRender();
        },
        setSelectedId: (id) => {
          activeHighlightId = id;
          applyHighlight();
          requestRender();
        },
        setThemeDark: (dark) => {
          const nextBg = dark ? 0x0b1019 : 0xeef2f6;
          scene.background = new THREE.Color(nextBg);
          scene.fog = new THREE.Fog(nextBg, 18, 38);
          floorMat.color.setHex(dark ? 0x0f1623 : 0xdce3ec);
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
        scene.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const mesh = obj as THREE.Mesh;
            mesh.geometry?.dispose();
            const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
            for (const m of mats) m?.dispose();
          }
        });
        powerTex.dispose();
        ctrlTex.dispose();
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
    sceneCtrlRef.current?.setThermalVisible(showThermalPads);
  }, [showThermalPads]);

  useEffect(() => {
    sceneCtrlRef.current?.setFaultVisible(showFaultMarkers);
  }, [showFaultMarkers]);

  useEffect(() => {
    sceneCtrlRef.current?.setStatusRingsVisible(showStatusRings);
  }, [showStatusRings]);

  useEffect(() => {
    sceneCtrlRef.current?.setSelectedId(selectedPartId);
  }, [selectedPartId]);

  const handlePresetClick = (id: CameraPresetId) => {
    setPreset(id);
    sceneCtrlRef.current?.setCameraPreset(id);
  };

  return (
    <div className="space-y-3">
      {/* Compact Header Strip */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            תצוגת PCB אינטראקטיבית בתלת-ממד (דו-צדדי)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 font-mono" dir="ltr">
            Power Side: {doc.pcbCode} (+Y) · Controller Side: {doc.controllerLabel} (-Y)
          </p>
        </div>
        <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
          <span>גרור לסיבוב 360° (כולל הצד התחתון) · גלגלת לזום · לחץ על רכיב לפרטים</span>
        </div>
      </div>

      {/* Main 3D Stage */}
      <div className="relative w-full h-[calc(100vh-238px)] min-h-[540px] rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-[#eef2f6] dark:bg-[#0b1019]">
        {webglError ? (
          <div className="w-full h-full flex items-center justify-center p-8 text-center">
            <div className="max-w-md space-y-2">
              <AlertTriangle className="w-8 h-8 text-amber-600 mx-auto" />
              <div className="text-sm font-semibold text-slate-900 dark:text-white">{webglError}</div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                ניתן להמשיך לעבוד באופן מלא עם השרטוטים הדו-ממדיים (8 גיליונות) וכלים לאבחון תקלות.
              </p>
            </div>
          </div>
        ) : (
          <div ref={containerRef} className="w-full h-full" />
        )}

        {/* Lightweight Hover Label (bottom-left, never uses backdrop-blur over WebGL) */}
        {hoverInfo && !webglError && (
          <div className="absolute top-3 left-3 pointer-events-none px-3 py-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 text-xs shadow-sm">
            <span className="font-mono font-bold text-blue-700 dark:text-blue-400" dir="ltr">
              {hoverInfo.designator}
            </span>
            <span className="mx-1.5 text-slate-300 dark:text-slate-600">·</span>
            <span className="text-slate-800 dark:text-slate-200">{hoverInfo.label}</span>
          </div>
        )}

        {/* Selected Component Detail Card (top-right, solid/rgba surface, no backdrop-filter) */}
        {selectedPart && !webglError && (
          <div className="absolute top-3 right-3 w-[290px] max-w-[calc(100%-24px)] rounded-lg border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 p-3.5 shadow-md space-y-2.5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] font-mono text-slate-500 dark:text-slate-400" dir="ltr">
                  {selectedPart.designator} · {selectedPart.side === 'power' ? 'POWER SIDE' : 'CONTROLLER SIDE'}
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
              <div className="p-2 rounded bg-red-50 dark:bg-red-950/60 border border-red-200 dark:border-red-900 text-[11px] text-red-800 dark:text-red-300">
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

        {/* Single Sleek Collapsible Bottom Control Dock (no backdrop-blur over WebGL) */}
        {!webglError && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 w-[calc(100%-24px)] max-w-[920px] rounded-xl border border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/95 shadow-lg overflow-hidden">
            <div className="px-3 py-2 flex flex-wrap items-center justify-between gap-2">
              {/* Camera Presets */}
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
                    onClick={() => setShowThermalPads((v) => !v)}
                    className={`px-2.5 py-1 rounded border flex items-center gap-1.5 transition-colors ${
                      showThermalPads
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <Thermometer className="w-3.5 h-3.5" />
                    פדים תרמיים
                  </button>
                  <button
                    type="button"
                    onClick={() => setShowFaultMarkers((v) => !v)}
                    className={`px-2.5 py-1 rounded border flex items-center gap-1.5 transition-colors ${
                      showFaultMarkers
                        ? 'bg-red-700 text-white border-red-700'
                        : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700'
                    }`}
                  >
                    <AlertTriangle className="w-3.5 h-3.5" />
                    גשר ודגלי תקלה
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
    </div>
  );
}
