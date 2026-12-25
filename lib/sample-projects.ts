/**
 * Rich library of complete, 100% client-side sample electronics projects.
 * Every sample includes real Gerber/Excellon layers, a runnable SPICE netlist,
 * reverse-engineering continuity links, and a complete BoardDocument.
 */

import {
  buildCrouzetDemoLayers,
  parseExcellonFile,
  parseGerberFile,
  type ParsedCadLayer,
} from './gerber-parser';
import { CROUZET_80350001_DOC } from './crouzet-80350001';
import { SPICE_PRESETS } from './spice-engine';
import type { BoardDocument, ReContinuityLink } from './types';

export type SampleProjectCategory = 'motor' | 'power' | 'comms' | 'safety';

export interface SampleDownloadAsset {
  fileName: string;
  content: string;
  label: string;
}

export interface SampleProject {
  id: string;
  titleHe: string;
  subtitleHe: string;
  category: SampleProjectCategory;
  categoryLabelHe: string;
  boardSizeMm: string;
  layerCount: number;
  voltageSpec: string;
  highlightsHe: string[];
  spiceTitle: string;
  spiceNetlist: string;
  spicePresetId?: string;
  continuityLinks: ReContinuityLink[];
  buildLayers: () => ParsedCadLayer[];
  buildDoc: () => BoardDocument;
  downloadAssets: SampleDownloadAsset[];
}

// ---------------------------------------------------------------------------
// Project 2: 24V -> 5V Synchronous Buck Converter (50 x 36 mm)
// ---------------------------------------------------------------------------
const BUCK_EDGE = [
  '%FSLAX24Y24*%',
  '%MOMM*%',
  '%ADD10C,0.200*%',
  'D10*',
  'X0Y0D02*',
  'X500000Y0D01*',
  'X500000Y360000D01*',
  'X0Y360000D01*',
  'X0Y0D01*',
  'M02*',
].join('\n');

const BUCK_TOP = [
  '%FSLAX24Y24*%',
  '%MOMM*%',
  '%ADD10C,0.900*%',
  '%ADD11C,0.350*%',
  '%ADD12R,4.200X3.000*%',
  '%ADD13R,6.500X6.500*%',
  '%ADD14C,1.600*%',
  'D12*',
  'X90000Y270000D03*',
  'X90000Y170000D03*',
  'X220000Y220000D03*',
  'D13*',
  'X340000Y220000D03*',
  'D14*',
  'X430000Y270000D03*',
  'X430000Y170000D03*',
  'D10*',
  'X90000Y270000D02*',
  'X170000Y270000D01*',
  'X170000Y220000D01*',
  'X220000Y220000D01*',
  'X340000Y220000D01*',
  'X430000Y270000D01*',
  'D11*',
  'X220000Y220000D02*',
  'X220000Y110000D01*',
  'X390000Y110000D01*',
  'X430000Y170000D01*',
  'M02*',
].join('\n');

const BUCK_BOT = [
  '%FSLAX24Y24*%',
  '%MOMM*%',
  '%ADD10C,0.600*%',
  'G36*',
  'X40000Y60000D02*',
  'X460000Y60000D01*',
  'X460000Y140000D01*',
  'X40000Y140000D01*',
  'X40000Y60000D01*',
  'G37*',
  'D10*',
  'X90000Y170000D02*',
  'X90000Y100000D01*',
  'X430000Y170000D02*',
  'X430000Y100000D01*',
  'M02*',
].join('\n');

const BUCK_DRILL = [
  'M48',
  'METRIC,000.000',
  'T01C3.200',
  'T02C1.200',
  'T03C0.500',
  '%',
  'T01',
  'X004.000Y004.000',
  'X046.000Y004.000',
  'X004.000Y032.000',
  'X046.000Y032.000',
  'T02',
  'X009.000Y027.000',
  'X009.000Y017.000',
  'X043.000Y027.000',
  'X043.000Y017.000',
  'T03',
  'X022.000Y011.000',
  'X039.000Y011.000',
  'M30',
].join('\n');

const BUCK_SPICE = `* 24V -> 5V Synchronous Buck LC Stage + Load Step
VSW sw 0 PULSE(0 24 0 20n 20n 2.1u 10u)
RLOAD out 0 2.5
L1 sw out 22u
RESR out cap 0.04
C1 cap 0 220u
RBOT fb 0 1k
RTOP out fb 3.0k
.tran 0.5u 600u
.end`;

