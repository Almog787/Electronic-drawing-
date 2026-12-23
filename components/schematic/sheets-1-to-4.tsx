'use client';

import React from 'react';
import {
  BlockNode,
  ElectrolyticCap,
  GroundSymbol,
  MosfetSymbol,
  NetTag,
  SchematicFrame,
  ShuntResistor,
  WireNet,
  type SheetRenderProps,
} from './primitives';

export function Sheet1SystemBlock(props: SheetRenderProps) {
  const { doc, sheet, selectedNet, selectedComponent, showStatusOverlays, onSelectNet, onNavigateSheet } = props;

  return (
    <SchematicFrame doc={doc} sheet={sheet}>
      <text x={40} y={54} fontSize={14} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
        SYSTEM ARCHITECTURE & SPATIAL ZONING — CROUZET 80350001 V1 (25/48 · IP54 · UL94V0)
      </text>
      <text x={40} y={71} fontSize={10.2} className="fill-slate-500 dark:fill-slate-400">
        הפרדה פיזית בין מישור הכוח למישור הבקרה · מחסומי בידוד CAN ו-STO · מדבקת TEST ICT OK · 79513240-O (2025, N°Sem.: 02)
      </text>

      {/* Power Zone subtle backdrop */}
      <rect x={32} y={88} width={1136} height={240} rx={5} fill="none" stroke="#94a3b8" strokeWidth={1} strokeDasharray="6 4" />
      <text x={44} y={102} fontSize={8.8} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-500 dark:fill-slate-400">
        POWER DOMAIN (Grey thermal paste to aluminum housing · 12.5A label / 15.4A typ · 9–75 VDC)
      </text>

      {/* Silkscreen Warning Barrier between Power and Logic */}
      <g transform="translate(40, 336)">
        <rect x={0} y={0} width={1120} height={18} rx={2} fill="#fef9c3" stroke="#ca8a04" strokeWidth={0.9} />
        <text x={560} y={12.5} textAnchor="middle" fontSize={8.8} fontWeight={700} fontFamily="var(--font-mono)" fill="#854d0e">
          ▲ SILKSCREEN BOUNDARY: HOT SURFACE  ·  ESD SENSITIVE  ·  HIGH VOLTAGE  (Power ↔ Logic Separation) ▲
        </text>
      </g>

      {/* Main Power Path Wires */}
      <WireNet d="M 192 162 L 245 162" net="POWER_IN" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={3} color="#dc2626" label="POWER_IN" labelX={218} labelY={152} />
      <WireNet d="M 435 162 L 495 162" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={3} color="#dc2626" label="DC_BUS" labelX={465} labelY={152} />
      <WireNet d="M 655 162 L 725 162" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={3} color="#dc2626" />
      <WireNet d="M 925 140 L 995 140" net="PHASE_N" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.5} color="#0f172a" label="N (Black)" labelX={960} labelY={132} />
      <WireNet d="M 925 166 L 995 166" net="PHASE_B" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.5} color="#64748b" label="B (White)" labelX={960} labelY={158} />
      <WireNet d="M 925 192 L 995 192" net="PHASE_V" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.5} color="#047857" label="V (Green)" labelX={960} labelY={184} />

      {/* Feedback path: Shunts -> Amp -> MCU */}
      <WireNet d="M 825 228 L 825 276 L 700 276" net="ISENSE_ADC" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#b45309" label="3× U-Shunts Kelvin" labelX={780} labelY={268} />
      <WireNet d="M 520 314 L 520 374" net="ISENSE_ADC" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#b45309" label="ADC" labelX={542} labelY={366} />

      {/* Power -> LD33 -> MCU 3.3V */}
      <WireNet d="M 340 220 L 340 310 L 420 310 L 420 398 L 450 398" net="VDD_3V3" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#047857" label="+3.3V (2× LD33)" labelX={344} labelY={300} />

      {/* Control PWM MCU -> 3-phase inverter */}
      <WireNet d="M 650 404 L 825 404 L 825 228" net="PWM1H" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#2563eb" label="6× PWM (L5101 Drivers)" labelX={742} labelY={396} />

      {/* J3 -> Opto -> MCU */}
      <WireNet d="M 192 412 L 255 412" net="STO_1+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#047857" label="STO1/2" labelX={224} labelY={402} />
      <WireNet d="M 410 412 L 450 412" net="STO_1+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#047857" />

      {/* J2 CAN <-> Iso Transformer <-> MCU */}
      <WireNet d="M 192 536 L 255 536" net="CAN_H" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color="#0369a1" label="CAN_H/L" labelX={224} labelY={526} />
      <WireNet d="M 425 536 L 490 536 L 490 486" net="ECAN1_TX" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#0369a1" label="ECAN1" labelX={460} labelY={526} />

      {/* USB -> MCU */}
      <WireNet d="M 940 536 L 650 536 L 650 486" net="USB_D+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#475569" label="USB D+/D- · 2× 5-pin JST" labelX={795} labelY={526} />

      {/* Encoder + Temp -> MCU */}
      <WireNet d="M 1070 222 L 1070 434 L 650 434" net="ENC_QEI" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} dashed color="#64748b" label="4096 PPR + 3× Thermistors (120°C)" labelX={865} labelY={425} />

      {/* Top Power Blocks */}
      <BlockNode x={40} y={116} w={152} h={98} title="J1 POWER" lines={['M16 3-pin Male', '1: SHUNT +', '2: POWER_IN (9-75V)', '3: 0V (GND_PWR)']} status="VERIFIED" showStatusOverlays={showStatusOverlays} onDoubleClickSheet={2} onNavigateSheet={onNavigateSheet} />
      <BlockNode x={245} y={110} w={190} h={112} title="Input & SMPS Stage" lines={['Pads: 2, V, 3, B, 4, N', '2× D2PAK MOSFET [TBD]', '2× SMC/SMB Diode [TBD]', 'Inductor: 100µH (2224NC)']} status="LIKELY" componentId="Q_IN" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onNavigateSheet(2)} onDoubleClickSheet={2} onNavigateSheet={onNavigateSheet} />
      <BlockNode x={495} y={116} w={160} h={98} title="DC Bus Bank" lines={['3× mO GPD 160µF/100V', '(White silicone glue)', '1× 8GH 10µF/100V']} status="VERIFIED" componentId="C_BULK" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onNavigateSheet(2)} onDoubleClickSheet={2} onNavigateSheet={onNavigateSheet} />
      <BlockNode x={725} y={110} w={200} h={118} title="3-Phase Inverter" lines={['3×2 D2PAK MOSFET [TBD]', 'Brown MLCC Decoupling', '3× L5101 / AM [LIKELY]', '→ Open Sheet 3']} status="LIKELY" componentId="Q_BRIDGE" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onNavigateSheet(3)} onDoubleClickSheet={3} onNavigateSheet={onNavigateSheet} />
      <BlockNode x={995} y={112} w={160} h={110} title="BLDC Stator" lines={['V (Vert / ירוק)', 'B (Blanc / לבן)', 'N (Noir / שחור XLPE)', '3× Thermistor 120°C']} status="VERIFIED" showStatusOverlays={showStatusOverlays} onDoubleClickSheet={3} onNavigateSheet={onNavigateSheet} />

      {/* Current Sensing Block */}
      <BlockNode x={505} y={248} w={195} h={66} title="U-Shunts & Logic" lines={['3× U-Shunts · MRC914', '74LVC08A · QFN/SOIC']} status="LIKELY" componentId="U_ISENSE" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onNavigateSheet(4)} onDoubleClickSheet={4} onNavigateSheet={onNavigateSheet} />

      {/* MCU Core Block */}
      <BlockNode x={450} y={374} w={200} h={112} title="dsPIC33EP512MU810" lines={['TQFP-100 · 234113T', 'TXC 8.00 / SZMQ Crystal', '2× LD33 (E433 / E848)', '4002E / 319JPH [TBD]']} status="VERIFIED" componentId="U_MCU" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onNavigateSheet(5)} onDoubleClickSheet={5} onNavigateSheet={onNavigateSheet} />

      {/* I/O + Opto Blocks */}
      <BlockNode x={40} y={368} w={152} h={94} title="J3 I/O + STO" lines={['M16 18-pin (2×10 PCB)', 'AN_1..2 · INPUT_1..4', 'OUTPUT_1..4 *', 'STO 1± / STO 2±']} status="VERIFIED" showStatusOverlays={showStatusOverlays} onDoubleClickSheet={7} onNavigateSheet={onNavigateSheet} />
      <BlockNode x={255} y={372} w={155} h={84} title="2× TLP293 (Black)" lines={['3750 Vrms STO BARRIER', '235 / P293 BLTB (SO4)', '→ Open Sheet 7']} status="VERIFIED" componentId="U_OPTO" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onNavigateSheet(7)} onDoubleClickSheet={7} onNavigateSheet={onNavigateSheet} />

      {/* CANopen Blocks */}
      <BlockNode x={40} y={494} w={152} h={86} title="J2 CAN (M12)" lines={['Molex 1200708205', 'CiA 303-1 · 1000 kbps', 'Node ID 0x20']} status="VERIFIED" showStatusOverlays={showStatusOverlays} onDoubleClickSheet={6} onNavigateSheet={onNavigateSheet} />
      <BlockNode x={255} y={490} w={170} h={94} title="CAN Isolation" lines={['2500 VAC BARRIER', 'WE 760390014 / ST1839', 'SN6501 [REF-TOPOLOGY]']} status="REF-TOPOLOGY" componentId="T1_WE" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onNavigateSheet(6)} onDoubleClickSheet={6} onNavigateSheet={onNavigateSheet} />

      {/* USB + JST Block */}
      <BlockNode x={940} y={494} w={215} h={86} title="J4 USB & 2× JST" lines={['Micro-USB B (Service)', '2× White 5-pin JST [TBD]', '→ Open Sheet 7']} status="VERIFIED" showStatusOverlays={showStatusOverlays} onDoubleClickSheet={7} onNavigateSheet={onNavigateSheet} />
    </SchematicFrame>
  );
}

