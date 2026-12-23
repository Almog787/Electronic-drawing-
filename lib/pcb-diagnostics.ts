import type { PcbSide } from './pcb-3d-layout';

export type DiagnosticResultStatus = 'untested' | 'pass' | 'suspect' | 'fail';

export type DiagnosticCategory =
  | 'critical'
  | 'power_shorts'
  | 'live_rails'
  | 'comms_sense';

export type DiagnosticPowerMode = 'power_off' | 'power_limited';

export type DiagnosticFilterId =
  | 'all'
  | 'critical'
  | 'power_shorts'
  | 'live_rails'
  | 'comms_sense'
  | 'power_off'
  | 'power_limited';

export interface DiagnosticHotspot {
  id: string;
  side: PcbSide;
  title: string;
  componentLabel: string;
  locationHe: string;
  categories: DiagnosticCategory[];
  powerMode: DiagnosticPowerMode;
  tool: string;
  probeInstructions: string;
  expectedGood: string;
  faultSign: string;
  colorHex: number;
  accentClass: string;
  badgeLabel: string;
  /** World coordinates (x, z) on PCB surface */
  x: number;
  z: number;
  /** Height offset from board surface (+Y controller, -Y power) */
  yOffset?: number;
  /** Optional linked schematic sheet */
  sheetId: number;
  /** Optional linked net name */
  netName?: string;
  /** Optional linked part IDs in PCB_PARTS */
  partIds: string[];
  /** Guided flow step number (1..5) */
  step: 1 | 2 | 3 | 4 | 5;
}

export interface DiagnosticStepMeta {
  step: 1 | 2 | 3 | 4 | 5;
  titleHe: string;
  modeHe: string;
  summaryHe: string;
  hotspotIds: string[];
}

export interface DiagnosticEntryState {
  status: DiagnosticResultStatus;
  note: string;
  updatedAt?: string;
}

export type DiagnosticBoardRevision = 'I144-03H3' | 'I144-03H1';

export type DiagnosticResultsMap = Record<string, DiagnosticEntryState>;

export const DIAGNOSTIC_FILTERS: Array<{
  id: DiagnosticFilterId;
  label: string;
  dotClass: string;
  activeClass: string;
}> = [
  {
    id: 'all',
    label: 'הכל (15)',
    dotClass: 'bg-slate-400',
    activeClass: 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900',
  },
  {
    id: 'critical',
    label: 'קריטי / נשרף נפוץ',
    dotClass: 'bg-red-500',
    activeClass: 'bg-red-700 text-white border-red-700',
  },
  {
    id: 'power_shorts',
    label: 'בדיקת כוח וקצרים',
    dotClass: 'bg-amber-500',
    activeClass: 'bg-amber-600 text-white border-amber-600',
  },
  {
    id: 'live_rails',
    label: 'מסילות מתח חיות',
    dotClass: 'bg-sky-500',
    activeClass: 'bg-sky-700 text-white border-sky-700',
  },
  {
    id: 'comms_sense',
    label: 'תקשורת וחישה',
    dotClass: 'bg-emerald-500',
    activeClass: 'bg-emerald-700 text-white border-emerald-700',
  },
  {
    id: 'power_off',
    label: 'כבוי בלבד (Power-OFF)',
    dotClass: 'bg-slate-600',
    activeClass: 'bg-slate-700 text-white border-slate-700',
  },
  {
    id: 'power_limited',
    label: 'מופעל מוגבל זרם (24V / 0.5A)',
    dotClass: 'bg-indigo-500',
    activeClass: 'bg-indigo-700 text-white border-indigo-700',
  },
];

export const RESULT_STATUS_META: Record<
  DiagnosticResultStatus,
  { label: string; short: string; colorHex: number; btnActive: string; badgeClass: string }
