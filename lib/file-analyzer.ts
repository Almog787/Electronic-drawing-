/**
 * Pure client-side multi-format electronics file analyzer.
 * Parses Gerber RS-274X, Excellon Drill, KiCad (.kicad_pcb/.kicad_sch/.kicad_pro/.net),
 * SPICE netlists (.cir/.sp/.netlist), BOM CSV/TSV, JSON specs/continuity, BoardView (.brd),
 * and PCB reference images directly in the browser (zero server uploads).
 */

import {
  parseAnyCadFile,
  type ParsedCadLayer,
} from './gerber-parser';
import { parseSpiceNetlist } from './spice-engine';
import type { BoardDocument, BomItem, ReContinuityLink } from './types';

export type AnalyzedFileCategory =
  | 'gerber'
  | 'excellon'
  | 'kicad_pcb'
  | 'kicad_sch'
  | 'kicad_pro'
  | 'kicad_net'
  | 'spice'
  | 'bom_csv'
  | 'board_json'
  | 'continuity_json'
  | 'boardview'
  | 'image'
  | 'unknown';

export interface AnalysisFinding {
  id: string;
  severity: 'ok' | 'info' | 'warning' | 'error';
  code: string;
  messageHe: string;
}

export interface AnalysisMetric {
  labelHe: string;
  value: string;
}

export interface AnalyzedFileResult {
  id: string;
  fileName: string;
  sizeBytes: number;
  category: AnalyzedFileCategory;
  categoryLabelHe: string;
  fingerprint: string;
  lineCount: number;
  analyzedAt: string;
  summaryHe: string;
  metrics: AnalysisMetric[];
  findings: AnalysisFinding[];
  extractedNets: string[];
  previewText?: string;
  // Typed payloads for one-click forwarding into workbench tools
  cadLayer?: ParsedCadLayer;
  spiceNetlist?: string;
  boardDoc?: BoardDocument;
  bomItems?: BomItem[];
  continuityLinks?: ReContinuityLink[];
  imageUrl?: string;
  imageDimensions?: { w: number; h: number };
}

function fnv1aHex(str: string): string {
  let h = 0x811c9dc5;
  const max = Math.min(str.length, 65536);
  for (let i = 0; i < max; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).toUpperCase().padStart(8, '0');
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function parseCsvLine(line: string, delim: string): string[] {
  const out: string[] = [];
  let cur = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        cur += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === delim && !inQuotes) {
      out.push(cur.trim());
      cur = '';
    } else {
      cur += ch;
    }
  }
  out.push(cur.trim());
  return out;
}

function detectFileCategory(fileName: string, content: string): AnalyzedFileCategory {
  const low = fileName.toLowerCase();
  if (/\.(png|jpg|jpeg|webp|bmp|gif)$/.test(low)) return 'image';
  if (low.endsWith('.brd')) return 'boardview';
  if (low.endsWith('.kicad_pcb') || content.includes('(kicad_pcb')) return 'kicad_pcb';
  if (low.endsWith('.kicad_sch') || content.includes('(kicad_sch')) return 'kicad_sch';
  if (low.endsWith('.kicad_pro')) return 'kicad_pro';
  if (low.endsWith('.net')) {
    if (content.includes('(export') && content.includes('(nets')) return 'kicad_net';
    if (/^\s*\.?(tran|ac|dc|op)\b/im.test(content)) return 'spice';
    return 'kicad_net';
  }
  if (low.endsWith('.cir') || low.endsWith('.sp') || low.endsWith('.spice') || low.endsWith('.netlist')) {
    return 'spice';
  }
  if (
    low.endsWith('.drl') ||
    low.endsWith('.xln') ||
    low.endsWith('.exc') ||
    (content.includes('M48') && /T0?\d+C[\d.]+/i.test(content))
  ) {
    return 'excellon';
  }
  if (/\.(gbr|ger|gtl|gbl|gts|gbs|gto|gbo|gko|gm1|gd1|edg|cmp|sol|stc|sts|plc|pls)$/.test(low)) {
    return 'gerber';
  }
  if (/%FS[LT][AI]X\d\dY\d\d/.test(content) || (content.includes('%MOMM') || content.includes('%MOIN'))) {
    return 'gerber';
  }
  if (low.endsWith('.csv') || low.endsWith('.tsv')) {
    return 'bom_csv';
  }
  if (low.endsWith('.json')) {
    try {
      const parsed = JSON.parse(content) as Record<string, unknown>;
      if (parsed && Array.isArray(parsed.sheets) && typeof parsed.partNumber === 'string') {
        return 'board_json';
      }
      if (Array.isArray(parsed) && parsed.length > 0 && 'fromRef' in (parsed[0] as object)) {
        return 'continuity_json';
      }
      if (parsed && Array.isArray(parsed.links)) {
        return 'continuity_json';
      }
      return 'board_json';
    } catch {
      return 'unknown';
    }
  }
  if (/^\s*\.(tran|ac|dc|op)\b/im.test(content) && /^\s*[RCLVID]\w*\s+\S+\s+\S+/im.test(content)) {
    return 'spice';
  }
  return 'unknown';
}

