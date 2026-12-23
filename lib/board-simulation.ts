export type SimPartState = 'normal' | 'removed' | 'shorted';

export type SimPartId =
  | 'bridge_3_1'
  | 'f1_630ma'
  | 'opto_1'
  | 'opto_2'
  | 'tvs_sto_1'
  | 'd_in_1'
  | 'd_in_2'
  | 'q_in_ballast'
  | 'mosfet_bridge'
  | 'drv_lm5101'
  | 'shunt_wcl'
  | 'buck_lm5116'
  | 'ldo_pwr'
  | 'ldo_ctrl'
  | 'can_xfmr'
  | 'encoder_as5047'
  | 'xtal_8mhz'
  | 'usb_ft232'
  | 'c_bulk';

export type SimAddId =
  | 'ballast_resistor'
  | 'ext_bulk_cap'
  | 'can_term_120'
  | 'out_pullup_4k7'
  | 'jst_soot_short'
  | 'sto_rc_filter'
  | 'ext_fuse_15a';

export type SimCableType = 'awg14_oem' | 'awg18_kit' | 'thin_unofficial';

export interface SimInputs {
  powered: boolean;
  vin: number;
  currentLimit: number;
  reversePolarity: boolean;
  enableSwitch: boolean;
  sto1High: boolean;
  sto2High: boolean;
  /** Exact STO1 voltage (defaults derived from sto1High if undefined) */
  sto1V: number;
  /** Exact STO2 voltage (defaults derived from sto2High if undefined) */
  sto2V: number;
  usbConnected: boolean;
  canMasterActive: boolean;
  motorDemandPct: number;
  brakingRegenPct: number;
  ambientTempC: number;
  statorTempC: number;
  cableType: SimCableType;
  /** 0 = auto (Vin + 8V, max 68V), >0 = manual threshold in Volts (Crouzet manual p.20) */
  ballastThresholdV: number;
  /** Realistic cumulative hardware burn & fuse blow simulation */
  realisticBurnMode: boolean;
}

export interface SimRuntimeLatches {
  blownF1: boolean;
  blownExtFuse: boolean;
  /** Hardware/firmware latch waiting for 1V hysteresis + DISABLE->ENABLE (Manual p.22) */
  latchedFaultCode: string | null;
  /** Saw DISABLE after latch cleared? */
  sawDisableSinceFault: boolean;
  /** Physical components permanently damaged by realistic cascade */
  cascadeBurned: Partial<Record<SimPartId, 'removed' | 'shorted'>>;
  /** Explanation steps of the last physical cascade that occurred */
  cascadeHistory: string[];
}

export const EMPTY_SIM_LATCHES: SimRuntimeLatches = {
  blownF1: false,
  blownExtFuse: false,
  latchedFaultCode: null,
  sawDisableSinceFault: false,
  cascadeBurned: {},
  cascadeHistory: [],
};

export type SimPartsMap = Record<SimPartId, SimPartState>;
export type SimAddedMap = Record<SimAddId, boolean>;

export interface SimPartMeta {
  id: SimPartId;
  group: 'input' | 'sto' | 'power' | 'logic';
  designator: string;
  labelHe: string;
  shortDescHe: string;
  allowShort: boolean;
  defaultState: SimPartState;
  pcbPartIds: string[];
  onRemoveHe: string;
  onShortHe?: string;
}

export interface SimAddMeta {
  id: SimAddId;
  designator: string;
  labelHe: string;
  shortDescHe: string;
  isRisk?: boolean;
  onAddHe: string;
  onRemoveHe: string;
}

export type RailStatus = 'off' | 'ok' | 'warn' | 'fault';

export interface SimRailReadout {
  id: string;
  name: string;
  labelHe: string;
  voltageText: string;
  status: RailStatus;
  noteHe: string;
}

export interface SimErrorEvent {
  code: string;
  titleHe: string;
  detailHe: string;
  severity: 'warn' | 'critical';
}

export type LedColor = 'off' | 'green' | 'red' | 'amber';
export type LedPattern =
  | 'off'
  | 'solid'
  | 'blink_2_5hz'
  | 'single_flash'
  | 'double_flash'
  | 'triple_flash'
  | 'flicker';

export interface SimVisualState {
  active: boolean;
  powered: boolean;
  vinActual: number;
  currentDrawA: number;
  currentLimited: boolean;
  ledColor: LedColor;
  ledPattern: LedPattern;
  ledLabelHe: string;
  bridgeJumperPresent: boolean;
  hiddenPartIds: string[];
  hotPartIds: string[];
  shortedPartIds: string[];
  addedBallast: boolean;
  addedBulkCap: boolean;
  addedCanTerm: boolean;
  jstSootActive: boolean;
  activeErrorCount: number;
}

export interface SimProbeReading {
  id: string;
  labelHe: string;
  redHe: string;
  blkHe: string;
  reading: string;
  status: RailStatus;
}

export interface SimPartStress {
  pct: number;
  labelHe: string;
  risk: 'ok' | 'warn' | 'burn';
}

export interface SimResult {
  severity: 'off' | 'ok' | 'warning' | 'fault' | 'danger';
  headlineHe: string;
  explanationHe: string;
  vinActual: number;
  vinBoardV: number;
  dcBusV: number;
  dcBusRippleVpp: number;
  inductiveSpikeV: number;
  wireDropV: number;
  wireLossW: number;
  totalCapUf: number;
  recommendedCapUf: number;
  currentDrawA: number;
  currentLimited: boolean;
  powerW: number;
  ballastActive: boolean;
  ballastThresholdActualV: number;
  ballastPowerW: number;
  f1CurrentA: number;
  ldoCtrlPowerW: number;
  ldoCtrlTempC: number;
  sto1LedMa: number;
  sto2LedMa: number;
  stoMcuV: number;
  shuntSenseMv: number;
  canHighV: number;
  canLowV: number;
  canDiffV: number;
  outVolMv: number;
  outVohV: number;
  outSinkMa: number;
  pcbTempC: number;
  motorState: 'stopped' | 'ready' | 'running' | 'braking' | 'inhibited_sto' | 'fault_shutdown';
  motorStateLabelHe: string;
  motorRpm: number;
  nmtState: 'OFF' | 'INITIALISATION' | 'PRE-OPERATIONAL' | 'OPERATIONAL' | 'STOPPED' | 'BUS_OFF';
  cia402State:
    | 'OFF'
    | 'OPERATION_ENABLED'
    | 'READY_TO_SWITCH_ON'
    | 'SWITCH_ON_DISABLED'
    | 'STO_SAFE'
    | 'FAULT';
  errRegisterHex: string;
  lastErrHex: string;
  ledColor: LedColor;
  ledPattern: LedPattern;
  ledLabelHe: string;
  canLinkOk: boolean;
  usbLinkOk: boolean;
  rails: SimRailReadout[];
  errors: SimErrorEvent[];
  cascadeStepsHe: string[];
  /** Physical events triggered in this evaluation step if realisticBurnMode is enabled */
  triggeredTrip: {
    blowF1?: boolean;
    blowExtFuse?: boolean;
    latchCode?: string | null;
    burnParts?: Partial<Record<SimPartId, 'removed' | 'shorted'>>;
    cascadeSteps?: string[];
  };
  requiresDisableEnableReset: boolean;
  hysteresisCleared: boolean;
  needsPhysicalRepair: boolean;
  effectiveParts: SimPartsMap;
  partStresses: Partial<Record<SimPartId, SimPartStress>>;
  probeReadings: SimProbeReading[];
  visual: SimVisualState;
}

export interface SimPreset {
  id: string;
  labelHe: string;
  descriptionHe: string;
  inputs: Partial<SimInputs>;
  parts: Partial<SimPartsMap>;
  added: Partial<SimAddedMap>;
}

export const CABLE_SPECS: Record<
  SimCableType,
  { labelHe: string; shortHe: string; rLoopOhm: number; lLoopUh: number }
> = {
  awg14_oem: {
    labelHe: 'כבל מקורי מסוכך AWG14 (1.5 מ׳)',
    shortHe: '25 mΩ · 0.9 µH',
    rLoopOhm: 0.025,
    lLoopUh: 0.9,
  },
  awg18_kit: {
    labelHe: 'כבל ערכת Starter Kit AWG18 (3 מ׳ · 79298664)',
    shortHe: '130 mΩ · 2.2 µH',
    rLoopOhm: 0.13,
    lLoopUh: 2.2,
  },
  thin_unofficial: {
    labelHe: 'כבל מאולתר / לא רשמי דק (3 מ׳)',
    shortHe: '420 mΩ · 4.4 µH',
    rLoopOhm: 0.42,
    lLoopUh: 4.4,
  },
};

export const DEFAULT_SIM_INPUTS: SimInputs = {
  powered: true,
  vin: 24,
  currentLimit: 0.5,
  reversePolarity: false,
  enableSwitch: true,
  sto1High: true,
  sto2High: true,
  sto1V: 24,
  sto2V: 24,
  usbConnected: true,
  canMasterActive: true,
  motorDemandPct: 0,
  brakingRegenPct: 0,
  ambientTempC: 25,
  statorTempC: 35,
  cableType: 'awg14_oem',
  ballastThresholdV: 0,
  realisticBurnMode: true,
};