> = {
  untested: {
    label: 'לא נבדק',
    short: 'לא נבדק',
    colorHex: 0x64748b,
    btnActive: 'bg-slate-700 text-white border-slate-700',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
  },
  pass: {
    label: 'תקין (Pass)',
    short: 'תקין',
    colorHex: 0x10b981,
    btnActive: 'bg-emerald-700 text-white border-emerald-700',
    badgeClass: 'bg-emerald-50 text-emerald-800 border-emerald-300 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  },
  suspect: {
    label: 'חשוד (Suspect)',
    short: 'חשוד',
    colorHex: 0xf59e0b,
    btnActive: 'bg-amber-600 text-white border-amber-600',
    badgeClass: 'bg-amber-50 text-amber-800 border-amber-300 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  },
  fail: {
    label: 'שרוף / תקול (Fail)',
    short: 'תקול',
    colorHex: 0xef4444,
    btnActive: 'bg-red-700 text-white border-red-700',
    badgeClass: 'bg-red-50 text-red-800 border-red-300 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800',
  },
};

export const DIAGNOSTIC_HOTSPOTS: DiagnosticHotspot[] = [
  // ======================= POWER SIDE (I144-03H3-2.0.2 / I144-03H1-2.0.2) =======================
  {
    id: 'P01',
    side: 'power',
    title: 'גשר קצר 0 Ω בין פד 3 ל-1',
    componentLabel: 'פדי קצה 2 / 3 / 4 / 1 (J1 / Ballast)',
    locationHe: 'שורת קצה למעלה: פדים 3 ↔ 1 (מעל 4)',
    categories: ['critical', 'power_shorts'],
    powerMode: 'power_off',
    tool: 'מולטימטר (Ω / רציפות) + בדיקה ויזואלית',
    probeInstructions: 'הסר פיזית את הגשר המקצר השחור, פרוק קבלי DC-Bus וודא <12V לפני מגע, ואז מדוד רציפות (Ω) בין פדים 2, 3, 4, 1 ופיני J1.',
    expectedGood: 'אין קצר 0 Ω בין פד 3 לפד 1; קו Ballast פתוח או מחובר לנגד חיצוני 2.2 Ω תקני.',
    faultSign: 'גשר 0 Ω מקצר ישירות SHUNT+ ל-DC-Bus בזמן בלימה (Dead Short) וגורם לנחשולי מתח.',
    colorHex: 0xef4444,
    accentClass: 'text-red-700 dark:text-red-400',
    badgeLabel: 'קריטי',
    x: -3.98,
    z: -0.36,
    yOffset: 0.42,
    sheetId: 2,
    netName: 'SHUNT_PLUS',
    partIds: ['pad-3', 'pad-4', 'pad-1'],
    step: 1,
  },
  {
    id: 'P02',
    side: 'power',
    title: 'דיודות B127 ו-B652 (TVS / הגנה)',
    componentLabel: 'SMC / DO-214AB · B127/G6P & B652/TGP',
    locationHe: 'שורה עליונה בין N ל-B',
    categories: ['critical', 'power_shorts'],
    powerMode: 'power_off',
    tool: 'מולטימטר (מצב דיודה)',
    probeInstructions: 'בדוק במצב דיודה בשני הכיוונים (אדום/שחור והפוך) על כל אחת משתי הדיודות B127 ו-B652.',
    expectedGood: 'הולכה חד-כיוונית תקינה (0.2–0.7 V), ונתק / ערך גבוה בכיוון ההפוך.',
    faultSign: 'קריאה של 0.00–0.05 V בשני הכיוונים מצביעה על TVS או דיודת כניסה מקוצרת.',
    colorHex: 0xea580c,
    accentClass: 'text-orange-700 dark:text-orange-400',
    badgeLabel: 'קריטי',
    x: -3.18,
    z: 0.03,
    yOffset: 0.45,
    sheetId: 2,
    netName: 'POWER_IN',
    partIds: ['d-in-1', 'd-in-2'],
    step: 2,
  },
  {
    id: 'P03',
    side: 'power',
    title: '2× MOSFET D2PAK (הגנה / Ballast)',
    componentLabel: 'Q_IN1 & Q_IN2 (D2PAK תחת פד תרמי)',
    locationHe: 'שורה עליונה: שמאל ל-N, מימין ל-B',
    categories: ['power_shorts'],
    powerMode: 'power_off',
    tool: 'מולטימטר (מצב דיודה)',
    probeInstructions: 'מדוד Drain–Source (Tab מול רגל ימנית) ו-Gate–Source (רגל שמאלית מול ימנית). עדיף לבודד במקרה של חשד.',
    expectedGood: 'מפל Body Diode חד-כיווני תקין (0.4–0.6 V) ואין קצר G–S.',
    faultSign: 'קצר D–S או G–S (<0.05 V) — אופייני לשריפת מתג Ballast או הגנת קוטביות.',
    colorHex: 0xf59e0b,
    accentClass: 'text-amber-700 dark:text-amber-400',
    badgeLabel: 'כוח',
    x: -3.18,
    z: -1.12,
    yOffset: 0.48,
    sheetId: 2,
    netName: 'DC_BUS',
    partIds: ['q-in-1', 'q-in-2'],
    step: 2,
  },
  {
    id: 'P04',
    side: 'power',
    title: '6× MOSFET D2PAK (גשר 3 פאזות)',
    componentLabel: 'Q_VH..Q_NL (מטריצה 3×2)',
    locationHe: 'מרכז-עליון: גשר 3 פאזות V / B / N',
    categories: ['power_shorts'],
    powerMode: 'power_off',
    tool: 'מולטימטר (מצב דיודה)',
    probeInstructions: 'מדוד בין כל פאזה (V ירוק, B לבן, N שחור) אל POWER_IN (+) ואל GND_PWR (-).',
    expectedGood: 'קריאות סימטריות בכל 3 הפאזות (~0.45–0.55 V בכיוון Body Diode).',
    faultSign: 'קצר (<0.05 V) באחת הפאזות מצביע על MOSFET עליון או תחתון שרוף.',
    colorHex: 0xf59e0b,
    accentClass: 'text-amber-700 dark:text-amber-400',
    badgeLabel: 'כוח',
    x: -1.75,
    z: 0.0,
    yOffset: 0.52,
    sheetId: 4,
    netName: 'PHASE_B',
    partIds: ['q-vh', 'q-vl', 'q-bh', 'q-bl', 'q-nh', 'q-nl'],
    step: 2,
  },
  {
    id: 'P05',
    side: 'power',
    title: '3× שאנטים WCL2726 + MCP6294',
    componentLabel: 'WCL2726 (0.001Ω 1%) · MCP6294 (6294EST)',
    locationHe: 'מתחת לגשר: 3× שאנטים מנחושת + מגבר שרת',
    categories: ['comms_sense'],
    powerMode: 'power_off',
    tool: 'מולטימטר (Ω / רציפות)',
    probeInstructions: 'בדוק רציפות על כל אחד מ-3 השאנטים (WCL2726) וחפש קצרים ל-GND סביב רגלי MCP6294.',
    expectedGood: 'התנגדות כמעט 0 Ω על כל שאנט (1 mΩ ±1%), ללא קצר במסילת 3.3V של MCP6294.',
    faultSign: 'שאנט שרוף/פתוח או שגיאת 0x22A0–0x22A3 בקריאת זרם פאזות.',
    colorHex: 0x8b5cf6,
    accentClass: 'text-violet-700 dark:text-violet-400',
    badgeLabel: 'חישה',
    x: 0.22,
    z: 1.0,
    yOffset: 0.42,
    sheetId: 5,
    netName: 'ISENSE_ADC',
    partIds: ['r-sh-1', 'r-sh-2', 'r-sh-3', 'u-sh-1'],
    step: 2,
  },
  {
    id: 'P06',
    side: 'power',
    title: 'ספק Buck: LM5116 + 2× FDMS86252L',
    componentLabel: 'TI LM5116 · 2× onsemi FDMS86252L (PQFN-8)',
    locationHe: 'מרכז-ימין מתחת ל-E471143 / 94V-0',
    categories: ['power_shorts', 'live_rails'],
    powerMode: 'power_limited',
    tool: 'מולטימטר (דיודה כבוי → V DC חי מוגבל)',
    probeInstructions: 'ללא מתח: בדוק קצר D–S בשני ה-FDMS86252L. תחת 24V מוגבל (0.5A): מדוד יציאת Buck (~10–12V) על קצה WE 101.',
    expectedGood: 'ללא קצר D–S; יציאת Buck יציבה סביב 10–12 V (מזינה את דרייברי השער ו-LD33).',
    faultSign: 'קצר במסילת LM5116 מפיל את כל דרייברי השער, הלוגיקה וההפעלה (0x5400).',
    colorHex: 0x0284c7,
    accentClass: 'text-sky-700 dark:text-sky-400',
    badgeLabel: 'מסילה',
    x: 1.32,
    z: 0.54,
    yOffset: 0.44,
    sheetId: 3,
    netName: 'V12_BUCK',
    partIds: ['u-buck-lm5116', 'q-buck-1', 'q-buck-2'],
    step: 4,
  },
  {
    id: 'P07',
    side: 'power',
    title: 'מייצב ST LD33 (צד כוח)',
    componentLabel: 'ST LD33 / F848 (SOT-223 · 3.3V)',
    locationHe: 'פינה ימנית-תחתונה בצד הכוח',
    categories: ['live_rails'],
    powerMode: 'power_limited',
    tool: 'מולטימטר (Ω כבוי → V DC מוגבל)',
    probeInstructions: 'לפני חיבור מתח: בדוק שאין קצר ממוצא 3.3V אל GND. תחת 24V מוגבל: מדוד רגל יציאה / לשונית.',
    expectedGood: '3.25–3.35 VDC יציב, ללא התחממות חריגה.',
    faultSign: '0 V, מתח נמוך או התחממות מהירה — מצביעים על קצר לוגי במורד הזרם.',
    colorHex: 0x0ea5e9,
    accentClass: 'text-sky-700 dark:text-sky-400',
    badgeLabel: 'מסילה',
    x: 3.62,
    z: 1.0,
    yOffset: 0.42,
    sheetId: 3,
    netName: 'VDD_3V3',
    partIds: ['u-ldo-pwr'],
    step: 4,
  },
  {
    id: 'P08',
    side: 'power',
    title: 'אנקודר מגנטי ams AS5047P/AS5017P',
    componentLabel: 'T901 M3P (QFN · 4096 PPR) [VERIFY]',
    locationHe: 'מרכז הלוח (ציר גל המנוע)',
    categories: ['comms_sense'],
    powerMode: 'power_limited',
    tool: 'מולטימטר (V DC) + אוסילוסקופ (SPI/ABI)',
    probeInstructions: 'בדיקה ויזואלית של הספרה האמצעית (4 מול 1) + מדידת הזנה (3.3V/5V) ודגימת אותות SPI/ABI.',
    expectedGood: 'מתח הזנה תקין ורכבת פולסים/שעון נקייה בזמן סיבוב הידני של הציר.',
    faultSign: 'שגיאת 0x7390 ב-CANopen או אי-זיהוי זווית רוטור.',
    colorHex: 0x10b981,
    accentClass: 'text-emerald-700 dark:text-emerald-400',
    badgeLabel: 'חישה',
    x: 1.88,
    z: -0.18,
    yOffset: 0.42,
    sheetId: 5,
    netName: 'ENC_QEI',
    partIds: ['u-enc-as5047'],
    step: 5,
  },

  // ======================= CONTROLLER SIDE (79513240-O) =======================
  {
    id: 'C01',
    side: 'controller',
    title: 'מחבר לבן 4-pin JST (חרוך / פיח)',
    componentLabel: 'J_JST4 (FAULT-FLAG-02)',
    locationHe: 'דופן שמאלית-אמצע מעל Micro-USB B',
    categories: ['critical'],
    powerMode: 'power_off',
    tool: 'בדיקה ויזואלית + מולטימטר (Ω)',
    probeInstructions: 'נתק חוטים, נקה פיח שחור ובדוק קצר בין כל פיני המחבר ל-GND_D ול-POWER_IN.',
    expectedGood: 'ללא סימני פיח מוליך וללא קצר קשיח ל-GND או למתח הכניסה.',
    faultSign: 'ממצא מאומת: סימני חריכה/פיח על הפלסטיק והפינים העלולים ליצור זליגה/קצר.',
    colorHex: 0xef4444,
    accentClass: 'text-red-700 dark:text-red-400',
    badgeLabel: 'קריטי',
    x: 1.28,
    z: 2.08,
    yOffset: 0.56,
    sheetId: 8,
    netName: 'POWER_IN',
    partIds: ['j-jst-1'],
    step: 1,
  },
  {
    id: 'C02',
    side: 'controller',
    title: '2× אופטו-קופלרים TLP293 (STO / Enable)',
    componentLabel: 'Toshiba TLP293 · P293 BLTB (SO4)',
    locationHe: 'דופן ימנית-תחתונה מתחת למחבר 2×10',
    categories: ['critical'],
    powerMode: 'power_off',
    tool: 'מולטימטר (מצב דיודה)',
    probeInstructions: 'בדוק צד כניסה (LED 1–2 דרך 10kΩ+10kΩ, דיודת הגנה + TVS) וצד יציאה (3–4: +12V → 47kΩ → 20kΩ/10nF → µP).',
    expectedGood: 'LED (1–2): 1.0–1.3 V חד-כיווני; יציאה (3–4): OL במצב כבוי ללא קצר ל-GND.',
    faultSign: 'נתק או קצר ב-LED / טרנזיסטור מונע הפעלת STO/Enable (קוד 0xFF60).',
    colorHex: 0xef4444,
    accentClass: 'text-red-700 dark:text-red-400',
    badgeLabel: 'קריטי',
    x: 2.38,
    z: -1.23,
    yOffset: 0.44,
    sheetId: 8,
    netName: 'STO_1+',
    partIds: ['u-opto-1', 'u-opto-2', 'tvs-sto-1', 'tvs-sto-2'],
    step: 3,
  },
  {
    id: 'C03',
    side: 'controller',
    title: 'נתיך SMD זהב/צהוב E / 630mA',
    componentLabel: 'F1 (E / 630mA SMD Fuse)',
    locationHe: 'מרכז הלוח (מתחת ל-MRC914, מעל UL94V0)',
    categories: ['critical', 'power_shorts'],
    powerMode: 'power_off',
    tool: 'מולטימטר (Ω / רציפות)',
    probeInstructions: 'מדוד רציפות ישירה בין שני הקצוות המוכספים של הנתיך המוזהב E / 630mA.',
    expectedGood: 'רציפות מלאה (< 1 Ω).',
    faultSign: 'נתק (OL) — מעיד לרוב על קצר מורד הזרם במסילת הלוגיקה או בממשקים.',
    colorHex: 0xeab308,
    accentClass: 'text-amber-700 dark:text-amber-400',
    badgeLabel: 'נתיך',
    x: 0.94,
    z: -0.44,
    yOffset: 0.36,
    sheetId: 3,
    netName: 'VDD_3V3',
    partIds: ['f1-630ma'],
    step: 2,
  },
  {
    id: 'C04',
    side: 'controller',
    title: '3× דרייברים L5101 / AM (LM5101)',
    componentLabel: 'TI/NS LM5101 + נגדי Gate 22R6 / 10R0',
    locationHe: 'שורה מתחת ל-TEST ICT OK',
    categories: ['power_shorts'],
    powerMode: 'power_off',
    tool: 'מולטימטר (Ω + מצב דיודה)',
    probeInstructions: 'בדוק שנגדי ה-Gate (22R6/22R0) ו-10R0 אינם פתוחים/שרופים, ומדוד קצר ברגלי VDD / HB / LO / HO.',
    expectedGood: 'נגדים תקינים (~22 Ω ו-~10 Ω), ללא קצר בין יציאת דרייבר לאדמה/הספקה.',
    faultSign: 'שריפת MOSFET גשר לרוב שוברת גם את דרייבר ה-LM5101 ונגד השער שלו.',
    colorHex: 0xf59e0b,
    accentClass: 'text-amber-700 dark:text-amber-400',
    badgeLabel: 'דרייבר',
    x: 0.08,
    z: -0.24,
    yOffset: 0.44,
    sheetId: 4,
    netName: 'PWM2H',
    partIds: ['u-drv-1', 'u-drv-2', 'u-drv-3'],
    step: 3,
  },
  {
    id: 'C05',
    side: 'controller',
    title: 'ST LD33 + קבלי 3×160µF & 10µF',
    componentLabel: 'LD33 (E433/F848) + bJ GPD 160µF/100V',
    locationHe: 'מימין ל-UL94V0 + דופן שמאלית-למעלה',
    categories: ['live_rails'],
    powerMode: 'power_limited',
    tool: 'מולטימטר (Ω כבוי → V DC מוגבל)',
    probeInstructions: 'ללא מתח (וודא פריקה <12V): בדוק שאין קצר על קבלי 3×160µF/100V. תחת 24V מוגבל (0.5A): בדוק זרם מנוחה (40–80 mA) ויציאת 3.3V מ-LD33.',
    expectedGood: 'קבלים תקינים, זרם מנוחה 40–80 mA (~1W), ויציאת 3.3V ±0.1V יציבה.',
    faultSign: 'קצר על DC-Bus או נפילת 3.3V בצד הבקר (אין LED / אין תגובת MCU).',
    colorHex: 0x0284c7,
    accentClass: 'text-sky-700 dark:text-sky-400',
    badgeLabel: 'מסילה',
    x: 2.94,
    z: -1.06,
    yOffset: 0.46,
    sheetId: 3,
    netName: 'VDD_3V3',
    partIds: ['u-ldo-ctrl', 'c-bulk-1', 'c-bulk-2', 'c-bulk-3', 'c-bulk-4'],
    step: 4,
  },
  {
    id: 'C06',
    side: 'controller',
    title: 'FT232RQ + dsPIC33 + TXC 8.00 MHz',
    componentLabel: 'FTDI FT232RQ · dsPIC33EP512MU810-E/PT',
    locationHe: 'שמאל-למטה ליד Micro-USB + מרכז-תחתון',
    categories: ['comms_sense'],
    powerMode: 'power_limited',
    tool: 'כבל Micro-USB + תוכנת DCmind Soft / CANopen',
    probeInstructions: 'תחת 24V מוגבל (0.5A): חבר Micro-USB למחשב, בדוק זיהוי יציאת COM, נורית LED וקריאת קודי שגיאה.',
    expectedGood: 'זיהוי USB תקין ב-DCmind Soft, קריאת פרמטרים וקודי שגיאה (0x2280, 0x2291–93, 0x22A0–A3, 0x5400, 0x5430, 0xFF60).',
    faultSign: 'אין זיהוי COM/USB — בדוק אספקה ל-FT232RQ, הגנת VBUS וגביש TXC 8.00.',
    colorHex: 0x10b981,
    accentClass: 'text-emerald-700 dark:text-emerald-400',
    badgeLabel: 'תקשורת',
    x: 2.92,
    z: -0.02,
    yOffset: 0.56,
    sheetId: 6,
    netName: 'UART_TX',
    partIds: ['u-mcu', 'y1-xtal', 'u-usb-ft232', 'j4-usb'],
    step: 5,
  },
  {
    id: 'C07',
    side: 'controller',
    title: 'שנאי מבודד WE 760390014 (2500 VAC)',
    componentLabel: 'Würth Elektronik 760390014 (ZH2129)',
    locationHe: 'קצה ימני-תחתון בצד הבקר',
    categories: ['comms_sense'],
    powerMode: 'power_off',
    tool: 'מולטימטר (Ω / רציפות)',
    probeInstructions: 'ללא מתח: בדוק רציפות סליל ראשוני ומשני, וודא נתק/בידוד מלא בין GND_D ל-GND_ISO. באפיק CAN בדוק נגד סיום 120 Ω (27358014).',
    expectedGood: 'סלילים תקינים; בידוד אינסופי (OL) בין הצדדים; CAN_H 2.75–4.5V ו-CAN_L 0.5–2.25V.',
    faultSign: 'קצר בין ראשוני למשני או חוסר מתח 5V_ISO באפיק ה-CANopen.',
    colorHex: 0x06b6d4,
    accentClass: 'text-cyan-700 dark:text-cyan-400',
    badgeLabel: 'בידוד',
    x: 3.92,
    z: 0.98,
    yOffset: 0.68,
    sheetId: 7,
    netName: 'VCC_ISO_5V',
    partIds: ['t1-we'],
    step: 3,
  },
];

export const DIAGNOSTIC_STEPS: DiagnosticStepMeta[] = [
  {
    step: 1,
    titleHe: 'בטיחות ופירוק (Power-OFF)',
    modeHe: 'כבוי בלבד',
    summaryHe: 'הסרת הגשר המקצר (P01) ובדיקת המחבר החרוך (C01) לפני כל מדידה חשמלית.',
    hotspotIds: ['P01', 'C01'],
  },
  {
    step: 2,
    titleHe: 'ציד קצרים (Ω / Continuity)',
    modeHe: 'כבוי בלבד',
    summaryHe: 'נתיך 630mA ← דיודות B127/B652 ← 2+6 MOSFETs ← שאנטים ו-MCP6294.',
    hotspotIds: ['C03', 'P02', 'P03', 'P04', 'P05'],
  },
  {
    step: 3,
    titleHe: 'בידוד ו-Enable (Diode Mode)',
    modeHe: 'כבוי בלבד',
    summaryHe: 'בדיקת 2× TLP293, שלושת דרייברי LM5101 ונגדי השער, ובידוד WE 760390014.',
    hotspotIds: ['C02', 'C04', 'C07'],
  },
  {
    step: 4,
    titleHe: 'הדלקה מבוקרת (24V / 0.5A–1A)',
    modeHe: 'מוגבל זרם',
    summaryHe: 'מדידת מסילות LM5116 (10–12V), שני מייצבי ST LD33 (3.3V) וקווי STO.',
    hotspotIds: ['P06', 'P07', 'C05'],
  },
  {
    step: 5,
    titleHe: 'תקשורת וקודי שגיאה',
    modeHe: 'מוגבל זרם / USB',
    summaryHe: 'חיבור DCmind Soft / CANopen ובדיקת אנקודר AS5047P/AS5017P וקודי 0x2280–0xFF60.',
    hotspotIds: ['C06', 'P08'],
  },
];

export function matchesDiagnosticFilter(hotspot: DiagnosticHotspot, filter: DiagnosticFilterId): boolean {
  if (filter === 'all') return true;
  if (filter === 'power_off' || filter === 'power_limited') {
    return hotspot.powerMode === filter;
  }
  return hotspot.categories.includes(filter);
}

export function buildDiagnosticStorageKey(boardId: DiagnosticBoardRevision): string {
  return `pcb-diagnostics-results-v1:${boardId}`;
}

export function buildDiagnosticReportJson(
  boardId: DiagnosticBoardRevision,
  results: DiagnosticResultsMap
): string {
  const summary = {
    pass: 0,
    suspect: 0,
    fail: 0,
    untested: 0,
  };
  const items = DIAGNOSTIC_HOTSPOTS.map((h) => {
    const entry = results[h.id] || { status: 'untested' as DiagnosticResultStatus, note: '' };
    summary[entry.status] += 1;
    return {
      id: h.id,
      side: h.side === 'power' ? 'POWER' : 'MCU',
      step: h.step,
      title: h.title,
      component: h.componentLabel,
      powerMode: h.powerMode,
      tool: h.tool,
      status: entry.status,
      note: entry.note,
      updatedAt: entry.updatedAt || null,
    };
  });

  return JSON.stringify(
    {
      product: 'Crouzet DCmind Brushless SQ75-1 / SMi22 CANopen (80350001)',
      boardRevision: boardId,
      exportedAt: new Date().toISOString(),
      safetyNotice: 'הוסר גשר 0Ω בין פד 3 ל-1 לפני בדיקה; הפעלה מבוקרת 24V / 0.5A–1A.',
      summary,
      hotspots: items,
    },
    null,
    2
  );
}

export function buildDiagnosticReportMarkdown(
  boardId: DiagnosticBoardRevision,
  results: DiagnosticResultsMap
): string {
  const counts = { pass: 0, suspect: 0, fail: 0, untested: 0 };
  for (const h of DIAGNOSTIC_HOTSPOTS) {
    const st = results[h.id]?.status || 'untested';
    counts[st] += 1;
  }

  const lines: string[] = [
    `# דוח אבחון ובדיקות 3D — Crouzet SQ75 / SMi22 (80350001)`,
    `- **גרסת PCB:** \`${boardId}\``,
    `- **תאריך ייצוא:** ${new Date().toLocaleString('he-IL')}`,
    `- **סיכום:** תקין: **${counts.pass}** | חשוד: **${counts.suspect}** | תקול/שרוף: **${counts.fail}** | לא נבדק: **${counts.untested}**`,
    ``,
    `> **אזהרת בטיחות:** חובה להסיר את הגשר המקצר (\`0 Ω\`) בין פד \`3\` לפד \`1\` לפני כל מדידה או חיבור מתח. הדלקה ראשונה רק עם ספק מוגבל זרם (\`24V\`, \`0.5A–1A\`).`,
    ``,
    `| ID | צד | שלב | רכיב / נקודת בדיקה | סטטוס | הערת טכנאי |`,
    `| --- | --- | --- | --- | --- | --- |`,
  ];

  for (const h of DIAGNOSTIC_HOTSPOTS) {
    const entry = results[h.id] || { status: 'untested' as DiagnosticResultStatus, note: '' };
    const statusLabel = RESULT_STATUS_META[entry.status].label;
    const cleanNote = (entry.note || '—').replace(/\|/g, '/').replace(/\n/g, ' ');
    lines.push(`| **${h.id}** | ${h.side === 'power' ? 'POWER' : 'MCU'} | ${h.step} | ${h.title} | ${statusLabel} | ${cleanNote} |`);
  }

  return lines.join('\n');
}
