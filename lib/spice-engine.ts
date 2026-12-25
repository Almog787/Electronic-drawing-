/**
 * Pure TypeScript Client-Side SPICE-Compatible Modified Nodal Analysis (MNA) Solver.
 * Zero external WASM downloads or network calls — runs 100% locally in the browser on GitHub Pages.
 * Supports: R, C, L, V (DC / PULSE / SIN), I (DC), D (Newton-Raphson diode), .OP, .DC, .TRAN, .AC.
 */

export type SpiceElementKind = 'R' | 'C' | 'L' | 'V' | 'I' | 'D';

export interface SpiceElement {
  name: string;
  kind: SpiceElementKind;
  n1: string;
  n2: string;
  value: number;
  acMag?: number;
  pulse?: {
    v1: number;
    v2: number;
    td: number;
    tr: number;
    tf: number;
    pw: number;
    per: number;
  };
  sin?: {
    vo: number;
    va: number;
    freq: number;
  };
  isLed?: boolean; // LED forward voltage ~1.85V vs Si diode ~0.68V
  isZener?: number; // Optional breakdown voltage (TVS/Zener)
}

export type SpiceAnalysis =
  | { kind: 'OP' }
  | { kind: 'DC'; srcName: string; start: number; stop: number; step: number }
  | { kind: 'TRAN'; tStep: number; tStop: number }
  | { kind: 'AC'; ptsPerDec: number; fStart: number; fStop: number };

export interface ParsedNetlist {
  title: string;
  elements: SpiceElement[];
  analyses: SpiceAnalysis[];
  nodes: string[]; // excludes '0'
  warnings: string[];
  errors: string[];
}

export interface SpiceTrace {
  node: string;
  label: string;
  values: number[];
}

export interface SpiceAcTrace {
  node: string;
  label: string;
  magDb: number[];
  phaseDeg: number[];
}

export interface SpiceResult {
  ok: boolean;
  title: string;
  analysisKind: 'OP' | 'DC' | 'TRAN' | 'AC';
  xLabel: string;
  xUnit: string;
  xValues: number[];
  opNodes: Array<{ node: string; voltage: number }>;
  opBranches: Array<{ name: string; current: number }>;
  traces: SpiceTrace[];
  acTraces: SpiceAcTrace[];
  warnings: string[];
  error?: string;
  solveMs: number;
}

export interface SpicePreset {
  id: string;
  titleHe: string;
  subtitleHe: string;
  manualRef: string;
  netlist: string;
}