function buildBuckDoc(): BoardDocument {
  return {
    id: 'sample-buck-24to5',
    title: 'ממיר Buck תעשייתי 24V ← 5V / 3A',
    subtitle: 'פרויקט דוגמא · ספק ממותג סינכרוני עם מסנן LC והגנת TVS',
    manufacturer: 'Sample Lab',
    partNumber: 'SL-BUCK-2405-R1',
    pcbCode: 'SB2405-V1.0',
    controllerLabel: 'LM2596 / LM5116 Demo',
    boardMarking: '50×36mm · 2-Layer · 2oz Cu',
    docNotice: 'פרויקט דוגמא להנדסה לאחור, סימולציית גליות (Ripple) וצפייה בשכבות Gerber.',
    revisionDate: '2026-01',
    isBuiltIn: false,
    systemParameters: [
      { id: 'vin', label: 'מתח כניסה', value: '9–36 V DC (24V נומינלי)', source: 'מפרט דוגמא', status: 'VERIFIED' },
      { id: 'vout', label: 'מתח יציאה', value: '5.0 V DC / 3.0 A max', source: 'מפרט דוגמא', status: 'VERIFIED' },
      { id: 'fsw', label: 'תדר מיתוג', value: '100 kHz', source: 'SPICE Model', status: 'REF-TOPOLOGY' },
    ],
    connectors: [
      {
        id: 'j1',
        title: 'J1',
        subtitle: 'כניסת כוח 24V',
        partNumbers: 'Terminal 5.08mm 2-pin',
        status: 'VERIFIED',
        sheetId: 1,
        pins: [
          { pin: '1', netName: 'VIN_24V', role: 'כניסה חיובית 24V' },
          { pin: '2', netName: 'GND', role: 'אדמת כוח 0V' },
        ],
      },
      {
        id: 'j2',
        title: 'J2',
        subtitle: 'יציאת 5V מיוצבת',
        partNumbers: 'Terminal 5.08mm 2-pin',
        status: 'VERIFIED',
        sheetId: 1,
        pins: [
          { pin: '1', netName: 'VOUT_5V', role: 'יציאת 5V מיוצבת' },
          { pin: '2', netName: 'GND', role: 'חזרה 0V' },
        ],
      },
    ],
    sheets: [
      {
        id: 1,
        code: 'SHEET 01',
        titleHe: 'דרגת Buck ראשית ומסנן LC',
        titleEn: 'Synchronous Buck Power Stage',
        summary: 'כניסת 24V, TVS, סליל 22µH, קבלי Low-ESR ומחלק משוב 3kΩ/1kΩ.',
        status: 'VERIFIED',
        faultFlags: [],
        keyNets: ['VIN_24V', 'SW_NODE', 'VOUT_5V', 'GND'],
      },
    ],
    bom: [
      { id: 'b-u1', designator: 'U1', qty: 1, marking: 'BUCK-IC', description: 'בקר Step-Down 36V/3A', package: 'SOIC-8', status: 'VERIFIED', sheetIds: [1] },
      { id: 'b-l1', designator: 'L1', qty: 1, marking: '220', description: 'סליל כוח ממוגן 22µH / 4.5A', package: 'SMD 10×10', status: 'VERIFIED', sheetIds: [1] },
      { id: 'b-c1', designator: 'C1', qty: 1, marking: '220u/16V', description: 'קבל יציאה Low-ESR 220µF', package: 'Radial 8mm', status: 'VERIFIED', sheetIds: [1] },
      { id: 'b-d1', designator: 'D1', qty: 1, marking: 'SMBJ36A', description: 'TVS הגנת כניסה חד-כיווני', package: 'SMB', status: 'VERIFIED', sheetIds: [1] },
      { id: 'b-r1', designator: 'R1/R2', qty: 2, marking: '3k0 / 1k0', description: 'מחלק משוב ל-5.0V', package: '0603', status: 'VERIFIED', sheetIds: [1] },
    ],
    faultFlags: [
      {
        id: 'F-BUCK-01',
        code: 'FAULT-BUCK-01',
        title: 'קבל יציאה C1 ESR גבוה / מנופח',
        location: 'סמוך למחבר J2',
        severity: 'warning',
        sheetId: 1,
        relatedNets: ['VOUT_5V', 'GND'],
        description: 'ESR מוגבר מעלה את הגליות ביציאה ועלול לגרום לאי-יציבות בחוג המשוב.',
        recommendedAction: 'מדידת ESR + אוסילוסקופ AC-coupled על יציאת 5V.',
      },
    ],
    emergencyCodes: [],
    checklist: [
      { id: 'bk-c1', group: 'בדיקות טרום-הדלקה', title: 'רציפות VIN מול GND', target: 'J1:1 ↔ J1:2', expected: '> 5 kΩ (ללא קצר)', sheetId: 1, critical: true },
      { id: 'bk-c2', group: 'בדיקות טרום-הדלקה', title: 'בדיקת דיודת TVS D1', target: 'D1 A ↔ K', expected: 'OL / 0.65V במצב דיודה', sheetId: 1 },
      { id: 'bk-c3', group: 'בדיקות מתח חיות', title: 'מדידת יציאה תחת עומס', target: 'J2:1 ↔ J2:2', expected: '4.95–5.05 V DC', sheetId: 1 },
    ],
    nets: {
      VIN_24V: { name: 'VIN_24V', domain: 'Power', status: 'VERIFIED', voltageSpec: '24 V', sheets: [1], description: 'מתח כניסה.' },
      SW_NODE: { name: 'SW_NODE', domain: 'Switch', status: 'VERIFIED', voltageSpec: '0–24 V PWM', sheets: [1], description: 'צומת מיתוג.' },
      VOUT_5V: { name: 'VOUT_5V', domain: 'Power', status: 'VERIFIED', voltageSpec: '5.0 V', sheets: [1], description: 'יציאה מיוצבת.' },
      GND: { name: 'GND', domain: 'Ground', status: 'VERIFIED', voltageSpec: '0 V', sheets: [1], description: 'אדמה.' },
    },
    components: {},
    officialLinks: [],
  };
}

// ---------------------------------------------------------------------------
// Project 3: STM32 + Isolated CANopen Node (62 x 44 mm)
// ---------------------------------------------------------------------------
const CAN_EDGE = [
  '%FSLAX24Y24*%',
  '%MOMM*%',
  '%ADD10C,0.200*%',
  'D10*',
  'X0Y0D02*',
  'X620000Y0D01*',
  'X620000Y440000D01*',
  'X0Y440000D01*',
  'X0Y0D01*',
  'M02*',
].join('\n');