export const SIM_PART_CATALOG: SimPartMeta[] = [
  // Input & Protection
  {
    id: 'bridge_3_1',
    group: 'input',
    designator: 'JMP 3↔1',
    labelHe: 'גשר קצר 0 Ω (פדים 3 ↔ 1)',
    shortDescHe: 'FAULT-FLAG-01 — גשר שחור שיושב על הלוח בפועל.',
    allowShort: false,
    defaultState: 'removed',
    pcbPartIds: [],
    onRemoveHe: 'הוסר הגשר המקצר: קו SHUNT+ חופשי ובטוח למדידה או לחיבור נגד Ballast 2.2 Ω.',
    onShortHe: 'סכנה: הגשר מקצר ישירות את SHUNT+ ל-0V. ברגע הפעלת Ballast נוצר קצר חי ונחשול L·dI/dt!',
  },
  {
    id: 'd_in_1',
    group: 'input',
    designator: 'B127',
    labelHe: 'דיודת כניסה / הגנה B127',
    shortDescHe: 'SMC DO-214AB בכניסת המתח',
    allowShort: true,
    defaultState: 'normal',
    pcbPartIds: ['d-in-1'],
    onRemoveHe: 'נותקה דיודת B127 — מסלול ההזנה/הגנת הקוטביות פתוח.',
    onShortHe: 'B127 מקוצרת! זרם קצר מיידי דרך ספק הכוח (מצב CC).',
  },
  {
    id: 'd_in_2',
    group: 'input',
    designator: 'B652',
    labelHe: 'דיודת TVS כניסה B652',
    shortDescHe: 'קליפת נחשולי מתח ב-DC-Bus (~78–85V)',
    allowShort: true,
    defaultState: 'normal',
    pcbPartIds: ['d-in-2'],
    onRemoveHe: 'TVS B652 הוסרה — הלוח פועל, אך חשוף לפריצת LM5116 ו-MOSFETs מנחשולי L·dI/dt.',
    onShortHe: 'TVS B652 מקוצרת! קצר קשיח על POWER_IN — הספק נכנס להגבלת זרם מיידית.',
  },
  {
    id: 'q_in_ballast',
    group: 'input',
    designator: 'Q_IN1/2',
    labelHe: 'MOSFET Ballast והגנה (D2PAK)',
    shortDescHe: 'מתגי כניסה ושחרור בלימה',
    allowShort: true,
    defaultState: 'normal',
    pcbPartIds: ['q-in-1', 'q-in-2'],
    onRemoveHe: 'הוסרו מתגי Ballast — מעגל הבלימה לא יכול לפרוק אנרגיה עודפת בזמן האטה.',
    onShortHe: 'מתג Ballast / כניסה מקוצר (D–S)! קצר חי על DC-Bus וחימום קיצוני.',
  },
  {
    id: 'c_bulk',
    group: 'input',
    designator: '3×160µF',
    labelHe: 'בנק קבלי Bulk (480µF/100V)',
    shortDescHe: 'סינון DC-Bus ואגירת אנרגיה',
    allowShort: true,
    defaultState: 'normal',
    pcbPartIds: ['c-bulk-1', 'c-bulk-2', 'c-bulk-3', 'c-bulk-4'],
    onRemoveHe: 'הוסרו קבלי Bulk — גליות Ripple חריפה ב-DC-Bus וקפיצות מתח בכל פולס בלימה.',
    onShortHe: 'קבל Bulk מקוצר! קצר מלא על DC-Bus.',
  },

  // STO & Safety
  {
    id: 'opto_1',
    group: 'sto',
    designator: 'TLP293 #1',
    labelHe: 'אופטו-קופלר STO1 (TLP293)',
    shortDescHe: 'מבודד כניסת Enable / STO1 (3750Vrms)',
    allowShort: true,
    defaultState: 'normal',
    pcbPartIds: ['u-opto-1'],
    onRemoveHe: 'אופטו-קופלר STO1 מנותק/שרוף — המיקרו-בקר מזהה LOW ומפעיל 0xFF60!',
    onShortHe: 'אופטו-קופלר STO1 מקוצר ביציאה (C–E) — אסימטריה / כשל בטיחות 0xFF60!',
  },
  {
    id: 'opto_2',
    group: 'sto',
    designator: 'TLP293 #2',
    labelHe: 'אופטו-קופלר STO2 (TLP293)',
    shortDescHe: 'מבודד כניסת Enable / STO2 (3750Vrms)',
    allowShort: true,
    defaultState: 'normal',
    pcbPartIds: ['u-opto-2'],
    onRemoveHe: 'אופטו-קופלר STO2 מנותק/שרוף — ערוץ STO2 נפל, המנוע חסום (0xFF60).',
    onShortHe: 'אופטו-קופלר STO2 מקוצר ביציאה (C–E) — אובדן יתירות בטיחות 0xFF60.',
  },
  {
    id: 'tvs_sto_1',
    group: 'sto',
    designator: 'TVS_STO',
    labelHe: 'דיודת TVS בכניסת STO',
    shortDescHe: 'הגנת קפיצות על TLP293',
    allowShort: true,
    defaultState: 'normal',
    pcbPartIds: ['tvs-sto-1', 'tvs-sto-2'],
    onRemoveHe: 'דיודות TVS ב-STO הוסרו — הכניסה חשופה לקפיצות מתח ולשריפת TLP293.',
    onShortHe: 'TVS ב-STO מקוצרת — מפילה את מתח STO1/2 אל 0V ← שגיאת 0xFF60!',
  },

  // Power Rails & Inverter
  {
    id: 'f1_630ma',
    group: 'power',
    designator: 'F1 630mA',
    labelHe: 'נתיך SMD זהוב F1 (630mA)',
    shortDescHe: 'מגן על מסילת הבקר (3.3V / הלוגיקה)',
    allowShort: false,
    defaultState: 'normal',
    pcbPartIds: ['f1-630ma'],
    onRemoveHe: 'נתיך F1 פתוח/שרוף! מסילת הבקר נופלת ל-0V, נורית LED כבויה ואין תקשורת.',
  },
  {
    id: 'buck_lm5116',
    group: 'power',
    designator: 'LM5116',
    labelHe: 'ספק Buck (LM5116 + FDMS86252L)',
    shortDescHe: 'מוריד DC-Bus ל-12V (100V max)',
    allowShort: true,
    defaultState: 'normal',
    pcbPartIds: ['u-buck-lm5116', 'q-buck-1', 'q-buck-2', 'l-pwr'],
    onRemoveHe: 'אין מסילת 12V! דרייברי LM5101, ערוץ STO (+12V), ושני מייצבי LD33 כבויים (0x5400).',
    onShortHe: 'מתג FDMS86252L מקוצר! מסילת DC-Bus נופלת והספק נכנס ל-CC.',
  },
  {
    id: 'ldo_pwr',
    group: 'power',
    designator: 'LD33 (P)',
    labelHe: 'מייצב ST LD33 צד כוח (F848)',
    shortDescHe: 'מסילת 3.3V ל-MCP6294 ואנקודר',
    allowShort: true,
    defaultState: 'normal',
    pcbPartIds: ['u-ldo-pwr'],
    onRemoveHe: 'אין 3.3V בצד הכוח — MCP6294 והאנקודר מושבתים (0x22A0 / 0x7390).',
    onShortHe: 'LD33 צד כוח מקוצר — מפיל את מסילת 12V/3.3V ומתחמם מאוד!',
  },
  {
    id: 'ldo_ctrl',
    group: 'power',
    designator: 'LD33 (C)',
    labelHe: 'מייצב ST LD33 צד בקר (E433)',
    shortDescHe: 'מסילת 3.3V ל-dsPIC33 ו-CAN/LED',
    allowShort: true,
    defaultState: 'normal',
    pcbPartIds: ['u-ldo-ctrl'],
    onRemoveHe: 'המיקרו-בקר dsPIC33 אינו מקבל 3.3V — הלוח מת לחלוטין.',
    onShortHe: 'LD33 צד בקר מקוצר — זרם מעל 0.63A ישרוף מיידית את נתיך F1!',
  },
  {
    id: 'drv_lm5101',
    group: 'power',
    designator: '3× LM5101',
    labelHe: 'דרייברי שער L5101 + 22R6',
    shortDescHe: 'דחיפת שער (UVLO ~6.8V)',
    allowShort: true,
    defaultState: 'normal',
    pcbPartIds: ['u-drv-1', 'u-drv-2', 'u-drv-3'],
    onRemoveHe: 'אין דחיפת שער לפאזות — ה-MCU חי אבל המנוע אינו מקבל זרם/מומנט (0x5400).',
    onShortHe: 'קצר בדרייבר LM5101 — פורץ מתח אל השערים ומפיל את מסילת 12V!',
  },
  {
    id: 'mosfet_bridge',
    group: 'power',
    designator: '6× D2PAK',
    labelHe: 'גשר 3 פאזות (Q_VH..Q_NL)',
    shortDescHe: 'המרת DC ל-3 פאזות V/B/N',
    allowShort: true,
    defaultState: 'normal',
    pcbPartIds: ['q-vh', 'q-vl', 'q-bh', 'q-bl', 'q-nh', 'q-nl'],
    onRemoveHe: 'גשר ההספק מנותק — אין הנעת מנוע, אך בטוח לבדיקת לוגיקה ו-CANopen.',
    onShortHe: 'MOSFET בגשר מקוצר! שגיאת 0x2280 / 0x2291–93 וזרם קצר עצום.',
  },
  {
    id: 'shunt_wcl',
    group: 'power',
    designator: '3× WCL2726',
    labelHe: 'נגדי שאנט 0.001Ω + MCP6294',
    shortDescHe: 'מדידת זרם פאזות FOC (1mΩ 1%)',
    allowShort: true,
    defaultState: 'normal',
    pcbPartIds: ['r-sh-1', 'r-sh-2', 'r-sh-3', 'u-sh-1'],
    onRemoveHe: 'שאנט/מגבר חישת זרם מנותק — ADC נכנס לרוויה (0x2380 / 0x22A0–A3).',
    onShortHe: 'קצר במוצא חישת הזרם / MCP6294 — קריאת זרם תקועה על 0 (0x22A0).',
  },

  // Logic & Comms
  {
    id: 'xtal_8mhz',
    group: 'logic',
    designator: 'TXC 8.00',
    labelHe: 'גביש 8.00 MHz (TXC SZMQ)',
    shortDescHe: 'שעון ראשי ל-dsPIC33',
    allowShort: false,
    defaultState: 'normal',
    pcbPartIds: ['y1-xtal'],
    onRemoveHe: 'הגביש הוסר — ה-dsPIC33 נתקע ללא שעון, אין LED ואין CAN/USB.',
  },
  {
    id: 'encoder_as5047',
    group: 'logic',
    designator: 'AS5047P',
    labelHe: 'אנקודר מגנטי (4096 PPR)',
    shortDescHe: 'משוב זווית רוטור SPI/ABI',
    allowShort: false,
    defaultState: 'normal',
    pcbPartIds: ['u-enc-as5047'],
    onRemoveHe: 'אין משוב מיקום — קוד 0x7390 + 0xFF04 בהתאמת זווית; המנוע נחסם.',
  },
  {
    id: 'can_xfmr',
    group: 'logic',
    designator: 'WE 760390014',
    labelHe: 'שנאי מבודד CANopen (2500VAC)',
    shortDescHe: 'הזנת 5V_ISO ובידוד גלווני',
    allowShort: true,
    defaultState: 'normal',
    pcbPartIds: ['t1-we'],
    onRemoveHe: 'הבידוד המזין CAN מנותק — אין 5V_ISO ומופיעה שגיאת 0x8141 (Bus Off).',
    onShortHe: 'פריצת בידוד בשנאי WE! זליגה מסוכנת בין GND_D ל-GND_ISO ותקלת 0x8141.',
  },
  {
    id: 'usb_ft232',
    group: 'logic',
    designator: 'FT232RQ',
    labelHe: 'ממיר USB–UART (FT232RQ)',
    shortDescHe: 'חיבור Micro-USB ל-DCmind Soft',
    allowShort: false,
    defaultState: 'normal',
    pcbPartIds: ['u-usb-ft232'],
    onRemoveHe: 'אין זיהוי יציאת COM במחשב ב-DCmind Soft, אך הלוח ממשיך לעבוד עם CANopen.',
  },
];

export const SIM_ADD_CATALOG: SimAddMeta[] = [
  {
    id: 'ballast_resistor',
    designator: 'R_BAL 2.2Ω',
    labelHe: 'נגד בלימה חיצוני (Ballast 2.2 Ω / 50W)',
    shortDescHe: 'מתחבר בין PAD 1 (SHUNT+) ל-PAD 2 (POWER_IN) במקום גשר קצר.',
    onAddHe: 'נגד בלימה 2.2 Ω מחובר: סופג אנרגיית בלימה מעל סף ה-Ballast ומונע 0x3210.',
    onRemoveHe: 'הוסר נגד הבלימה החיצוני — בלימה חזקה תחזיר את המתח אל קבלי ה-DC-Bus.',
  },
  {
    id: 'ext_bulk_cap',
    designator: 'C_EXT 1000µF/A',
    labelHe: 'קבל בולק חיצוני (10,000 µF · ≥1000 µF/A)',
    shortDescHe: 'מומלץ במדריך Crouzet V7 עמ׳ 19 לריסון זרמי התנעה, Ripple ונחשולים.',
    onAddHe: 'קבל 10,000 µF מחובר: מפחית דרמטית Ripple וקפיצות מתח בלימה.',
    onRemoveHe: 'הוסר הקבל החיצוני — נותר רק הבנק הפנימי (490 µF).',
  },
  {
    id: 'can_term_120',
    designator: 'R_TERM 120Ω',
    labelHe: 'נגד סיום CANopen (120 Ω · 27358014)',
    shortDescHe: 'נגד תיאום עכבה בקצה אפיק ה-CAN (קריטי ב-1000 kbps).',
    onAddHe: 'נגד 120 Ω מחובר — רמות CAN_H 3.5V / CAN_L 1.5V נקיות ותקשורת יציבה.',
    onRemoveHe: 'ללא נגד 120 Ω — החזרות אות מעלות Error Counters וגורמות ל-0x8120.',
  },
  {
    id: 'ext_fuse_15a',
    designator: 'F_EXT 15A',
    labelHe: 'נתיך הגנה חיצוני (15A UL248-5)',
    shortDescHe: 'מומלץ במדריך עמ׳ 19 להגנת מוליכים והלוח מפני קצר קשיח וקוטביות.',
    onAddHe: 'נתיך 15A מחובר — בקצר קשיח או קוטביות הפוכה הנתיך קופץ ומנתק את הכוח.',
    onRemoveHe: 'ללא נתיך חיצוני — תלויים בהגבלת הזרם של הספק בלבד.',
  },
  {
    id: 'out_pullup_4k7',
    designator: 'R_L 4.7kΩ',
    labelHe: 'נגד עומס ביציאות (4.7 kΩ @ 24V)',
    shortDescHe: 'תנאי הבדיקה הרשמי מהמדריך (עמ׳ 15 ו-25) ליציאות OUT1–4.',
    onAddHe: 'נגד 4.7 kΩ מחובר: יציאות מודדות VOL = 5 mV / VOH = 24.0 V / I_sink = 5.1 mA.',
    onRemoveHe: 'ללא נגד עומס — יציאות Open-Collector אינן מושכות 24V.',
  },
  {
    id: 'sto_rc_filter',
    designator: 'RC/TVS STO',
    labelHe: 'סינון RC + הגנת TVS נוספת על STO',
    shortDescHe: 'מגן על TLP293 מפני Ground Bounce וקפיצות >75V בכבל האותות.',
    onAddHe: 'הגנת STO מחוזקת מחוברת — מגינה על TLP293 בזמן נחשולי מערכת.',
    onRemoveHe: 'הוסרה ההגנה הנוספת ב-STO.',
  },
  {
    id: 'jst_soot_short',
    designator: 'SOOT JST',
    labelHe: 'פיח מוליך במחבר J_JST4 (FAULT-FLAG-02)',
    shortDescHe: 'מדמה את החריכה/פיח שנמצאה בצילומים על המחבר הלבן מעל USB.',
    isRisk: true,
    onAddHe: 'פיח מוליך במחבר JST: זליגה ~68 mA שמחממת את LD33 (E433) ועלולה להפיל לוגיקה.',
    onRemoveHe: 'הפיח נוקה ממחבר JST — הזליגה נעלמה.',
  },
];