export function Sheet2PowerInput(props: SheetRenderProps) {
  const { doc, sheet, selectedNet, selectedComponent, showStatusOverlays, onSelectNet, onSelectComponent } = props;

  return (
    <SchematicFrame doc={doc} sheet={sheet}>
      <text x={40} y={52} fontSize={13.5} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
        POWER INPUT, EDGE PADS (2 / V / 3 / B / 4 / N), 100µH SMPS & DUAL LD33
      </text>

      {/* J1 Connector */}
      <BlockNode x={38} y={108} w={170} h={168} title="J1 (M16 3-Pin Male)" lines={['HUMMEL 7.850.000.000', 'Insert: 7.003.983.101', 'Pin: 7.010.982.001', '', 'Pin 1: SHUNT +', 'Pin 2: POWER_IN (9-75V)', 'Pin 3: 0V (GND_PWR)']} status="VERIFIED" showStatusOverlays={showStatusOverlays} onSelect={() => onSelectNet('POWER_IN')} />

      {/* TBD Continuity dashed links J1 -> Edge Pads */}
      <WireNet d="M 208 200 L 250 200 L 250 136 L 284 136" net="SHUNT_PLUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} dashed color="#b45309" label="TBD" labelX={236} labelY={162} />
      <WireNet d="M 208 220 L 260 220 L 260 196 L 284 196" net="POWER_IN" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} dashed color="#dc2626" label="TBD" labelX={268} labelY={214} />
      <WireNet d="M 208 240 L 284 250" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} dashed color="#0f172a" />

      {/* Physical PCB Edge Pads Strip — Exact Order From Photos */}
      <g>
        <rect x={284} y={96} width={118} height={260} rx={4} className="fill-slate-100/90 dark:fill-slate-800/70 stroke-slate-500" strokeWidth={1.2} strokeDasharray="5 3" />
        <text x={343} y={111} textAnchor="middle" fontSize={8.5} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-600 dark:fill-slate-300">
          PCB EDGE ORDER
        </text>

        {/* Pad 2 (below V) */}
        <circle cx={312} cy={136} r={11} fill="#fff" stroke="#475569" strokeWidth={2} className="cursor-pointer" onClick={() => onSelectNet('PAD_2')} />
        <text x={312} y={140} textAnchor="middle" fontSize={10} fontWeight={700} fontFamily="var(--font-mono)" fill="#0f172a">2</text>
        <text x={330} y={139} fontSize={8.3} fontFamily="var(--font-mono)" className="fill-slate-700 dark:fill-slate-200">pad / below V</text>

        {/* Pad 3 (between V & B) */}
        <circle cx={312} cy={196} r={11} fill="#fff" stroke="#475569" strokeWidth={2} className="cursor-pointer" onClick={() => onSelectNet('PAD_3')} />
        <text x={312} y={200} textAnchor="middle" fontSize={10} fontWeight={700} fontFamily="var(--font-mono)" fill="#0f172a">3</text>
        <text x={330} y={199} fontSize={8.3} fontFamily="var(--font-mono)" className="fill-slate-700 dark:fill-slate-200">between V↔B</text>

        {/* Pad 4 (plated through-hole between B & N) */}
        <circle cx={312} cy={250} r={11} fill="#fef3c7" stroke="#b45309" strokeWidth={2} className="cursor-pointer" onClick={() => onSelectNet('PAD_4')} />
        <text x={312} y={254} textAnchor="middle" fontSize={10} fontWeight={700} fontFamily="var(--font-mono)" fill="#78350f">4</text>
        <text x={330} y={249} fontSize={8} fontFamily="var(--font-mono)" className="fill-slate-700 dark:fill-slate-200">plated hole</text>
        <text x={330} y={260} fontSize={7.6} fontFamily="var(--font-mono)" className="fill-slate-500 dark:fill-slate-400">between B↔N</text>

        {/* Unmarked pad above N / Chassis GND */}
        <circle cx={312} cy={308} r={11} fill="#fff" stroke="#475569" strokeWidth={2} className="cursor-pointer" onClick={() => onSelectNet('PAD_N_GND')} />
        <text x={312} y={312} textAnchor="middle" fontSize={9.2} fontWeight={700} fontFamily="var(--font-mono)" fill="#0f172a">Ø</text>
        <text x={330} y={305} fontSize={8} fontFamily="var(--font-mono)" className="fill-slate-700 dark:fill-slate-200">unmarked pad</text>
        <text x={330} y={317} fontSize={7.6} fontFamily="var(--font-mono)" fill="#a16207">⏚ chassis hole</text>

        <text x={343} y={343} textAnchor="middle" fontSize={7.6} fontFamily="var(--font-mono)" className="fill-slate-500 dark:fill-slate-400">
          2 · V · 3 · B · 4 · N · Ø · ⏚
        </text>
      </g>

      {/* Main Rails from Edge Strip */}
      <WireNet d="M 402 136 L 442 136" net="SHUNT_PLUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} dashed color="#b45309" />
      <WireNet d="M 402 196 L 442 196" net="POWER_IN" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={3} color="#dc2626" />
      <WireNet d="M 402 308 L 432 308 L 432 496 L 960 496" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.8} color="#0f172a" label="GND_PWR (0V)" labelX={580} labelY={488} />

      {/* Protection MOSFETs + Diodes */}
      <rect x={442} y={96} width={238} height={212} rx={4} fill="none" stroke="#64748b" strokeWidth={1.3} strokeDasharray="6 4" />
      <text x={450} y={113} fontSize={8.8} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-600 dark:fill-slate-300">
        [TBD] Thermal Paste (2× D2PAK + 2× SMC/SMB)
      </text>
      <MosfetSymbol x={492} y={160} label="Q_IN1" sublabel="Near V [TBD]" onClick={() => onSelectComponent('Q_IN')} />
      <MosfetSymbol x={492} y={248} label="Q_IN2" sublabel="Near N [TBD]" onClick={() => onSelectComponent('Q_IN')} />

      <BlockNode x={578} y={134} w={92} h={54} title="D_IN1" lines={['SMC/SMB', 'TVS / Diode']} status="TBD" componentId="Q_IN" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onSelectComponent('Q_IN')} />
      <BlockNode x={578} y={222} w={92} h={54} title="D_IN2" lines={['SMC/SMB', 'Input Diode']} status="TBD" componentId="Q_IN" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onSelectComponent('Q_IN')} />

      {/* DC_BUS Rail */}
      <WireNet d="M 680 236 L 910 236" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={3.2} color="#dc2626" label="DC_BUS → Sheet 3" labelX={795} labelY={224} />
      <NetTag x={910} y={236} net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} />

      {/* DC-Bus Capacitor Bank */}
      <text x={718} y={272} fontSize={9.4} fontWeight={700} fontFamily="var(--font-mono)" className="fill-emerald-700 dark:fill-emerald-400">
        DC-BUS BANK (mO GPD / 8GH · Silicone) [VERIFIED]
      </text>
      <WireNet d="M 712 236 L 712 320" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#dc2626" />
      <WireNet d="M 786 236 L 786 320" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#dc2626" />
      <WireNet d="M 860 236 L 860 320" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#dc2626" />
      <WireNet d="M 934 236 L 934 320" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#dc2626" />

      <ElectrolyticCap x={712} y={344} label="C_BULK1" value="160µF/100V" />
      <ElectrolyticCap x={786} y={344} label="C_BULK2" value="160µF/100V" />
      <ElectrolyticCap x={860} y={344} label="C_BULK3" value="160µF/100V" />
      <ElectrolyticCap x={934} y={344} label="C_BULK4" value="10µF/100V" />

      <WireNet d="M 712 368 L 712 496" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#0f172a" />
      <WireNet d="M 786 368 L 786 496" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#0f172a" />
      <WireNet d="M 860 368 L 860 496" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#0f172a" />
      <WireNet d="M 934 368 L 934 496" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#0f172a" />

      {/* Internal Logic & Driver Supply */}
      <BlockNode x={470} y={366} w={185} h={84} title="SMPS + L_PWR" lines={['Grey shielded inductor', '100 µH (2224NC)', 'Internal DC-DC [VERIFIED]']} status="VERIFIED" componentId="L_PWR" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onSelectComponent('L_PWR')} />
      <WireNet d="M 655 408 L 712 408" net="VDRV_TBD" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} dashed color="#64748b" />

      <BlockNode x={990} y={310} w={162} h={78} title="LD33 / E433" lines={['Controller Side (SOT-223)', 'ST 3.3V LDO Regulator']} status="VERIFIED" componentId="U_LDO" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onSelectComponent('U_LDO')} />
      <BlockNode x={990} y={402} w={162} h={78} title="LD33 / E848" lines={['Power Side (SOT-223)', 'ST 3.3V LDO Regulator']} status="VERIFIED" componentId="U_LDO_PWR" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onSelectComponent('U_LDO_PWR')} />
      <WireNet d="M 934 350 L 990 350" net="VDRV_TBD" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} dashed color="#64748b" />
      <NetTag x={1070} y={282} net="VDD_3V3" selectedNet={selectedNet} onSelectNet={onSelectNet} />
      <WireNet d="M 1070 292 L 1070 310" net="VDD_3V3" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#047857" />

      <GroundSymbol x={432} y={496} />
      <GroundSymbol x={960} y={496} />

      {/* Clean controller-side SOIC-8 & continuity note */}
      <BlockNode x={38} y={392} w={210} h={84} title="U_EDGE_SO8 [TBD]" lines={['Clean black SOIC-8', 'Controller side near N/4', 'Verify marking macro']} status="TBD" componentId="U_EDGE_SO8" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onSelectComponent('U_EDGE_SO8')} />

      <g transform="translate(38, 508)">
        <rect x={0} y={0} width={368} height={64} rx={3} className="fill-slate-50 dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth={1} />
        <text x={12} y={21} fontSize={9.2} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-800 dark:fill-slate-200">
          External Recommendations (Manual):
        </text>
        <text x={12} y={40} fontSize={8.8} fontFamily="var(--font-mono)" className="fill-slate-600 dark:fill-slate-400">
          Fuse UL248-5 · Ext Cap 1000 µF/A · R_BALLAST ~2.2 Ω
        </text>
        <text x={12} y={55} fontSize={8.2} fontFamily="var(--font-mono)" className="fill-slate-500 dark:fill-slate-400">
          Edge pads continuity J1↔2/3/4/Ø marked [TBD] for netlist closure.
        </text>
      </g>
    </SchematicFrame>
  );
}

