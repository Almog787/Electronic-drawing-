/**
 * Pure client-side Gerber RS-274X, Excellon Drill, and KiCad (.kicad_pcb / .kicad_sch / .kicad_pro)
 * parser for browser-only inspection (GitHub Pages compatible, zero server uploads).
 */

export type CadLayerKind =
  | 'copper_top'
  | 'copper_bottom'
  | 'mask_top'
  | 'mask_bottom'
  | 'silk_top'
  | 'silk_bottom'
  | 'outline'
  | 'drill'
  | 'kicad_pcb'
  | 'kicad_sch'
  | 'other';

export interface ApertureDef {
  code: string;
  shape: 'C' | 'R' | 'O' | 'P';
  sizeX: number; // mm
  sizeY: number; // mm
}

export interface GerberSegment {
  kind: 'line' | 'arc';
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  cx?: number;
  cy?: number;
  ccw?: boolean;
  width: number;
  polarity: 'D' | 'C';
}

export interface GerberFlash {
  x: number;
  y: number;
  shape: 'C' | 'R' | 'O' | 'P';
  w: number;
  h: number;
  polarity: 'D' | 'C';
  label?: string;
}

export interface GerberRegion {
  points: Array<{ x: number; y: number }>;
  polarity: 'D' | 'C';
}

export interface CadTextItem {
  x: number;
  y: number;
  text: string;
  size: number;
}

export interface CadBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

export interface ParsedCadLayer {
  id: string;
  name: string;
  fileName: string;
  format: 'gerber' | 'excellon' | 'kicad_pcb' | 'kicad_sch' | 'kicad_pro';
  kind: CadLayerKind;
  color: string;
  visible: boolean;
  opacity: number;
  units: 'mm' | 'in';
  segments: GerberSegment[];
  flashes: GerberFlash[];
  regions: GerberRegion[];
  texts: CadTextItem[];
  bounds: CadBounds;
  stats: {
    segments: number;
    flashes: number;
    regions: number;
    apertures: number;
    drills: number;
    footprints?: number;
    nets?: number;
    warnings: string[];
  };
  rawMeta?: Record<string, string>;
}

const LAYER_COLORS: Record<CadLayerKind, string> = {
  copper_top: '#dc2626',
  copper_bottom: '#2563eb',
  mask_top: '#059669',
  mask_bottom: '#0d9488',
  silk_top: '#f8fafc',
  silk_bottom: '#cbd5e1',
  outline: '#f59e0b',
  drill: '#e2e8f0',
  kicad_pcb: '#06b6d4',
  kicad_sch: '#38bdf8',
  other: '#a855f7',
};

export function inferLayerKind(fileName: string, content: string): {
  kind: CadLayerKind;
  format: ParsedCadLayer['format'];
  label: string;
} {
  const low = fileName.toLowerCase();
  if (low.endsWith('.kicad_pcb') || (content.includes('(kicad_pcb') && !low.endsWith('.kicad_sch'))) {
    return { kind: 'kicad_pcb', format: 'kicad_pcb', label: 'פריסת KiCad PCB' };
  }
  if (low.endsWith('.kicad_sch') || content.includes('(kicad_sch')) {
    return { kind: 'kicad_sch', format: 'kicad_sch', label: 'סכימת KiCad' };
  }
  if (low.endsWith('.kicad_pro')) {
    return { kind: 'other', format: 'kicad_pro', label: 'פרויקט KiCad' };
  }
  if (
    low.endsWith('.drl') ||
    low.endsWith('.xln') ||
    low.endsWith('.exc') ||
    (content.includes('M48') && /T0?\d+C[\d.]+/i.test(content))
  ) {
    return { kind: 'drill', format: 'excellon', label: 'קידוחים (Excellon)' };
  }
  if (/\.(gtl|cmp|f_cu)/i.test(low) || /top.*copper|f\.cu/i.test(low)) {
    return { kind: 'copper_top', format: 'gerber', label: 'נחושת עליונה (F.Cu)' };
  }
  if (/\.(gbl|sol|b_cu)/i.test(low) || /bot.*copper|b\.cu/i.test(low)) {
    return { kind: 'copper_bottom', format: 'gerber', label: 'נחושת תחתונה (B.Cu)' };
  }
  if (/\.(gts|stc)/i.test(low) || /top.*mask|f\.mask/i.test(low)) {
    return { kind: 'mask_top', format: 'gerber', label: 'מסיכת הלחמה עליונה' };
  }
  if (/\.(gbs|sts)/i.test(low) || /bot.*mask|b\.mask/i.test(low)) {
    return { kind: 'mask_bottom', format: 'gerber', label: 'מסיכת הלחמה תחתונה' };
  }
  if (/\.(gto|plc)/i.test(low) || /top.*silk|f\.silk/i.test(low)) {
    return { kind: 'silk_top', format: 'gerber', label: 'הדפס משי עליון (Silk)' };
  }
  if (/\.(gbo|pls)/i.test(low) || /bot.*silk|b\.silk/i.test(low)) {
    return { kind: 'silk_bottom', format: 'gerber', label: 'הדפס משי תחתון' };
  }
  if (/\.(gko|gm1|edg|edge)/i.test(low) || /outline|edge[._-]?cuts/i.test(low)) {
    return { kind: 'outline', format: 'gerber', label: 'גבול הלוח (Edge.Cuts)' };
  }
  return { kind: 'copper_top', format: 'gerber', label: 'שכבת Gerber' };
}