export const DEFAULT_SIM_PARTS: SimPartsMap = SIM_PART_CATALOG.reduce((acc, p) => {
  acc[p.id] = p.defaultState;
  return acc;
}, {} as SimPartsMap);

export const DEFAULT_SIM_ADDED: SimAddedMap = {
  ballast_resistor: false,
  ext_bulk_cap: false,
  can_term_120: true,
  out_pullup_4k7: false,
  jst_soot_short: false,
  sto_rc_filter: false,
  ext_fuse_15a: true,
};

export const SIM_PRESETS: SimPreset[] = [
  {
    id: 'safe_bench',
    labelHe: 'הפעלה בטוחה (24V / 0.5A)',
    descriptionHe: 'לוח תקין לאחר הסרת הגשר המקצר, עם ספק מעבדה מוגבל זרם.',
    inputs: {
      ...DEFAULT_SIM_INPUTS,
      powered: true,
      vin: 24,
      currentLimit: 0.5,
      motorDemandPct: 0,
      brakingRegenPct: 0,
    },
    parts: { ...DEFAULT_SIM_PARTS },
    added: { ...DEFAULT_SIM_ADDED },
  },
  {
    id: 'user_as_found',
    labelHe: 'המצב שלך (גשר 0Ω + JST חרוך)',
    descriptionHe: 'גשר 0Ω (3↔1), כבל דק והאטה ב-24V/5A: מפעיל קסקדת נחשול L·dI/dt ושורף TVS + Opto!',
    inputs: {
      ...DEFAULT_SIM_INPUTS,
      powered: true,
      vin: 24,
      currentLimit: 5.0,
      motorDemandPct: 15,
      brakingRegenPct: 65,
      cableType: 'thin_unofficial',
      sto1High: true,
      sto2High: true,
      sto1V: 24,
      sto2V: 24,
    },
    parts: { ...DEFAULT_SIM_PARTS, bridge_3_1: 'normal' },
    added: { ...DEFAULT_SIM_ADDED, jst_soot_short: true, ext_fuse_15a: false },
  },
  {
    id: 'brownout_uv',
    labelHe: 'תת-מתח 7V (LM5101 כבוי · MCU ער)',
    descriptionHe: 'מתח נמוך מ-9V: ה-dsPIC33 עדיין חי ומדליק נורית אדומה + 0x3220 בעוד הגשר מנותק!',
    inputs: {
      ...DEFAULT_SIM_INPUTS,
      powered: true,
      vin: 7,
      currentLimit: 2.0,
      motorDemandPct: 30,
    },
    parts: { ...DEFAULT_SIM_PARTS },
    added: { ...DEFAULT_SIM_ADDED },
  },
  {
    id: 'ldo_short_f1',
    labelHe: 'קצר LD33 ב-1.5A (שורף F1 630mA)',
    descriptionHe: 'קצר במייצב E433 ללא הגבלת 0.5A שורף את נתיך F1 (630mA) בלוח.',
    inputs: { ...DEFAULT_SIM_INPUTS, powered: true, vin: 24, currentLimit: 1.5 },
    parts: { ...DEFAULT_SIM_PARTS, ldo_ctrl: 'shorted' },
    added: { ...DEFAULT_SIM_ADDED },
  },
  {
    id: 'opto_dead',
    labelHe: 'TLP293 שרוף (STO1)',
    descriptionHe: 'תקלה נפוצה: אופטו-קופלר STO1 פתוח ← המנוע חסום (0xFF60).',
    inputs: { ...DEFAULT_SIM_INPUTS, powered: true, vin: 24, currentLimit: 2.0, motorDemandPct: 45 },
    parts: { ...DEFAULT_SIM_PARTS, opto_1: 'removed' },
    added: { ...DEFAULT_SIM_ADDED },
  },
  {
    id: 'regen_no_ballast',
    labelHe: 'בלימה ללא Ballast (48V)',
    descriptionHe: 'האטה חזקה ב-48V על קבלי 490µF בלבד ← DC-Bus קופץ מעל 75V (0x3210 וננעל!).',
    inputs: { ...DEFAULT_SIM_INPUTS, powered: true, vin: 48, currentLimit: 5, motorDemandPct: 0, brakingRegenPct: 85 },
    parts: { ...DEFAULT_SIM_PARTS },
    added: { ...DEFAULT_SIM_ADDED, ballast_resistor: false, ext_bulk_cap: false },
  },
  {
    id: 'protected_run',
    labelHe: 'ריצה מוגנת מלאה (Ballast + Bulk)',
    descriptionHe: '48V עם נגד בלימה 2.2Ω, קבל 10,000µF ונתיך 15A בבלימה חזקה.',
    inputs: { ...DEFAULT_SIM_INPUTS, powered: true, vin: 48, currentLimit: 12, motorDemandPct: 70, brakingRegenPct: 65 },
    parts: { ...DEFAULT_SIM_PARTS },
    added: { ...DEFAULT_SIM_ADDED, ballast_resistor: true, ext_bulk_cap: true, ext_fuse_15a: true, can_term_120: true },
  },
];