export const SPICE_PRESETS: SpicePreset[] = [
  {
    id: 'sto_input',
    titleHe: 'כניסת STO + אופטו-קופלר TLP293',
    subtitleHe: 'מחלק 10kΩ + 10kΩ אל LED פנימי (1.85V) + שלב 12V/47k/20k/10nF',
    manualRef: 'מדריך V7 עמ׳ 15, 24',
    netlist: `* Crouzet SQ75 / SMi22 - STO Input Stage (Manual p.24)
* Test step 0V -> 24V verifying LED current (~1.1mA) and RC filter
VSTO sto_in 0 PULSE(0 24 0.2m 0.05m 0.05m 4m 10m)
R1 sto_in mid 10k
R2 mid led_a 10k
DLED led_a 0 LED
* Secondary phototransistor output RC filter (10nF || 20k)
V12 v12_reg 0 DC 12
R47 v12_reg sto_out 47k
R20 sto_out 0 20k
C10n sto_out 0 10n
.TRAN 0.02m 2.5m
.END`,
  },
  {
    id: 'digital_in_dc',
    titleHe: 'כניסה דיגיטלית IN1–IN4 (סריקת DC)',
    subtitleHe: 'רשת 100kΩ + 100kΩ / 47kΩ (עמידות ל-100V) · בדיקת ספי 2.4V / 4.5V',
    manualRef: 'מדריך V7 עמ׳ 15, 24',
    netlist: `* Crouzet SQ75 Digital Input IN1..IN4 (100V Tolerant)
VIN in_pin 0 DC 24
R1 in_pin n_mid 100k
R2 n_mid din_node 100k
RPD din_node 0 47k
CFIL din_node 0 10n
.DC VIN 0 30 0.5
.END`,
  },
  {
    id: 'analog_ac',
    titleHe: 'כניסה אנלוגית AN5–AN6 (תגובת AC)',
    subtitleHe: 'מחלק 53.6kΩ + 53.6kΩ / 52.3kΩ + קבל 47pF · עקומת Bode',
    manualRef: 'מדריך V7 עמ׳ 24',
    netlist: `* Crouzet SQ75 Analog Input AN5..AN6 (0-10V -> 0-3.3V)
VAN in_an 0 DC 5 AC 1
R1 in_an mid 53.6k
R2 mid adc_in 53.6k
R3 adc_in 0 52.3k
C1 adc_in 0 47p
.AC DEC 20 100 1meg
.END`,
  },
  {
    id: 'dc_bus_ballast',
    titleHe: 'נחשול השראת כבל דק ב-DC-Bus (L·dI/dt)',
    subtitleHe: 'כבל מאולתר 4.4µH + 0.42Ω מול קבלי Bulk (490µF) — פיק מעבר רגנרטיבי',
    manualRef: 'FAULT-FLAG-01 / עמ׳ 19–20',
    netlist: `* DC-Bus Ringing / Inductive Spike on Thin Cable (4.4uH, 0.42 Ohm)
VBUS vin 0 PULSE(24 48 0.1m 0.05m 0.05m 10m 20m)
RWIRE vin n_ind 0.42
LWIRE n_ind bus_p 4.4u
CBULK bus_p 0 490u
RBAL bus_p 0 2.2
.TRAN 0.005m 1.5m
.END`,
  },
  {
    id: 'output_oc',
    titleHe: 'יציאה OUT1–4 עם נגד עומס 4.7kΩ',
    subtitleHe: 'אימות מדריך: 24V / 4.7kΩ → I_sink ≈ 5.1mA, V_OH = 24V',
    manualRef: 'מדריך V7 עמ׳ 15, 25',
    netlist: `* Crouzet SQ75 Open-Collector Output Test (RL = 4.7k @ 24V)
V24 vcc24 0 DC 24
RL vcc24 out_pin 4.7k
RSW out_pin 0 1
.OP
.END`,
  },
  {
    id: 'rc_filter',
    titleHe: 'פילטר RC / Snubber לשער MOSFET',
    subtitleHe: 'נגד שער 22.6Ω + קיבול שער 2.2nF · ניתוח תדר ניתוק',
    manualRef: 'דרייבר LM5101 (22R6)',
    netlist: `* LM5101 Gate Drive RC Response (22.6 Ohm + 2.2nF Ciss)
VDRV drv_out 0 DC 0 AC 1
RG drv_out gate_n 22.6
CISS gate_n 0 2.2n
RGS gate_n 0 10k
.AC DEC 20 10k 100meg
.END`,
  },
];

export function parseSpiceNumber(raw: string): number {
  const s = raw.trim().toLowerCase().replace(/ω|ohm|v|a|f|h|s$/g, '');
  const m = s.match(/^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(meg|mil|t|g|k|m|u|n|p|f)?$/);
  if (!m) {
    const f = parseFloat(s);
    return Number.isFinite(f) ? f : NaN;
  }
  const base = parseFloat(m[1]);
  const suf = m[2];
  if (!suf) return base;
  const mult: Record<string, number> = {
    t: 1e12,
    g: 1e9,
    meg: 1e6,
    k: 1e3,
    mil: 25.4e-6,
    m: 1e-3,
    u: 1e-6,
    n: 1e-9,
    p: 1e-12,
    f: 1e-15,
  };
  return base * (mult[suf] ?? 1);
}

