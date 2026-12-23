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

export interface SimInputs {
  powered: boolean;
  vin: number;
  currentLimit: number;
  reversePolarity: boolean;
  sto1High: boolean;
  sto2High: boolean;
  usbConnected: boolean;
  canMasterActive: boolean;
  motorDemandPct: number;
  brakingRegenPct: number;
  ambientTempC: number;
  statorTempC: number;
}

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

export interface SimResult {
  severity: 'off' | 'ok' | 'warning' | 'fault' | 'danger';
  headlineHe: string;
  explanationHe: string;
  vinActual: number;
  dcBusV: number;
  currentDrawA: number;
  currentLimited: boolean;
  powerW: number;
  pcbTempC: number;
  motorState: 'stopped' | 'ready' | 'running' | 'braking' | 'inhibited_sto' | 'fault_shutdown';
  motorStateLabelHe: string;
  motorRpm: number;
  ledColor: LedColor;
  ledPattern: LedPattern;
  ledLabelHe: string;
  canLinkOk: boolean;
  usbLinkOk: boolean;
  rails: SimRailReadout[];
  errors: SimErrorEvent[];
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

export const DEFAULT_SIM_INPUTS: SimInputs = {
  powered: true,
  vin: 24,
  currentLimit: 0.5,
  reversePolarity: false,
  sto1High: true,
  sto2High: true,
  usbConnected: true,
  canMasterActive: true,
  motorDemandPct: 0,
  brakingRegenPct: 0,
  ambientTempC: 25,
  statorTempC: 35,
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
    onShortHe: 'סכנה: הגשר מקצר ישירות את SHUNT+ ל-0V. בבלימה ייווצר קצר חי ונחשול מתח!',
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
    onRemoveHe: 'נותקה דיודת B127 — מסלול הכניסה נפתח או אבדה הגנת קוטביות הפוכה.',
    onShortHe: 'B127 מקוצרת! זרם קצר מיידי דרך ספק הכוח (מצב CC).',
  },
  {
    id: 'd_in_2',
    group: 'input',
    designator: 'B652',
    labelHe: 'דיודת TVS כניסה B652',
    shortDescHe: 'קליפת נחשולי מתח ב-DC-Bus',
    allowShort: true,
    defaultState: 'normal',
    pcbPartIds: ['d-in-2'],
    onRemoveHe: 'TVS B652 הוסרה — הלוח פועל, אך חשוף לנחשולי מתח ולספייקים.',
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
    labelHe: 'בנק קבלי Bulk (160µF/100V)',
    shortDescHe: 'סינון DC-Bus ואגירת אנרגיה',
    allowShort: true,
    defaultState: 'normal',
    pcbPartIds: ['c-bulk-1', 'c-bulk-2', 'c-bulk-3', 'c-bulk-4'],
    onRemoveHe: 'הוסרו קבלי Bulk — גליות מתח גבוהה מאוד (Ripple) וסיכון ל-0x3210 / 0x3220.',
    onShortHe: 'קבל Bulk מקוצר! קצר מלא על DC-Bus.',
  },

  // STO & Safety
  {
    id: 'opto_1',
    group: 'sto',
    designator: 'TLP293 #1',
    labelHe: 'אופטו-קופלר STO1 (TLP293)',
    shortDescHe: 'מבודד כניסת Enable / STO1',
    allowShort: true,
    defaultState: 'normal',
    pcbPartIds: ['u-opto-1'],
    onRemoveHe: 'אופטו-קופלר STO1 מנותק/שרוף — המיקרו-בקר מזהה נתק ב-STO ומפעיל שגיאה 0xFF60!',
    onShortHe: 'אופטו-קופלר STO1 מקוצר ביציאה — תקלת בטיחות 0xFF60 (אין לבטוח ב-STO!).',
  },
  {
    id: 'opto_2',
    group: 'sto',
    designator: 'TLP293 #2',
    labelHe: 'אופטו-קופלר STO2 (TLP293)',
    shortDescHe: 'מבודד כניסת Enable / STO2',
    allowShort: true,
    defaultState: 'normal',
    pcbPartIds: ['u-opto-2'],
    onRemoveHe: 'אופטו-קופלר STO2 מנותק/שרוף — המנוע נחסם לגמרי (0xFF60).',
    onShortHe: 'אופטו-קופלר STO2 מקוצר ביציאה — איבוד ערוץ בטיחות 0xFF60.',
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
    onRemoveHe: 'דיודות TVS ב-STO הוסרו — הכניסה פועלת זמנית אך רגישה מאוד לשריפת TLP293.',
    onShortHe: 'TVS ב-STO מקוצרת — מפילה את מתח STO1/2 אל 0V ← שגיאת 0xFF60!',
  },