const CAN_TOP = [
  '%FSLAX24Y24*%',
  '%MOMM*%',
  '%ADD10C,0.400*%',
  '%ADD11C,0.250*%',
  '%ADD12R,7.500X7.500*%',
  '%ADD13R,5.000X3.600*%',
  '%ADD14R,2.800X2.200*%',
  'D12*',
  'X170000Y220000D03*',
  'D13*',
  'X350000Y220000D03*',
  'X470000Y220000D03*',
  'D14*',
  'X550000Y260000D03*',
  'X550000Y180000D03*',
  'D10*',
  'X170000Y260000D02*',
  'X300000Y260000D01*',
  'X300000Y220000D01*',
  'X170000Y180000D02*',
  'X300000Y180000D01*',
  'D11*',
  'X470000Y230000D02*',
  'X550000Y260000D01*',
  'X470000Y210000D02*',
  'X550000Y180000D01*',
  // Isolation gap marker clear lane
  'X345000Y50000D02*',
  'X345000Y390000D01*',
  'M02*',
].join('\n');

const CAN_BOT = [
  '%FSLAX24Y24*%',
  '%MOMM*%',
  'G36*',
  'X50000Y50000D02*',
  'X310000Y50000D01*',
  'X310000Y390000D01*',
  'X50000Y390000D01*',
  'X50000Y50000D01*',
  'G37*',
  'G36*',
  'X385000Y50000D02*',
  'X580000Y50000D01*',
  'X580000Y390000D01*',
  'X385000Y390000D01*',
  'X385000Y50000D01*',
  'G37*',
  'M02*',
].join('\n');

const CAN_DRILL = [
  'M48',
  'METRIC,000.000',
  'T01C3.200',
  'T02C1.000',
  '%',
  'T01',
  'X004.000Y004.000',
  'X058.000Y004.000',
  'X004.000Y040.000',
  'X058.000Y040.000',
  'T02',
  'X055.000Y026.000',
  'X055.000Y018.000',
  'M30',
].join('\n');

const CAN_SPICE = `* Isolated CANopen Split-Termination Filter (60+60 ohm + 4.7nF)
VDRV can_p 0 PULSE(2.5 3.5 10u 40n 40n 1u 4u)
VN can_n 0 PULSE(2.5 1.5 10u 40n 40n 1u 4u)
RTERM1 can_p mid 60
RTERM2 mid can_n 60
CSPLIT mid 0 4.7n
RSHUNT can_p can_n 100k
.ac dec 20 100 10Meg
.end`;

function buildCanDoc(): BoardDocument {
  return {
    id: 'sample-canopen-iso',
    title: 'צומת STM32 + CANopen מבודד (2500 VAC)',
    subtitle: 'פרויקט דוגמא · תעלת בידוד גלווני בין לוגיקת MCU לקו CAN_P / CAN_N',
    manufacturer: 'Sample Lab',
    partNumber: 'SL-CANISO-102',
    pcbCode: 'SCISO-V2.1',
    controllerLabel: 'STM32F4 + ISO1050',
    boardMarking: '62×44mm · Split GND / GND_ISO',
    docNotice: 'פרויקט דוגמא להדגמת בידוד גלווני (Creepage Gap), סימולציית Split Termination ובדיקת שתי אדמות נפרדות.',
    revisionDate: '2026-01',
    isBuiltIn: false,
    systemParameters: [
      { id: 'iso', label: 'בידוד גלווני', value: '2500 VAC rms', source: 'מפרט דוגמא', status: 'VERIFIED' },
      { id: 'term', label: 'סיום קו (Termination)', value: '60Ω + 60Ω + 4.7nF', source: 'SPICE AC', status: 'VERIFIED' },
    ],
    connectors: [
      {
        id: 'jcan',
        title: 'J_CAN',
        subtitle: 'M12 5-pin CANopen',
        partNumbers: 'M12 A-coded',
        status: 'VERIFIED',
        sheetId: 1,
        pins: [
          { pin: '3', netName: 'GND_ISO', role: 'אדמת CAN מבודדת' },
          { pin: '4', netName: 'CAN_H', role: 'קו דיפרנציאלי חיובי' },
          { pin: '5', netName: 'CAN_L', role: 'קו דיפרנציאלי שלילי' },
        ],
      },
    ],
    sheets: [
      {
        id: 1,
        code: 'SHEET 01',
        titleHe: 'בידוד CANopen וסיום Split Termination',
        titleEn: 'Isolated CANopen Node',
        summary: 'MCU STM32, שנאי בידוד, ISO1050, נגדי סיום 60Ω×2 וקבל סינון 4.7nF.',
        status: 'VERIFIED',
        faultFlags: [],
        keyNets: ['GND', 'GND_ISO', 'CAN_H', 'CAN_L'],
      },
    ],
    bom: [
      { id: 'c-u1', designator: 'U1', qty: 1, marking: 'STM32F405', description: 'מיקרו-בקר ARM Cortex-M4', package: 'LQFP-64', status: 'VERIFIED', sheetIds: [1] },
      { id: 'c-u2', designator: 'U2', qty: 1, marking: 'ISO1050', description: 'משדר-מקלט CAN מבודד', package: 'SOIC-8W', status: 'VERIFIED', sheetIds: [1] },
      { id: 'c-t1', designator: 'T1', qty: 1, marking: '760390014', description: 'שנאי DC/DC מבודד 1:1', package: 'EP7', status: 'VERIFIED', sheetIds: [1] },
      { id: 'c-rt', designator: 'R1/R2', qty: 2, marking: '60R4 1%', description: 'נגדי סיום Split Termination', package: '0805', status: 'VERIFIED', sheetIds: [1] },
    ],
    faultFlags: [
      {
        id: 'F-CAN-01',
        code: 'FAULT-CAN-01',
        title: 'קצר או גשר בדיל בין GND ל-GND_ISO',
        location: 'תעלת בידוד מרכזית (X ≈ 34.5mm)',
        severity: 'critical',
        sheetId: 1,
        relatedNets: ['GND', 'GND_ISO'],
        description: 'שובר את הבידוד הגלווני ועלול לגרום ל-Bus-Off או נזק לשנאי/מחשב.',
        recommendedAction: 'מדידת Ω בין GND ל-GND_ISO (חובה OL / > 10MΩ).',
      },
    ],
    emergencyCodes: [],
    checklist: [
      { id: 'cn-1', group: 'אימות בידוד', title: 'רציפות בין GND ל-GND_ISO', target: 'U1:VSS ↔ J_CAN:3', expected: 'OL (נתק מוחלט)', sheetId: 1, critical: true },
      { id: 'cn-2', group: 'אימות קו', title: 'התנגדות סיום CAN_H ↔ CAN_L', target: 'J_CAN:4 ↔ J_CAN:5', expected: '120 Ω (60Ω ברשת דו-צדדית)', sheetId: 1 },
    ],
    nets: {
      GND: { name: 'GND', domain: 'Logic', status: 'VERIFIED', voltageSpec: '0 V', sheets: [1], description: 'אדמת בקר.' },
      GND_ISO: { name: 'GND_ISO', domain: 'Isolated CAN', status: 'VERIFIED', voltageSpec: '0 V ISO', sheets: [1], description: 'אדמה מבודדת.' },
      CAN_H: { name: 'CAN_H', domain: 'CAN Bus', status: 'VERIFIED', voltageSpec: '2.5–3.5 V', sheets: [1], description: 'קו CAN חיובי.' },
      CAN_L: { name: 'CAN_L', domain: 'CAN Bus', status: 'VERIFIED', voltageSpec: '1.5–2.5 V', sheets: [1], description: 'קו CAN שלילי.' },
    },
    components: {},
    officialLinks: [],
  };
}