function tokenizeLine(line: string): string[] {
  return line
    .replace(/\(\s*/g, '(')
    .replace(/\s*\)/g, ')')
    .replace(/,/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
}

export function parseSpiceNetlist(source: string): ParsedNetlist {
  const rawLines = source.replace(/\r\n/g, '\n').split('\n');
  const title = rawLines[0]?.startsWith('*')
    ? rawLines[0].slice(1).trim()
    : 'SPICE Circuit';
  const elements: SpiceElement[] = [];
  const analyses: SpiceAnalysis[] = [];
  const warnings: string[] = [];
  const errors: string[] = [];
  const nodeSet = new Set<string>();

  for (let i = 0; i < rawLines.length; i++) {
    const line = rawLines[i].trim();
    if (!line || line.startsWith('*') || line.startsWith(';')) continue;
    const stripped = line.split(';')[0].trim();
    if (!stripped) continue;

    if (stripped.startsWith('.')) {
      const upper = stripped.toUpperCase();
      if (upper === '.END') break;
      const toks = stripped.split(/\s+/);
      const cmd = toks[0].toUpperCase();
      if (cmd === '.OP') {
        analyses.push({ kind: 'OP' });
      } else if (cmd === '.DC' && toks.length >= 5) {
        const start = parseSpiceNumber(toks[2]);
        const stop = parseSpiceNumber(toks[3]);
        const step = parseSpiceNumber(toks[4]);
        if (Number.isFinite(start) && Number.isFinite(stop) && Number.isFinite(step) && step !== 0) {
          analyses.push({ kind: 'DC', srcName: toks[1].toUpperCase(), start, stop, step });
        } else {
          errors.push(`שורה ${i + 1}: פרמטרי .DC אינם תקינים.`);
        }
      } else if (cmd === '.TRAN' && toks.length >= 3) {
        const tStep = parseSpiceNumber(toks[1]);
        const tStop = parseSpiceNumber(toks[2]);
        if (Number.isFinite(tStep) && Number.isFinite(tStop) && tStep > 0 && tStop > 0) {
          analyses.push({ kind: 'TRAN', tStep, tStop });
        } else {
          errors.push(`שורה ${i + 1}: פרמטרי .TRAN אינם תקינים.`);
        }
      } else if (cmd === '.AC' && toks.length >= 5) {
        const ptsPerDec = Math.max(5, Math.min(80, Math.round(parseSpiceNumber(toks[2]) || 20)));
        const fStart = parseSpiceNumber(toks[3]);
        const fStop = parseSpiceNumber(toks[4]);
        if (Number.isFinite(fStart) && Number.isFinite(fStop) && fStart > 0 && fStop > fStart) {
          analyses.push({ kind: 'AC', ptsPerDec, fStart, fStop });
        } else {
          errors.push(`שורה ${i + 1}: פרמטרי .AC אינם תקינים.`);
        }
      } else if (!cmd.startsWith('.MODEL') && !cmd.startsWith('.PARAM') && !cmd.startsWith('.PRINT')) {
        warnings.push(`שורה ${i + 1}: פקודת SPICE "${toks[0]}" לא בוצעה (נתמכים: .OP, .DC, .TRAN, .AC).`);
      }
      continue;
    }

    const toks = tokenizeLine(stripped);
    if (toks.length < 4) {
      errors.push(`שורה ${i + 1}: תחביר רכיב קצר מדי ("${line}").`);
      continue;
    }

    const name = toks[0].toUpperCase();
    const kind = name[0] as SpiceElementKind;
    const n1 = toks[1].toLowerCase() === 'gnd' ? '0' : toks[1].toLowerCase();
    const n2 = toks[2].toLowerCase() === 'gnd' ? '0' : toks[2].toLowerCase();

    if (!['R', 'C', 'L', 'V', 'I', 'D'].includes(kind)) {
      warnings.push(`שורה ${i + 1}: רכיב "${name}" (${kind}) אינו נתמך עדיין במנוע המקומי.`);
      continue;
    }

    if (n1 !== '0') nodeSet.add(n1);
    if (n2 !== '0') nodeSet.add(n2);

    if (kind === 'R' || kind === 'C' || kind === 'L') {
      const value = parseSpiceNumber(toks[3]);
      if (!Number.isFinite(value) || value <= 0) {
        errors.push(`שורה ${i + 1}: ערך לא תקין ל-${name} ("${toks[3]}").`);
        continue;
      }
      elements.push({ name, kind, n1, n2, value });
    } else if (kind === 'D') {
      const model = (toks[3] || '').toUpperCase();
      const isLed = model.includes('LED') || name.includes('LED');
      elements.push({ name, kind: 'D', n1, n2, value: isLed ? 1.85 : 0.68, isLed });
    } else if (kind === 'V' || kind === 'I') {
      const rest = stripped.split(/\s+/).slice(3).join(' ');
      let dcVal = 0;
      let acMag = 0;
      let pulse: SpiceElement['pulse'] | undefined;
      let sin: SpiceElement['sin'] | undefined;

      const dcM = rest.match(/\bDC\s+([+-]?[\d.eE+-]+[a-zA-Z]*)/i);
      const acM = rest.match(/\bAC\s+([+-]?[\d.eE+-]+[a-zA-Z]*)/i);
      const pulseM = rest.match(/PULSE\s*\(([^)]+)\)/i);
      const sinM = rest.match(/SIN\s*\(([^)]+)\)/i);

      if (dcM) {
        dcVal = parseSpiceNumber(dcM[1]);
      } else if (!pulseM && !sinM) {
        const simple = parseSpiceNumber(toks[3]);
        if (Number.isFinite(simple)) dcVal = simple;
      }
      if (acM) acMag = parseSpiceNumber(acM[1]) || 1;
      if (pulseM) {
        const nums = pulseM[1].trim().split(/[\s,]+/).map(parseSpiceNumber);
        if (nums.length >= 2) {
          pulse = {
            v1: nums[0] ?? 0,
            v2: nums[1] ?? 5,
            td: nums[2] ?? 0,
            tr: Math.max(1e-9, nums[3] ?? 1e-6),
            tf: Math.max(1e-9, nums[4] ?? 1e-6),
            pw: nums[5] ?? 1e-3,
            per: Math.max(1e-8, nums[6] ?? 1e-2),
          };
          dcVal = pulse.v1;
        }
      }
      if (sinM) {
        const nums = sinM[1].trim().split(/[\s,]+/).map(parseSpiceNumber);
        if (nums.length >= 3) {
          sin = { vo: nums[0] ?? 0, va: nums[1] ?? 1, freq: Math.max(1e-3, nums[2] ?? 1000) };
          dcVal = sin.vo;
        }
      }

      elements.push({ name, kind, n1, n2, value: Number.isFinite(dcVal) ? dcVal : 0, acMag, pulse, sin });
    }
  }

  if (analyses.length === 0) analyses.push({ kind: 'OP' });

  return {
    title,
    elements,
    analyses,
    nodes: Array.from(nodeSet),
    warnings,
    errors,
  };
}