  // Power Rails & Inverter
  {
    id: 'f1_630ma',
    group: 'power',
    designator: 'F1 630mA',
    labelHe: 'נתיך SMD זהוב F1 (630mA)',
    shortDescHe: 'מגן על מסילת הלוגיקה 3.3V',
    allowShort: false,
    defaultState: 'normal',
    pcbPartIds: ['f1-630ma'],
    onRemoveHe: 'נתיך F1 פתוח/הוסר! מסילת הבקר נופלת ל-0V, נורית LED כבויה ואין תקשורת.',
  },
  {
    id: 'buck_lm5116',
    group: 'power',
    designator: 'LM5116',
    labelHe: 'ספק Buck (LM5116 + FDMS86252L)',
    shortDescHe: 'מוריד DC-Bus ל-10–12V',
    allowShort: true,
    defaultState: 'normal',
    pcbPartIds: ['u-buck-lm5116', 'q-buck-1', 'q-buck-2', 'l-pwr'],
    onRemoveHe: 'אין מסילת 10–12V! כל הדרייברים, שני מייצבי LD33 וה-MCU כבויים (0x5400).',
    onShortHe: 'מתג FDMS86252L מקוצר! מסילת DC-Bus נופלת והספק נכנס ל-CC.',
  },
  {
    id: 'ldo_pwr',
    group: 'power',
    designator: 'LD33 (P)',
    labelHe: 'מייצב ST LD33 צד כוח (F848)',
    shortDescHe: 'מסילת 3.3V לחיישנים ולוגיקה',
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
    shortDescHe: 'מסילת 3.3V ל-dsPIC33',
    allowShort: true,
    defaultState: 'normal',
    pcbPartIds: ['u-ldo-ctrl'],
    onRemoveHe: 'המיקרו-בקר dsPIC33 אינו מקבל 3.3V — הלוח מת לחלוטין.',
    onShortHe: 'LD33 צד בקר מקוצר — נתיך F1 בסכנת שריפה מיידית ומתח 3.3V קורס!',
  },
  {
    id: 'drv_lm5101',
    group: 'power',
    designator: '3× LM5101',
    labelHe: 'דרייברי שער L5101 + 22R6',
    shortDescHe: 'דחיפת שער ל-6 MOSFETים',
    allowShort: true,
    defaultState: 'normal',
    pcbPartIds: ['u-drv-1', 'u-drv-2', 'u-drv-3'],
    onRemoveHe: 'אין דחיפת שער לפאזות — ה-MCU חי אבל המנוע אינו מקבל מומנט כלל (0x5400).',
    onShortHe: 'קצר בדרייבר LM5101 — פורץ מתח אל השערים ומפיל את מסילת 12V!',
  },
  {
    id: 'mosfet_bridge',
    group: 'power',
    designator: '6× D2PAK',
    labelHe: 'גשר 3 פאזות (Q_VH..Q_NL)',
    shortDescHe: 'המרת DC ל-3 פאזות מנוע',
    allowShort: true,
    defaultState: 'normal',
    pcbPartIds: ['q-vh', 'q-vl', 'q-bh', 'q-bl', 'q-nh', 'q-nl'],
    onRemoveHe: 'גשר ההספק מנותק — אין הנעת מנוע, אך בטוח לבדיקת לוגיקה ו-CANopen.',
    onShortHe: 'MOSFET בגשר מקוצר! שגיאת 0x2280 / 0x2291–93 וצריכת זרם עצומה.',
  },
  {
    id: 'shunt_wcl',
    group: 'power',
    designator: '3× WCL2726',
    labelHe: 'נגדי שאנט 0.001Ω + MCP6294',
    shortDescHe: 'מדידת זרם פאזות FOC',
    allowShort: false,
    defaultState: 'normal',
    pcbPartIds: ['r-sh-1', 'r-sh-2', 'r-sh-3', 'u-sh-1'],
    onRemoveHe: 'שאנט/מגבר חישת זרם מנותק — הבקר מקפיץ 0x22A0–A3 ומפסיק את המנוע.',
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
    onRemoveHe: 'אין משוב מיקום — קוד שגיאה 0x7390; המנוע לא יוכל להפעיל FOC.',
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
    onAddHe: 'נוסף נגד בלימה 2.2 Ω: אנרגיית בלימה רגנרטיבית נספגת בבטחה ומונעת 0x3210.',
    onRemoveHe: 'הוסר נגד הבלימה החיצוני — בלימה חזקה תחזיר את המתח ישירות ל-DC-Bus.',
  },
  {
    id: 'ext_bulk_cap',
    designator: 'C_EXT 1000µF/A',
    labelHe: 'קבל בולק חיצוני (1000 µF/A)',
    shortDescHe: 'מומלץ במדריך Crouzet V7 עמ׳ 19 לריסון זרמי התנעה ונחשולים.',
    onAddHe: 'נוסף קבל בולק חיצוני — סינון EMC משופר, זרם התנעה חלק וייצוב DC-Bus.',
    onRemoveHe: 'הוסר הקבל החיצוני — עמידות מופחתת לנחשולי התנעה ולבלימה.',
  },
  {
    id: 'can_term_120',
    designator: 'R_TERM 120Ω',
    labelHe: 'נגד סיום CANopen (120 Ω · 27358014)',
    shortDescHe: 'נגד תיאום עכבה בקצה אפיק ה-CAN.',
    onAddHe: 'נוסף נגד סיום 120 Ω — רמות CAN נקיות (2.75–4.5V / 0.5–2.25V) ותקשורת יציבה.',
    onRemoveHe: 'ללא נגד 120 Ω — החזרות אות (Reflections) עלולות לגרום לשגיאות 0x8120 / 0x8141.',
  },
  {
    id: 'ext_fuse_15a',
    designator: 'F_EXT 15A',
    labelHe: 'נתיך הגנה חיצוני (15A UL248-5)',
    shortDescHe: 'מומלץ בכניסת הכוח הראשית להגנה מפני שריפת מוליכים.',
    onAddHe: 'נוסף נתיך 15A חיצוני — במקרה של קצר קשיח, הנתיך קופץ ומגן על הלוח.',
    onRemoveHe: 'ללא נתיך חיצוני — בקצר קשיח תלויים אך ורק בהגבלת הזרם של הספק.',
  },
  {
    id: 'out_pullup_4k7',
    designator: 'R_L 4.7kΩ',
    labelHe: 'נגד עומס/משיכה ביציאות (4.7 kΩ)',
    shortDescHe: 'תנאי בדיקה תקני מהמדריך (עמ׳ 15 ו-25) ליציאות OUT1–4.',
    onAddHe: 'נוסף נגד 4.7 kΩ — מאפשר קריאת מתחי מוצא תקינים (5mV נמוך / 24V גבוה).',
    onRemoveHe: 'ללא נגד עומס — יציאות Open-Collector ייראו צפות.',
  },
  {
    id: 'sto_rc_filter',
    designator: 'RC/TVS STO',
    labelHe: 'סינון RC + הגנת TVS נוספת על STO',
    shortDescHe: 'מונע ניתוקי שווא ושורף פחות TLP293 ברעשים תעשייתיים.',
    onAddHe: 'נוספה הגנת STO מחוזקת — מפחיתה משמעותית סיכון לשריפת TLP293 ו-0xFF60 שגוי.',
    onRemoveHe: 'הוסרה ההגנה הנוספת ב-STO.',
  },
  {
    id: 'jst_soot_short',
    designator: 'SOOT JST',
    labelHe: 'פיח מוליך במחבר J_JST4 (FAULT-FLAG-02)',
    shortDescHe: 'מדמה את החריכה/פיח שנמצאה בצילומים על המחבר הלבן מעל USB.',
    isRisk: true,
    onAddHe: 'פיח מוליך במחבר JST: זרם זליגה ~65 mA ועלול לגרום לנפילות לוגיקה או התחממות!',
    onRemoveHe: 'הפיח נוקה ממחבר JST — אין עוד זליגת זרם פרזיטית.',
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
      powered: true,
      vin: 24,
      currentLimit: 0.5,
      reversePolarity: false,
      sto1High: true,
      sto2High: true,
      motorDemandPct: 0,
      brakingRegenPct: 0,
      ambientTempC: 25,
      statorTempC: 35,
      canMasterActive: true,
      usbConnected: true,
    },
    parts: { ...DEFAULT_SIM_PARTS },
    added: { ...DEFAULT_SIM_ADDED },
  },
  {
    id: 'user_as_found',
    labelHe: 'המצב שלך (גשר 0Ω + JST חרוך)',
    descriptionHe: 'גשר קצר בין פדים 3↔1 ופיח במחבר JST הלבן (בזמן בלימה).',
    inputs: {
      powered: true,
      vin: 24,
      currentLimit: 1.0,
      motorDemandPct: 20,
      brakingRegenPct: 55,
      sto1High: true,
      sto2High: true,
    },
    parts: { ...DEFAULT_SIM_PARTS, bridge_3_1: 'normal' },
    added: { ...DEFAULT_SIM_ADDED, jst_soot_short: true },
  },
  {
    id: 'opto_dead',
    labelHe: 'TLP293 שרוף (STO1)',
    descriptionHe: 'תקלה נפוצה: אופטו-קופלר STO1 פתוח ← המנוע חסום (0xFF60).',
    inputs: { powered: true, vin: 24, currentLimit: 0.5, motorDemandPct: 45, sto1High: true, sto2High: true },
    parts: { ...DEFAULT_SIM_PARTS, opto_1: 'removed' },
    added: { ...DEFAULT_SIM_ADDED },
  },
  {
    id: 'fuse_blown',
    labelHe: 'נתיך 630mA שרוף',
    descriptionHe: 'נתיך F1 פתוח — הלוח לא מתעורר ואין תאורת LED.',
    inputs: { powered: true, vin: 24, currentLimit: 0.5 },
    parts: { ...DEFAULT_SIM_PARTS, f1_630ma: 'removed' },
    added: { ...DEFAULT_SIM_ADDED },
  },
  {
    id: 'tvs_short',
    labelHe: 'קצר TVS כניסה (B652)',
    descriptionHe: 'דיודת TVS B652 מקוצרת ← ספק הכוח נופל למצב הגבלת זרם (CC).',
    inputs: { powered: true, vin: 24, currentLimit: 0.5 },
    parts: { ...DEFAULT_SIM_PARTS, d_in_2: 'shorted' },
    added: { ...DEFAULT_SIM_ADDED },
  },
  {
    id: 'regen_no_ballast',
    labelHe: 'בלימה ללא Ballast',
    descriptionHe: 'האטת מנוע חזקה ב-48V ללא נגד בלימה ← קפיצת מתח 0x3210.',
    inputs: { powered: true, vin: 48, currentLimit: 5, motorDemandPct: 0, brakingRegenPct: 85 },
    parts: { ...DEFAULT_SIM_PARTS },
    added: { ...DEFAULT_SIM_ADDED, ballast_resistor: false, ext_bulk_cap: false },
  },
  {
    id: 'protected_run',
    labelHe: 'ריצה מוגנת מלאה (Ballast + Bulk)',
    descriptionHe: '48V עם נגד בלימה 2.2Ω, קבל 1000µF/A ונתיך 15A בבלימה חזקה.',
    inputs: { powered: true, vin: 48, currentLimit: 10, motorDemandPct: 70, brakingRegenPct: 60 },
    parts: { ...DEFAULT_SIM_PARTS },
    added: { ...DEFAULT_SIM_ADDED, ballast_resistor: true, ext_bulk_cap: true, ext_fuse_15a: true, can_term_120: true },
  },
];