// ---------------------------------------------------------------------------
// Project 4: Dual H-Bridge DC Motor Driver (68 x 48 mm)
// ---------------------------------------------------------------------------
const HB_EDGE = [
  '%FSLAX24Y24*%',
  '%MOMM*%',
  '%ADD10C,0.200*%',
  'D10*',
  'X0Y0D02*',
  'X680000Y0D01*',
  'X680000Y480000D01*',
  'X0Y480000D01*',
  'X0Y0D01*',
  'M02*',
].join('\n');

const HB_TOP = [
  '%FSLAX24Y24*%',
  '%MOMM*%',
  '%ADD10C,1.200*%',
  '%ADD11R,6.000X5.000*%',
  '%ADD12R,4.000X2.400*%',
  'D11*',
  'X180000Y330000D03*',
  'X300000Y330000D03*',
  'X420000Y330000D03*',
  'X540000Y330000D03*',
  'X180000Y190000D03*',
  'X300000Y190000D03*',
  'X420000Y190000D03*',
  'X540000Y190000D03*',
  'D12*',
  'X240000Y100000D03*',
  'X480000Y100000D03*',
  'D10*',
  'X180000Y330000D02*',
  'X540000Y330000D01*',
  'X180000Y190000D02*',
  'X240000Y100000D01*',
  'X300000Y190000D02*',
  'X240000Y100000D01*',
  'X420000Y190000D02*',
  'X480000Y100000D01*',
  'X540000Y190000D02*',
  'X480000Y100000D01*',
  'M02*',
].join('\n');

const HB_BOT = [
  '%FSLAX24Y24*%',
  '%MOMM*%',
  'G36*',
  'X120000Y60000D02*',
  'X600000Y60000D01*',
  'X600000Y140000D01*',
  'X120000Y140000D01*',
  'X120000Y60000D01*',
  'G37*',
  'G36*',
  'X120000Y360000D02*',
  'X600000Y360000D01*',
  'X600000Y420000D01*',
  'X120000Y420000D01*',
  'X120000Y360000D01*',
  'G37*',
  'M02*',
].join('\n');

const HB_DRILL = [
  'M48',
  'METRIC,000.000',
  'T01C3.200',
  'T02C1.600',
  '%',
  'T01',
  'X005.000Y005.000',
  'X063.000Y005.000',
  'X005.000Y043.000',
  'X063.000Y043.000',
  'T02',
  'X008.000Y039.000',
  'X008.000Y009.000',
  'X024.000Y010.000',
  'X048.000Y010.000',
  'M30',
].join('\n');

const HB_SPICE = `* Dual H-Bridge Current Shunt & Flyback Clamp
VBUS vbus 0 DC 24
RSHUNT sens 0 0.005
LMOT vbus m_a 1.2m
RMOT m_a sens 1.8
DFLY m_a vbus DCLAMP
.model DCLAMP D(IS=1e-12 N=1.2)
.tran 20u 4m
.end`;