function evalSourceValue(el: SpiceElement, t: number): number {
  if (el.pulse) {
    const p = el.pulse;
    if (t < p.td) return p.v1;
    const localT = (t - p.td) % p.per;
    if (localT < p.tr) return p.v1 + ((p.v2 - p.v1) * localT) / p.tr;
    if (localT < p.tr + p.pw) return p.v2;
    if (localT < p.tr + p.pw + p.tf) return p.v2 - ((p.v2 - p.v1) * (localT - p.tr - p.pw)) / p.tf;
    return p.v1;
  }
  if (el.sin) {
    return el.sin.vo + el.sin.va * Math.sin(2 * Math.PI * el.sin.freq * t);
  }
  return el.value;
}

/** Gaussian elimination with partial pivoting (Real) */
function solveRealLinear(A: number[][], b: number[]): number[] | null {
  const n = b.length;
  const M = A.map((row, idx) => [...row, b[idx]]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    let maxAbs = Math.abs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const av = Math.abs(M[r][col]);
      if (av > maxAbs) {
        maxAbs = av;
        pivot = r;
      }
    }
    if (maxAbs < 1e-14) {
      // Tiny gmin regularization to prevent singular matrices on floating nodes
      M[col][col] = 1e-12;
    } else if (pivot !== col) {
      const tmp = M[col];
      M[col] = M[pivot];
      M[pivot] = tmp;
    }
    const diag = M[col][col];
    for (let r = col + 1; r < n; r++) {
      const f = M[r][col] / diag;
      if (f === 0) continue;
      for (let c = col; c <= n; c++) M[r][c] -= f * M[col][c];
    }
  }
  const x = new Array(n).fill(0);
  for (let r = n - 1; r >= 0; r--) {
    let sum = M[r][n];
    for (let c = r + 1; c < n; c++) sum -= M[r][c] * x[c];
    x[r] = sum / M[r][r];
    if (!Number.isFinite(x[r])) return null;
  }
  return x;
}

interface Cpx {
  re: number;
  im: number;
}
const cAdd = (a: Cpx, b: Cpx): Cpx => ({ re: a.re + b.re, im: a.im + b.im });
const cSub = (a: Cpx, b: Cpx): Cpx => ({ re: a.re - b.re, im: a.im - b.im });
const cMul = (a: Cpx, b: Cpx): Cpx => ({
  re: a.re * b.re - a.im * b.im,
  im: a.re * b.im + a.im * b.re,
});
const cDiv = (a: Cpx, b: Cpx): Cpx => {
  const den = b.re * b.re + b.im * b.im || 1e-30;
  return { re: (a.re * b.re + a.im * b.im) / den, im: (a.im * b.re - a.re * b.im) / den };
};
const cAbs = (a: Cpx): number => Math.hypot(a.re, a.im);