export function evaluateBoardSimulation(
  inputs: SimInputs,
  parts: SimPartsMap,
  added: SimAddedMap,
  latches: SimRuntimeLatches = EMPTY_SIM_LATCHES
): SimResult {
  const cable = CABLE_SPECS[inputs.cableType || 'awg14_oem'];
  const errors: SimErrorEvent[] = [];
  const hiddenPartIds: string[] = [];
  const hotPartIds: string[] = [];
  const shortedPartIds: string[] = [];
  const cascadeStepsHe: string[] = [...latches.cascadeHistory];
  const partStresses: Partial<Record<SimPartId, SimPartStress>> = {};
  const triggeredTrip: SimResult['triggeredTrip'] = {};

  // Merge user-configured part states with any burned/tripped runtime states
  const effectiveParts: SimPartsMap = { ...parts };
  if (latches.blownF1) {
    effectiveParts.f1_630ma = 'removed';
  }
  for (const [pid, st] of Object.entries(latches.cascadeBurned) as Array<[SimPartId, 'removed' | 'shorted']>) {
    effectiveParts[pid] = st;
  }

  for (const meta of SIM_PART_CATALOG) {
    const st = effectiveParts[meta.id];
    if (st === 'removed') {
      hiddenPartIds.push(...meta.pcbPartIds);
    } else if (st === 'shorted') {
      shortedPartIds.push(...meta.pcbPartIds);
    }
  }

  const pushErr = (code: string, titleHe: string, detailHe: string, severity: 'warn' | 'critical' = 'critical') => {
    if (!errors.some((e) => e.code === code)) {
      errors.push({ code, titleHe, detailHe, severity });
    }
  };

  const bridgeActive = effectiveParts.bridge_3_1 === 'normal';
  const totalCapUf =
    (effectiveParts.c_bulk === 'normal' ? 490 : 22) + (added.ext_bulk_cap ? 10000 : 0);

  const sto1V = typeof inputs.sto1V === 'number' ? inputs.sto1V : inputs.sto1High ? 24 : 0;
  const sto2V = typeof inputs.sto2V === 'number' ? inputs.sto2V : inputs.sto2High ? 24 : 0;
  const sto1InputHigh = inputs.sto1High && sto1V >= 4.6 && sto1V <= 75;
  const sto2InputHigh = inputs.sto2High && sto2V >= 4.6 && sto2V <= 75;

  const sto1LedMa = sto1V > 1.85 ? ((sto1V - 1.85) / 20000) * 1000 : 0;
  const sto2LedMa = sto2V > 1.85 ? ((sto2V - 1.85) / 20000) * 1000 : 0;

  // Compute physical external fuse state
  const extFuseOpen = added.ext_fuse_15a && latches.blownExtFuse;

  // --- OFF STATE OR BLOWN EXTERNAL FUSE ---
  if (!inputs.powered || extFuseOpen) {
    const reasonOff = extFuseOpen
      ? 'נתיך ההגנה החיצוני 15A נשרף וניתק את המתח!'
      : bridgeActive
      ? 'הגשר המקצר 0 Ω עדיין מותקן בין פד 3 ל-1. חובה להסיר אותו לפני הדלקה או מדידה!'
      : 'אין מתח בכניסה. זהו המצב הנכון למדידות אום (Ω), רציפות נתיך F1 ומצב דיודה.';

    if (extFuseOpen) {
      pushErr('F_EXT-TRIP', 'נתיך חיצוני 15A נשרף!', 'זרם קצר/קוטביות הפוכה מעל 15A ניתק את ההזנה והגן על הלוח.', 'critical');
    }
    if (latches.blownF1) {
      pushErr('F1-BLOWN', 'נתיך פנימי F1 (630mA) שרוף!', 'נתיך ה-SMD הזהוב נפתח בעקבות זרם יתר בצד הבקר (>630mA).', 'critical');
    }
    if (bridgeActive) {
      pushErr('FLAG-01', 'גשר קצר 0 Ω מותקן (3 ↔ 1)', 'יש להסיר את הגשר השחור לפני הפעלה או בלימה.', 'critical');
    }

    const usbOkOff = inputs.usbConnected && effectiveParts.usb_ft232 === 'normal';

    return {
      severity: extFuseOpen || latches.blownF1 ? 'danger' : 'off',
      headlineHe: extFuseOpen
        ? 'הזנה נותקה — נתיך 15A חיצוני קפץ!'
        : 'הלוח כבוי (Power-OFF) — בטוח לבדיקות Ω ורציפות',
      explanationHe: reasonOff,
      vinActual: 0,
      vinBoardV: 0,
      dcBusV: 0,
      dcBusRippleVpp: 0,
      inductiveSpikeV: 0,
      wireDropV: 0,
      wireLossW: 0,
      totalCapUf,
      recommendedCapUf: 1000,
      currentDrawA: 0,
      currentLimited: false,
      powerW: 0,
      ballastActive: false,
      ballastThresholdActualV: inputs.ballastThresholdV > 0 ? inputs.ballastThresholdV : 32,
      ballastPowerW: 0,
      f1CurrentA: 0,
      ldoCtrlPowerW: 0,
      ldoCtrlTempC: inputs.ambientTempC,
      sto1LedMa: inputs.powered ? sto1LedMa : 0,
      sto2LedMa: inputs.powered ? sto2LedMa : 0,
      stoMcuV: 0,
      shuntSenseMv: 0,
      canHighV: 0,
      canLowV: 0,
      canDiffV: 0,
      outVolMv: 0,
      outVohV: 0,
      outSinkMa: 0,
      pcbTempC: inputs.ambientTempC,
      motorState: 'stopped',
      motorStateLabelHe: 'כבוי / עומד',
      motorRpm: 0,
      nmtState: 'OFF',
      cia402State: 'OFF',
      errRegisterHex: '0x00',
      lastErrHex: extFuseOpen ? '0x5430' : '0x0000',
      ledColor: 'off',
      ledPattern: 'off',
      ledLabelHe: extFuseOpen ? 'LED כבוי (נתיך 15A קפץ)' : 'LED כבוי (אין הזנה)',
      canLinkOk: false,
      usbLinkOk: usbOkOff,
      rails: [
        { id: 'POWER_IN', name: 'POWER_IN', labelHe: 'כניסת מתח (פד 2↔3)', voltageText: '0.0 V', status: extFuseOpen ? 'fault' : 'off', noteHe: extFuseOpen ? 'נתיך 15A שרוף' : 'כבוי' },
        { id: 'DC_BUS', name: 'DC_BUS', labelHe: 'מסילת DC-Bus', voltageText: '0.0 V', status: 'off', noteHe: `קיבול ${totalCapUf} µF` },
        { id: 'V12_BUCK', name: 'V12_BUCK', labelHe: 'Buck (LM5116)', voltageText: '0.0 V', status: 'off', noteHe: 'כבוי' },
        { id: 'VDD_3V3_PWR', name: '3.3V PWR', labelHe: 'ST LD33 (F848)', voltageText: '0.00 V', status: 'off', noteHe: 'כבוי' },
        { id: 'F1_OUT', name: 'F1 630mA', labelHe: 'נתיך זהוב F1', voltageText: effectiveParts.f1_630ma === 'removed' ? 'OPEN (OL)' : '0.00 V', status: effectiveParts.f1_630ma === 'removed' ? 'fault' : 'off', noteHe: effectiveParts.f1_630ma === 'removed' ? 'פתוח / שרוף!' : 'רציפות <0.3 Ω' },
        { id: 'VDD_3V3_CTRL', name: '3.3V CTRL', labelHe: 'ST LD33 (E433)', voltageText: '0.00 V', status: 'off', noteHe: 'כבוי' },
        { id: 'STO_ENABLE', name: 'STO1 / STO2', labelHe: '2× TLP293', voltageText: '0.00 V (µP)', status: 'off', noteHe: 'ללא מתח +12V' },
        { id: 'VCC_ISO_5V', name: '5V_ISO CAN', labelHe: 'WE 760390014', voltageText: '0.00 V', status: 'off', noteHe: 'כבוי' },
        { id: 'USB_5V', name: 'USB VBUS', labelHe: 'FT232RQ / COM', voltageText: inputs.usbConnected ? '5.00 V' : '0.00 V', status: usbOkOff ? 'ok' : 'off', noteHe: usbOkOff ? 'מוזן מ-USB' : 'כבל מנותק' },
      ],
      errors,
      cascadeStepsHe,
      triggeredTrip,
      requiresDisableEnableReset: false,
      hysteresisCleared: true,
      needsPhysicalRepair: latches.blownF1 || latches.blownExtFuse || Object.keys(latches.cascadeBurned).length > 0,
      effectiveParts,
      partStresses,
      probeReadings: [
        {
          id: 'pr-f1',
          labelHe: 'רציפות נתיך F1 (מצב Ω)',
          redHe: 'פד שמאל F1',
          blkHe: 'פד ימין F1',
          reading: effectiveParts.f1_630ma === 'removed' ? 'OL (שרוף!)' : '0.18 Ω (תקין)',
          status: effectiveParts.f1_630ma === 'removed' ? 'fault' : 'ok',
        },
        {
          id: 'pr-b127',
          labelHe: 'דיודות B127 / B652 (מצב דיודה)',
          redHe: 'אנודה',
          blkHe: 'קתודה',
          reading:
            effectiveParts.d_in_2 === 'shorted' || effectiveParts.d_in_1 === 'shorted'
              ? '0.002 V (קצר בשני הכיוונים!)'
              : '0.54 V / OL (תקין)',
          status:
            effectiveParts.d_in_2 === 'shorted' || effectiveParts.d_in_1 === 'shorted'
              ? 'fault'
              : 'ok',
        },
        {
          id: 'pr-opto',
          labelHe: 'אופטו-קופלר TLP293 #1 (פינים 1–2)',
          redHe: 'פין 1 (+)',
          blkHe: 'פין 2 (−)',
          reading:
            effectiveParts.opto_1 === 'removed'
              ? 'OL (LED שרוף/פתוח)'
              : effectiveParts.opto_1 === 'shorted'
              ? '0.02 V (פרוץ!)'
              : '1.14 V (תקין)',
          status: effectiveParts.opto_1 === 'normal' ? 'ok' : 'fault',
        },
      ],
      visual: {
        active: true,
        powered: false,
        vinActual: 0,
        currentDrawA: 0,
        currentLimited: false,
        ledColor: 'off',
        ledPattern: 'off',
        ledLabelHe: extFuseOpen ? 'LED כבוי (נתיך 15A קפץ)' : 'LED כבוי',
        bridgeJumperPresent: bridgeActive,
        hiddenPartIds,
        hotPartIds,
        shortedPartIds,
        addedBallast: added.ballast_resistor,
        addedBulkCap: added.ext_bulk_cap,
        addedCanTerm: added.can_term_120,
        jstSootActive: added.jst_soot_short,
        activeErrorCount: errors.length,
      },
    };
  }

  // ==================== POWERED-ON REALISTIC PHYSICS ====================
  const ballastThreshActualV =
    inputs.ballastThresholdV > 0
      ? inputs.ballastThresholdV
      : Math.min(68, Math.max(inputs.vin + 8, 30));

  let vinActual = inputs.vin;
  let currentDrawA = 0.045; // ~1W idle quiescent draw
  let currentLimited = false;
  let wireDropV = currentDrawA * cable.rLoopOhm;
  let vinBoardV = Math.max(0, vinActual - wireDropV);
  let dcBusV = vinBoardV;
  let inductiveSpikeV = 0;
  let ballastActive = false;
  let ballastPowerW = 0;
  let hasRegenSurge = false;
  let ballastDeadShortTriggered = false;

  if (bridgeActive) {
    pushErr(
      'FLAG-01',
      'גשר קצר 0 Ω מותקן בין פד 3 ל-1',
      'קו SHUNT+ מקוצר ישירות ל-0V! כל הפעלת Ballast (או >ספי בלימה) תיצור Dead Short והשראת נחשול L·dI/dt.',
      'critical'
    );
    partStresses.bridge_3_1 = { pct: 100, labelHe: 'גשר 0Ω מסוכן!', risk: 'burn' };
    hotPartIds.push('pad-3', 'pad-1', 'pad-4');
  }

  if (added.jst_soot_short) {
    currentDrawA += 0.068;
    hotPartIds.push('j-jst-1');
    pushErr('FLAG-02', 'זליגת זרם במחבר J_JST4 (פיח)', 'שאריות פיח יוצרות זרם זליגה ~68 mA, מעלות את טמפ׳ LD33 ומורידות יציבות.', 'warn');
  }

  // Check manual/bad Ballast threshold setting (Manual p. 20: threshold <= Vin burns/explodes Ballast!)
  const badBallastThreshold =
    added.ballast_resistor &&
    effectiveParts.q_in_ballast === 'normal' &&
    !bridgeActive &&
    ballastThreshActualV <= inputs.vin &&
    inputs.vin >= 9;

  // --- Hard Input Shorts & Reverse Polarity ---
  const baseDeadShort =
    effectiveParts.d_in_1 === 'shorted' ||
    effectiveParts.d_in_2 === 'shorted' ||
    effectiveParts.q_in_ballast === 'shorted' ||
    effectiveParts.c_bulk === 'shorted' ||
    effectiveParts.buck_lm5116 === 'shorted' ||
    effectiveParts.mosfet_bridge === 'shorted';

  const reverseHazard = inputs.reversePolarity;

  if (reverseHazard) {
    if (effectiveParts.d_in_1 === 'removed') {
      // No reverse diode: 6+2 MOSFET body diodes conduct hard forward!
      const faultMaxA = inputs.vin / Math.max(0.18, cable.rLoopOhm + 0.12);
      if (added.ext_fuse_15a && Math.min(inputs.currentLimit, faultMaxA) >= 15) {
        currentDrawA = Math.min(inputs.currentLimit, faultMaxA);
        if (inputs.realisticBurnMode) triggeredTrip.blowExtFuse = true;
        pushErr('F_EXT-TRIP', 'נתיך 15A נשרף בקוטביות הפוכה!', 'זרם הפוך גבוה התיך את הנתיך החיצוני והגן על ה-MOSFETים.', 'critical');
      } else {
        currentDrawA = Math.min(inputs.currentLimit, faultMaxA);
        currentLimited = currentDrawA >= inputs.currentLimit - 0.02;
        vinActual = Math.min(inputs.vin, 1.5 + currentDrawA * cable.rLoopOhm);
        vinBoardV = 1.4;
        dcBusV = 0;
        hotPartIds.push('q-in-1', 'q-in-2', 'd-in-2', 'c-bulk-1');
        pushErr('REV-POL', 'קוטביות הפוכה ללא הגנת B127!', 'דיודות הגוף של ה-MOSFETים מוליכות קצר מלא! נזק מיידי ללוח.', 'critical');
      }
    } else {
      // Series/Shunt reverse protection diode B127 conducts/blocks
      const clampCurrent = Math.min(inputs.currentLimit, inputs.vin / Math.max(0.15, cable.rLoopOhm + 0.08));
      if (added.ext_fuse_15a && clampCurrent >= 15) {
        currentDrawA = clampCurrent;
        if (inputs.realisticBurnMode) triggeredTrip.blowExtFuse = true;
        pushErr('F_EXT-TRIP', 'קוטביות הפוכה — נתיך 15A קפץ מהר!', 'דיודת ההגנה B127 העבירה זרם להפלת נתיך ה-15A וכיבוי המתח.', 'critical');
      } else {
        currentDrawA = inputs.currentLimit > 0.2 ? Math.min(inputs.currentLimit, 0.05) : 0;
        dcBusV = 0;
        vinBoardV = 0;
        hotPartIds.push('d-in-1');
        partStresses.d_in_1 = { pct: 95, labelHe: 'חוסם קוטביות!', risk: 'warn' };
        pushErr('REV-BLK', 'קוטביות הפוכה — B127 חוסמת מתח הפוך', 'מסילות ההספק מוגנות ב-0V. ללא נתיך חיצוני B127 בעומס קצה.', 'critical');
      }
    }
  } else if (baseDeadShort) {
    const shortLoopR = 0.08 + cable.rLoopOhm;
    const maxShortA = inputs.vin / shortLoopR;
    if (added.ext_fuse_15a && Math.min(inputs.currentLimit, maxShortA) >= 15) {
      currentDrawA = Math.min(inputs.currentLimit, maxShortA);
      if (inputs.realisticBurnMode) triggeredTrip.blowExtFuse = true;
      pushErr('F_EXT-TRIP', 'קצר קשיח — נתיך 15A ניתק את ההזנה!', `זרם הקצר (${currentDrawA.toFixed(1)}A) הפיל מיד את נתיך ה-UL248-5.`, 'critical');
    }
    currentDrawA = Math.min(inputs.currentLimit, maxShortA);
    currentLimited = currentDrawA >= inputs.currentLimit - 0.02;
    vinActual = Math.min(inputs.vin, 1.1 + currentDrawA * (cable.rLoopOhm + 0.05));
    wireDropV = currentDrawA * cable.rLoopOhm;
    vinBoardV = Math.max(0.4, vinActual - wireDropV);
    dcBusV = vinBoardV;

    if (effectiveParts.d_in_2 === 'shorted') {
      hotPartIds.push('d-in-2');
      partStresses.d_in_2 = { pct: 100, labelHe: 'מקוצרת!', risk: 'burn' };
      pushErr('0x5430', 'קצר ב-TVS כניסה (B652)', 'TVS B652 מקוצרת מפילה את הכרטיס להגבלת זרם (CC).', 'critical');
    }
    if (effectiveParts.d_in_1 === 'shorted') {
      hotPartIds.push('d-in-1');
      partStresses.d_in_1 = { pct: 100, labelHe: 'מקוצרת!', risk: 'burn' };
      pushErr('0x5430', 'קצר בדיודת כניסה (B127)', 'ספק הכוח נופל למצב CC ומונע עלייה של מסילות הכוח.', 'critical');
    }
    if (effectiveParts.q_in_ballast === 'shorted') {
      hotPartIds.push('q-in-1', 'q-in-2');
      partStresses.q_in_ballast = { pct: 100, labelHe: 'פרוץ D–S!', risk: 'burn' };
      pushErr('0x5400', 'קצר ב-MOSFET כניסה / Ballast', 'מתג D2PAK פרוץ מפיל את DC-Bus.', 'critical');
    }
    if (effectiveParts.c_bulk === 'shorted') {
      hotPartIds.push('c-bulk-1', 'c-bulk-2', 'c-bulk-3');
      partStresses.c_bulk = { pct: 100, labelHe: 'מקוצר!', risk: 'burn' };
      pushErr('0x5430', 'קצר בבנק קבלי Bulk (160µF)', 'קבל אלקטרוליטי מקוצר גורם לקצר קשיח על הכניסה.', 'critical');
    }
    if (effectiveParts.buck_lm5116 === 'shorted') {
      hotPartIds.push('u-buck-lm5116', 'q-buck-1', 'q-buck-2');
      partStresses.buck_lm5116 = { pct: 100, labelHe: 'מקוצר!', risk: 'burn' };
      pushErr('0x5400', 'קצר ב-Buck (LM5116 / FDMS86252L)', 'מתג Buck מקוצר מפיל את כל הכרטיס.', 'critical');
    }
    if (effectiveParts.mosfet_bridge === 'shorted') {
      hotPartIds.push('q-vh', 'q-vl', 'q-bh', 'q-bl', 'q-nh', 'q-nl');
      partStresses.mosfet_bridge = { pct: 100, labelHe: 'Shoot-Through!', risk: 'burn' };
      pushErr('0x2280', 'קצר ב-MOSFET גשר 3 פאזות', 'זרם שיא חריג (HW over-current) בין פאזה ל-DC-Bus.', 'critical');
      pushErr('0x2291', 'קצר פאזה A / B / C (0x2291–93)', 'יש לאתר את זוג ה-D2PAK המקוצר.', 'critical');
    }
  } else if (effectiveParts.d_in_1 === 'removed') {
    dcBusV = 0;
    vinBoardV = 0;
    currentDrawA = added.jst_soot_short ? 0.035 : 0;
    pushErr('0x3220', 'נתק בכניסת כוח (B127 הוסרה)', 'אין מתח ב-DC-Bus — הלוח לא מתעורר.', 'critical');
  }

  // --- Regenerative Braking + Ballast Chopper + Real L*dI/dt Cascade ---
  if (!baseDeadShort && !reverseHazard && dcBusV > 0) {
    if (badBallastThreshold) {
      // Manual p.20: threshold <= Vin burns/loads Ballast continuously against supply!
      ballastActive = true;
      const rBallast = 2.2 + cable.rLoopOhm;
      const reqBalA = inputs.vin / rBallast;
      currentDrawA += Math.min(inputs.currentLimit, reqBalA);
      if (currentDrawA >= inputs.currentLimit) {
        currentLimited = true;
        vinActual = Math.min(inputs.vin, 2.2 * Math.min(inputs.currentLimit, reqBalA));
        vinBoardV = Math.max(0.5, vinActual - currentDrawA * cable.rLoopOhm);
        dcBusV = vinBoardV;
      }
      ballastPowerW = Math.round((dcBusV * dcBusV) / 2.2);
      hotPartIds.push('q-in-2', 'pad-1', 'pad-2');
      partStresses.q_in_ballast = { pct: 100, labelHe: `${ballastPowerW}W יתר!`, risk: 'burn' };
      pushErr(
        'BALLAST-OVLD',
        'שגיאת כוונון סף Ballast (≤ V_IN)!',
        `לפי מדריך Crouzet עמ׳ 20: הסף (${ballastThreshActualV}V) נמוך ממתח ההזנה (${inputs.vin}V) — נגד 2.2Ω צורך ${ballastPowerW}W ברצף ועלול להישרף!`,
        'critical'
      );
    }

    if (inputs.brakingRegenPct > 0) {
      // Realistic capacitor energy equation: V_final = sqrt(V0^2 + 2*E / C_total)
      const energyJ = Math.pow(inputs.brakingRegenPct / 100, 1.35) * 2.2;
      const capFarads = totalCapUf * 1e-6;
      const unclampedV = Math.sqrt(dcBusV * dcBusV + (2 * energyJ) / capFarads);

      // Ballast chopper engages if unclampedV crosses threshold OR bridge is shorted into active cycle
      const ballastShouldFire = unclampedV >= ballastThreshActualV || (bridgeActive && inputs.brakingRegenPct >= 25);

      if (ballastShouldFire && effectiveParts.q_in_ballast === 'normal') {
        ballastActive = true;

        if (bridgeActive) {
          // DEAD SHORT ON BALLAST SWITCH THROUGH 0Ω JUMPER (pad 3 <-> 1)
          ballastDeadShortTriggered = true;
          const capPeakA = dcBusV / (0.045 + cable.rLoopOhm);
          // V = L * dI/dt (switching off/chattering ~12us into thin/long wire inductance!)
          inductiveSpikeV = Math.round(cable.lLoopUh * (capPeakA / 2.8) * (inputs.brakingRegenPct / 50));
          const totalPeakSpikeV = Math.round(dcBusV + inductiveSpikeV);

          currentDrawA = Math.min(inputs.currentLimit, Math.max(currentDrawA, inputs.vin / (0.1 + cable.rLoopOhm)));
          currentLimited = currentDrawA >= inputs.currentLimit - 0.02;
          vinActual = Math.min(inputs.vin, 2.2 + currentDrawA * cable.rLoopOhm);
          dcBusV = vinActual;
          hotPartIds.push('pad-3', 'pad-1', 'q-in-2', 'd-in-2', 'u-opto-1');
          partStresses.q_in_ballast = { pct: 100, labelHe: `שיא ${Math.round(capPeakA)}A!`, risk: 'burn' };
          partStresses.d_in_2 = { pct: 100, labelHe: `נחשול ${totalPeakSpikeV}V`, risk: 'burn' };

          const stepList = [
            `1. האטה רגנרטיבית (${inputs.brakingRegenPct}%) העלתה את DC-Bus לסף מתג Ballast (Q_IN2).`,
            `2. הגשר 0Ω (פד 3↔1) גרם ל-Dead Short מיידי עם שיא של ~${Math.round(capPeakA)}A.`,
            `3. השראות הכבל (${cable.lLoopUh} µH) יצרה נחשול L·dI/dt של +${inductiveSpikeV}V (שיא ${totalPeakSpikeV}V).`,
            totalPeakSpikeV >= 85 && inputs.currentLimit >= 2.0
              ? '4. קסקדת כשל: B652 פרץ לקצר, Q_IN2 נשרף ו-Ground Bounce השבית את TLP293 #1!'
              : '4. הגבלת זרם 0.5A עצרה שריפה מוחלטת, אך הספייק מסכן ישירות את B652 ו-TLP293!',
          ];
          for (const s of stepList) {
            if (!cascadeStepsHe.includes(s)) cascadeStepsHe.push(s);
          }

          if (inputs.realisticBurnMode && totalPeakSpikeV >= 85 && inputs.currentLimit >= 2.0) {
            triggeredTrip.burnParts = {
              d_in_2: 'shorted',
              q_in_ballast: 'shorted',
              opto_1: 'removed',
            };
            triggeredTrip.cascadeSteps = stepList;
          }

          pushErr(
            '0x2280',
            'Dead Short בבלימה דרך גשר 0Ω (3 ↔ 1)!',
            `נחשול L·dI/dt הגיע ל-${totalPeakSpikeV}V (שיא ${Math.round(capPeakA)}A). מכה קלאסית ב-TVS B652, ב-Q_IN2 וב-TLP293!`,
            'critical'
          );
        } else if (added.ballast_resistor && !badBallastThreshold) {
          // Safe external 2.2 Ω Ballast absorbs excess energy!
          const absorbedJ = Math.max(0, 0.5 * capFarads * (unclampedV * unclampedV - ballastThreshActualV * ballastThreshActualV));
          dcBusV = Math.min(unclampedV, ballastThreshActualV + 1.4);
          ballastPowerW = Math.round(absorbedJ * 18); // repeated braking pulse avg
          partStresses.q_in_ballast = {
            pct: Math.min(92, Math.round((ballastPowerW / 60) * 100)),
            labelHe: `פורק ${ballastPowerW}W`,
            risk: ballastPowerW > 50 ? 'warn' : 'ok',
          };
          if (ballastPowerW > 50) {
            pushErr('BALLAST-HOT', 'עומס תרמי על נגד Ballast (>50W)', `הספק הבלימה (${ballastPowerW}W) עובר דירוג 50W — נדרש נגד בהספק גבוה יותר.`, 'warn');
          }
        } else {
          // No Ballast resistor connected: voltage surges into capacitors!
          dcBusV = unclampedV;
        }
      } else if (!added.ballast_resistor || effectiveParts.q_in_ballast !== 'normal') {
        dcBusV = unclampedV;
      }

      // Check Over-Voltage & Silicon Survival (>92V without TVS B652!)
      if (!ballastDeadShortTriggered && dcBusV > 75) {
        hasRegenSurge = true;
        hotPartIds.push('d-in-2', 'c-bulk-1');
        if (dcBusV > 92 && effectiveParts.d_in_2 === 'removed') {
          partStresses.d_in_2 = { pct: 100, labelHe: 'חסרה הגנת 90V!', risk: 'burn' };
          if (inputs.realisticBurnMode) {
            triggeredTrip.burnParts = { buck_lm5116: 'shorted' };
            triggeredTrip.cascadeSteps = [
              `1. בלימה ללא Ballast וללא TVS B652 העלתה את DC-Bus ל-${dcBusV.toFixed(1)}V.`,
              '2. מעבר לקצה 90–100V פרץ את דרגת LM5116 לקצר!',
            ];
          }
          pushErr('0x5430', `פריצת מתח קטסטרופלית (${dcBusV.toFixed(1)}V ללא TVS)!`, 'מתח ה-DC-Bus עבר 92V ללא קליפת B652 ופרץ את דרגת ה-Buck!', 'critical');
        } else {
          // TVS clamps around ~84V if present
          const clampedBus = effectiveParts.d_in_2 === 'normal' ? Math.min(dcBusV, 84.5) : dcBusV;
          dcBusV = clampedBus;
          if (inputs.realisticBurnMode) triggeredTrip.latchCode = '0x3210';
          pushErr(
            '0x3210',
            'מתח יתר במערכת (System Over-Voltage)',
            `DC-Bus קפץ ל-${dcBusV.toFixed(1)}V (מעל 75V!). המנוע נעול בתקלה עד ירידה ≤74V ואיפוס DISABLE→ENABLE.`,
            'critical'
          );
        }
      }
    }
  }

  // --- DC-Bus Capacitance & Steady-State Voltage Thresholds ---
  if (!baseDeadShort && !reverseHazard && dcBusV > 0 && dcBusV > 75 && !hasRegenSurge) {
    if (inputs.realisticBurnMode) triggeredTrip.latchCode = '0x3210';
    pushErr('0x3210', 'מתח יתר בכניסה (> 75V DC)', `מתח ${dcBusV.toFixed(1)}V חורג מ-75VDC. נדרש ≤74V ואיפוס DISABLE→ENABLE.`, 'critical');
  }

  // --- Downstream Cascade: LM5116 (10-12V) -> LD33 PWR (3.3V) -> F1 (630mA) -> LD33 CTRL (3.3V) -> MCU ---
  // Real LM5116 tracks down linearly below 13.5V down to ~5.2V so MCU stays alive to report 0x3220 Under-Voltage!
  const buckCanSwitch =
    dcBusV >= 5.2 &&
    dcBusV <= 95 &&
    effectiveParts.buck_lm5116 === 'normal' &&
    effectiveParts.ldo_pwr !== 'shorted' &&
    effectiveParts.drv_lm5101 !== 'shorted';

  const v12 = buckCanSwitch ? Math.min(12.0, Math.max(0, dcBusV - 0.85)) : 0;

  if (dcBusV >= 5.2 && effectiveParts.buck_lm5116 === 'removed') {
    pushErr('0x5400', 'ספק Buck (LM5116) מנותק', 'אין מסילת 10–12V — דרייברי השער וכל הלוגיקה מושבתים.', 'critical');
  }
  if (dcBusV >= 5.2 && effectiveParts.ldo_pwr === 'shorted') {
    currentDrawA = Math.max(currentDrawA, Math.min(inputs.currentLimit, 0.95));
    currentLimited = currentDrawA >= inputs.currentLimit - 0.02;
    hotPartIds.push('u-ldo-pwr');
    partStresses.ldo_pwr = { pct: 100, labelHe: 'מקוצר!', risk: 'burn' };
    pushErr('0x5400', 'מייצב LD33 צד כוח מקוצר', 'מפיל את מסילת 12V/3.3V ומתחמם מאוד!', 'critical');
  }
  if (dcBusV >= 5.2 && effectiveParts.drv_lm5101 === 'shorted') {
    currentDrawA = Math.max(currentDrawA, Math.min(inputs.currentLimit, 1.35));
    currentLimited = currentDrawA >= inputs.currentLimit - 0.02;
    hotPartIds.push('u-drv-1', 'u-drv-2', 'u-drv-3');
    partStresses.drv_lm5101 = { pct: 100, labelHe: 'מקוצר!', risk: 'burn' };
    pushErr('0x5400', 'קצר בדרייברי LM5101', 'מפיל את מסילת 12V ומסכן את שערי ה-MOSFETים.', 'critical');
  }

  // Power-side 3.3V rail (LD33 F848) — SOT-223 linear LDO keeps 3.3V down to V_in ≈ 4.4V!
  const ldoPwrOk = v12 >= 4.4 && effectiveParts.ldo_pwr === 'normal';
  const v33Pwr = ldoPwrOk ? 3.3 : 0;

  // Fuse F1 (630mA) current calculation
  let f1CurrentA = 0;
  if (v12 >= 4.4 && effectiveParts.f1_630ma === 'normal') {
    f1CurrentA = 0.042; // normal controller + MCU + opto secondary draw
    if (added.jst_soot_short) f1CurrentA += 0.068;
    if (effectiveParts.ldo_ctrl === 'shorted') {
      // Bench currentLimit @ 24V (0.5A) converts via Buck ~12V, limiting F1 below ~0.62A; higher limits (>0.7A) blow F1!
      const supplyHeadroomOn12V = (inputs.currentLimit * Math.max(dcBusV, 5)) / Math.max(v12, 4.4) * 0.85;
      f1CurrentA = Math.min(1.85, supplyHeadroomOn12V);
    }
  }

  const f1TripCurrent = f1CurrentA > 0.63;
  if (f1TripCurrent && inputs.realisticBurnMode) {
    triggeredTrip.blowF1 = true;
    triggeredTrip.cascadeSteps = [
      `1. קצר ב-LD33 צד בקר משך ${f1CurrentA.toFixed(2)}A (מעל דירוג הנתיך 0.63A).`,
      '2. נתיך הזהב F1 (630mA) נשרף ונפתח (Open) תוך שבריר שנייה להגנת ה-Buck!',
    ];
    pushErr('F1-BLOWN', 'נתיך F1 (630mA) נשרף כעת!', `זרם של ${f1CurrentA.toFixed(2)}A התכה את נתיך ההגנה של צד הבקר.`, 'critical');
  } else if (effectiveParts.ldo_ctrl === 'shorted' && !f1TripCurrent && v12 >= 4.4) {
    hotPartIds.push('u-ldo-ctrl', 'f1-630ma');
    partStresses.f1_630ma = { pct: Math.round((f1CurrentA / 0.63) * 100), labelHe: `${(f1CurrentA * 1000).toFixed(0)}mA קרוב לסף!`, risk: 'warn' };
    pushErr('0x5430', 'קצר ב-LD33 (E433) — ניצל בזכות הגבלת 0.5A!', `הזרם הוגבל ל-${(f1CurrentA * 1000).toFixed(0)}mA (<630mA), לכן נתיך F1 שרד!`, 'critical');
  }

  const fuseOk = v12 >= 4.4 && effectiveParts.f1_630ma === 'normal' && !f1TripCurrent && !triggeredTrip.blowF1;
  if (v12 >= 4.4 && !fuseOk && !triggeredTrip.blowF1) {
    pushErr('FUSE-OPEN', 'נתיך F1 (630mA) פתוח!', 'אין מתח הזנה לצד הבקר (dsPIC33 / CAN / LED כבויים).', 'critical');
  }

  // Controller-side 3.3V rail (LD33 E433)
  const ldoCtrlOk = fuseOk && effectiveParts.ldo_ctrl === 'normal';
  const v33Ctrl = ldoCtrlOk ? 3.3 : 0;
  const ldoCtrlPowerW = ldoCtrlOk ? Math.max(0, v12 - 3.3) * f1CurrentA : 0;
  if (fuseOk && effectiveParts.ldo_ctrl === 'removed') {
    pushErr('0x5430', 'מייצב LD33 צד בקר (E433) חסר/שרוף', 'dsPIC33 לא מקבל 3.3V — הלוח מת לחלוטין.', 'critical');
  }

  // MCU Alive! (runs down to ~5.5V on DC-Bus thanks to Buck pass-through + LD33!)
  const mcuAlive = v33Ctrl >= 3.0 && effectiveParts.xtal_8mhz === 'normal';
  if (v33Ctrl >= 3.0 && effectiveParts.xtal_8mhz === 'removed') {
    pushErr('MCU-CLK', 'גביש 8.00 MHz חסר', 'ה-dsPIC33 ללא שעון — אין ביצוע תוכנית ואין LED.', 'critical');
  }

  // Gate driver LM5101 UVLO (~6.8V rising / 6.3V falling)
  const drvSupplyOk = v12 >= 6.8 && effectiveParts.drv_lm5101 === 'normal';
  if (mcuAlive && v12 < 6.8 && effectiveParts.drv_lm5101 === 'normal') {
    pushErr('0x5400', 'תת-מתח בדרייבר LM5101 (UVLO < 6.8V)', 'מסילת Buck מתחת ל-6.8V — שערי ה-MOSFET חסומים בבטחה.', 'critical');
  }

  // Under-Voltage detection by MCU (< 9.0V operating spec per Manual p.15 & 30)
  const underVoltageActive = mcuAlive && dcBusV < 9.0;
  if (underVoltageActive) {
    if (inputs.realisticBurnMode) triggeredTrip.latchCode = '0x3220';
    pushErr(
      '0x3220',
      'מתח נמוך במערכת (System Under-Voltage)',
      `מתח DC-Bus על הלוח (${dcBusV.toFixed(1)}V) מתחת למינימום 9.0V! ה-MCU ער ומדווח שגיאה; יש לעלות ≥10V ולבצע DISABLE→ENABLE.`,
      'critical'
    );
  }

  // Temperature protections (Manual p. 23) — calculate realistic self-heating FIRST!
  const prelimPowerEst = vinActual * currentDrawA + (inputs.motorDemandPct / 100) * 18;
  const prelimPcbTemp = Math.round(
    inputs.ambientTempC +
      (mcuAlive ? 5 : 0) +
      Math.min(62, prelimPowerEst * 0.28) +
      (added.jst_soot_short ? 8 : 0) +
      (currentLimited && baseDeadShort ? 32 : 0)
  );
  const ldoCtrlTempC = Math.round(prelimPcbTemp + ldoCtrlPowerW * 52);
  if (ldoCtrlTempC > 95) {
    hotPartIds.push('u-ldo-ctrl');
    partStresses.ldo_ctrl = { pct: Math.min(100, Math.round((ldoCtrlTempC / 125) * 100)), labelHe: `${ldoCtrlTempC}°C חם!`, risk: ldoCtrlTempC > 110 ? 'burn' : 'warn' };
  }

  const overTempPcb = prelimPcbTemp > 110 || inputs.ambientTempC > 110;
  const underTempPcb = inputs.ambientTempC < -40;
  const overTempStator = inputs.statorTempC > 120;

  if (mcuAlive && overTempPcb) {
    if (inputs.realisticBurnMode) triggeredTrip.latchCode = '0x4310';
    pushErr('0x4310', 'טמפרטורת יתר בלוח הבקר (> 110°C)', `טמפ׳ PCB הגיעה ל-${prelimPcbTemp}°C! יש לקרר מתחת ל-110°C ולבצע DISABLE→ENABLE.`, 'critical');
  }
  if (mcuAlive && underTempPcb) {
    if (inputs.realisticBurnMode) triggeredTrip.latchCode = '0x4320';
    pushErr('0x4320', 'טמפרטורת תת בלוח הבקר (< −40°C)', 'מתחת לסף העבודה של כרטיס הבקר.', 'critical');
  }
  if (mcuAlive && overTempStator) {
    if (inputs.realisticBurnMode) triggeredTrip.latchCode = '0x4400';
    pushErr('0x4400', 'טמפרטורת יתר בסלילי הסטטור (> 120°C)', 'התרמיסטורים בסטטור חסמו את ההנעה. יש לקרר מתחת ל-120°C ולבצע DISABLE→ENABLE.', 'critical');
  }

  // Sensor & Shunt & Driver checks
  if (mcuAlive && effectiveParts.shunt_wcl !== 'normal') {
    const isShort = effectiveParts.shunt_wcl === 'shorted';
    pushErr(
      isShort ? '0x22A0' : '0x2380',
      isShort ? 'שגיאת קריאת זרם (0x22A0 — MCP6294/שאנט)' : 'רוויית מערכת חישת זרם (0x2380 — שאנט פתוח)',
      isShort ? 'קריאת הזרם הראשונית מחוץ לטווח — המנוע נעצר.' : 'נתק בשאנט WCL2726 גורם לרוויה במגבר MCP6294.',
      'critical'
    );
  }
  if (mcuAlive && effectiveParts.encoder_as5047 === 'removed') {
    pushErr('0x7390', 'שגיאת אנקודר מגנטי (AS5047P SPI)', 'אין קריאת זווית רוטור — נמנעת הפעלת FOC (0x7390).', 'critical');
  }
  if (mcuAlive && effectiveParts.drv_lm5101 === 'removed') {
    pushErr('0x5400', 'דרייברי השער LM5101 מנותקים', 'ה-MCU עובד אך אין פולסי Gate אל הגשר.', 'critical');
  }
  if (mcuAlive && effectiveParts.mosfet_bridge === 'removed') {
    pushErr('0x5400', 'גשר ההספק (6× D2PAK) מנותק', 'מצב בדיקת לוגיקה בלבד — אין אפשרות להניע מנוע.', 'warn');
  }

  // STO1 / STO2 safety chain (2x TLP293 + TVS + 12V Pull-up, Manual p. 15 & 24)
  const stoTvsShorted = effectiveParts.tvs_sto_1 === 'shorted';
  const stoDeadband =
    (inputs.sto1High && sto1V >= 4.0 && sto1V < 4.6) ||
    (inputs.sto2High && sto2V >= 4.0 && sto2V < 4.6);
  const stoOverVolt = (sto1V > 75 && inputs.sto1High) || (sto2V > 75 && inputs.sto2High);

  if (stoOverVolt && effectiveParts.tvs_sto_1 === 'removed' && !added.sto_rc_filter) {
    partStresses.opto_1 = { pct: 100, labelHe: 'מתח יתר >75V!', risk: 'burn' };
    if (inputs.realisticBurnMode) {
      triggeredTrip.burnParts = { ...(triggeredTrip.burnParts || {}), opto_1: 'removed' };
      triggeredTrip.cascadeSteps = [
        `1. מתח כניסת STO (${Math.max(sto1V, sto2V)}V) חרג מהמקסימום (75V) ללא דיודת TVS.`,
        '2. דיודת ה-LED בתוך TLP293 נפרצה ונשרפה (Open)!',
      ];
    }
    pushErr('STO-OV', 'מתח יתר בכניסת STO (>75V) ללא TVS!', 'סכנת שריפה מיידית ל-TLP293 #1/#2!', 'critical');
  }

  const sto1Active =
    v12 >= 6.0 &&
    sto1InputHigh &&
    effectiveParts.opto_1 === 'normal' &&
    !stoTvsShorted;
  const sto2Active =
    v12 >= 6.0 &&
    sto2InputHigh &&
    effectiveParts.opto_2 === 'normal' &&
    !stoTvsShorted;
  const stoOk = sto1Active && sto2Active;
  const stoMcuV = stoOk ? 3.3 : 0.0;

  if (mcuAlive && stoTvsShorted) {
    hotPartIds.push('tvs-sto-1', 'tvs-sto-2');
    pushErr('0xFF60', 'TVS בכניסת STO מקוצרת!', 'מתח ה-STO נמשך ל-0V — שגיאת Safe Torque Off.', 'critical');
  } else if (mcuAlive && !stoOk) {
    const reasons: string[] = [];
    if (effectiveParts.opto_1 !== 'normal') reasons.push(effectiveParts.opto_1 === 'shorted' ? 'TLP293 #1 מקוצר (כשל אסימטריה)' : 'TLP293 #1 שרוף/חסר');
    if (effectiveParts.opto_2 !== 'normal') reasons.push(effectiveParts.opto_2 === 'shorted' ? 'TLP293 #2 מקוצר (כשל אסימטריה)' : 'TLP293 #2 שרוף/חסר');
    if (!inputs.sto1High || sto1V < 4.0) reasons.push('STO1 ב-LOW (<4V)');
    else if (sto1V < 4.6) reasons.push(`STO1 בתחום מת-אזור (${sto1V.toFixed(1)}V · צריך >4.6V)`);
    if (!inputs.sto2High || sto2V < 4.0) reasons.push('STO2 ב-LOW (<4V)');
    else if (sto2V < 4.6) reasons.push(`STO2 בתחום מת-אזור (${sto2V.toFixed(1)}V · צריך >4.6V)`);
    if (v12 < 6.0) reasons.push('אין מתח +12V למוצא האופטו');
    pushErr('0xFF60', 'Safe Torque Off פעיל (המנוע חסום)', reasons.join(' · '), 'critical');
  } else if (mcuAlive && stoDeadband) {
    pushErr('STO-DEADBAND', 'מתח STO בתחום ביניים (4.0–4.6V)!', 'כדי להבטיח זיהוי יציב נדרש >4.6VDC (מדריך עמ׳ 15).', 'warn');
  }

  if (mcuAlive && effectiveParts.tvs_sto_1 === 'removed' && !added.sto_rc_filter) {
    pushErr('STO-RISK', 'הגנת TVS ב-STO הוסרה', 'הכניסה חשופה לנחשולים העלולים לשרוף את ה-TLP293.', 'warn');
  }

  // Manual Hysteresis Latch Check (Manual p. 22–23)
  const hysteresisCleared =
    dcBusV >= 10.0 &&
    dcBusV <= 74.0 &&
    prelimPcbTemp <= 108 &&
    inputs.ambientTempC >= -38 &&
    inputs.statorTempC <= 118;

  const latchStillActive =
    Boolean(latches.latchedFaultCode) &&
    !(hysteresisCleared && latches.sawDisableSinceFault && inputs.enableSwitch);

  if (mcuAlive && latchStillActive && latches.latchedFaultCode) {
    const code = latches.latchedFaultCode;
    const msg = hysteresisCleared
      ? `הפרמטר חזר לתקין, אך התקלה (${code}) נעולה! העבר ENABLE ל-DISABLE ואז חזרה ל-ENABLE (מדריך עמ׳ 22).`
      : `תקלה נעולה (${code}): יש להחזיר מתח/טמפ׳ לפחות 1V/2°C מתוך הסף לפני DISABLE→ENABLE.`;
    pushErr(code, `תקלה נעולה עד איפוס (${code})`, msg, 'critical');
  }

  // CANopen isolated rail (WE 760390014) + differential voltages (Manual p.15)
  const iso5vOk = mcuAlive && effectiveParts.can_xfmr === 'normal';
  const canLinkOk = iso5vOk && inputs.canMasterActive;
  const canHighV = iso5vOk ? (canLinkOk ? (added.can_term_120 ? 3.5 : 4.2) : 2.5) : 0;
  const canLowV = iso5vOk ? (canLinkOk ? (added.can_term_120 ? 1.5 : 0.8) : 2.5) : 0;
  const canDiffV = Math.max(0, canHighV - canLowV);

  if (mcuAlive && effectiveParts.can_xfmr !== 'normal') {
    pushErr('0x8141', 'CAN Bus Off (שנאי WE 760390014)', 'אין מתח 5V_ISO או שבידוד האפיק נפגע.', 'critical');
  } else if (mcuAlive && !added.can_term_120 && inputs.canMasterActive) {
    pushErr('0x8120', 'אין נגד סיום CAN 120 Ω (Error Passive)', 'החזרות אות גורמות ל-TEC/REC > 127 — תקלות תקשורת אפשריות.', 'warn');
  }

  const usbLinkOk = inputs.usbConnected && effectiveParts.usb_ft232 === 'normal' && mcuAlive;

  // --- Motor Drive State, Back-EMF Speed & Current Demand ---
  const criticalErrors = errors.filter((e) => e.severity === 'critical');
  const canRunMotor =
    mcuAlive &&
    inputs.enableSwitch &&
    !latchStillActive &&
    stoOk &&
    drvSupplyOk &&
    !baseDeadShort &&
    !reverseHazard &&
    !overTempPcb &&
    !underTempPcb &&
    !overTempStator &&
    !hasRegenSurge &&
    !underVoltageActive &&
    effectiveParts.mosfet_bridge === 'normal' &&
    effectiveParts.shunt_wcl === 'normal' &&
    effectiveParts.encoder_as5047 === 'normal';

  let motorState: SimResult['motorState'] = 'stopped';
  let motorStateLabelHe = 'עומד (Disabled)';
  let motorRpm = 0;

  if (!inputs.enableSwitch && mcuAlive) {
    motorState = 'stopped';
    motorStateLabelHe = 'כבוי — מצב DISABLE';
  } else if (!canRunMotor) {
    if (mcuAlive && !stoOk) {
      motorState = 'inhibited_sto';
      motorStateLabelHe = 'חסום — STO (0xFF60)';
    } else if (criticalErrors.length > 0 || latchStillActive) {
      motorState = 'fault_shutdown';
      motorStateLabelHe = 'כיבוי תקלה (ERROR)';
    } else {
      motorState = 'stopped';
      motorStateLabelHe = 'עומד';
    }
  } else if (inputs.brakingRegenPct > 10 && inputs.motorDemandPct < 20) {
    motorState = 'braking';
    motorStateLabelHe = added.ballast_resistor ? 'בלימה מבוקרת (Ballast)' : 'בלימה רגנרטיבית';
    motorRpm = Math.round(inputs.brakingRegenPct * 18);
  } else if (inputs.motorDemandPct > 0) {
    // True constant-power / DC-Bus Back-EMF scaling! Lower Vin draws more current or caps RPM
    const demandRatio = inputs.motorDemandPct / 100;
    const requestedPowerW = demandRatio * 240; // ~240W continuous at 15A/24V nominal
    const rawRequestedA = 0.08 + requestedPowerW / Math.max(dcBusV, 9);
    // Max RPM proportional to DC-Bus (approx 3000 RPM @ 24V)
    const maxRpmForBus = Math.min(4200, Math.round(dcBusV * 128));
    const targetRpm = Math.round(demandRatio * maxRpmForBus);

    // Check external fuse trip (>15A continuous) vs supply currentLimit
    const effectiveMaxA = Math.min(inputs.currentLimit, 75);
    if (rawRequestedA > effectiveMaxA) {
      currentDrawA = effectiveMaxA;
      currentLimited = true;
      const sagFactor = Math.max(0.08, effectiveMaxA / rawRequestedA);
      motorRpm = Math.round(targetRpm * sagFactor);
      motorState = 'running';
      motorStateLabelHe = `פועל מוגבל זרם (${effectiveMaxA.toFixed(1)}A CC)`;
    } else {
      currentDrawA = rawRequestedA;
      motorRpm = targetRpm;
      motorState = 'running';
      motorStateLabelHe = 'פועל תקין (FOC)';
    }

    if (added.ext_fuse_15a && currentDrawA >= 15.0 && !inputs.realisticBurnMode) {
      pushErr('F_EXT-WARN', 'זרם חורג מ-15A — סכנת שריפת נתיך חיצוני!', 'הורד עומס מנוע.', 'warn');
    } else if (added.ext_fuse_15a && currentDrawA >= 15.0 && inputs.realisticBurnMode) {
      triggeredTrip.blowExtFuse = true;
      pushErr('F_EXT-TRIP', 'נתיך חיצוני 15A נשרף מעומס יתר!', 'העומס משך ≥15A וניתק את ההזנה.', 'critical');
    }
  } else {
    motorState = 'ready';
    motorStateLabelHe = 'מוכן לפעולה (Enabled)';
  }

  // Recompute cable voltage drop, power, ripple, and thermal state after final currentDrawA
  if (!baseDeadShort && !reverseHazard && !badBallastThreshold && !ballastDeadShortTriggered && dcBusV > 0) {
    wireDropV = currentDrawA * cable.rLoopOhm;
    vinBoardV = Math.max(0, vinActual - wireDropV);
    if (inputs.brakingRegenPct === 0) {
      dcBusV = vinBoardV;
    }
    // Check if cable voltage drop dragged DC-Bus under 9V while loaded!
    if (vinBoardV < 9.0 && mcuAlive && !underVoltageActive) {
      pushErr(
        '0x3221',
        'צניחת מתח על הכבל מתחת ל-9V (Under-Voltage)!',
        `מפל מתח של ${wireDropV.toFixed(2)}V על הכבל הפיל את DC-Bus ל-${vinBoardV.toFixed(1)}V בעומס! עבור ל-AWG14.`,
        'critical'
      );
    }
  }

  const wireLossW = currentDrawA * currentDrawA * cable.rLoopOhm;
  const recommendedCapUf = Math.max(1000, Math.round(currentDrawA * 1000));
  const dcBusRippleVpp =
    dcBusV > 0 ? Math.min(24, (Math.max(currentDrawA, 0.2) * 0.42) / (20000 * (totalCapUf * 1e-6))) : 0;

  if (effectiveParts.c_bulk === 'removed' && dcBusV > 0 && !baseDeadShort) {
    pushErr('0x3220', 'חוסר קבלי סינון Bulk (3×160µF)', `גליות מסוכנת על DC-Bus (${dcBusRippleVpp.toFixed(2)} Vpp)!`, 'warn');
  } else if (dcBusV > 0 && currentDrawA > 1.5 && totalCapUf < recommendedCapUf && !added.ext_bulk_cap) {
    partStresses.c_bulk = { pct: 72, labelHe: `מומלץ ${recommendedCapUf}µF`, risk: 'warn' };
  }

  const powerW = Math.max(0, vinActual * currentDrawA);
  const pcbTempC = Math.round(
    inputs.ambientTempC +
      (mcuAlive ? 6 : 0) +
      Math.min(68, powerW * 0.34 + ballastPowerW * 0.12) +
      (added.jst_soot_short ? 8 : 0) +
      (currentLimited && baseDeadShort ? 32 : 0)
  );
  const shuntSenseMv = effectiveParts.shunt_wcl === 'normal' ? currentDrawA * 1.0 : 0; // 1 mΩ * I

  // OUTPUT 1..4 measurements (Manual p. 15 & 25)
  const outSinkMa = added.out_pullup_4k7 ? (24 / 4700) * 1000 : 0; // 5.11 mA @ 24V, RL=4.7k
  const outVolMv = added.out_pullup_4k7 && mcuAlive ? 5 : 0;
  const outVohV = added.out_pullup_4k7 && mcuAlive ? 24.0 : mcuAlive ? 3.3 : 0;

  // CiA 301 Bi-Color Status LED logic (Manual V7 Appendix A pp. 27-28)
  let ledColor: LedColor = 'off';
  let ledPattern: LedPattern = 'off';
  let ledLabelHe = 'כבוי — אין הזנת 3.3V ל-MCU';

  if (mcuAlive) {
    if (errors.some((e) => e.code === '0x8141')) {
      ledColor = 'red';
      ledPattern = 'solid';
      ledLabelHe = 'אדום קבוע — CAN Bus Off (0x8141)';
    } else if (errors.some((e) => e.code === '0x8120')) {
      ledColor = 'red';
      ledPattern = 'single_flash';
      ledLabelHe = 'אדום הבהוב בודד — אזהרת CAN (ללא 120Ω)';
    } else if (criticalErrors.length > 0 || latchStillActive) {
      ledColor = 'red';
      ledPattern = 'blink_2_5hz';
      ledLabelHe = 'אדום מהבהב (2.5 Hz) — שגיאה / תקלת חומרה';
    } else if (canLinkOk && (motorState === 'running' || motorState === 'ready' || motorState === 'braking')) {
      ledColor = 'green';
      ledPattern = 'solid';
      ledLabelHe = 'ירוק קבוע — OPERATIONAL (CiA 301)';
    } else if (mcuAlive && !inputs.canMasterActive) {
      ledColor = 'green';
      ledPattern = 'blink_2_5hz';
      ledLabelHe = 'ירוק מהבהב (2.5 Hz) — PRE-OPERATIONAL';
    } else {
      ledColor = 'green';
      ledPattern = 'single_flash';
      ledLabelHe = 'ירוק הבהוב בודד — STOPPED';
    }
  }

  // CiA 301 / 402 & Object Dictionary 0x1001 / 0x603F calculation (Manual p. 32)
  const nmtState: SimResult['nmtState'] = !mcuAlive
    ? 'OFF'
    : errors.some((e) => e.code === '0x8141')
    ? 'BUS_OFF'
    : canLinkOk
    ? 'OPERATIONAL'
    : 'PRE-OPERATIONAL';

  const cia402State: SimResult['cia402State'] = !mcuAlive
    ? 'OFF'
    : criticalErrors.length > 0 || latchStillActive
    ? motorState === 'inhibited_sto'
      ? 'STO_SAFE'
      : 'FAULT'
    : !inputs.enableSwitch
    ? 'SWITCH_ON_DISABLED'
    : motorState === 'running' || motorState === 'braking'
    ? 'OPERATION_ENABLED'
    : 'READY_TO_SWITCH_ON';

  let errReg = 0;
  if (errors.length > 0) errReg |= 0x01; // Bit 0: Generic
  if (errors.some((e) => e.code.startsWith('0x22') || e.code.startsWith('0x23'))) errReg |= 0x02; // Current
  if (errors.some((e) => e.code.startsWith('0x32') || e.code.startsWith('0x54'))) errReg |= 0x04; // Voltage
  if (errors.some((e) => e.code.startsWith('0x43') || e.code.startsWith('0x44'))) errReg |= 0x08; // Temp
  if (errors.some((e) => e.code.startsWith('0x81'))) errReg |= 0x10; // Comms
  if (errors.some((e) => e.code.startsWith('0xFF') || e.code.startsWith('0x73'))) errReg |= 0x80; // Crouzet specific
  const errRegisterHex = `0x${errReg.toString(16).toUpperCase().padStart(2, '0')}`;
  const lastErrHex =
    errors.find((e) => e.code.startsWith('0x'))?.code ||
    (latches.latchedFaultCode && latchStillActive ? latches.latchedFaultCode : '0x0000');

  // Overall severity & headline
  let severity: SimResult['severity'] = 'ok';
  let headlineHe = 'הלוח פעיל ותקין — כל המסילות יציבות';
  let explanationHe = added.ballast_resistor
    ? 'הלוח עובד באופן מלא ומוגן בבלימה בזכות נגד ה-Ballast החיצוני (2.2 Ω).'
    : 'מסילות 12V, 3.3V, 5V_ISO ומעגל ה-STO תקינות.';

  if (reverseHazard || baseDeadShort || hasRegenSurge || ballastDeadShortTriggered || triggeredTrip.blowF1 || triggeredTrip.blowExtFuse) {
    severity = 'danger';
    headlineHe = 'סכנה / קצר פעיל! זרם/נחשול קיצוני';
    explanationHe = criticalErrors[0]?.detailHe || 'נתגלה קצר קשיח או נחשול מתח מסוכן.';
  } else if (criticalErrors.length > 0 || latchStillActive) {
    severity = 'fault';
    headlineHe = `הלוח במצב תקלה (${lastErrHex !== '0x0000' ? lastErrHex : criticalErrors[0]?.code || 'FAULT'})`;
    explanationHe = criticalErrors[0]?.detailHe || 'תקלה פעילה מונעת הפעלה.';
  } else if (errors.length > 0) {
    severity = 'warning';
    headlineHe = 'הלוח פועל עם אזהרה';
    explanationHe = errors[0].detailHe;
  } else if (!inputs.enableSwitch) {
    headlineHe = 'הלוח תקין — ממתין לפקודת ENABLE';
    explanationHe = 'מתג ההנעה במצב DISABLE. העבר ל-ENABLE כדי להריץ מנוע או לאפס תקלה קודמת.';
  } else if (motorState === 'running') {
    headlineHe = `המנוע פועל ב-${motorRpm} RPM (${currentDrawA.toFixed(2)} A)`;
    explanationHe = added.ballast_resistor
      ? 'כל מסילות הבקרה וההספק תקינות. הגנת בלימה (2.2 Ω) פעילה.'
      : 'זרימה תקינה דרך 3 הפאזות, שאנטים WCL2726 והאנקודר המגנטי.';
  }

  // Detailed power rail cascade
  const rails: SimRailReadout[] = [
    {
      id: 'POWER_IN',
      name: 'POWER_IN',
      labelHe: 'כניסה על הלוח (פד 2↔3)',
      voltageText: `${reverseHazard ? '−' : ''}${vinBoardV.toFixed(1)} V`,
      status: reverseHazard || baseDeadShort || ballastDeadShortTriggered ? 'fault' : vinBoardV < 9 || vinBoardV > 75 ? 'warn' : 'ok',
      noteHe: currentLimited ? 'מוגבל זרם (CC)' : wireDropV > 0.25 ? `מפל כבל ${wireDropV.toFixed(2)}V` : 'יציב',
    },
    {
      id: 'DC_BUS',
      name: 'DC_BUS',
      labelHe: 'מסילת DC-Bus',
      voltageText: `${dcBusV.toFixed(1)} V`,
      status:
        hasRegenSurge || baseDeadShort || ballastDeadShortTriggered || dcBusV === 0 || dcBusV > 75
          ? 'fault'
          : effectiveParts.c_bulk === 'removed' || dcBusV < 9
          ? 'warn'
          : 'ok',
      noteHe: hasRegenSurge
        ? 'נחשול >75V!'
        : `Ripple ${dcBusRippleVpp.toFixed(2)}Vpp · ${totalCapUf}µF`,
    },
    {
      id: 'V12_BUCK',
      name: 'V12_BUCK',
      labelHe: 'Buck (LM5116)',
      voltageText: `${v12.toFixed(1)} V`,
      status: v12 >= 9.5 ? 'ok' : v12 >= 6.8 ? 'warn' : 'fault',
      noteHe: v12 >= 9.5 ? '12V תקין' : v12 >= 4.4 ? 'מתחת ל-UVLO דרייבר (6.8V)' : 'כבוי',
    },
    {
      id: 'VDD_3V3_PWR',
      name: '3.3V PWR',
      labelHe: 'ST LD33 (F848)',
      voltageText: `${v33Pwr.toFixed(2)} V`,
      status: v33Pwr > 3 ? 'ok' : 'fault',
      noteHe: v33Pwr > 3 ? 'MCP6294 + AS5047P' : 'נפל ל-0V',
    },
    {
      id: 'F1_OUT',
      name: 'F1 630mA',
      labelHe: 'נתיך זהוב F1',
      voltageText: fuseOk ? `${(f1CurrentA * 1000).toFixed(0)} mA` : '0.00 V (OPEN)',
      status: fuseOk ? (f1CurrentA > 0.45 ? 'warn' : 'ok') : 'fault',
      noteHe: !fuseOk ? 'פתוח / שרוף!' : f1CurrentA > 0.45 ? 'זרם יתר מסוכן!' : 'רציפות תקינה',
    },
    {
      id: 'VDD_3V3_CTRL',
      name: '3.3V CTRL',
      labelHe: 'ST LD33 (E433)',
      voltageText: `${v33Ctrl.toFixed(2)} V`,
      status: v33Ctrl > 3 ? (ldoCtrlTempC > 95 ? 'warn' : 'ok') : 'fault',
      noteHe: mcuAlive ? `dsPIC33 ער (${ldoCtrlTempC}°C)` : effectiveParts.xtal_8mhz === 'removed' && v33Ctrl > 3 ? 'ללא שעון TXC!' : 'MCU כבוי',
    },
    {
      id: 'STO_ENABLE',
      name: 'STO1 / STO2',
      labelHe: '2× TLP293',
      voltageText: `${stoMcuV.toFixed(1)} V (µP)`,
      status: !mcuAlive ? 'off' : stoOk ? (effectiveParts.tvs_sto_1 === 'removed' ? 'warn' : 'ok') : 'fault',
      noteHe: stoOk ? `I_LED ${(Math.min(sto1LedMa, sto2LedMa)).toFixed(2)}mA` : 'חסימת 0xFF60',
    },
    {
      id: 'VCC_ISO_5V',
      name: '5V_ISO CAN',
      labelHe: 'WE 760390014',
      voltageText: iso5vOk ? `Δ${canDiffV.toFixed(1)}V` : '0.00 V',
      status: !mcuAlive ? 'off' : iso5vOk ? (!added.can_term_120 ? 'warn' : 'ok') : 'fault',
      noteHe: iso5vOk ? `H:${canHighV}V / L:${canLowV}V` : '0x8141 Bus Off',
    },
    {
      id: 'OUTPUT_IO',
      name: 'OUT 1..4',
      labelHe: 'יציאות PLC/בלם',
      voltageText: added.out_pullup_4k7 ? `${outVolMv}mV / ${outVohV}V` : 'צף (OC)',
      status: !mcuAlive ? 'off' : added.out_pullup_4k7 ? 'ok' : 'warn',
      noteHe: added.out_pullup_4k7 ? `I_sink ${outSinkMa.toFixed(1)}mA (4.7kΩ)` : 'ללא נגד משיכה חיצוני',
    },
  ];

  // Live Virtual Fluke Multimeter Readings right now
  const probeReadings: SimProbeReading[] = [
    {
      id: 'flk-vin',
      labelHe: 'מתח כניסה על הלוח',
      redHe: 'פד 2 (POWER_IN)',
      blkHe: 'פד 3 (0V)',
      reading: `${reverseHazard ? '−' : ''}${vinBoardV.toFixed(2)} V DC`,
      status: rails[0].status,
    },
    {
      id: 'flk-buck',
      labelHe: 'מוצא ספק Buck (סליל WE 101)',
      redHe: 'קבל C_VIN / WE 101',
      blkHe: 'פד 3 (0V)',
      reading: `${v12.toFixed(2)} V DC`,
      status: rails[2].status,
    },
    {
      id: 'flk-ldo',
      labelHe: 'מייצב לוגיקה LD33 (E433)',
      redHe: 'רגל אמצעית (Vout)',
      blkHe: 'רגל שמאל (GND)',
      reading: `${v33Ctrl.toFixed(2)} V DC`,
      status: rails[5].status,
    },
    {
      id: 'flk-sto',
      labelHe: 'מוצא אופטו-קופלר אל µP',
      redHe: 'מוצא TLP293 #1/#2',
      blkHe: 'GND_D (E433)',
      reading: `${stoMcuV.toFixed(2)} V (${stoOk ? 'HIGH' : 'LOW'})`,
      status: rails[6].status,
    },
    {
      id: 'flk-shunt',
      labelHe: 'מפל מתח על שאנט WCL2726',
      redHe: 'קצה שמאל R_SH1',
      blkHe: 'קצה ימין R_SH1',
      reading:
        effectiveParts.shunt_wcl === 'removed'
          ? 'OL (נתק!)'
          : `${shuntSenseMv.toFixed(2)} mV`,
      status: effectiveParts.shunt_wcl === 'normal' ? 'ok' : 'fault',
    },
    {
      id: 'flk-can',
      labelHe: 'רמות אפיק CANopen (M12)',
      redHe: 'פין 4 (CAN_H)',
      blkHe: 'פין 5 (CAN_L)',
      reading: iso5vOk ? `Δ${canDiffV.toFixed(2)}V (${canHighV}/${canLowV}V)` : '0.00 V (Bus Off)',
      status: rails[7].status,
    },
  ];

  return {
    severity,
    headlineHe,
    explanationHe,
    vinActual,
    vinBoardV,
    dcBusV,
    dcBusRippleVpp,
    inductiveSpikeV,
    wireDropV,
    wireLossW,
    totalCapUf,
    recommendedCapUf,
    currentDrawA,
    currentLimited,
    powerW,
    ballastActive,
    ballastThresholdActualV: ballastThreshActualV,
    ballastPowerW,
    f1CurrentA,
    ldoCtrlPowerW,
    ldoCtrlTempC,
    sto1LedMa,
    sto2LedMa,
    stoMcuV,
    shuntSenseMv,
    canHighV,
    canLowV,
    canDiffV,
    outVolMv,
    outVohV,
    outSinkMa,
    pcbTempC,
    motorState,
    motorStateLabelHe,
    motorRpm,
    nmtState,
    cia402State,
    errRegisterHex,
    lastErrHex,
    ledColor,
    ledPattern,
    ledLabelHe,
    canLinkOk,
    usbLinkOk,
    rails,
    errors,
    cascadeStepsHe,
    triggeredTrip,
    requiresDisableEnableReset: Boolean(latches.latchedFaultCode && latchStillActive),
    hysteresisCleared,
    needsPhysicalRepair:
      latches.blownF1 || latches.blownExtFuse || Object.keys(latches.cascadeBurned).length > 0,
    effectiveParts,
    partStresses,
    probeReadings,
    visual: {
      active: true,
      powered: !extFuseOpen,
      vinActual,
      currentDrawA,
      currentLimited,
      ledColor,
      ledPattern,
      ledLabelHe,
      bridgeJumperPresent: bridgeActive,
      hiddenPartIds,
      hotPartIds,
      shortedPartIds,
      addedBallast: added.ballast_resistor,
      addedBulkCap: added.ext_bulk_cap,
      addedCanTerm: added.can_term_120,
      jstSootActive: added.jst_soot_short,
      activeErrorCount: criticalErrors.length,
    },
  };
}