function buildHBridgeDoc(): BoardDocument {
  return {
    id: 'sample-hbridge-10a',
    title: 'דרייבר Dual H-Bridge למנועי DC (24V / 10A)',
    subtitle: 'פרויקט דוגמא · 8× Power MOSFET במערך כוח + שני נגדי Shunt 5mΩ',
    manufacturer: 'Sample Lab',
    partNumber: 'SL-HB2410-V1',
    pcbCode: 'SLHB-1.2',
    controllerLabel: 'Dual MOSFET Bridge',
    boardMarking: '68×48mm · Heavy Copper Pours',
    docNotice: 'פרויקט דוגמא לבחינת שטחי נחושת לזרמים גבוהים (Power Pours) וחישת זרם עם Shunt.',
    revisionDate: '2026-01',
    isBuiltIn: false,
    systemParameters: [
      { id: 'vbus', label: 'מתח DC-Bus', value: '12–30 V DC', source: 'מפרט דוגמא', status: 'VERIFIED' },
      { id: 'iout', label: 'זרם רציף לערוץ', value: '10 A (שיא 25A)', source: 'מפרט דוגמא', status: 'VERIFIED' },
      { id: 'shunt', label: 'חישת זרם', value: '2× 5 mΩ (50 mV @ 10A)', source: 'SPICE Model', status: 'VERIFIED' },
    ],
    connectors: [
      {
        id: 'jmot',
        title: 'J_MOT',
        subtitle: 'יציאות מנוע A / B',
        partNumbers: 'High-Current 4-pin',
        status: 'VERIFIED',
        sheetId: 1,
        pins: [
          { pin: '1', netName: 'MOT_A+', role: 'פאזה A+' },
          { pin: '2', netName: 'MOT_A-', role: 'פאזה A-' },
          { pin: '3', netName: 'MOT_B+', role: 'פאזה B+' },
          { pin: '4', netName: 'MOT_B-', role: 'פאזה B-' },
        ],
      },
    ],
    sheets: [
      {
        id: 1,
        code: 'SHEET 01',
        titleHe: 'גשר H כפול ונגדי Shunt',
        titleEn: 'Dual H-Bridge Power Stage',
        summary: '8× MOSFETים, 2× Shunt 5mΩ, קבלי Bulk ודיודות הגנה.',
        status: 'VERIFIED',
        faultFlags: [],
        keyNets: ['VBUS_24V', 'MOT_A+', 'SHUNT_A', 'GND'],
      },
    ],
    bom: [
      { id: 'h-q', designator: 'Q1–Q8', qty: 8, marking: 'N-MOS 60V', description: 'Power MOSFETs לגשר כפול', package: 'D2PAK', status: 'VERIFIED', sheetIds: [1] },
      { id: 'h-rs', designator: 'RS1/RS2', qty: 2, marking: 'R005 1%', description: 'נגדי Shunt 5mΩ / 3W', package: '2512', status: 'VERIFIED', sheetIds: [1] },
    ],
    faultFlags: [],
    emergencyCodes: [],
    checklist: [
      { id: 'hb-1', group: 'בדיקות קצר', title: 'בדיקת Shoot-through על VBUS מול GND', target: 'VBUS ↔ GND', expected: 'טעינת קבל > 1 kΩ', sheetId: 1, critical: true },
    ],
    nets: {
      VBUS_24V: { name: 'VBUS_24V', domain: 'Power', status: 'VERIFIED', voltageSpec: '24 V', sheets: [1], description: 'מתח עבודה.' },
      SHUNT_A: { name: 'SHUNT_A', domain: 'Sense', status: 'VERIFIED', voltageSpec: '0–50 mV', sheets: [1], description: 'מפל Shunt.' },
      GND: { name: 'GND', domain: 'Ground', status: 'VERIFIED', voltageSpec: '0 V', sheets: [1], description: 'אדמה.' },
    },
    components: {},
    officialLinks: [],
  };
}

// ---------------------------------------------------------------------------
// Project 5: Isolated 24V Opto-I/O & STO Board (48 x 38 mm)
// ---------------------------------------------------------------------------
const OPTO_EDGE = [
  '%FSLAX24Y24*%',
  '%MOMM*%',
  '%ADD10C,0.200*%',
  'D10*',
  'X0Y0D02*',
  'X480000Y0D01*',
  'X480000Y380000D01*',
  'X0Y380000D01*',
  'X0Y0D01*',
  'M02*',
].join('\n');

const OPTO_TOP = [
  '%FSLAX24Y24*%',
  '%MOMM*%',
  '%ADD10C,0.400*%',
  '%ADD11R,3.600X2.400*%',
  '%ADD12R,4.800X3.000*%',
  'D11*',
  'X100000Y280000D03*',
  'X100000Y200000D03*',
  'X100000Y120000D03*',
  'D12*',
  'X240000Y280000D03*',
  'X240000Y200000D03*',
  'X240000Y120000D03*',
  'D11*',
  'X380000Y280000D03*',
  'X380000Y200000D03*',
  'X380000Y120000D03*',
  'D10*',
  'X100000Y280000D02*',
  'X240000Y280000D01*',
  'X380000Y280000D01*',
  'X100000Y200000D02*',
  'X240000Y200000D01*',
  'X380000Y200000D01*',
  'X100000Y120000D02*',
  'X240000Y120000D01*',
  'X380000Y120000D01*',
  'M02*',
].join('\n');

const OPTO_DRILL = [
  'M48',
  'METRIC,000.000',
  'T01C3.000',
  'T02C1.000',
  '%',
  'T01',
  'X004.000Y004.000',
  'X044.000Y004.000',
  'X004.000Y034.000',
  'X044.000Y034.000',
  'T02',
  'X007.000Y028.000',
  'X007.000Y020.000',
  'X007.000Y012.000',
  'M30',
].join('\n');

