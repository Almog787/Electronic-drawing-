import type { BoardDocument, ReContinuityLink } from './types';

/**
 * Generates real, downloadable KiCad / Gerber / SPICE Netlist files purely client-side
 * (no server required — works natively on GitHub Pages).
 */

export function downloadTextFile(filename: string, content: string, mime = 'text/plain;charset=utf-8') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function generateKicadNetlist(doc: BoardDocument, links: ReContinuityLink[] = []): string {
  const netGroups = new Map<string, Set<string>>();

  Object.keys(doc.nets).forEach((netName) => {
    if (!netGroups.has(netName)) netGroups.set(netName, new Set());
  });

  for (const conn of doc.connectors) {
    for (const p of conn.pins) {
      if (!netGroups.has(p.netName)) netGroups.set(p.netName, new Set());
      netGroups.get(p.netName)!.add(`${conn.id}:${p.pin}`);
    }
  }

  for (const lk of links) {
    if (!lk.netName) continue;
    if (!netGroups.has(lk.netName)) netGroups.set(lk.netName, new Set());
    netGroups.get(lk.netName)!.add(lk.fromRef);
    netGroups.get(lk.netName)!.add(lk.toRef);
  }

  const compLines = doc.bom.map(
    (b) =>
      `    (comp (ref "${b.designator.replaceAll('"', '')}")\n` +
      `      (value "${(b.marking || b.description).replaceAll('"', '')}")\n` +
      `      (footprint "Custom:${b.package.replaceAll(/[^a-zA-Z0-9_-]/g, '_')}")\n` +
      `      (fields (field (name "Status") "${b.status}"))\n` +
      `    )`
  );

  let netIdx = 1;
  const netLines: string[] = [];
  for (const [netName, nodes] of netGroups.entries()) {
    const nodeXml = Array.from(nodes)
      .map((n) => {
        const [ref, pin] = n.includes(':') ? n.split(':') : [n, '1'];
        return `      (node (ref "${ref}") (pin "${pin || '1'}"))`;
      })
      .join('\n');
    netLines.push(
      `    (net (code "${netIdx++}") (name "${netName.replaceAll('"', '')}")\n${nodeXml || '      (node (ref "TP1") (pin "1"))'}\n    )`
    );
  }

  return [
    '(export (version "E")',
    '  (design',
    `    (source "${doc.title.replaceAll('"', '')}")`,
    `    (date "${new Date().toISOString().slice(0, 10)}")`,
    '    (tool "Crouzet SQ75 Client-Side Reverse Engineering Workbench")',
    '  )',
    '  (components',
    ...compLines,
    '  )',
    '  (nets',
    ...netLines,
    '  )',
    ')',
  ].join('\n');
}

export function generateKicadSchematicStarter(doc: BoardDocument, links: ReContinuityLink[] = []): string {
  const esc = (s: string) => s.replaceAll('"', "'").replace(/\r?\n/g, ' ');
  const lines: string[] = [
    '(kicad_sch (version 20231120) (generator "sq75-client-workbench")',
    '  (paper "A3")',
    '  (title_block',
    `    (title "${esc(doc.title)}")`,
    `    (rev "${esc(doc.pcbCode)}")`,
    `    (company "${esc(doc.manufacturer)}")`,
    '  )',
    '  (lib_symbols)',
  ];

  // Place net labels and stub wires on a clean A3 grid so KiCad / ecadforge renders immediately
  const netNames = Array.from(new Set([...Object.keys(doc.nets), ...links.map((l) => l.netName).filter(Boolean)]));
  netNames.slice(0, 36).forEach((net, i) => {
    const col = Math.floor(i / 12);
    const row = i % 12;
    const x = 35 + col * 90;
    const y = 35 + row * 18;
    lines.push(`  (wire (pts (xy ${x} ${y}) (xy ${x + 30} ${y})) (stroke (width 0) (type default)))`);
    lines.push(`  (global_label "${esc(net)}" (shape input) (at ${x + 30} ${y} 0) (effects (font (size 1.27 1.27))))`);
  });

  // Add BOM summary notes
  doc.bom.slice(0, 16).forEach((item, i) => {
    const x = 320;
    const y = 35 + i * 11;
    lines.push(
      `  (text "${esc(`${item.designator}: ${item.marking} [${item.status}]`)}" (at ${x} ${y} 0) (effects (font (size 1.2 1.2))))`
    );
  });

  lines.push(')');
  return lines.join('\n');
}

export function generateKicadPcbStarter(doc: BoardDocument, links: ReContinuityLink[] = []): string {
  const esc = (s: string) => s.replaceAll('"', "'");
  const lines: string[] = [
    '(kicad_pcb (version 20240108) (generator "sq75-client-workbench")',
    '  (general (thickness 1.6))',
    '  (layers',
    '    (0 "F.Cu" signal)',
    '    (31 "B.Cu" signal)',
    '    (37 "F.SilkS" user "F.Silkscreen")',
    '    (44 "Edge.Cuts" user)',
    '  )',
    '  (net 0 "")',
  ];

  const uniqueNets = Array.from(new Set([...Object.keys(doc.nets).slice(0, 20), ...links.map((l) => l.netName).filter(Boolean)]));
  uniqueNets.forEach((n, idx) => {
    lines.push(`  (net ${idx + 1} "${esc(n)}")`);
  });

  // 74 x 56 mm board outline
  lines.push(
    '  (gr_line (start 0 0) (end 74 0) (stroke (width 0.15) (type solid)) (layer "Edge.Cuts"))',
    '  (gr_line (start 74 0) (end 74 56) (stroke (width 0.15) (type solid)) (layer "Edge.Cuts"))',
    '  (gr_line (start 74 56) (end 0 56) (stroke (width 0.15) (type solid)) (layer "Edge.Cuts"))',
    '  (gr_line (start 0 56) (end 0 0) (stroke (width 0.15) (type solid)) (layer "Edge.Cuts"))'
  );

  // Place key footprints on grid matching SQ75 hardware
  doc.bom.slice(0, 12).forEach((item, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    const x = 12 + col * 16;
    const y = 12 + row * 16;
    lines.push(
      `  (footprint "${esc(item.designator)}" (layer "F.Cu") (at ${x} ${y})`,
      `    (property "Reference" "${esc(item.designator)}")`,
      `    (property "Value" "${esc(item.marking || item.package)}")`,
      '  )'
    );
  });

  // Example copper track skeleton
  lines.push(
    '  (segment (start 8 8) (end 24 8) (width 0.8) (layer "F.Cu") (net 1))',
    '  (segment (start 24 8) (end 40 24) (width 0.8) (layer "F.Cu") (net 1))',
    '  (via (at 40 24) (size 0.9) (drill 0.45) (layers "F.Cu" "B.Cu") (net 1))',
    ')'
  );

  return lines.join('\n');
}