function solveComplexLinear(A: Cpx[][], b: Cpx[]): Cpx[] | null {
  const n = b.length;
  const M: Cpx[][] = A.map((row, i) => [...row.map((c) => ({ ...c })), { ...b[i] }]);
  for (let col = 0; col < n; col++) {
    let pivot = col;
    let maxAbs = cAbs(M[col][col]);
    for (let r = col + 1; r < n; r++) {
      const av = cAbs(M[r][col]);
      if (av > maxAbs) {
        maxAbs = av;
        pivot = r;
      }
    }
    if (maxAbs < 1e-18) {
      M[col][col] = { re: 1e-12, im: 0 };
    } else if (pivot !== col) {
      const tmp = M[col];
      M[col] = M[pivot];
      M[pivot] = tmp;
    }
    const diag = M[col][col];
    for (let r = col + 1; r < n; r++) {
      const f = cDiv(M[r][col], diag);
      if (f.re === 0 && f.im === 0) continue;
      for (let c = col; c <= n; c++) M[r][c] = cSub(M[r][c], cMul(f, M[col][c]));
    }
  }
  const x: Cpx[] = new Array(n).fill(null).map(() => ({ re: 0, im: 0 }));
  for (let r = n - 1; r >= 0; r--) {
    let sum = M[r][n];
    for (let c = r + 1; c < n; c++) sum = cSub(sum, cMul(M[r][c], x[c]));
    x[r] = cDiv(sum, M[r][r]);
    if (!Number.isFinite(x[r].re) || !Number.isFinite(x[r].im)) return null;
  }
  return x;
}

/**
 * Solves a single DC or Backward-Euler Transient MNA step with Newton-Raphson diode iteration.
 */