export function Sheet3InverterBridge(props: SheetRenderProps) {
  const { doc, sheet, selectedNet, selectedComponent, showStatusOverlays, onSelectNet, onSelectComponent, onNavigateSheet } = props;

  const phases = [
    { idx: 1, x: 360, driver: 'U_DRV1', qh: 'Q_VH', ql: 'Q_VL', shunt: 'R_SH1', pwmH: 'PWM3H', pwmL: 'PWM3L', phaseNet: 'PHASE_V', phaseLabel: 'V (Vert / ירוק)', phaseColor: '#047857', shuntNet: 'SHUNT_A_K' },
    { idx: 2, x: 640, driver: 'U_DRV2', qh: 'Q_BH', ql: 'Q_BL', shunt: 'R_SH2', pwmH: 'PWM2H', pwmL: 'PWM2L', phaseNet: 'PHASE_B', phaseLabel: 'B (Blanc / לבן)', phaseColor: '#64748b', shuntNet: 'SHUNT_B_K' },
    { idx: 3, x: 920, driver: 'U_DRV3', qh: 'Q_NH', ql: 'Q_NL', shunt: 'R_SH3', pwmH: 'PWM1H', pwmL: 'PWM1L', phaseNet: 'PHASE_N', phaseLabel: 'N (Noir / שחור)', phaseColor: '#0f172a', shuntNet: 'SHUNT_C_K' },
  ];

  return (
    <SchematicFrame doc={doc} sheet={sheet}>
      <text x={40} y={54} fontSize={13.5} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
        3-PHASE INVERTER MATRIX (3×2 D2PAK), MLCC DECOUPLING & L5101 / AM DRIVERS
      </text>
      <text x={40} y={71} fontSize={9.6} className="fill-slate-500 dark:fill-slate-400">
        קבלי MLCC חומים בין העמודות לסינון מיתוג · שדות Thermal & Current Vias · פדי V (ירוק), B (לבן), N (שחור XLPE)
      </text>

      {/* Top DC_BUS Rail */}
      <NetTag x={60} y={108} net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} />
      <WireNet d="M 140 108 L 930 108" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={3.2} color="#dc2626" label="DC_BUS (9–75 VDC)" labelX={230} labelY={98} />

      {/* VDRV_TBD Supply hint */}
      <NetTag x={60} y={144} net="VDRV_TBD" selectedNet={selectedNet} onSelectNet={onSelectNet} />
      <WireNet d="M 164 144 L 835 144" net="VDRV_TBD" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} dashed color="#64748b" />

      {/* Brown MLCC Decoupling Caps between columns */}
      {[498, 778].map((cx) => (
        <g key={cx} transform={`translate(${cx}, 168)`}>
          <rect x={-14} y={-28} width={28} height={56} rx={3} fill="#fef3c7" stroke="#92400e" strokeWidth={1} strokeDasharray="3 2" />
          <text x={0} y={-10} textAnchor="middle" fontSize={7.8} fontWeight={700} fontFamily="var(--font-mono)" fill="#92400e">MLCC</text>
          <line x1={-7} y1={2} x2={7} y2={2} stroke="#78350f" strokeWidth={2} />
          <line x1={-7} y1={8} x2={7} y2={8} stroke="#78350f" strokeWidth={2} />
          <text x={0} y={21} textAnchor="middle" fontSize={6.8} fontFamily="var(--font-mono)" fill="#92400e">TBD</text>
        </g>
      ))}

      {/* Bottom GND_PWR Rail */}
      <WireNet d="M 160 548 L 960 548" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={3} color="#0f172a" label="GND_PWR (0V)" labelX={250} labelY={568} />
      <GroundSymbol x={160} y={548} />

      {phases.map((p) => (
        <g key={p.idx}>
          <BlockNode
            x={p.x - 185}
            y={238}
            w={128}
            h={106}
            title={p.driver}
            lines={['21L9 / L5101 / AM', 'LM5101B?', 'SOIC-8 (vertical)', 'Boot + R_G [TBD]']}
            status="LIKELY"
            componentId={p.driver}
            selectedComponent={selectedComponent}
            showStatusOverlays={showStatusOverlays}
            onSelect={() => onSelectComponent(p.driver)}
          />

          <NetTag x={p.x - 196} y={272} net={p.pwmH} selectedNet={selectedNet} onSelectNet={onSelectNet} align="right" />
          <WireNet d={`M ${p.x - 196} 272 L ${p.x - 185} 272`} net={p.pwmH} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#2563eb" />
          <NetTag x={p.x - 196} y={310} net={p.pwmL} selectedNet={selectedNet} onSelectNet={onSelectNet} align="right" />
          <WireNet d={`M ${p.x - 196} 310 L ${p.x - 185} 310`} net={p.pwmL} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#2563eb" />

          <WireNet d={`M ${p.x - 120} 144 L ${p.x - 120} 238`} net="VDRV_TBD" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.2} dashed color="#64748b" />
          <WireNet d={`M ${p.x + 10} 108 L ${p.x + 10} 166`} net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color="#dc2626" />

          <MosfetSymbol x={p.x} y={194} label={p.qh} sublabel="D2PAK [TBD]" onClick={() => onSelectComponent('Q_BRIDGE')} />
          <WireNet d={`M ${p.x - 57} 260 L ${p.x - 42} 260 L ${p.x - 42} 194 L ${p.x - 28} 194`} net={p.pwmH} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.5} color="#2563eb" />

          <WireNet d={`M ${p.x + 10} 222 L ${p.x + 10} 352`} net={p.phaseNet} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.8} color={p.phaseColor} />
          <circle cx={p.x + 10} cy={292} r={4.5} fill={p.phaseColor} />
          <WireNet d={`M ${p.x + 10} 292 L ${p.x + 95} 292`} net={p.phaseNet} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={3} color={p.phaseColor} label={p.phaseLabel} labelX={p.x + 56} labelY={282} />
          <circle cx={p.x + 95} cy={292} r={7} fill="#ffffff" stroke={p.phaseColor} strokeWidth={2.2} className="cursor-pointer" onClick={() => onSelectNet(p.phaseNet)} />
          <text x={p.x + 95} y={295} textAnchor="middle" fontSize={8.5} fontWeight={700} fill={p.phaseColor}>
            {p.idx === 1 ? 'V' : p.idx === 2 ? 'B' : 'N'}
          </text>

          <MosfetSymbol x={p.x} y={380} label={p.ql} sublabel="D2PAK [TBD]" onClick={() => onSelectComponent('Q_BRIDGE')} />
          <WireNet d={`M ${p.x - 57} 320 L ${p.x - 42} 320 L ${p.x - 42} 380 L ${p.x - 28} 380`} net={p.pwmL} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.5} color="#2563eb" />

          <WireNet d={`M ${p.x + 10} 408 L ${p.x + 10} 458`} net={p.shuntNet} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#b45309" />
          <ShuntResistor x={p.x + 10} y={480} label={p.shunt} onClick={() => onNavigateSheet(4)} />
          <WireNet d={`M ${p.x + 10} 502 L ${p.x + 10} 548`} net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color="#0f172a" />

          <WireNet d={`M ${p.x + 2} 468 L ${p.x - 40} 468`} net={p.shuntNet} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.3} dashed color="#b45309" />
          <NetTag x={p.x - 40} y={468} net={p.shuntNet} selectedNet={selectedNet} onSelectNet={onSelectNet} align="right" />
        </g>
      ))}
    </SchematicFrame>
  );
}