export interface DrcFinding {
  id: string;
  severity: 'error' | 'warning' | 'ok';
  rule: string;
  messageHe: string;
}

export function runReverseEngineeringDrc(doc: BoardDocument, links: ReContinuityLink[]): DrcFinding[] {
  const findings: DrcFinding[] = [];

  // 1. Check for critical unverified short / bridge fault flags
  const hasBridgeFlag = doc.faultFlags.some((f) => f.id.includes('01') || f.code.includes('FLAG-01'));
  if (hasBridgeFlag) {
    findings.push({
      id: 'drc-bridge',
      severity: 'error',
      rule: 'SHUNT-BRIDGE-SHORT',
      messageHe: 'זוהתה אזהרת גשר 0Ω בין פד 3 ל-1 (FAULT-FLAG-01) — יש לנתק פיזית לפני תכנון מחדש או חיבור Ballast.',
    });
  }

  // 2. Detect conflicting net names mapped to the same pin
  const pinToNets = new Map<string, Set<string>>();
  for (const lk of links) {
    for (const ref of [lk.fromRef, lk.toRef]) {
      const k = ref.trim().toUpperCase();
      if (!k) continue;
      if (!pinToNets.has(k)) pinToNets.set(k, new Set());
      if (lk.netName.trim()) pinToNets.get(k)!.add(lk.netName.trim());
    }
  }
  for (const [pin, nets] of pinToNets.entries()) {
    if (nets.size > 1) {
      findings.push({
        id: `drc-conflict-${pin}`,
        severity: 'error',
        rule: 'MULTI-NET-PIN-SHORT',
        messageHe: `התנגשות רשתות על רגל ${pin}: ממופה ל-${Array.from(nets).join(' ו-')}. ייתכן קצר בפועל על הלוח.`,
      });
    }
  }

  // 3. Detect unverified low-ohm (< 2 Ω) continuity between POWER_IN and GND
  for (const lk of links) {
    const ohmNum = parseFloat(lk.measuredOhm.replace(/[^0-9.]/g, ''));
    const pair = `${lk.fromRef} ${lk.toRef} ${lk.netName}`.toUpperCase();
    if (!Number.isNaN(ohmNum) && ohmNum < 2.0 && pair.includes('POWER_IN') && pair.includes('GND')) {
      findings.push({
        id: `drc-pwr-gnd-${lk.id}`,
        severity: 'error',
        rule: 'POWER-TO-GND-SHORT',
        messageHe: `מדידת ${lk.measuredOhm} Ω בין ${lk.fromRef} ל-${lk.toRef} מצביעה על קצר ישיר ב-POWER_IN!`,
      });
    }
  }

  // 4. Unverified TBD components in BOM
  const tbdCount = doc.bom.filter((b) => b.status === 'TBD' || b.status === 'FAULT').length;
  if (tbdCount > 0) {
    findings.push({
      id: 'drc-tbd-bom',
      severity: 'warning',
      rule: 'UNVERIFIED-BOM-PARTS',
      messageHe: `קיימים ${tbdCount} רכיבי BOM בסטטוס TBD / FAULT — מומלץ לאמת מק״ט ומארז לפני ייצוא לייצור.`,
    });
  }

  // 5. Verified continuity coverage
  const verifiedLinks = links.filter((l) => l.verified).length;
  findings.push({
    id: 'drc-coverage',
    severity: verifiedLinks >= 3 ? 'ok' : 'warning',
    rule: 'CONTINUITY-COVERAGE',
    messageHe:
      links.length === 0
        ? 'עדיין לא נרשמו בדיקות רציפות מותאמות בלוח — התחל למפות פינים כדי לבנות Netlist מדויק.'
        : `אומתו ${verifiedLinks} מתוך ${links.length} חיבורי רציפות פיזיים (מוכן לייצוא KiCad Netlist).`,
  });

  return findings;
}

export function generateGerberOutlineText(widthMm = 74, heightMm = 56): string {
  const w = Math.round(widthMm * 10000);
  const h = Math.round(heightMm * 10000);
  return [
    'G04 Crouzet SQ75 Client-Side Edge Cuts Export*',
    '%FSLAX24Y24*%',
    '%MOMM*%',
    '%ADD10C,0.200*%',
    'D10*',
    'X0Y0D02*',
    `X${w}Y0D01*`,
    `X${w}Y${h}D01*`,
    `X0Y${h}D01*`,
    'X0Y0D01*',
    'M02*',
  ].join('\n');
}