function emptyBounds(): CadBounds {
  return { minX: Infinity, minY: Infinity, maxX: -Infinity, maxY: -Infinity };
}

function expandBounds(b: CadBounds, x: number, y: number, pad = 0) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return;
  b.minX = Math.min(b.minX, x - pad);
  b.minY = Math.min(b.minY, y - pad);
  b.maxX = Math.max(b.maxX, x + pad);
  b.maxY = Math.max(b.maxY, y + pad);
}

function finalizeBounds(b: CadBounds): CadBounds {
  if (!Number.isFinite(b.minX) || !Number.isFinite(b.maxX)) {
    return { minX: 0, minY: 0, maxX: 60, maxY: 40 };
  }
  return b;
}

export function combineBounds(layers: ParsedCadLayer[]): CadBounds {
  const b = emptyBounds();
  for (const l of layers) {
    if (!l.visible) continue;
    expandBounds(b, l.bounds.minX, l.bounds.minY);
    expandBounds(b, l.bounds.maxX, l.bounds.maxY);
  }
  if (!Number.isFinite(b.minX)) {
    for (const l of layers) {
      expandBounds(b, l.bounds.minX, l.bounds.minY);
      expandBounds(b, l.bounds.maxX, l.bounds.maxY);
    }
  }
  return finalizeBounds(b);
}

function parseGerberCoord(raw: string, decDigits: number, omitTrailing: boolean, intDigits: number, scale: number): number {
  const sign = raw.startsWith('-') ? -1 : 1;
  const digits = raw.replace(/^[+-]/, '');
  if (!digits) return 0;
  let num: number;
  if (omitTrailing) {
    const padded = digits.padEnd(intDigits + decDigits, '0');
    num = parseInt(padded, 10) / Math.pow(10, decDigits);
  } else {
    num = parseInt(digits, 10) / Math.pow(10, decDigits);
  }
  return sign * num * scale;
}