export function evaluateBoardSimulation(
  inputs: SimInputs,
  parts: SimPartsMap,
  added: SimAddedMap
): SimResult {
  const errors: SimErrorEvent[] = [];
  const hiddenPartIds: string[] = [];
  const hotPartIds: string[] = [];
  const shortedPartIds: string[] = [];

  for (const meta of SIM_PART_CATALOG) {
    const st = parts[meta.id];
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

  // Detect hard dead shorts on input / power stage
  const bridgeActive = parts.bridge_3_1 === 'normal'; // 'normal' means the black 0Ω jumper IS installed!
  const inputShort =
    parts.d_in_1 === 'shorted' ||
    parts.d_in_2 === 'shorted' ||
    parts.q_in_ballast === 'shorted' ||
    parts.c_bulk === 'shorted' ||
    parts.buck_lm5116 === 'shorted' ||
    parts.mosfet_bridge === 'shorted' ||
    (bridgeActive && inputs.brakingRegenPct > 25);

  const reverseHazard = inputs.powered && inputs.reversePolarity;

  if (!inputs.powered) {
    return {
      severity: 'off',
      headlineHe: 'הלוח כבוי (Power-OFF) — בטוח לבדיקות Ω ורציפות',
      explanationHe: bridgeActive
        ? 'הגשר המקצר 0 Ω עדיין מותקן בין פד 3 ל-1. חובה להסיר אותו לפני הדלקה או מדידה!'
        : 'אין מתח בכניסה. זהו המצב הנכון למדידות אום (Ω), רציפות נתיך F1 ומצב דיודה.',
      vinActual: 0,
      dcBusV: 0,
      currentDrawA: 0,
      currentLimited: false,
      powerW: 0,
      pcbTempC: inputs.ambientTempC,
      motorState: 'stopped',
      motorStateLabelHe: 'כבוי / עומד',
      motorRpm: 0,
      ledColor: 'off',
      ledPattern: 'off',
      ledLabelHe: 'LED כבוי (אין הזנה)',
      canLinkOk: false,
      usbLinkOk: inputs.usbConnected && parts.usb_ft232 === 'normal',
      rails: [
        { id: 'POWER_IN', name: 'POWER_IN', labelHe: 'כניסת מתח ראשית', voltageText: '0.0 V', status: 'off', noteHe: 'כבוי' },
        { id: 'DC_BUS', name: 'DC_BUS', labelHe: 'מסילת DC-Bus', voltageText: '0.0 V', status: 'off', noteHe: 'פרוק' },
        { id: 'V12_BUCK', name: 'V12_BUCK', labelHe: 'מוצא Buck (LM5116)', voltageText: '0.0 V', status: 'off', noteHe: 'כבוי' },
        { id: 'VDD_3V3_PWR', name: '3.3V PWR', labelHe: 'LD33 צד כוח', voltageText: '0.0 V', status: 'off', noteHe: 'כבוי' },
        { id: 'F1_OUT', name: 'F1 630mA', labelHe: 'מוצא נתיך SMD', voltageText: '0.0 V', status: parts.f1_630ma === 'removed' ? 'fault' : 'off', noteHe: parts.f1_630ma === 'removed' ? 'נתיך פתוח!' : 'רציפות תקינה' },
        { id: 'VDD_3V3_CTRL', name: '3.3V CTRL', labelHe: 'LD33 צד בקר / MCU', voltageText: '0.0 V', status: 'off', noteHe: 'כבוי' },
        { id: 'STO_ENABLE', name: 'STO1 / STO2', labelHe: 'מעגל בטיחות TLP293', voltageText: 'כבוי', status: 'off', noteHe: 'לא פעיל' },
        { id: 'VCC_ISO_5V', name: '5V_ISO CAN', labelHe: 'מסילה מבודדת CAN', voltageText: '0.0 V', status: 'off', noteHe: 'כבוי' },
        { id: 'USB_5V', name: 'USB VBUS', labelHe: 'ממיר FT232RQ', voltageText: inputs.usbConnected ? '5.0 V' : '0.0 V', status: inputs.usbConnected && parts.usb_ft232 === 'normal' ? 'ok' : 'off', noteHe: inputs.usbConnected ? 'מוזן מ-USB' : 'כבל מנותק' },
      ],
      errors: bridgeActive
        ? [{ code: 'FLAG-01', titleHe: 'גשר קצר 0 Ω מותקן (3 ↔ 1)', detailHe: 'יש להסיר את הגשר השחור לפני הפעלה.', severity: 'critical' }]
        : [],
      visual: {
        active: true,
        powered: false,
        vinActual: 0,
        currentDrawA: 0,
        currentLimited: false,
        ledColor: 'off',
        ledPattern: 'off',
        ledLabelHe: 'LED כבוי',
        bridgeJumperPresent: bridgeActive,
        hiddenPartIds,
        hotPartIds,
        shortedPartIds,
        addedBallast: added.ballast_resistor,
        addedBulkCap: added.ext_bulk_cap,
        addedCanTerm: added.can_term_120,
        jstSootActive: added.jst_soot_short,
        activeErrorCount: bridgeActive ? 1 : 0,
      },
    };
  }

  // --- Powered ON calculation ---
  let vinActual = inputs.vin;
  let currentDrawA = 0.055; // Idle quiescent draw (~40-80 mA per Troubleshooting Guide)
  let currentLimited = false;
  let dcBusV = inputs.vin;
  let hasRegenSurge = false;

  if (bridgeActive) {
    pushErr('FLAG-01', 'גשר קצר 0 Ω בין פד 3 ל-1', 'קו SHUNT+ מקוצר ישירות ל-0V. מסוכן מאוד בזמן בלימה!', 'critical');
    hotPartIds.push('pad-3', 'pad-1', 'pad-4');
  }

  if (added.jst_soot_short) {
    currentDrawA += 0.065;
    hotPartIds.push('j-jst-1');
    pushErr('FLAG-02', 'זליגת זרם במחבר J_JST4 (פיח)', 'שאריות פיח יוצרות זרם זליגה ~65 mA ועלולות להפיל מתחי לוגיקה.', 'warn');
  }

  // Reverse polarity simulation
  if (reverseHazard) {
    if (parts.d_in_1 === 'removed') {
      currentDrawA = inputs.currentLimit;
      currentLimited = true;
      vinActual = 1.2;
      dcBusV = 0;
      hotPartIds.push('q-in-1', 'q-in-2', 'd-in-2', 'c-bulk-1');
      pushErr('REV-POL', 'קוטביות הפוכה ללא דיודת הגנה B127!', 'זרם קצר מיידי דרך דיודות הגוף של ה-MOSFETים — סכנת שריפה!', 'critical');
    } else {
      currentDrawA = 0.0;
      dcBusV = 0;
      vinActual = inputs.vin;
      pushErr('REV-BLK', 'קוטביות הפוכה — חסום / סיכון ל-B127', 'דיודת ההגנה מונעת מעבר זרם הפוך או מתחממת עד שריפה. כבה מיד!', 'critical');
    }
  }

  // Input dead short handling
  if (inputShort && !reverseHazard) {
    currentDrawA = inputs.currentLimit;
    currentLimited = true;
    vinActual = Math.min(inputs.vin, 1.4);
    dcBusV = vinActual;
    if (parts.d_in_2 === 'shorted') {
      hotPartIds.push('d-in-2');
      pushErr('0x5430', 'קצר ב-TVS כניסה (B652)', 'ספק הכוח נכנס להגבלת זרם (CC) — מתח DC-Bus קרס.', 'critical');
    }
    if (parts.d_in_1 === 'shorted') {
      hotPartIds.push('d-in-1');
      pushErr('0x5430', 'קצר בדיודת כניסה (B127)', 'ספק הכוח נופל למצב CC ומונע עלייה של מסילות הכוח.', 'critical');
    }
    if (parts.q_in_ballast === 'shorted') {
      hotPartIds.push('q-in-1', 'q-in-2');
      pushErr('0x5400', 'קצר ב-MOSFET כניסה / Ballast', 'מתג D2PAK פרוץ (D–S) מפיל את DC-Bus.', 'critical');
    }
    if (parts.c_bulk === 'shorted') {
      hotPartIds.push('c-bulk-1', 'c-bulk-2', 'c-bulk-3');
      pushErr('0x5430', 'קצר בבנק קבלי Bulk (160µF)', 'קבל אלקטרוליטי מקוצר גורם לקצר קשיח על הכניסה.', 'critical');
    }
    if (parts.buck_lm5116 === 'shorted') {
      hotPartIds.push('u-buck-lm5116', 'q-buck-1', 'q-buck-2');
      pushErr('0x5400', 'קצר ב-Buck (LM5116 / FDMS86252L)', 'מתג Buck מקוצר מפיל את כל הכרטיס.', 'critical');
    }
    if (parts.mosfet_bridge === 'shorted') {
      hotPartIds.push('q-vh', 'q-vl', 'q-bh', 'q-bl', 'q-nh', 'q-nl');
      pushErr('0x2280', 'קצר ב-MOSFET גשר 3 פאזות', 'זרם שיא חריג (HW over-current) בין פאזה ל-DC-Bus.', 'critical');
      pushErr('0x2291', 'קצר פאזה A / B / C (0x2291–93)', 'יש לאתר את זוג ה-D2PAK המקוצר.', 'critical');
    }
    if (bridgeActive && inputs.brakingRegenPct > 25) {
      hotPartIds.push('pad-3', 'pad-1', 'q-in-2');
      pushErr('0x3210', 'קצר בלימה דרך הגשר המקצר (3 ↔ 1)!', 'אנרגיית בלימה נפרקת לקצר חי 0 Ω במקום לנגד Ballast 2.2 Ω.', 'critical');
    }
  }

  // Open input diode B127 blocks power
  if (!inputShort && !reverseHazard && parts.d_in_1 === 'removed') {
    dcBusV = 0;
    currentDrawA = added.jst_soot_short ? 0.04 : 0;
    pushErr('0x3220', 'נתק בכניסת כוח (B127 הוסרה)', 'אין מתח ב-DC-Bus — הלוח לא מתעורר.', 'critical');
  }

  // Regenerative braking voltage surge simulation
  if (!inputShort && !reverseHazard && dcBusV > 0 && inputs.brakingRegenPct > 0) {
    const capFactor = added.ext_bulk_cap ? 0.55 : parts.c_bulk === 'removed' ? 1.55 : 1.0;
    const ballastFactor = added.ballast_resistor && parts.q_in_ballast === 'normal' && !bridgeActive ? 0.18 : 1.0;
    const regenBoost = (inputs.brakingRegenPct / 100) * 38 * capFactor * ballastFactor;
    dcBusV += regenBoost;
    if (dcBusV > 75) {
      hasRegenSurge = true;
      hotPartIds.push('d-in-2', 'c-bulk-1');
      pushErr(
        '0x3210',
        'מתח יתר במערכת (System Over-Voltage)',
        `מתח DC-Bus קפץ ל-${dcBusV.toFixed(1)}V בזמן בלימה (מעל 75V!). חבר נגד Ballast 2.2 Ω וקבל 1000 µF/A.`,
        'critical'
      );
    } else if (added.ballast_resistor && inputs.brakingRegenPct > 30 && !bridgeActive) {
      // Ballast resistor absorbs excess energy safely
      currentDrawA += 0.2;
    }
  }

  if (parts.c_bulk === 'removed' && dcBusV > 0 && !inputShort) {
    pushErr('0x3220', 'חוסר קבלי סינון Bulk (3×160µF)', 'גליות מתח מסוכנת (Ripple) על ה-DC-Bus.', 'warn');
  }

  if (!inputShort && !reverseHazard && dcBusV > 0 && dcBusV < 9) {
    pushErr('0x3220', 'מתח נמוך (System Under-Voltage)', `DC-Bus הוא ${dcBusV.toFixed(1)}V — מתחת למינימום הפעלה (9V).`, 'critical');
  } else if (!inputShort && !reverseHazard && dcBusV > 75 && !hasRegenSurge) {
    pushErr('0x3210', 'מתח יתר בכניסה (> 75V DC)', `מתח הכניסה ${dcBusV.toFixed(1)}V עובר את המגבלה של SMI22.`, 'critical');
  }

  // Buck 10-12V rail (LM5116)
  const buckOk =
    dcBusV >= 9 &&
    dcBusV <= 82 &&
    parts.buck_lm5116 === 'normal' &&
    parts.ldo_pwr !== 'shorted' &&
    parts.drv_lm5101 !== 'shorted';

  const v12 = buckOk ? 12.0 : 0;
  if (dcBusV >= 9 && parts.buck_lm5116 === 'removed') {
    pushErr('0x5400', 'ספק Buck (LM5116) מנותק', 'אין מסילת 10–12V — דרייברי השער וכל הלוגיקה מושבתים.', 'critical');
  }
  if (dcBusV >= 9 && parts.ldo_pwr === 'shorted') {
    currentDrawA = Math.max(currentDrawA, Math.min(inputs.currentLimit, 0.9));
    hotPartIds.push('u-ldo-pwr');
    pushErr('0x5400', 'מייצב LD33 צד כוח מקוצר', 'מפיל את מסילת 12V/3.3V ומתחמם מאוד!', 'critical');
  }
  if (dcBusV >= 9 && parts.drv_lm5101 === 'shorted') {
    currentDrawA = Math.max(currentDrawA, Math.min(inputs.currentLimit, 1.2));
    hotPartIds.push('u-drv-1', 'u-drv-2', 'u-drv-3');
    pushErr('0x5400', 'קצר בדרייברי LM5101', 'מפיל את מסילת 12V ומסכן את שערי ה-MOSFETים.', 'critical');
  }

  // Power-side 3.3V rail (LD33 F848)
  const ldoPwrOk = v12 >= 10 && parts.ldo_pwr === 'normal' && parts.ldo_ctrl !== 'shorted';
  const v33Pwr = ldoPwrOk ? 3.3 : 0;

  // Fuse F1 (630mA)
  const fuseOk = v33Pwr > 2.8 && parts.f1_630ma === 'normal';
  if (v33Pwr > 2.8 && parts.f1_630ma === 'removed') {
    currentDrawA = Math.max(0.015, currentDrawA - 0.035);
    pushErr('FUSE-OPEN', 'נתיך F1 (630mA) פתוח!', 'אין מתח הזנה לצד הבקר (dsPIC33 / CAN / LED כבויים).', 'critical');
  }

  // Controller-side 3.3V rail (LD33 E433)
  const ldoCtrlOk = fuseOk && parts.ldo_ctrl === 'normal';
  const v33Ctrl = ldoCtrlOk ? 3.3 : 0;
  if (fuseOk && parts.ldo_ctrl === 'removed') {
    pushErr('0x5430', 'מייצב LD33 צד בקר (E433) חסר/שרוף', 'dsPIC33 לא מקבל 3.3V — הלוח מת לחלוטין.', 'critical');
  }
  if (fuseOk && parts.ldo_ctrl === 'shorted') {
    currentDrawA = Math.max(currentDrawA, Math.min(inputs.currentLimit, 0.75));
    hotPartIds.push('u-ldo-ctrl', 'f1-630ma');
    pushErr('0x5430', 'קצר במייצב LD33 צד בקר (E433)', 'נתיך 630mA בסכנת התכה מיידית!', 'critical');
  }

  // MCU running?
  const mcuAlive = v33Ctrl >= 3.0 && parts.xtal_8mhz === 'normal';
  if (v33Ctrl >= 3.0 && parts.xtal_8mhz === 'removed') {
    pushErr('MCU-CLK', 'גביש 8.00 MHz חסר', 'ה-dsPIC33 ללא אות שעון — אין ביצוע תוכנית ואין LED.', 'critical');
  }

  // Temperature protections (Manual V7 p. 23)
  const overTempPcb = inputs.ambientTempC > 110;
  const underTempPcb = inputs.ambientTempC < -40;
  const overTempStator = inputs.statorTempC > 120;
  if (mcuAlive && overTempPcb) {
    pushErr('0x4310', 'טמפרטורת יתר בלוח הבקר (> 110°C)', 'הגנה תרמית כיבתה את הדרגה הפנימית.', 'critical');
  }
  if (mcuAlive && underTempPcb) {
    pushErr('0x4320', 'טמפרטורת תת בלוח הבקר (< −40°C)', 'מתחת לסף העבודה של כרטיס הבקר.', 'critical');
  }
  if (mcuAlive && overTempStator) {
    pushErr('0x4400', 'טמפרטורת יתר בסלילי הסטטור (> 120°C)', 'התרמיסטורים בסטטור חסמו את ההנעה.', 'critical');
  }

  // Sensor & Shunt checks
  if (mcuAlive && parts.shunt_wcl === 'removed') {
    pushErr('0x22A0', 'שגיאת קריאת זרם ראשונית (0x22A0–A3)', 'נגד שאנט WCL2726 או מגבר MCP6294 מנותקים.', 'critical');
  }
  if (mcuAlive && parts.encoder_as5047 === 'removed') {
    pushErr('0x7390', 'שגיאת אנקודר מגנטי (AS5047P)', 'אין תקשורת SPI/ABI מהחיישן המגנטי.', 'critical');
  }
  if (mcuAlive && parts.drv_lm5101 === 'removed') {
    pushErr('0x5400', 'דרייברי השער LM5101 מנותקים', 'ה-MCU עובד אך אין פולסי Gate אל הגשר.', 'critical');
  }
  if (mcuAlive && parts.mosfet_bridge === 'removed') {
    pushErr('0x5400', 'גשר ההספק (6× D2PAK) מנותק', 'מצב בדיקת לוגיקה בלבד — אין אפשרות להניע מנוע.', 'warn');
  }

  // STO1 / STO2 safety chain (2x TLP293 + TVS)
  const stoTvsShorted = parts.tvs_sto_1 === 'shorted';
  const sto1Active = inputs.sto1High && parts.opto_1 === 'normal' && !stoTvsShorted;
  const sto2Active = inputs.sto2High && parts.opto_2 === 'normal' && !stoTvsShorted;
  const stoOk = sto1Active && sto2Active;

  if (mcuAlive && stoTvsShorted) {
    hotPartIds.push('tvs-sto-1', 'tvs-sto-2');
    pushErr('0xFF60', 'TVS בכניסת STO מקוצרת!', 'מתח ה-STO נמשך ל-0V — שגיאת Safe Torque Off.', 'critical');
  } else if (mcuAlive && !stoOk) {
    const reasons: string[] = [];
    if (parts.opto_1 !== 'normal') reasons.push(parts.opto_1 === 'shorted' ? 'TLP293 #1 מקוצר' : 'TLP293 #1 שרוף/חסר');
    if (parts.opto_2 !== 'normal') reasons.push(parts.opto_2 === 'shorted' ? 'TLP293 #2 מקוצר' : 'TLP293 #2 שרוף/חסר');
    if (!inputs.sto1High) reasons.push('כניסת STO1 מנותקת (<4.6V)');
    if (!inputs.sto2High) reasons.push('כניסת STO2 מנותקת (<4.6V)');
    pushErr('0xFF60', 'Safe Torque Off פעיל (המנוע חסום)', reasons.join(' · '), 'critical');
  }
  if (mcuAlive && parts.tvs_sto_1 === 'removed' && !added.sto_rc_filter) {
    pushErr('STO-RISK', 'הגנת TVS ב-STO הוסרה', 'הכניסה חשופה לנחשולים העלולים לשרוף את ה-TLP293.', 'warn');
  }

  // CANopen isolated rail (WE 760390014)
  const iso5vOk = mcuAlive && parts.can_xfmr === 'normal';
  const canLinkOk = iso5vOk && inputs.canMasterActive;
  if (mcuAlive && parts.can_xfmr !== 'normal') {
    pushErr('0x8141', 'CAN Bus Off (שנאי WE 760390014)', 'אין מתח 5V_ISO או שבידוד האפיק נפגע.', 'critical');
  } else if (mcuAlive && !added.can_term_120 && inputs.canMasterActive) {
    pushErr('0x8120', 'אין נגד סיום CAN 120 Ω', 'החזרות אות על אפיק ה-CAN עלולות לגרום לשגיאות תקשורת.', 'warn');
  }

  // USB Link (FT232RQ)
  const usbLinkOk = inputs.usbConnected && parts.usb_ft232 === 'normal' && mcuAlive;

  // Determine motor state & total current draw
  const criticalErrors = errors.filter((e) => e.severity === 'critical');
  const canRunMotor =
    mcuAlive &&
    stoOk &&
    !inputShort &&
    !reverseHazard &&
    !overTempPcb &&
    !underTempPcb &&
    !overTempStator &&
    !hasRegenSurge &&
    parts.drv_lm5101 === 'normal' &&
    parts.mosfet_bridge === 'normal' &&
    parts.shunt_wcl === 'normal' &&
    parts.encoder_as5047 === 'normal';

  let motorState: SimResult['motorState'] = 'stopped';
  let motorStateLabelHe = 'עומד';
  let motorRpm = 0;

  if (!canRunMotor) {
    if (mcuAlive && !stoOk) {
      motorState = 'inhibited_sto';
      motorStateLabelHe = 'חסום — STO (0xFF60)';
    } else if (criticalErrors.length > 0) {
      motorState = 'fault_shutdown';
      motorStateLabelHe = 'כיבוי תקלה';
    } else {
      motorState = 'stopped';
      motorStateLabelHe = 'עומד';
    }
  } else if (inputs.brakingRegenPct > 10 && inputs.motorDemandPct < 20) {
    motorState = 'braking';
    motorStateLabelHe = 'בלימה רגנרטיבית';
    motorRpm = Math.round(inputs.brakingRegenPct * 18);
  } else if (inputs.motorDemandPct > 0) {
    const requestedA = 0.08 + (inputs.motorDemandPct / 100) * (inputs.vin > 36 ? 6.2 : 8.5);
    if (requestedA > inputs.currentLimit) {
      currentDrawA = inputs.currentLimit;
      currentLimited = true;
      const ratio = Math.max(0.05, (inputs.currentLimit - 0.06) / requestedA);
      motorRpm = Math.round(inputs.motorDemandPct * 30 * ratio);
      motorState = 'running';
      motorStateLabelHe = `פועל מוגבל זרם (${inputs.currentLimit.toFixed(1)}A)`;
    } else {
      currentDrawA = requestedA;
      motorRpm = Math.round(inputs.motorDemandPct * 30);
      motorState = 'running';
      motorStateLabelHe = 'פועל תקין (FOC)';
    }
  } else {
    motorState = 'ready';
    motorStateLabelHe = 'מוכן לפעולה';
  }

  // External fuse check
  if (added.ext_fuse_15a && currentDrawA >= 15) {
    pushErr('F_EXT-TRIP', 'נתיך חיצוני 15A נשרף!', 'הנתיך הגן על המוליכים והלוח מפני זרם יתר.', 'critical');
  }

  const powerW = Math.max(0, vinActual * currentDrawA);
  const pcbTempC = Math.round(
    inputs.ambientTempC +
      (mcuAlive ? 6 : 0) +
      Math.min(65, powerW * 0.45) +
      (currentLimited && inputShort ? 28 : 0)
  );

  // CiA 301 Bi-Color Status LED logic (Manual V7 Appendix A pp. 27–28)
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
      ledLabelHe = 'אדום הבהוב בודד — רמת אזהרה באפיק CAN';
    } else if (criticalErrors.length > 0) {
      ledColor = 'red';
      ledPattern = 'blink_2_5hz';
      ledLabelHe = 'אדום מהבהב (2.5 Hz) — תקלת חומרה / הגנה פעילה';
    } else if (canLinkOk && (motorState === 'running' || motorState === 'ready' || motorState === 'braking')) {
      ledColor = 'green';
      ledPattern = 'solid';
      ledLabelHe = 'ירוק קבוע — Operational (CiA 301 תקין)';
    } else if (mcuAlive && !inputs.canMasterActive) {
      ledColor = 'green';
      ledPattern = 'blink_2_5hz';
      ledLabelHe = 'ירוק מהבהב (2.5 Hz) — Pre-operational (ממתין ל-Master)';
    } else {
      ledColor = 'green';
      ledPattern = 'single_flash';
      ledLabelHe = 'ירוק הבהוב בודד — Stopped';
    }
  }

  // Overall severity & headline
  let severity: SimResult['severity'] = 'ok';
  let headlineHe = 'הלוח פעיל ותקין — כל המסילות יציבות';
  let explanationHe = added.ballast_resistor
    ? 'הלוח עובד באופן מלא ומוגן בבלימה בזכות נגד ה-Ballast החיצוני (2.2 Ω).'
    : 'מסילות 12V, 3.3V, 5V_ISO ומעגל ה-STO תקינות. מומלץ לבדוק כיצד הסרת רכיב משפיעה למטה.';

  if (reverseHazard || inputShort || hasRegenSurge || currentLimited && inputShort) {
    severity = 'danger';
    headlineHe = 'סכנה / קצר פעיל! ספק הכוח ב-CC';
    explanationHe = criticalErrors[0]?.detailHe || 'נתגלה קצר קשיח או נחשול מתח מסוכן.';
  } else if (criticalErrors.length > 0) {
    severity = 'fault';
    headlineHe = `הלוח במצב תקלה (${criticalErrors[0].code})`;
    explanationHe = criticalErrors[0].detailHe;
  } else if (errors.length > 0) {
    severity = 'warning';
    headlineHe = 'הלוח פועל עם אזהרה';
    explanationHe = errors[0].detailHe;
  } else if (motorState === 'running') {
    headlineHe = `המנוע פועל ב-${motorRpm} RPM (${currentDrawA.toFixed(2)} A)`;
    explanationHe = added.ballast_resistor
      ? 'כל מסילות הבקרה וההספק תקינות. הגנת בלימה (2.2 Ω) פעילה.'
      : 'זרימה תקינה דרך 3 הפאזות, שאנטים WCL2726 והאנקודר המגנטי.';
  }

  // Build detailed rail table
  const rails: SimRailReadout[] = [
    {
      id: 'POWER_IN',
      name: 'POWER_IN',
      labelHe: 'כניסה (פד 2↔3)',
      voltageText: `${reverseHazard ? '−' : ''}${vinActual.toFixed(1)} V`,
      status: reverseHazard || inputShort ? 'fault' : vinActual < 9 || vinActual > 75 ? 'warn' : 'ok',
      noteHe: currentLimited ? 'מוגבל זרם (CC)' : 'יציב',
    },
    {
      id: 'DC_BUS',
      name: 'DC_BUS',
      labelHe: 'מסילת DC-Bus',
      voltageText: `${dcBusV.toFixed(1)} V`,
      status: hasRegenSurge || inputShort || dcBusV === 0 ? 'fault' : parts.c_bulk === 'removed' ? 'warn' : 'ok',
      noteHe: hasRegenSurge ? 'נחשול בלימה!' : parts.c_bulk === 'removed' ? 'Ripple גבוה' : added.ext_bulk_cap ? 'מיוצב +1000µF/A' : 'תקין',
    },
    {
      id: 'V12_BUCK',
      name: 'V12_BUCK',
      labelHe: 'Buck (LM5116)',
      voltageText: `${v12.toFixed(1)} V`,
      status: v12 > 10 ? 'ok' : 'fault',
      noteHe: v12 > 10 ? 'מזין LM5101 ו-LD33' : 'כבוי',
    },
    {
      id: 'VDD_3V3_PWR',
      name: '3.3V PWR',
      labelHe: 'ST LD33 (F848)',
      voltageText: `${v33Pwr.toFixed(2)} V`,
      status: v33Pwr > 3 ? 'ok' : 'fault',
      noteHe: v33Pwr > 3 ? 'חיישנים ו-AS5047P' : 'נפל ל-0V',
    },
    {
      id: 'F1_OUT',
      name: 'F1 630mA',
      labelHe: 'נתיך זהוב F1',
      voltageText: fuseOk ? '3.30 V' : '0.00 V',
      status: fuseOk ? 'ok' : 'fault',
      noteHe: parts.f1_630ma === 'removed' ? 'פתוח / שרוף' : fuseOk ? 'רציפות תקינה' : 'אין הזנה',
    },
    {
      id: 'VDD_3V3_CTRL',
      name: '3.3V CTRL',
      labelHe: 'ST LD33 (E433)',
      voltageText: `${v33Ctrl.toFixed(2)} V`,
      status: v33Ctrl > 3 ? 'ok' : 'fault',
      noteHe: mcuAlive ? 'dsPIC33 פועל (8MHz)' : parts.xtal_8mhz === 'removed' && v33Ctrl > 3 ? 'ללא שעון TXC!' : 'MCU כבוי',
    },
    {
      id: 'STO_ENABLE',
      name: 'STO1 / STO2',
      labelHe: '2× TLP293',
      voltageText: stoOk ? 'HIGH (פעיל)' : 'LOW (חסום)',
      status: !mcuAlive ? 'off' : stoOk ? (parts.tvs_sto_1 === 'removed' ? 'warn' : 'ok') : 'fault',
      noteHe: stoOk ? 'שערים מאופשרים' : 'קוד 0xFF60',
    },
    {
      id: 'VCC_ISO_5V',
      name: '5V_ISO CAN',
      labelHe: 'WE 760390014',
      voltageText: iso5vOk ? '5.00 V' : '0.00 V',
      status: !mcuAlive ? 'off' : iso5vOk ? (!added.can_term_120 ? 'warn' : 'ok') : 'fault',
      noteHe: iso5vOk ? (added.can_term_120 ? 'מבודד 2500VAC' : 'חסר 120Ω!') : '0x8141 Bus Off',
    },
    {
      id: 'USB_5V',
      name: 'USB VBUS',
      labelHe: 'FT232RQ / COM',
      voltageText: inputs.usbConnected ? '5.00 V' : '0.00 V',
      status: usbLinkOk ? 'ok' : inputs.usbConnected ? 'warn' : 'off',
      noteHe: usbLinkOk ? 'DCmind Soft מחובר' : inputs.usbConnected ? 'ללא תקשורת' : 'כבל מנותק',
    },
  ];

  return {
    severity,
    headlineHe,
    explanationHe,
    vinActual,
    dcBusV,
    currentDrawA,
    currentLimited,
    powerW,
    pcbTempC,
    motorState,
    motorStateLabelHe,
    motorRpm,
    ledColor,
    ledPattern,
    ledLabelHe,
    canLinkOk,
    usbLinkOk,
    rails,
    errors,
    visual: {
      active: true,
      powered: true,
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