function solveStep(
  net: ParsedNetlist,
  nodeIdx: Map<string, number>,
  vsList: SpiceElement[],
  lList: SpiceElement[],
  prevNodeV: number[],
  prevCapV: Map<string, number>,
  prevIndI: Map<string, number>,
  dt: number | null,
  overrideSrc: Record<string, number>,
  t: number
): number[] | null {
  const N = net.nodes.length;
  const M = vsList.length + lList.length;
  const dim = N + M;
  let guess = prevNodeV.length === dim ? [...prevNodeV] : new Array(dim).fill(0);

  const hasDiode = net.elements.some((e) => e.kind === 'D');
  const maxIter = hasDiode ? 24 : 1;

  for (let iter = 0; iter < maxIter; iter++) {
    const A: number[][] = Array.from({ length: dim }, () => new Array(dim).fill(0));
    const b: number[] = new Array(dim).fill(0);

    // Gmin from every node to ground to prevent singular floating nodes
    for (let i = 0; i < N; i++) A[i][i] += 1e-11;

    const addCond = (n1: string, n2: string, g: number) => {
      const i1 = nodeIdx.get(n1);
      const i2 = nodeIdx.get(n2);
      if (i1 !== undefined) A[i1][i1] += g;
      if (i2 !== undefined) A[i2][i2] += g;
      if (i1 !== undefined && i2 !== undefined) {
        A[i1][i2] -= g;
        A[i2][i1] -= g;
      }
    };

    const addCurr = (n1: string, n2: string, currFrom1To2: number) => {
      const i1 = nodeIdx.get(n1);
      const i2 = nodeIdx.get(n2);
      if (i1 !== undefined) b[i1] -= currFrom1To2;
      if (i2 !== undefined) b[i2] += currFrom1To2;
    };

    for (const el of net.elements) {
      if (el.kind === 'R') {
        addCond(el.n1, el.n2, 1 / el.value);
      } else if (el.kind === 'I') {
        const val = overrideSrc[el.name] !== undefined ? overrideSrc[el.name] : evalSourceValue(el, t);
        addCurr(el.n1, el.n2, val);
      } else if (el.kind === 'C') {
        if (dt !== null && dt > 0) {
          const gEq = el.value / dt;
          const vPrev = prevCapV.get(el.name) || 0;
          addCond(el.n1, el.n2, gEq);
          addCurr(el.n1, el.n2, -gEq * vPrev);
        } else {
          // DC: open circuit with huge leak
          addCond(el.n1, el.n2, 1e-11);
        }
      } else if (el.kind === 'D') {
        const i1 = nodeIdx.get(el.n1);
        const i2 = nodeIdx.get(el.n2);
        const v1 = i1 !== undefined ? guess[i1] : 0;
        const v2 = i2 !== undefined ? guess[i2] : 0;
        const vd = v1 - v2;
        const vf = el.isLed ? 1.85 : 0.68;
        const rOn = el.isLed ? 12 : 1.5;
        if (vd > vf) {
          const g = 1 / rOn;
          const id = (vd - vf) * g;
          const iEq = id - g * vd;
          addCond(el.n1, el.n2, g);
          addCurr(el.n1, el.n2, iEq);
        } else {
          addCond(el.n1, el.n2, 1e-9);
        }
      }
    }

    // Stamp voltage sources
    vsList.forEach((el, k) => {
      const row = N + k;
      const i1 = nodeIdx.get(el.n1);
      const i2 = nodeIdx.get(el.n2);
      if (i1 !== undefined) {
        A[i1][row] += 1;
        A[row][i1] += 1;
      }
      if (i2 !== undefined) {
        A[i2][row] -= 1;
        A[row][i2] -= 1;
      }
      b[row] = overrideSrc[el.name] !== undefined ? overrideSrc[el.name] : evalSourceValue(el, t);
    });

    // Stamp inductors (DC short / Transient Backward Euler)
    lList.forEach((el, k) => {
      const row = N + vsList.length + k;
      const i1 = nodeIdx.get(el.n1);
      const i2 = nodeIdx.get(el.n2);
      if (i1 !== undefined) {
        A[i1][row] += 1;
        A[row][i1] += 1;
      }
      if (i2 !== undefined) {
        A[i2][row] -= 1;
        A[row][i2] -= 1;
      }
      if (dt !== null && dt > 0) {
        const rEq = el.value / dt;
        const iPrev = prevIndI.get(el.name) || 0;
        A[row][row] -= rEq;
        b[row] = -rEq * iPrev;
      } else {
        A[row][row] -= 1e-4; // tiny 0.1mΩ ESR for DC stability
        b[row] = 0;
      }
    });

    const sol = solveRealLinear(A, b);
    if (!sol) return null;

    if (!hasDiode) return sol;

    let maxDiff = 0;
    for (let i = 0; i < N; i++) {
      maxDiff = Math.max(maxDiff, Math.abs(sol[i] - guess[i]));
    }
    guess = sol;
    if (maxDiff < 1e-4) break;
  }

  return guess;
}