const OPTO_SPICE = `* Industrial 24V Opto-Input (TLP293 + 20k input)
VIN sto_in 0 DC 24
R1 sto_in mid 10k
R2 mid led_a 10k
DLED led_a 0 LED_OPTO
.model LED_OPTO D(IS=1e-18 N=1.9)
.dc VIN 0 48 1
.end`;

function buildOptoDoc(): BoardDocument {
  return {
    id: 'sample-opto-sto',
    title: 'כרטיס מבודד לכניסות 24V ו־STO (TLP293 ×3)',
    subtitle: 'פרויקט דוגמא · 3 ערוצי אופטו-קופלר לבטיחות ומיתוג תעשייתי',
    manufacturer: 'Sample Lab',
    partNumber: 'SL-OPTO-3CH',
    pcbCode: 'SLOP-1.0',
    controllerLabel: 'Toshiba TLP293 ×3',
    boardMarking: '48×38mm · 3750 Vrms Isolation',
    docNotice: 'פרויקט דוגמא לאימות ספי הדלקה (DC Sweep) בכניסות 24V תעשייתיות ומערכות STO.',
    revisionDate: '2026-01',
    isBuiltIn: false,
    systemParameters: [
      { id: 'vin', label: 'טווח כניסה', value: '0–75 V DC (סף 4.6V)', source: 'SPICE DC Sweep', status: 'VERIFIED' },
      { id: 'iso', label: 'בידוד אופטי', value: '3750 Vrms', source: 'TLP293', status: 'VERIFIED' },
    ],
    connectors: [],
    sheets: [
      {
        id: 1,
        code: 'SHEET 01',
        titleHe: 'שלושה ערוצי אופטו מבודדים',
        titleEn: '3-Channel Isolated Opto Stage',
        summary: 'נגדי טור 2×10kΩ, הגנת קוטביות ואופטו-קופלר TLP293.',
        status: 'VERIFIED',
        faultFlags: [],
        keyNets: ['IN_CH1', 'IN_CH2', 'IN_CH3'],
      },
    ],
    bom: [
      { id: 'o-u', designator: 'U1–U3', qty: 3, marking: 'P293', description: 'אופטו-קופלר Toshiba TLP293', package: 'SO4', status: 'VERIFIED', sheetIds: [1] },
      { id: 'o-r', designator: 'R1–R6', qty: 6, marking: '10k 1%', description: 'נגדי הגבלת זרם כניסה', package: '0805', status: 'VERIFIED', sheetIds: [1] },
    ],
    faultFlags: [],
    emergencyCodes: [],
    checklist: [
      { id: 'op-1', group: 'בדיקות כניסה', title: 'מדידת נגדי טור 10kΩ+10kΩ', target: 'IN_CH1 ↔ U1:Anode', expected: '20 kΩ ±1%', sheetId: 1, critical: true },
    ],
    nets: {
      IN_CH1: { name: 'IN_CH1', domain: 'STO / Input', status: 'VERIFIED', voltageSpec: '0–24 V', sheets: [1], description: 'ערוץ 1.' },
      IN_CH2: { name: 'IN_CH2', domain: 'STO / Input', status: 'VERIFIED', voltageSpec: '0–24 V', sheets: [1], description: 'ערוץ 2.' },
      IN_CH3: { name: 'IN_CH3', domain: 'STO / Input', status: 'VERIFIED', voltageSpec: '0–24 V', sheets: [1], description: 'ערוץ 3.' },
    },
    components: {},
    officialLinks: [],
  };
}

const crouzetStoPreset = SPICE_PRESETS.find((p) => p.id === 'sto_input') || SPICE_PRESETS[0];