const CATEGORY_LABELS: Record<AnalyzedFileCategory, string> = {
  gerber: 'Gerber RS-274X',
  excellon: 'קידוחים Excellon',
  kicad_pcb: 'פריסת KiCad PCB',
  kicad_sch: 'סכימת KiCad',
  kicad_pro: 'פרויקט KiCad',
  kicad_net: 'KiCad Netlist',
  spice: 'Netlist של SPICE',
  bom_csv: 'טבלת BOM / CSV',
  board_json: 'מפרט כרטיס JSON',
  continuity_json: 'מפת רציפות JSON',
  boardview: 'קובץ BoardView (.brd)',
  image: 'תמונת ייחוס ל-PCB',
  unknown: 'קובץ טקסט / לא מזוהה',
};

function buildDocFromBom(fileName: string, items: BomItem[]): BoardDocument {
  const baseName = fileName.replace(/\.[^.]+$/, '');
  const id = `import-bom-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
  return {
    id,
    title: `כרטיס מיובא — ${baseName}`,
    subtitle: `יובא אוטומטית מקובץ BOM (${items.length} שורות רכיבים)`,
    manufacturer: 'מיובא מקומית',
    partNumber: baseName.toUpperCase().slice(0, 24) || 'IMPORTED',
    pcbCode: 'TBD (BOM Import)',
    controllerLabel: 'TBD',
    boardMarking: 'Imported via File Analyzer',
    docNotice: 'מסמך זה נוצר אוטומטית בדפדפן מניתוח קובץ BOM מקומי. השלם נתוני מחברים ורשתות בלשונית "שרטוטים" או "מעבדת PCB".',
    revisionDate: new Date().toISOString().slice(0, 10),
    isBuiltIn: false,
    systemParameters: [
      { id: 'vin', label: 'מתח כניסה (POWER_IN)', value: 'TBD', source: 'לאימות במעבדה', status: 'TBD' },
      { id: 'bom_count', label: 'כמות שורות BOM', value: `${items.length} פריטים`, source: fileName, status: 'VERIFIED' },
    ],
    connectors: [],
    sheets: [
      {
        id: 1,
        code: 'SHEET 01',
        titleHe: 'דיאגרמת בלוקים מערכתית (ייבוא BOM)',
        titleEn: 'Imported System Overview',
        summary: `יובא מקובץ ${fileName} עם ${items.length} רכיבים.`,
        status: 'TBD',
        faultFlags: [],
        keyNets: ['POWER_IN', 'GND'],
      },
    ],
    bom: items,
    faultFlags: [],
    emergencyCodes: [],
    checklist: [
      {
        id: `${id}-chk-1`,
        group: 'בדיקות פתיחה לאחר ייבוא BOM',
        title: 'בדיקת קצר בין מסילת כוח ראשית ל-GND',
        target: 'POWER_IN ↔ GND',
        expected: '> 1 kΩ (ללא קצר)',
        sheetId: 1,
        critical: true,
      },
    ],
    nets: {
      POWER_IN: {
        name: 'POWER_IN',
        domain: 'Power Input',
        status: 'TBD',
        voltageSpec: 'TBD',
        sheets: [1],
        description: 'כניסת מתח ראשית.',
      },
      GND: {
        name: 'GND',
        domain: 'Ground',
        status: 'TBD',
        voltageSpec: '0 V',
        sheets: [1],
        description: 'ייחוס 0V.',
      },
    },
    components: {},
    officialLinks: [],
  };
}

function readImageDimensions(url: string): Promise<{ w: number; h: number } | undefined> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = () => resolve(undefined);
    img.src = url;
  });
}

export async function analyzeUploadedFile(file: File): Promise<AnalyzedFileResult> {
  const id = `an-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const analyzedAt = new Date().toLocaleTimeString('he-IL', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const low = file.name.toLowerCase();

  // Image branch (PCB photo inspection)
  if (file.type.startsWith('image/') || /\.(png|jpg|jpeg|webp|bmp|gif)$/.test(low)) {
    const dataUrl = await new Promise<string>((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result || ''));
      reader.onerror = () => reject(new Error('read error'));
      reader.readAsDataURL(file);
    });
    const dims = await readImageDimensions(dataUrl);
    return {
      id,
      fileName: file.name,
      sizeBytes: file.size,
      category: 'image',
      categoryLabelHe: CATEGORY_LABELS.image,
      fingerprint: fnv1aHex(file.name + ':' + file.size),
      lineCount: 0,
      analyzedAt,
      summaryHe: dims
        ? `תמונת ייחוס באיכות ${dims.w}×${dims.h} פיקסלים נטענה מקומית לתיעוד וסימון רכיבים.`
        : 'תמונת ייחוס נטענה מקומית בדפדפן.',
      metrics: [
        { labelHe: 'גודל קובץ', value: formatBytes(file.size) },
        { labelHe: 'רזולוציה', value: dims ? `${dims.w}×${dims.h} px` : 'לא זמין' },
        { labelHe: 'סוג מדיה', value: file.type || 'image/*' },
      ],
      findings: [
        {
          id: `${id}-img-1`,
          severity: 'info',
          code: 'RE-PHOTO',
          messageHe: 'תמונות PCB משמשות לקריאת סימוני IC והצלבת מיקום פיזי מול מפת הרציפות — שכבות פנימיות מחייבות מדידת Ω או קבצי Gerber.',
        },
        ...(dims && (dims.w < 1000 || dims.h < 700)
          ? [
              {
                id: `${id}-img-res`,
                severity: 'warning' as const,
                code: 'LOW-RES',
                messageHe: 'הרזולוציה נמוכה יחסית (פחות מ-1000×700) — מומלץ לצלם תקריב חד לקריאת קודי SMD קטנים.',
              },
            ]
          : [
              {
                id: `${id}-img-ok`,
                severity: 'ok' as const,
                code: 'RES-OK',
                messageHe: 'רזולוציה מתאימה לבחינה ויזואלית של סימוני רכיבים והדפס משי.',
              },
            ]),
      ],
      extractedNets: [],
      imageUrl: dataUrl,
      imageDimensions: dims,
    };
  }

  // Binary BoardView guard
  const content = await file.text();
  const lines = content.split(/\r?\n/);
  const fingerprint = fnv1aHex(content);
  const category = detectFileCategory(file.name, content);
  const findings: AnalysisFinding[] = [];
  const metrics: AnalysisMetric[] = [
    { labelHe: 'גודל קובץ', value: formatBytes(file.size) },
    { labelHe: 'שורות', value: lines.length.toLocaleString('en-US') },
    { labelHe: 'חתימה מקומית', value: `FNV-${fingerprint}` },
  ];
  let extractedNets: string[] = [];
  let summaryHe = 'הקובץ נסרק מקומית בדפדפן.';
  let cadLayer: ParsedCadLayer | undefined;
  let spiceNetlist: string | undefined;
  let boardDoc: BoardDocument | undefined;
  let bomItems: BomItem[] | undefined;
  let continuityLinks: ReContinuityLink[] | undefined;

  if (category === 'gerber' || category === 'excellon' || category === 'kicad_pcb' || category === 'kicad_sch' || category === 'kicad_pro') {
    cadLayer = parseAnyCadFile(file.name, content);
    const bw = Math.max(0, cadLayer.bounds.maxX - cadLayer.bounds.minX);
    const bh = Math.max(0, cadLayer.bounds.maxY - cadLayer.bounds.minY);
    metrics.push(
      { labelHe: 'מידות משוערות', value: `${bw.toFixed(1)} × ${bh.toFixed(1)} mm` },
      { labelHe: 'יחידות', value: cadLayer.units === 'mm' ? 'mm' : 'inch' }
    );
    if (cadLayer.stats.segments > 0) metrics.push({ labelHe: 'מסילות / קווים', value: String(cadLayer.stats.segments) });
    if (cadLayer.stats.flashes > 0) metrics.push({ labelHe: 'פדים / Vias', value: String(cadLayer.stats.flashes) });
    if (cadLayer.stats.regions > 0) metrics.push({ labelHe: 'אזורי נחושת', value: String(cadLayer.stats.regions) });
    if (cadLayer.stats.drills > 0) metrics.push({ labelHe: 'קידוחים', value: String(cadLayer.stats.drills) });
    if (cadLayer.stats.footprints) metrics.push({ labelHe: 'Footprints / סמלים', value: String(cadLayer.stats.footprints) });
    if (cadLayer.stats.nets) metrics.push({ labelHe: 'רשתות (Nets)', value: String(cadLayer.stats.nets) });

    // Extract net names for KiCad files
    if (category === 'kicad_pcb') {
      const netSet = new Set<string>();
      const nr = /\(net\s+\d+\s+"([^"]+)"\)/g;
      let m: RegExpExecArray | null;
      while ((m = nr.exec(content)) !== null) {
        if (m[1]) netSet.add(m[1]);
      }
      extractedNets = Array.from(netSet).slice(0, 40);
    } else if (category === 'kicad_sch') {
      const netSet = new Set<string>();
      const lr = /\((?:label|global_label|hierarchical_label)\s+"([^"]+)"/g;
      let m: RegExpExecArray | null;
      while ((m = lr.exec(content)) !== null) {
        if (m[1]) netSet.add(m[1]);
      }
      extractedNets = Array.from(netSet).slice(0, 40);
    }

    // DFM & Integrity Checks
    const thinSegs = cadLayer.segments.filter((s) => s.width > 0 && s.width < 0.15).length;
    if (thinSegs > 0 && category !== 'kicad_sch') {
      findings.push({
        id: `${id}-thin`,
        severity: 'warning',
        code: 'DFM-TRACE',
        messageHe: `נמצאו ${thinSegs} מסילות דקות מתחת ל-0.15mm — בדוק מרווחי ייצור וזרם מותר.`,
      });
    }
    const tinyDrills =
      category === 'excellon'
        ? cadLayer.flashes.filter((f) => f.w > 0 && f.w < 0.3).length
        : 0;
    if (tinyDrills > 0) {
      findings.push({
        id: `${id}-drill`,
        severity: 'warning',
        code: 'DFM-DRILL',
        messageHe: `נמצאו ${tinyDrills} קידוחים קטנים מתחת ל-0.30mm (עלות Laser/Micro-via גבוהה יותר).`,
      });
    }
    for (const w of cadLayer.stats.warnings) {
      findings.push({ id: `${id}-w-${findings.length}`, severity: 'warning', code: 'PARSE', messageHe: w });
    }
    if (findings.length === 0) {
      findings.push({
        id: `${id}-ok`,
        severity: 'ok',
        code: 'CAD-OK',
        messageHe: 'הקובץ פוענח בהצלחה ללא שגיאות מבנה — מוכן לצפייה ומדידה במציג Gerber / KiCad.',
      });
    }
    summaryHe = `שכבת ${cadLayer.name} פוענחה (${bw.toFixed(1)}×${bh.toFixed(1)}mm) ומוכנה לפתיחה ישירה במציג.`;
  } else if (category === 'spice') {
    spiceNetlist = content;
    const parsed = parseSpiceNetlist(content);
    const primaryAnalysis = parsed.analyses[0]?.kind || 'OP';
    metrics.push(
      { labelHe: 'רכיבים', value: String(parsed.elements.length) },
      { labelHe: 'סוג ניתוח', value: primaryAnalysis }
    );
    extractedNets = parsed.nodes.slice(0, 40);
    const hasGnd = parsed.elements.some((el) => el.n1 === '0' || el.n2 === '0');
    if (!hasGnd) {
      findings.push({
        id: `${id}-gnd`,
        severity: 'error',
        code: 'SPICE-GND',
        messageHe: 'לא נמצא צומת ייחוס 0 (GND) במעגל — פותר MNA מחייב אדמה 0.',
      });
    }
    if (parsed.warnings.length > 0) {
      parsed.warnings.forEach((w, idx) =>
        findings.push({ id: `${id}-sw-${idx}`, severity: 'warning', code: 'SPICE-WARN', messageHe: w })
      );
    }
    if (parsed.elements.length === 0) {
      findings.push({
        id: `${id}-empty`,
        severity: 'error',
        code: 'SPICE-EMPTY',
        messageHe: 'לא זוהו רכיבי R/C/L/V/I/D תקינים ב-Netlist.',
      });
    } else if (hasGnd && parsed.warnings.length === 0) {
      findings.push({
        id: `${id}-sok`,
        severity: 'ok',
        code: 'SPICE-OK',
        messageHe: `זוהו ${parsed.elements.length} רכיבים ו-${extractedNets.length} צמתים — ניתן להריץ מיד בסימולטור ה-SPICE המקומי.`,
      });
    }
    summaryHe = `Netlist של SPICE (${parsed.elements.length} רכיבים, ניתוח ${primaryAnalysis}) מוכן להרצה מקומית.`;
  } else if (category === 'kicad_net') {
    const netSet = new Set<string>();
    const nr = /\(name\s+"([^"]+)"\)/g;
    let m: RegExpExecArray | null;
    while ((m = nr.exec(content)) !== null) {
      if (m[1] && !m[1].startsWith('unconnected-')) netSet.add(m[1]);
    }
    extractedNets = Array.from(netSet).slice(0, 50);
    const compMatches = content.match(/\(comp\s+\(ref\s+"[^"]+"/g) || [];
    metrics.push(
      { labelHe: 'רכיבים', value: String(compMatches.length) },
      { labelHe: 'רשתות (Nets)', value: String(extractedNets.length) }
    );
    findings.push({
      id: `${id}-net-ok`,
      severity: extractedNets.length > 0 ? 'ok' : 'warning',
      code: 'NET-PARSED',
      messageHe:
        extractedNets.length > 0
          ? `חולצו ${compMatches.length} רכיבים ו-${extractedNets.length} רשתות מקובץ ה-Netlist.`
          : 'לא נמצאו רשתות במבנה S-expression של KiCad.',
    });
    summaryHe = `KiCad Netlist נסרק (${compMatches.length} רכיבים, ${extractedNets.length} רשתות).`;
  } else if (category === 'bom_csv') {
    const delim = low.endsWith('.tsv') ? '\t' : content.includes(';') && !content.includes(',') ? ';' : ',';
    const nonEmpty = lines.map((l) => l.trim()).filter(Boolean);
    if (nonEmpty.length < 2) {
      findings.push({
        id: `${id}-csv-empty`,
        severity: 'error',
        code: 'CSV-EMPTY',
        messageHe: 'הקובץ אינו מכיל שורות נתונים מתחת לכותרת.',
      });
    } else {
      const header = parseCsvLine(nonEmpty[0], delim).map((h) => h.toLowerCase().replace(/\uFEFF/g, ''));
      const findCol = (pats: string[]) => header.findIndex((h) => pats.some((p) => h.includes(p)));
      const colRef = findCol(['designator', 'ref', 'reference', 'part']);
      const colQty = findCol(['qty', 'quantity', 'count', 'כמות']);
      const colVal = findCol(['marking', 'value', 'val', 'mpn', 'סימון']);
      const colDesc = findCol(['desc', 'comment', 'title', 'תיאור']);
      const colPkg = findCol(['package', 'footprint', 'case', 'מארז']);

      const items: BomItem[] = [];
      const prefixCount: Record<string, number> = {};
      let missingPkg = 0;

      for (let i = 1; i < nonEmpty.length; i++) {
        const cols = parseCsvLine(nonEmpty[i], delim);
        const ref = (colRef >= 0 ? cols[colRef] : cols[0]) || `PART-${i}`;
        const qtyRaw = colQty >= 0 ? parseInt(cols[colQty], 10) : 1;
        const pkg = (colPkg >= 0 ? cols[colPkg] : '') || 'TBD';
        if (pkg === 'TBD') missingPkg++;
        const prefix = (ref.match(/^[A-Za-z]+/)?.[0] || 'OTHER').toUpperCase();
        prefixCount[prefix] = (prefixCount[prefix] || 0) + 1;
        items.push({
          id: `bom-${i}-${Date.now()}`,
          designator: ref,
          qty: Number.isFinite(qtyRaw) && qtyRaw > 0 ? qtyRaw : 1,
          marking: (colVal >= 0 ? cols[colVal] : cols[1]) || '—',
          description: (colDesc >= 0 ? cols[colDesc] : cols[2]) || 'רכיב מיובא מ-CSV',
          package: pkg,
          status: 'LIKELY',
          sheetIds: [1],
        });
      }

      bomItems = items;
      boardDoc = buildDocFromBom(file.name, items);
      const totalQty = items.reduce((s, it) => s + it.qty, 0);
      const topFamilies = Object.entries(prefixCount)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4)
        .map(([k, v]) => `${k}:${v}`)
        .join(' · ');

      metrics.push(
        { labelHe: 'שורות BOM', value: String(items.length) },
        { labelHe: 'כמות רכיבים כוללת', value: String(totalQty) },
        { labelHe: 'משפחות מובילות', value: topFamilies || '—' }
      );
      findings.push({
        id: `${id}-bom-ok`,
        severity: 'ok',
        code: 'BOM-PARSED',
        messageHe: `זוהו ${items.length} שורות BOM (סה״כ ${totalQty} יחידות) — ניתן לייבא ישירות לספריית המסמכים.`,
      });
      if (missingPkg > 0) {
        findings.push({
          id: `${id}-bom-pkg`,
          severity: 'warning',
          code: 'BOM-PKG',
          messageHe: `ל־${missingPkg} שורות חסר מארז/Footprint (סומנו כ-TBD להשלמה ידנית).`,
        });
      }
      summaryHe = `טבלת BOM נסרקה (${items.length} שורות, ${totalQty} יחידות) ומוכנה לייבוא כמסמך כרטיס חדש.`;
    }
  } else if (category === 'board_json' || category === 'continuity_json') {
    try {
      const parsed = JSON.parse(content) as unknown;
      if (category === 'continuity_json') {
        const arr = Array.isArray(parsed)
          ? (parsed as ReContinuityLink[])
          : (((parsed as { links?: ReContinuityLink[] }).links || []) as ReContinuityLink[]);
        continuityLinks = arr.map((l, idx) => ({
          id: l.id || `re-imp-${Date.now()}-${idx}`,
          fromRef: String(l.fromRef || '?'),
          toRef: String(l.toRef || '?'),
          netName: String(l.netName || 'NET'),
          measuredOhm: String(l.measuredOhm || '—'),
          verified: Boolean(l.verified),
          layerHint: l.layerHint || 'Unknown',
          notes: String(l.notes || ''),
        }));
        extractedNets = Array.from(new Set(continuityLinks.map((l) => l.netName))).slice(0, 40);
        metrics.push(
          { labelHe: 'חיבורי רציפות', value: String(continuityLinks.length) },
          { labelHe: 'רשתות', value: String(extractedNets.length) }
        );
        findings.push({
          id: `${id}-re-ok`,
          severity: 'ok',
          code: 'RE-JSON',
          messageHe: `נמצאו ${continuityLinks.length} מדידות רציפות — מוכנות לטעינה ישירה למפת הרציפות ו-DRC.`,
        });
        summaryHe = `קובץ רציפות (${continuityLinks.length} חיבורים) מוכן לייבוא למעבדת ה-PCB.`;
      } else {
        const doc = parsed as Partial<BoardDocument>;
        if (doc.title && doc.partNumber && Array.isArray(doc.sheets)) {
          boardDoc = {
            ...(doc as BoardDocument),
            id: doc.id || `json-${Date.now()}`,
            isBuiltIn: false,
            bom: doc.bom || [],
            connectors: doc.connectors || [],
            faultFlags: doc.faultFlags || [],
            emergencyCodes: doc.emergencyCodes || [],
            checklist: doc.checklist || [],
            nets: doc.nets || {},
            components: doc.components || {},
            officialLinks: doc.officialLinks || [],
            systemParameters: doc.systemParameters || [],
          };
          extractedNets = Object.keys(boardDoc.nets).slice(0, 40);
          metrics.push(
            { labelHe: 'גיליונות', value: String(boardDoc.sheets.length) },
            { labelHe: 'שורות BOM', value: String(boardDoc.bom.length) },
            { labelHe: 'דגלי תקלה', value: String(boardDoc.faultFlags.length) }
          );
          findings.push({
            id: `${id}-doc-ok`,
            severity: 'ok',
            code: 'DOC-OK',
            messageHe: `מפרט כרטיס מלא (${boardDoc.partNumber}) מאומת ומוכן לפתיחה בספריית המסמכים.`,
          });
          summaryHe = `מסמך ${boardDoc.title} (${boardDoc.sheets.length} גיליונות, ${boardDoc.bom.length} שורות BOM).`;
        } else {
          findings.push({
            id: `${id}-json-info`,
            severity: 'info',
            code: 'JSON-RAW',
            messageHe: 'קובץ JSON תקין נסרק, אך אינו במבנה BoardDocument מלא של המערכת.',
          });
          summaryHe = 'קובץ JSON כללי נסרק מקומית.';
        }
      }
    } catch {
      findings.push({
        id: `${id}-json-err`,
        severity: 'error',
        code: 'JSON-BAD',
        messageHe: 'שגיאת תחביר בקובץ JSON — לא ניתן לפענח.',
      });
      summaryHe = 'שגיאה בפיענוח קובץ JSON.';
    }
  } else if (category === 'boardview') {
    const isAscii = /^[\x09\x0a\x0d\x20-\x7e]{0,200}/.test(content.slice(0, 200));
    findings.push({
      id: `${id}-bv`,
      severity: 'info',
      code: 'OPENBOARDVIEW',
      messageHe:
        'קבצי BoardView (.brd) מלאים נתמכים באופן מלא בכלי הדסקטופ OpenBoardView (C++/SDL2). בדפדפן ניתן לצפות במטא-דאטה וברשתות בסיסיות אם הקובץ הוא טקסטואלי.',
    });
    if (isAscii) {
      const partMatches = content.match(/\b[RQCLUDJ]\d{1,4}\b/g) || [];
      const uniqParts = Array.from(new Set(partMatches));
      if (uniqParts.length > 0) {
        metrics.push({ labelHe: 'סימוני רכיבים שזוהו', value: String(uniqParts.length) });
        extractedNets = uniqParts.slice(0, 30);
      }
    }
    summaryHe = 'קובץ BoardView (.brd) זוהה — הוצגה תצוגה מקדימה והמלצת פתיחה ב-OpenBoardView.';
  } else {
    findings.push({
      id: `${id}-unk`,
      severity: 'warning',
      code: 'FORMAT',
      messageHe: 'פורמט הקובץ לא זוהה אוטומטית. נתמכים: Gerber, Excellon, KiCad, SPICE, BOM CSV, JSON, BRD ותמונות PCB.',
    });
    summaryHe = 'הקובץ נסרק כטקסט חופשי.';
  }

  return {
    id,
    fileName: file.name,
    sizeBytes: file.size,
    category,
    categoryLabelHe: CATEGORY_LABELS[category],
    fingerprint,
    lineCount: lines.length,
    analyzedAt,
    summaryHe,
    metrics,
    findings,
    extractedNets,
    previewText: content.slice(0, 1200),
    cadLayer,
    spiceNetlist,
    boardDoc,
    bomItems,
    continuityLinks,
  };
}