export function Sheet4CurrentSensing(props: SheetRenderProps) {
  const { doc, sheet, selectedNet, selectedComponent, showStatusOverlays, onSelectNet, onSelectComponent } = props;

  return (
    <SchematicFrame doc={doc} sheet={sheet}>
      <text x={40} y={54} fontSize={14} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
        CURRENT SENSING (3× U-SHUNTS), ST MRC914, QFN/SOIC & 74LVC08A
      </text>

      <text x={70} y={102} fontSize={10.5} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-700 dark:fill-slate-300">
        3× U-Shaped Copper Shunts (Power Side)
      </text>

      <ShuntResistor x={130} y={168} label="R_SH1 (V / Green)" onClick={() => onSelectNet('SHUNT_A_K')} />
      <ShuntResistor x={130} y={308} label="R_SH2 (B / White)" onClick={() => onSelectNet('SHUNT_B_K')} />
      <ShuntResistor x={130} y={448} label="R_SH3 (N / Black)" onClick={() => onSelectNet('SHUNT_C_K')} />

      <WireNet d="M 130 146 L 440 146 L 440 220 L 520 220" net="SHUNT_A_K" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#b45309" label="SHUNT_A_K (Kelvin)" labelX={310} labelY={138} />
      <WireNet d="M 130 190 L 420 190 L 420 245 L 520 245" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#0f172a" />

      <WireNet d="M 130 286 L 520 286" net="SHUNT_B_K" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#b45309" label="SHUNT_B_K (Kelvin)" labelX={310} labelY={278} />
      <WireNet d="M 130 330 L 400 330 L 400 310 L 520 310" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#0f172a" />

      <WireNet d="M 130 426 L 440 426 L 440 356 L 520 356" net="SHUNT_C_K" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#b45309" label="SHUNT_C_K (Kelvin)" labelX={310} labelY={418} />
      <WireNet d="M 130 470 L 460 470 L 460 380 L 520 380" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#0f172a" />

      <GroundSymbol x={130} y={505} />
      <WireNet d="M 130 470 L 130 505" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} color="#0f172a" />

      <BlockNode
        x={520}
        y={192}
        w={250}
        h={218}
        title="U_ISENSE — MRC914"
        lines={[
          'ST Microelectronics · TSSOP-14',
          'Marking: 9ZB1 / 334I / MRC914',
          'Quad Op-Amp [LIKELY: TSV914]',
          '',
          '• Gain resistors [TBD]',
          '• Filter caps [TBD]',
          '• Offset cal: CANopen 0x22A0–A3',
          '• Supply: +3.3V from LD33',
        ]}
        status="LIKELY"
        componentId="U_ISENSE"
        selectedComponent={selectedComponent}
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('U_ISENSE')}
      />
      <WireNet d="M 645 144 L 645 192" net="VDD_3V3" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#047857" />
      <NetTag x={612} y={132} net="VDD_3V3" selectedNet={selectedNet} onSelectNet={onSelectNet} />

      <WireNet d="M 770 262 L 940 262" net="ISENSE_ADC" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.4} color="#2563eb" label="ISENSE_A / B / C → ANx" labelX={852} labelY={252} />
      <WireNet d="M 770 302 L 940 302" net="ISENSE_ADC" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.4} color="#2563eb" />
      <WireNet d="M 770 342 L 940 342" net="ISENSE_ADC" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.4} color="#2563eb" />
      <NetTag x={940} y={302} net="ISENSE_ADC" selectedNet={selectedNet} onSelectNet={onSelectNet} />

      {/* Components Observed on Power Side Below Shunts */}
      <text x={240} y={528} fontSize={9.6} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-700 dark:fill-slate-300">
        Verified Power-Side ICs Adjacent to Shunts &amp; TTE2 / TTEMLB-A / E85416 / 94V-0:
      </text>

      <BlockNode x={240} y={542} w={215} h={78} title="U_SH1..3 [TBD]" lines={['3× Clean QFN / SOIC-8', 'Directly behind V/B/N shunts', 'Conformal coated']} status="TBD" componentId="U_SH_QFN" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onSelectComponent('U_SH_QFN')} />
      <BlockNode x={475} y={542} w={215} h={78} title="U_SH_IC [TBD]" lines={['Mid-right QFN packages', 'Near TTE2 / E85416 silkscreen', 'Role [TBD]']} status="TBD" componentId="U_SH_IC" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onSelectComponent('U_SH_IC')} />
      <BlockNode x={710} y={542} w={215} h={78} title="U_LOGIC — 74LVC08A" lines={['NXP Quad 2-Input AND', 'TSSOP-14 (bottom-right corner)', 'Exact net role [TBD]']} status="VERIFIED" componentId="U_LOGIC" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onSelectComponent('U_LOGIC')} />
      <BlockNode x={945} y={542} w={205} h={78} title="U_LDO_P — LD33" lines={['ST LD33 / E848 (SOT-223)', 'Power-side top-right corner', '3.3V LDO [VERIFIED]']} status="VERIFIED" componentId="U_LDO_PWR" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onSelectComponent('U_LDO_PWR')} />
    </SchematicFrame>
  );
}