export const SAMPLE_PROJECTS: SampleProject[] = [
  {
    id: 'proj-crouzet-sq75',
    titleHe: 'Crouzet DCmind SQ75 / SMi22 (80350001)',
    subtitleHe: 'בקר מנוע Brushless תעשייתי עם CANopen, Buck 100V, TLP293 ואנקודר מגנטי',
    category: 'motor',
    categoryLabelHe: 'בקרת מנוע',
    boardSizeMm: '74 × 56 mm',
    layerCount: 5,
    voltageSpec: '9–75 V DC',
    highlightsHe: [
      'סט 5 שכבות Gerber + Excellon מלא של הלוח הראשי',
      'סימולציית STO / DC-Bus תקינה + 2 מוקדי כשל מתועדים',
      'מיפוי רציפות פתיחה כולל בדיקת גשר הקצר PAD3 ↔ PAD1',
    ],
    spiceTitle: crouzetStoPreset.titleHe,
    spiceNetlist: crouzetStoPreset.netlist,
    spicePresetId: 'dc_bus_ballast',
    continuityLinks: [
      { id: 'sq-1', fromRef: 'PAD3', toRef: 'PAD1', netName: 'SHUNT+/0V', measuredOhm: '0.1', verified: false, layerHint: 'Bottom', notes: 'FAULT-FLAG-01: גשר מקצר חשוד — להסיר!' },
      { id: 'sq-2', fromRef: 'PAD2', toRef: 'D_IN1:A', netName: 'POWER_IN', measuredOhm: '0.2', verified: true, layerHint: 'Bottom', notes: 'כניסת מתח ראשית' },
      { id: 'sq-3', fromRef: 'U_LM5116:SW', toRef: 'L_101:1', netName: 'BUCK_SW', measuredOhm: '0.15', verified: true, layerHint: 'Top', notes: 'מוצא Buck לסליל 100µH' },
      { id: 'sq-4', fromRef: 'J_IO:18', toRef: 'R_STO1:1', netName: 'STO1+', measuredOhm: '0.3', verified: true, layerHint: 'Top', notes: 'כניסת בטיחות STO1+' },
    ],
    buildLayers: buildCrouzetDemoLayers,
    buildDoc: () => CROUZET_80350001_DOC,
    downloadAssets: [
      { fileName: 'SQ75_STO_Input.cir', content: crouzetStoPreset.netlist, label: 'SPICE (.cir)' },
      { fileName: 'SQ75_Spec.json', content: JSON.stringify(CROUZET_80350001_DOC, null, 2), label: 'JSON' },
    ],
  },
  {
    id: 'proj-buck-24to5',
    titleHe: 'ממיר Buck סינכרוני 24V ← 5V / 3A',
    subtitleHe: 'ספק ממותג תעשייתי קומפקטי לבדיקת גליות Ripple, סליל LC וקבלי Low-ESR',
    category: 'power',
    categoryLabelHe: 'ספקי כוח',
    boardSizeMm: '50 × 36 mm',
    layerCount: 4,
    voltageSpec: '9–36 V → 5 V',
    highlightsHe: [
      '4 שכבות Gerber + Excellon נקיות עם אזור אדמת כוח',
      'ניתוח .TRAN של שלב Buck + מסנן 22µH / 220µF',
      'רשימת בדיקה ממוקדת ל-TVS, ESR ודיוק יציאת 5.0V',
    ],
    spiceTitle: '24V → 5V Buck LC Filter (.TRAN)',
    spiceNetlist: BUCK_SPICE,
    continuityLinks: [
      { id: 'bk-l1', fromRef: 'J1:1', toRef: 'U1:VIN', netName: 'VIN_24V', measuredOhm: '0.1', verified: true, layerHint: 'Top', notes: 'כניסת 24V' },
      { id: 'bk-l2', fromRef: 'U1:SW', toRef: 'L1:1', netName: 'SW_NODE', measuredOhm: '0.1', verified: true, layerHint: 'Top', notes: 'מיתוג 100kHz' },
      { id: 'bk-l3', fromRef: 'L1:2', toRef: 'J2:1', netName: 'VOUT_5V', measuredOhm: '0.15', verified: false, layerHint: 'Top', notes: 'יציאת 5V' },
      { id: 'bk-l4', fromRef: 'J1:2', toRef: 'J2:2', netName: 'GND', measuredOhm: '0.08', verified: true, layerHint: 'Bottom', notes: 'מישור אדמה משותף' },
    ],
    buildLayers: () => [
      parseGerberFile('Buck_Edge.gm1', BUCK_EDGE, 'outline'),
      parseGerberFile('Buck_Bot.gbl', BUCK_BOT, 'copper_bottom'),
      parseGerberFile('Buck_Top.gtl', BUCK_TOP, 'copper_top'),
      parseExcellonFile('Buck_Plated.drl', BUCK_DRILL),
    ],
    buildDoc: buildBuckDoc,
    downloadAssets: [
      { fileName: 'Buck_Top.gtl', content: BUCK_TOP, label: 'Gerber (.gtl)' },
      { fileName: 'Buck_Plated.drl', content: BUCK_DRILL, label: 'Drill (.drl)' },
      { fileName: 'Buck_24to5.cir', content: BUCK_SPICE, label: 'SPICE (.cir)' },
    ],
  },
  {
    id: 'proj-canopen-iso',
    titleHe: 'צומת STM32 + CANopen מבודד (2500 VAC)',
    subtitleHe: 'כרטיס תקשורת עם שתי אדמות נפרדות, שנאי DC/DC וסיום Split Termination',
    category: 'comms',
    categoryLabelHe: 'תקשורת מבודדת',
    boardSizeMm: '62 × 44 mm',
    layerCount: 4,
    voltageSpec: '3.3 V / CAN ISO',
    highlightsHe: [
      'מרווח בידוד גלווני ברור בין GND ל-GND_ISO בשכבת הנחושת',
      'ניתוח AC Bode plot לסיום Split Termination (60Ω+60Ω+4.7nF)',
      'בדיקת DRC לווידוא היעדר קצר בין שני צידי הבידוד',
    ],
    spiceTitle: 'Isolated CANopen Split Termination (.AC)',
    spiceNetlist: CAN_SPICE,
    continuityLinks: [
      { id: 'cn-l1', fromRef: 'U1:CAN_TX', toRef: 'U2:TXD', netName: 'CAN_TX_LOGIC', measuredOhm: '0.2', verified: true, layerHint: 'Top', notes: 'צד בקר' },
      { id: 'cn-l2', fromRef: 'U2:CANH', toRef: 'J_CAN:4', netName: 'CAN_H', measuredOhm: '0.3', verified: true, layerHint: 'Top', notes: 'צד מבודד' },
      { id: 'cn-l3', fromRef: 'U2:CANL', toRef: 'J_CAN:5', netName: 'CAN_L', measuredOhm: '0.3', verified: true, layerHint: 'Top', notes: 'צד מבודד' },
      { id: 'cn-l4', fromRef: 'U1:VSS', toRef: 'J_CAN:3', netName: 'ISOLATION_CHECK', measuredOhm: 'OL', verified: false, layerHint: 'Inner', notes: 'חובה לוודא נתק מלא!' },
    ],
    buildLayers: () => [
      parseGerberFile('CAN_Edge.gm1', CAN_EDGE, 'outline'),
      parseGerberFile('CAN_Bot.gbl', CAN_BOT, 'copper_bottom'),
      parseGerberFile('CAN_Top.gtl', CAN_TOP, 'copper_top'),
      parseExcellonFile('CAN_Drill.drl', CAN_DRILL),
    ],
    buildDoc: buildCanDoc,
    downloadAssets: [
      { fileName: 'CAN_Top.gtl', content: CAN_TOP, label: 'Gerber (.gtl)' },
      { fileName: 'CAN_SplitTerm.cir', content: CAN_SPICE, label: 'SPICE (.cir)' },
      { fileName: 'CAN_Spec.json', content: JSON.stringify(buildCanDoc(), null, 2), label: 'JSON' },
    ],
  },
  {
    id: 'proj-hbridge-10a',
    titleHe: 'דרייבר Dual H-Bridge למנועי DC (24V / 10A)',
    subtitleHe: 'דרגת כוח עם 8 MOSFETים, משטחי נחושת עבים ושני נגדי Shunt 5mΩ',
    category: 'motor',
    categoryLabelHe: 'בקרת מנוע',
    boardSizeMm: '68 × 48 mm',
    layerCount: 4,
    voltageSpec: '12–30 V / 10 A',
    highlightsHe: [
      'מערך Power Pours כבד להשוואת מסילות VBUS ו-Shunt Return',
      'סימולציית עומס השראתי + דיודת Flyback וזרם Shunt',
      'BOM תמציתי ומאורגן לאבחון Shoot-through',
    ],
    spiceTitle: 'H-Bridge Shunt & Inductive Load (.TRAN)',
    spiceNetlist: HB_SPICE,
    continuityLinks: [
      { id: 'hb-l1', fromRef: 'Q1:D', toRef: 'Q3:D', netName: 'VBUS_24V', measuredOhm: '0.05', verified: true, layerHint: 'Bottom', notes: 'פס כוח משותף' },
      { id: 'hb-l2', fromRef: 'Q2:S', toRef: 'RS1:1', netName: 'SHUNT_A', measuredOhm: '0.05', verified: true, layerHint: 'Top', notes: 'מוצא גשר A ל-Shunt' },
      { id: 'hb-l3', fromRef: 'RS1:2', toRef: 'J_PWR:2', netName: 'GND', measuredOhm: '0.04', verified: true, layerHint: 'Bottom', notes: 'חזרה לאדמה' },
    ],
    buildLayers: () => [
      parseGerberFile('HB_Edge.gm1', HB_EDGE, 'outline'),
      parseGerberFile('HB_Bot.gbl', HB_BOT, 'copper_bottom'),
      parseGerberFile('HB_Top.gtl', HB_TOP, 'copper_top'),
      parseExcellonFile('HB_Drill.drl', HB_DRILL),
    ],
    buildDoc: buildHBridgeDoc,
    downloadAssets: [
      { fileName: 'HBridge_Top.gtl', content: HB_TOP, label: 'Gerber (.gtl)' },
      { fileName: 'HBridge_Shunt.cir', content: HB_SPICE, label: 'SPICE (.cir)' },
    ],
  },
  {
    id: 'proj-opto-sto',
    titleHe: 'כרטיס מבודד לכניסות 24V ו־STO (TLP293 ×3)',
    subtitleHe: 'שלושה ערוצי בטיחות ומיתוג תעשייתי לסריקת ספי הדלקה ב-DC Sweep',
    category: 'safety',
    categoryLabelHe: 'בטיחות ו-I/O',
    boardSizeMm: '48 × 38 mm',
    layerCount: 3,
    voltageSpec: '0–75 V DC',
    highlightsHe: [
      'פריסת ערוצים מקבילית ונקייה לבדיקות קוטביות ומרווחים',
      'סימולציית DC Sweep (0–48V) לאופטו-קופלר TLP293',
      'אידיאלי לתרגול העלאת קבצים וניתוח BOM/SPICE מהיר',
    ],
    spiceTitle: 'TLP293 Opto Input Threshold (.DC)',
    spiceNetlist: OPTO_SPICE,
    continuityLinks: [
      { id: 'op-l1', fromRef: 'J1:1', toRef: 'R1:1', netName: 'IN_CH1', measuredOhm: '0.1', verified: true, layerHint: 'Top', notes: 'ערוץ 1' },
      { id: 'op-l2', fromRef: 'R2:2', toRef: 'U1:A', netName: 'OPTO1_LED', measuredOhm: '0.1', verified: true, layerHint: 'Top', notes: 'אנודה אופטו' },
    ],
    buildLayers: () => [
      parseGerberFile('Opto_Edge.gm1', OPTO_EDGE, 'outline'),
      parseGerberFile('Opto_Top.gtl', OPTO_TOP, 'copper_top'),
      parseExcellonFile('Opto_Drill.drl', OPTO_DRILL),
    ],
    buildDoc: buildOptoDoc,
    downloadAssets: [
      { fileName: 'Opto_Top.gtl', content: OPTO_TOP, label: 'Gerber (.gtl)' },
      { fileName: 'Opto_STO_Sweep.cir', content: OPTO_SPICE, label: 'SPICE (.cir)' },
      { fileName: 'Opto_BOM.csv', content: 'Designator,Qty,Marking,Description,Package\nU1-U3,3,P293,Toshiba TLP293 Optocoupler,SO4\nR1-R6,6,10k 1%,Input Series Resistor,0805\nD1-D3,3,SMBJ36A,TVS Clamp Diode,SMB\n', label: 'BOM (.csv)' },
    ],
  },
];