export function runSpiceSimulation(source: string): SpiceResult {
  const tStart = typeof performance !== 'undefined' ? performance.now() : Date.now();
  const net = parseSpiceNetlist(source);
  if (net.errors.length > 0) {
    return {
      ok: false,
      title: net.title,
      analysisKind: 'OP',
      xLabel: '',
      xUnit: '',
      xValues: [],
      opNodes: [],
      opBranches: [],
      traces: [],
      acTraces: [],
      warnings: net.warnings,
      error: net.errors[0],
      solveMs: 0,
    };
  }

  const nodeIdx = new Map<string, number>();
  net.nodes.forEach((n, i) => nodeIdx.set(n, i));
  const vsList = net.elements.filter((e) => e.kind === 'V');
  const lList = net.elements.filter((e) => e.kind === 'L');
  const analysis = net.analyses[0] || { kind: 'OP' };
  const N = net.nodes.length;

  const emptyCap = new Map<string, number>();
  const emptyInd = new Map<string, number>();

  // Always compute baseline .OP
  const opSol = solveStep(net, nodeIdx, vsList, lList, [], emptyCap, emptyInd, null, {}, 0);
  if (!opSol) {
    return {
      ok: false,
      title: net.title,
      analysisKind: analysis.kind,
      xLabel: '',
      xUnit: '',
      xValues: [],
      opNodes: [],
      opBranches: [],
      traces: [],
      acTraces: [],
      warnings: net.warnings,
      error: 'המטריצה החשמלית אינה פתירה (בדוק שאין צומת צף או קצר בין מקורות מתח).',
      solveMs: 0,
    };
  }

  const opNodes = net.nodes.map((n, i) => ({ node: n, voltage: opSol[i] }));
  const opBranches = [
    ...vsList.map((v, k) => ({ name: `I(${v.name})`, current: -opSol[N + k] })),
    ...lList.map((l, k) => ({ name: `I(${l.name})`, current: opSol[N + vsList.length + k] })),
  ];

  const getElapsed = () =>
    Math.round(((typeof performance !== 'undefined' ? performance.now() : Date.now()) - tStart) * 100) / 100;

  if (analysis.kind === 'OP') {
    return {
      ok: true,
      title: net.title,
      analysisKind: 'OP',
      xLabel: 'צומת',
      xUnit: '',
      xValues: [],
      opNodes,
      opBranches,
      traces: [],
      acTraces: [],
      warnings: net.warnings,
      solveMs: getElapsed(),
    };
  }

  if (analysis.kind === 'DC') {
    const xValues: number[] = [];
    const traceMap = new Map<string, number[]>();
    net.nodes.forEach((n) => traceMap.set(n, []));

    const stepAbs = Math.abs(analysis.step);
    const dir = analysis.stop >= analysis.start ? 1 : -1;
    const count = Math.min(200, Math.floor(Math.abs(analysis.stop - analysis.start) / stepAbs) + 1);
    let prev = opSol;

    for (let i = 0; i < count; i++) {
      const sv = analysis.start + i * stepAbs * dir;
      const sol = solveStep(
        net,
        nodeIdx,
        vsList,
        lList,
        prev,
        emptyCap,
        emptyInd,
        null,
        { [analysis.srcName]: sv },
        0
      );
      if (!sol) continue;
      prev = sol;
      xValues.push(sv);
      net.nodes.forEach((n, idx) => traceMap.get(n)!.push(sol[idx]));
    }

    return {
      ok: true,
      title: net.title,
      analysisKind: 'DC',
      xLabel: analysis.srcName,
      xUnit: analysis.srcName.startsWith('I') ? 'A' : 'V',
      xValues,
      opNodes,
      opBranches,
      traces: net.nodes.map((n) => ({ node: n, label: `V(${n})`, values: traceMap.get(n)! })),
      acTraces: [],
      warnings: net.warnings,
      solveMs: getElapsed(),
    };
  }

  if (analysis.kind === 'TRAN') {
    const rawSteps = Math.ceil(analysis.tStop / analysis.tStep);
    const maxSteps = 500;
    const steps = Math.min(maxSteps, Math.max(20, rawSteps));
    const dt = analysis.tStop / steps;
    if (rawSteps > maxSteps) {
      net.warnings.push(`צעד .TRAN הותאם אוטומטית ל-${steps} נקודות לביצועים חלקים בדפדפן.`);
    }

    const xValues: number[] = [];
    const traceMap = new Map<string, number[]>();
    net.nodes.forEach((n) => traceMap.set(n, []));

    const prevCapV = new Map<string, number>();
    const prevIndI = new Map<string, number>();
    net.elements.forEach((el) => {
      if (el.kind === 'C') {
        const v1 = nodeIdx.has(el.n1) ? opSol[nodeIdx.get(el.n1)!] : 0;
        const v2 = nodeIdx.has(el.n2) ? opSol[nodeIdx.get(el.n2)!] : 0;
        prevCapV.set(el.name, v1 - v2);
      }
    });
    lList.forEach((el, k) => prevIndI.set(el.name, opSol[N + vsList.length + k]));

    let prev = opSol;
    for (let s = 0; s <= steps; s++) {
      const t = s * dt;
      const sol =
        s === 0
          ? opSol
          : solveStep(net, nodeIdx, vsList, lList, prev, prevCapV, prevIndI, dt, {}, t);
      if (!sol) break;
      prev = sol;

      // Update capacitor voltages and inductor currents for next Backward-Euler step
      net.elements.forEach((el) => {
        if (el.kind === 'C') {
          const v1 = nodeIdx.has(el.n1) ? sol[nodeIdx.get(el.n1)!] : 0;
          const v2 = nodeIdx.has(el.n2) ? sol[nodeIdx.get(el.n2)!] : 0;
          prevCapV.set(el.name, v1 - v2);
        }
      });
      lList.forEach((el, k) => prevIndI.set(el.name, sol[N + vsList.length + k]));

      xValues.push(t * 1000); // ms
      net.nodes.forEach((n, idx) => traceMap.get(n)!.push(sol[idx]));
    }

    return {
      ok: true,
      title: net.title,
      analysisKind: 'TRAN',
      xLabel: 'זמן (t)',
      xUnit: 'ms',
      xValues,
      opNodes,
      opBranches,
      traces: net.nodes.map((n) => ({ node: n, label: `V(${n})`, values: traceMap.get(n)! })),
      acTraces: [],
      warnings: net.warnings,
      solveMs: getElapsed(),
    };
  }

  // .AC Bode analysis
  const xValues: number[] = [];
  const acMap = new Map<string, { magDb: number[]; phaseDeg: number[] }>();
  net.nodes.forEach((n) => acMap.set(n, { magDb: [], phaseDeg: [] }));

  const decades = Math.log10(analysis.fStop / analysis.fStart);
  const totalPts = Math.min(240, Math.max(12, Math.round(decades * analysis.ptsPerDec)));
  const M = vsList.length + lList.length;
  const dim = N + M;

  for (let i = 0; i <= totalPts; i++) {
    const f = analysis.fStart * Math.pow(10, (decades * i) / totalPts);
    const omega = 2 * Math.PI * f;

    const A: Cpx[][] = Array.from({ length: dim }, () =>
      Array.from({ length: dim }, () => ({ re: 0, im: 0 }))
    );
    const b: Cpx[] = Array.from({ length: dim }, () => ({ re: 0, im: 0 }));

    for (let r = 0; r < N; r++) A[r][r] = { re: 1e-11, im: 0 };

    const addY = (n1: string, n2: string, y: Cpx) => {
      const i1 = nodeIdx.get(n1);
      const i2 = nodeIdx.get(n2);
      if (i1 !== undefined) A[i1][i1] = cAdd(A[i1][i1], y);
      if (i2 !== undefined) A[i2][i2] = cAdd(A[i2][i2], y);
      if (i1 !== undefined && i2 !== undefined) {
        A[i1][i2] = cSub(A[i1][i2], y);
        A[i2][i1] = cSub(A[i2][i1], y);
      }
    };

    for (const el of net.elements) {
      if (el.kind === 'R') addY(el.n1, el.n2, { re: 1 / el.value, im: 0 });
      else if (el.kind === 'C') addY(el.n1, el.n2, { re: 0, im: omega * el.value });
      else if (el.kind === 'D') addY(el.n1, el.n2, { re: 1e-6, im: 0 });
    }

    vsList.forEach((el, k) => {
      const row = N + k;
      const i1 = nodeIdx.get(el.n1);
      const i2 = nodeIdx.get(el.n2);
      if (i1 !== undefined) {
        A[i1][row] = { re: 1, im: 0 };
        A[row][i1] = { re: 1, im: 0 };
      }
      if (i2 !== undefined) {
        A[i2][row] = { re: -1, im: 0 };
        A[row][i2] = { re: -1, im: 0 };
      }
      b[row] = { re: el.acMag || 0, im: 0 };
    });

    lList.forEach((el, k) => {
      const row = N + vsList.length + k;
      const i1 = nodeIdx.get(el.n1);
      const i2 = nodeIdx.get(el.n2);
      if (i1 !== undefined) {
        A[i1][row] = { re: 1, im: 0 };
        A[row][i1] = { re: 1, im: 0 };
      }
      if (i2 !== undefined) {
        A[i2][row] = { re: -1, im: 0 };
        A[row][i2] = { re: -1, im: 0 };
      }
      A[row][row] = { re: 0, im: -omega * el.value };
    });

    const sol = solveComplexLinear(A, b);
    if (!sol) continue;
    xValues.push(f);
    net.nodes.forEach((n, idx) => {
      const c = sol[idx];
      const mag = Math.max(1e-9, cAbs(c));
      acMap.get(n)!.magDb.push(20 * Math.log10(mag));
      acMap.get(n)!.phaseDeg.push((Math.atan2(c.im, c.re) * 180) / Math.PI);
    });
  }

  return {
    ok: true,
    title: net.title,
    analysisKind: 'AC',
    xLabel: 'תדר (f)',
    xUnit: 'Hz',
    xValues,
    opNodes,
    opBranches,
    traces: [],
    acTraces: net.nodes.map((n) => ({
      node: n,
      label: n,
      magDb: acMap.get(n)!.magDb,
      phaseDeg: acMap.get(n)!.phaseDeg,
    })),
    warnings: net.warnings,
    solveMs: getElapsed(),
  };
}