export function parseGerberFile(fileName: string, content: string, overrideKind?: CadLayerKind): ParsedCadLayer {
  const inferred = inferLayerKind(fileName, content);
  const kind = overrideKind || inferred.kind;
  const warnings: string[] = [];

  let intDigits = 2;
  let decDigits = 4;
  let omitTrailing = false;
  let isIncremental = false;
  let unitScale = 1; // -> mm
  let units: 'mm' | 'in' = 'mm';
  let polarity: 'D' | 'C' = 'D';
  let interp: 'G01' | 'G02' | 'G03' = 'G01';
  let inRegion = false;
  let regionPts: Array<{ x: number; y: number }> = [];

  const apertures = new Map<string, ApertureDef>();
  let activeAperture: ApertureDef = { code: 'D10', shape: 'C', sizeX: 0.25, sizeY: 0.25 };

  let curX = 0;
  let curY = 0;
  const segments: GerberSegment[] = [];
  const flashes: GerberFlash[] = [];
  const regions: GerberRegion[] = [];
  const bounds = emptyBounds();

  const normalized = content.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  // Extract extended commands %...%
  const extBlocks = normalized.match(/%[\s\S]*?%/g) || [];
  for (const rawBlock of extBlocks) {
    const block = rawBlock.slice(1, -1).trim();
    const parts = block.split('*').map((p) => p.trim()).filter(Boolean);
    for (const part of parts) {
      if (part.startsWith('FS')) {
        const m = part.match(/^FS([LT])([AI])X(\d)(\d)Y(\d)(\d)/);
        if (m) {
          omitTrailing = m[1] === 'T';
          isIncremental = m[2] === 'I';
          intDigits = parseInt(m[3], 10);
          decDigits = parseInt(m[4], 10);
        }
      } else if (part === 'MOIN') {
        units = 'in';
        unitScale = 25.4;
      } else if (part === 'MOMM') {
        units = 'mm';
        unitScale = 1;
      } else if (part.startsWith('ADD')) {
        const m = part.match(/^AD(D\d+)([CROP])(?:,([\d.]+)(?:X([\d.]+))?)?/);
        if (m) {
          const code = m[1];
          const shape = m[2] as ApertureDef['shape'];
          const sx = (parseFloat(m[3] || '0.25') || 0.25) * unitScale;
          const sy = (parseFloat(m[4] || m[3] || '0.25') || sx) * unitScale;
          apertures.set(code, { code, shape, sizeX: sx, sizeY: sy });
        }
      } else if (part === 'LPC') {
        polarity = 'C';
      } else if (part === 'LPD') {
        polarity = 'D';
      }
    }
  }

  // Strip extended blocks and parse standard command stream
  const body = normalized.replace(/%[\s\S]*?%/g, '');
  const tokens = body.split('*');

  for (const rawTok of tokens) {
    const tok = rawTok.trim();
    if (!tok || tok.startsWith('G04')) continue;
    if (tok === 'M02' || tok === 'M00') break;

    if (tok.includes('G36')) {
      inRegion = true;
      regionPts = [];
      continue;
    }
    if (tok.includes('G37')) {
      if (inRegion && regionPts.length >= 3) {
        regions.push({ points: regionPts, polarity });
        for (const p of regionPts) expandBounds(bounds, p.x, p.y);
      }
      inRegion = false;
      regionPts = [];
      continue;
    }
    if (tok.includes('G01') || /^G1(?![0-9])/.test(tok)) interp = 'G01';
    if (tok.includes('G02') || /^G2(?![0-9])/.test(tok)) interp = 'G02';
    if (tok.includes('G03') || /^G3(?![0-9])/.test(tok)) interp = 'G03';
    if (tok.includes('G70')) {
      units = 'in';
      unitScale = 25.4;
    }
    if (tok.includes('G71')) {
      units = 'mm';
      unitScale = 1;
    }

    const apMatch = tok.match(/^(?:G54)?(D(?:[1-9]\d+))$/);
    if (apMatch) {
      const found = apertures.get(apMatch[1]);
      if (found) activeAperture = found;
      continue;
    }

    const xm = tok.match(/X([+-]?\d+)/);
    const ym = tok.match(/Y([+-]?\d+)/);
    const im = tok.match(/I([+-]?\d+)/);
    const jm = tok.match(/J([+-]?\d+)/);
    const dm = tok.match(/D0?([123])$/);

    if (!xm && !ym && !dm) continue;

    const nx = xm
      ? isIncremental
        ? curX + parseGerberCoord(xm[1], decDigits, omitTrailing, intDigits, unitScale)
        : parseGerberCoord(xm[1], decDigits, omitTrailing, intDigits, unitScale)
      : curX;
    const ny = ym
      ? isIncremental
        ? curY + parseGerberCoord(ym[1], decDigits, omitTrailing, intDigits, unitScale)
        : parseGerberCoord(ym[1], decDigits, omitTrailing, intDigits, unitScale)
      : curY;
    const dCode = dm ? parseInt(dm[1], 10) : 0;

    if (inRegion) {
      if (dCode === 2) {
        if (regionPts.length >= 3) {
          regions.push({ points: regionPts, polarity });
          for (const p of regionPts) expandBounds(bounds, p.x, p.y);
        }
        regionPts = [{ x: nx, y: ny }];
      } else if (dCode === 1) {
        if (regionPts.length === 0) regionPts.push({ x: curX, y: curY });
        regionPts.push({ x: nx, y: ny });
      }
      curX = nx;
      curY = ny;
      continue;
    }

    if (dCode === 1) {
      const offI = im ? parseGerberCoord(im[1], decDigits, omitTrailing, intDigits, unitScale) : 0;
      const offJ = jm ? parseGerberCoord(jm[1], decDigits, omitTrailing, intDigits, unitScale) : 0;
      const seg: GerberSegment =
        interp === 'G01' || (!im && !jm)
          ? {
              kind: 'line',
              x1: curX,
              y1: curY,
              x2: nx,
              y2: ny,
              width: activeAperture.sizeX,
              polarity,
            }
          : {
              kind: 'arc',
              x1: curX,
              y1: curY,
              x2: nx,
              y2: ny,
              cx: curX + offI,
              cy: curY + offJ,
              ccw: interp === 'G03',
              width: activeAperture.sizeX,
              polarity,
            };
      segments.push(seg);
      const pad = activeAperture.sizeX * 0.5;
      expandBounds(bounds, curX, curY, pad);
      expandBounds(bounds, nx, ny, pad);
    } else if (dCode === 3) {
      flashes.push({
        x: nx,
        y: ny,
        shape: activeAperture.shape,
        w: activeAperture.sizeX,
        h: activeAperture.sizeY,
        polarity,
      });
      expandBounds(bounds, nx, ny, Math.max(activeAperture.sizeX, activeAperture.sizeY) * 0.5);
    }

    curX = nx;
    curY = ny;
  }

  if (segments.length === 0 && flashes.length === 0 && regions.length === 0) {
    warnings.push('לא זוהו פקודות ציור תקינות בקובץ — בדוק שהוא בפורמט Gerber RS-274X.');
  }

  return {
    id: `layer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: inferred.label,
    fileName,
    format: 'gerber',
    kind,
    color: LAYER_COLORS[kind],
    visible: true,
    opacity: kind.startsWith('mask') ? 0.35 : 0.9,
    units,
    segments,
    flashes,
    regions,
    texts: [],
    bounds: finalizeBounds(bounds),
    stats: {
      segments: segments.length,
      flashes: flashes.length,
      regions: regions.length,
      apertures: apertures.size,
      drills: 0,
      warnings,
    },
  };
}

export function parseExcellonFile(fileName: string, content: string): ParsedCadLayer {
  const lines = content.split(/\r?\n/);
  const tools = new Map<string, number>(); // code -> diameter mm
  let activeDia = 0.8;
  let unitScale = 25.4; // default inch in Excellon unless METRIC
  let units: 'mm' | 'in' = 'in';
  let decDivisor = 10000;
  let inHeader = false;
  const flashes: GerberFlash[] = [];
  const bounds = emptyBounds();
  const warnings: string[] = [];

  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith(';')) continue;
    if (line === 'M48') {
      inHeader = true;
      continue;
    }
    if (line === '%' || line === 'M95') {
      inHeader = false;
      continue;
    }
    if (line.toUpperCase().startsWith('METRIC')) {
      units = 'mm';
      unitScale = 1;
      decDivisor = line.includes('000.000') ? 1000 : 100;
      continue;
    }
    if (line.toUpperCase().startsWith('INCH')) {
      units = 'in';
      unitScale = 25.4;
      decDivisor = line.includes('00.0000') ? 10000 : 1000;
      continue;
    }

    const tDef = line.match(/^T0?(\d+).*?C([\d.]+)/i);
    if (tDef && inHeader) {
      const dia = parseFloat(tDef[2]) * unitScale;
      tools.set(`T${tDef[1]}`, Number.isFinite(dia) ? dia : 0.8);
      continue;
    }
    const tSel = line.match(/^T0?(\d+)$/i);
    if (tSel && !inHeader) {
      activeDia = tools.get(`T${tSel[1]}`) || 0.8;
      continue;
    }

    if (!inHeader) {
      const hm = line.match(/^X([+-]?[\d.]+)Y([+-]?[\d.]+)/i);
      if (hm) {
        const parseVal = (s: string) =>
          s.includes('.') ? parseFloat(s) * unitScale : (parseInt(s, 10) / decDivisor) * unitScale;
        const x = parseVal(hm[1]);
        const y = parseVal(hm[2]);
        flashes.push({ x, y, shape: 'C', w: activeDia, h: activeDia, polarity: 'D' });
        expandBounds(bounds, x, y, activeDia * 0.5);
      }
    }
  }

  if (flashes.length === 0) {
    warnings.push('לא נמצאו קידוחים בקובץ Excellon.');
  }

  return {
    id: `layer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: 'קידוחים (Excellon)',
    fileName,
    format: 'excellon',
    kind: 'drill',
    color: LAYER_COLORS.drill,
    visible: true,
    opacity: 0.95,
    units,
    segments: [],
    flashes,
    regions: [],
    texts: [],
    bounds: finalizeBounds(bounds),
    stats: {
      segments: 0,
      flashes: flashes.length,
      regions: 0,
      apertures: tools.size,
      drills: flashes.length,
      warnings,
    },
  };
}

export function parseKicadPcbFile(fileName: string, content: string): ParsedCadLayer {
  const segments: GerberSegment[] = [];
  const flashes: GerberFlash[] = [];
  const texts: CadTextItem[] = [];
  const bounds = emptyBounds();
  const warnings: string[] = [];

  // Parse (segment (start x y) (end x y) (width w) ...)
  const segRegex =
    /\(segment\s+\(start\s+([-\d.]+)\s+([-\d.]+)\)\s+\(end\s+([-\d.]+)\s+([-\d.]+)\)\s+\(width\s+([-\d.]+)\)/g;
  let m: RegExpExecArray | null;
  while ((m = segRegex.exec(content)) !== null) {
    const x1 = parseFloat(m[1]);
    const y1 = -parseFloat(m[2]); // KiCad Y is downward; flip for standard bottom-left canvas
    const x2 = parseFloat(m[3]);
    const y2 = -parseFloat(m[4]);
    const width = parseFloat(m[5]) || 0.25;
    segments.push({ kind: 'line', x1, y1, x2, y2, width, polarity: 'D' });
    expandBounds(bounds, x1, y1, width);
    expandBounds(bounds, x2, y2, width);
  }

  // Parse (gr_line (start x y) (end x y) ...)
  const grLineRegex =
    /\(gr_line\s+\(start\s+([-\d.]+)\s+([-\d.]+)\)\s+\(end\s+([-\d.]+)\s+([-\d.]+)\)/g;
  while ((m = grLineRegex.exec(content)) !== null) {
    const x1 = parseFloat(m[1]);
    const y1 = -parseFloat(m[2]);
    const x2 = parseFloat(m[3]);
    const y2 = -parseFloat(m[4]);
    segments.push({ kind: 'line', x1, y1, x2, y2, width: 0.2, polarity: 'D' });
    expandBounds(bounds, x1, y1, 0.2);
    expandBounds(bounds, x2, y2, 0.2);
  }

  // Parse footprints (footprint ... (at x y) ... (fp_text reference "U1"))
  const fpMatches = content.match(/\(footprint\s+"[^"]*"[\s\S]*?\(at\s+([-\d.]+)\s+([-\d.]+)/g) || [];
  for (const fp of fpMatches) {
    const atM = fp.match(/\(at\s+([-\d.]+)\s+([-\d.]+)/);
    if (!atM) continue;
    const x = parseFloat(atM[1]);
    const y = -parseFloat(atM[2]);
    const nameM = fp.match(/\(footprint\s+"([^"]*)"/);
    flashes.push({ x, y, shape: 'R', w: 2.2, h: 1.5, polarity: 'D', label: nameM?.[1] });
    texts.push({ x, y: y + 1.4, text: (nameM?.[1] || 'FP').slice(0, 12), size: 1.0 });
    expandBounds(bounds, x, y, 2);
  }

  // Parse vias
  const viaRegex = /\(via\s+\(at\s+([-\d.]+)\s+([-\d.]+)\)\s+\(size\s+([-\d.]+)\)/g;
  while ((m = viaRegex.exec(content)) !== null) {
    const x = parseFloat(m[1]);
    const y = -parseFloat(m[2]);
    const size = parseFloat(m[3]) || 0.8;
    flashes.push({ x, y, shape: 'C', w: size, h: size, polarity: 'D' });
    expandBounds(bounds, x, y, size);
  }

  // Count unique nets
  const netSet = new Set<string>();
  const netRegex = /\(net\s+\d+\s+"([^"]+)"\)/g;
  while ((m = netRegex.exec(content)) !== null) {
    if (m[1]) netSet.add(m[1]);
  }

  if (segments.length === 0 && flashes.length === 0) {
    warnings.push('לא נמצאו מסילות או Footprints בקובץ ה-KiCad.');
  }

  return {
    id: `layer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: 'פריסת KiCad PCB',
    fileName,
    format: 'kicad_pcb',
    kind: 'kicad_pcb',
    color: LAYER_COLORS.kicad_pcb,
    visible: true,
    opacity: 0.92,
    units: 'mm',
    segments,
    flashes,
    regions: [],
    texts,
    bounds: finalizeBounds(bounds),
    stats: {
      segments: segments.length,
      flashes: flashes.length,
      regions: 0,
      apertures: 0,
      drills: 0,
      footprints: fpMatches.length,
      nets: netSet.size,
      warnings,
    },
  };
}

export function parseKicadSchFile(fileName: string, content: string): ParsedCadLayer {
  const texts: CadTextItem[] = [];
  const flashes: GerberFlash[] = [];
  const segments: GerberSegment[] = [];
  const bounds = emptyBounds();
  const warnings: string[] = [];

  const wireRegex = /\(wire\s+\(pts\s+\(xy\s+([-\d.]+)\s+([-\d.]+)\)\s+\(xy\s+([-\d.]+)\s+([-\d.]+)\)/g;
  let m: RegExpExecArray | null;
  while ((m = wireRegex.exec(content)) !== null) {
    const x1 = parseFloat(m[1]);
    const y1 = -parseFloat(m[2]);
    const x2 = parseFloat(m[3]);
    const y2 = -parseFloat(m[4]);
    segments.push({ kind: 'line', x1, y1, x2, y2, width: 0.35, polarity: 'D' });
    expandBounds(bounds, x1, y1, 1);
    expandBounds(bounds, x2, y2, 1);
  }

  const labelRegex = /\((?:label|global_label|hierarchical_label)\s+"([^"]+)"[\s\S]*?\(at\s+([-\d.]+)\s+([-\d.]+)/g;
  let netCount = 0;
  while ((m = labelRegex.exec(content)) !== null) {
    const x = parseFloat(m[2]);
    const y = -parseFloat(m[3]);
    texts.push({ x, y, text: m[1], size: 1.8 });
    flashes.push({ x, y, shape: 'C', w: 0.9, h: 0.9, polarity: 'D' });
    expandBounds(bounds, x, y, 2);
    netCount += 1;
  }

  const symMatches = content.match(/\(symbol\s+\(lib_id\s+"([^"]+)"\)[\s\S]*?\(at\s+([-\d.]+)\s+([-\d.]+)/g) || [];
  for (const sym of symMatches) {
    const idM = sym.match(/\(lib_id\s+"([^"]+)"\)/);
    const atM = sym.match(/\(at\s+([-\d.]+)\s+([-\d.]+)/);
    if (!atM) continue;
    const x = parseFloat(atM[1]);
    const y = -parseFloat(atM[2]);
    flashes.push({ x, y, shape: 'R', w: 8, h: 5, polarity: 'D' });
    texts.push({ x: x - 3.2, y: y + 0.6, text: (idM?.[1] || 'SYM').split(':').pop() || 'SYM', size: 1.6 });
    expandBounds(bounds, x, y, 5);
  }

  if (segments.length === 0 && flashes.length === 0 && texts.length === 0) {
    warnings.push('לא נמצאו חוטים, תוויות או רכיבים בקובץ ה-kicad_sch.');
  }

  return {
    id: `layer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    name: 'סכימת KiCad (.kicad_sch)',
    fileName,
    format: 'kicad_sch',
    kind: 'kicad_sch',
    color: LAYER_COLORS.kicad_sch,
    visible: true,
    opacity: 0.95,
    units: 'mm',
    segments,
    flashes,
    regions: [],
    texts,
    bounds: finalizeBounds(bounds),
    stats: {
      segments: segments.length,
      flashes: flashes.length,
      regions: 0,
      apertures: 0,
      drills: 0,
      footprints: symMatches.length,
      nets: netCount,
      warnings,
    },
  };
}

export function parseAnyCadFile(fileName: string, content: string): ParsedCadLayer {
  const { format } = inferLayerKind(fileName, content);
  if (format === 'excellon') return parseExcellonFile(fileName, content);
  if (format === 'kicad_pcb') return parseKicadPcbFile(fileName, content);
  if (format === 'kicad_sch') return parseKicadSchFile(fileName, content);
  if (format === 'kicad_pro') {
    let meta: Record<string, string> = {};
    try {
      const parsed = JSON.parse(content) as { meta?: { filename?: string; version?: number } };
      meta = {
        filename: String(parsed.meta?.filename || fileName),
        version: String(parsed.meta?.version || '—'),
      };
    } catch {
      meta = { filename: fileName, error: 'JSON לא תקין' };
    }
    return {
      id: `layer-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: 'פרויקט KiCad (.kicad_pro)',
      fileName,
      format: 'kicad_pro',
      kind: 'other',
      color: LAYER_COLORS.other,
      visible: true,
      opacity: 1,
      units: 'mm',
      segments: [],
      flashes: [],
      regions: [],
      texts: [{ x: 10, y: 12, text: `KiCad Project: ${meta.filename}`, size: 2.2 }],
      bounds: { minX: 0, minY: 0, maxX: 60, maxY: 24 },
      stats: { segments: 0, flashes: 0, regions: 0, apertures: 0, drills: 0, warnings: [] },
      rawMeta: meta,
    };
  }
  return parseGerberFile(fileName, content);
}

/**
 * Generates an accurate demo Gerber + Excellon layer set representing the Crouzet SQ75/SMi22
 * 74×56mm PCB (Edge cuts, Top Copper traces, Bottom Power pours/pads, Silkscreen labels, Drill holes).
 */
export function buildCrouzetDemoLayers(): ParsedCadLayer[] {
  const edgeCuts = [
    '%FSLAX24Y24*%',
    '%MOMM*%',
    '%ADD10C,0.200*%',
    'D10*',
    'X0Y0D02*',
    'X740000Y0D01*',
    'X740000Y560000D01*',
    'X0Y560000D01*',
    'X0Y0D01*',
    'M02*',
  ].join('\n');

  const topCopper = [
    '%FSLAX24Y24*%',
    '%MOMM*%',
    '%ADD10C,0.650*%',
    '%ADD11R,2.800X2.200*%',
    '%ADD12R,4.800X4.200*%',
    '%ADD13C,1.400*%',
    '%ADD14C,0.350*%',
    'D11*',
    'X80000Y480000D03*',
    'X160000Y480000D03*',
    'X240000Y480000D03*',
    'X320000Y480000D03*',
    'D12*',
    'X190000Y320000D03*',
    'X320000Y320000D03*',
    'X450000Y320000D03*',
    'X190000Y210000D03*',
    'X320000Y210000D03*',
    'X450000Y210000D03*',
    'D10*',
    'X80000Y480000D02*',
    'X80000Y390000D01*',
    'X190000Y390000D01*',
    'X190000Y320000D01*',
    'X160000Y480000D02*',
    'X160000Y420000D01*',
    'X320000Y420000D01*',
    'X320000Y320000D01*',
    'X240000Y480000D02*',
    'X550000Y480000D01*',
    'X550000Y340000D01*',
    'D14*',
    'X320000Y140000D02*',
    'X580000Y140000D01*',
    'X580000Y240000D01*',
    'X640000Y240000D01*',
    'D13*',
    'X550000Y340000D03*',
    'X640000Y240000D03*',
    'X640000Y160000D03*',
    'X640000Y110000D03*',
    'M02*',
  ].join('\n');

  const botCopper = [
    '%FSLAX24Y24*%',
    '%MOMM*%',
    '%ADD10C,0.850*%',
    '%ADD11C,0.300*%',
    '%ADD12R,6.000X5.000*%',
    'G36*',
    'X120000Y120000D02*',
    'X520000Y120000D01*',
    'X520000Y170000D01*',
    'X120000Y170000D01*',
    'X120000Y120000D01*',
    'G37*',
    'D12*',
    'X200000Y440000D03*',
    'X350000Y440000D03*',
    'D10*',
    'X190000Y320000D02*',
    'X190000Y140000D01*',
    'X320000Y320000D02*',
    'X320000Y140000D01*',
    'X450000Y320000D02*',
    'X450000Y140000D01*',
    'D11*',
    'X550000Y440000D02*',
    'X660000Y440000D01*',
    'X660000Y120000D01*',
    'M02*',
  ].join('\n');

  const drill = [
    'M48',
    'METRIC,000.000',
    'T01C3.200',
    'T02C1.200',
    'T03C0.600',
    '%',
    'T01',
    'X005.000Y005.000',
    'X069.000Y005.000',
    'X005.000Y051.000',
    'X069.000Y051.000',
    'T02',
    'X008.000Y048.000',
    'X016.000Y048.000',
    'X024.000Y048.000',
    'X032.000Y048.000',
    'X019.000Y014.000',
    'X032.000Y014.000',
    'X045.000Y014.000',
    'T03',
    'X055.000Y034.000',
    'X064.000Y024.000',
    'X064.000Y016.000',
    'X064.000Y011.000',
    'X037.000Y028.000',
    'M30',
  ].join('\n');

  const lOutline = parseGerberFile('SQ75_Edge_Cuts.gm1', edgeCuts, 'outline');
  const lTop = parseGerberFile('SQ75_Top_Copper.gtl', topCopper, 'copper_top');
  const lBot = parseGerberFile('SQ75_Bottom_Copper.gbl', botCopper, 'copper_bottom');
  const lDrill = parseExcellonFile('SQ75_Plated.drl', drill);

  // Add silkscreen annotations directly as a crisp reference layer
  const lSilk: ParsedCadLayer = {
    id: `layer-silk-demo`,
    name: 'הדפס משי עליון (Silkscreen)',
    fileName: 'SQ75_Top_Silk.gto',
    format: 'gerber',
    kind: 'silk_top',
    color: '#e2e8f0',
    visible: true,
    opacity: 0.9,
    units: 'mm',
    segments: [],
    flashes: [],
    regions: [],
    texts: [
      { x: 6, y: 51.5, text: 'PAD2', size: 1.5 },
      { x: 14, y: 51.5, text: 'PAD3', size: 1.5 },
      { x: 22, y: 51.5, text: 'PAD4', size: 1.5 },
      { x: 30, y: 51.5, text: 'PAD1', size: 1.5 },
      { x: 16, y: 36, text: 'Q_VH / VL', size: 1.4 },
      { x: 29, y: 36, text: 'Q_BH / BL', size: 1.4 },
      { x: 42, y: 36, text: 'Q_NH / NL', size: 1.4 },
      { x: 15, y: 11, text: 'SHUNT 1mΩ', size: 1.3 },
      { x: 52, y: 38, text: 'LM5116', size: 1.5 },
      { x: 56, y: 19, text: 'TLP293 x2', size: 1.3 },
      { x: 56, y: 7, text: 'I144-03H3-2.0.2', size: 1.3 },
    ],
    bounds: { minX: 0, minY: 0, maxX: 74, maxY: 56 },
    stats: { segments: 0, flashes: 0, regions: 0, apertures: 0, drills: 0, warnings: [] },
  };

  return [lOutline, lBot, lTop, lSilk, lDrill];
}
