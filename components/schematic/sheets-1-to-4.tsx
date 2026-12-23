'use client';

import React from 'react';
import {
  BlockNode,
  CapSymbol,
  DiodeSymbol,
  ElectrolyticCap,
  FaultFlagMarker,
  GroundSymbol,
  InductorSymbol,
  MosfetSymbol,
  NetTag,
  ResistorSymbol,
  SchematicFrame,
  ShuntResistor,
  TvsSymbol,
  WireNet,
  type SheetRenderProps,
} from './primitives';

export function Sheet1SystemBlock(props: SheetRenderProps) {
  const {
    doc,
    sheet,
    selectedNet,
    selectedComponent,
    showStatusOverlays,
    showFaultFlags,
    onSelectNet,
    onSelectComponent,
    onNavigateSheet,
  } = props;

  return (
    <SchematicFrame doc={doc} sheet={sheet}>
      <text x={40} y={54} fontSize={14} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
        SYSTEM ARCHITECTURE &amp; SPATIAL ZONING — CROUZET 80350001 V1 (25/48 · IP54 · UL94V0)
      </text>
      <text x={40} y={71} fontSize={10.2} className="fill-slate-500 dark:fill-slate-400">
        הפרדה פיזית בין כוח לבקרה · מיפוי מלא של נגדים (22R0, 10R0, 1004, 6R80), דיודות ו-TVS · מוקד כשל ראשי: Enable / STO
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
      <WireNet d="M 825 228 L 825 276 L 700 276" net="ISENSE_ADC" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#b45309" label="3× U-Shunts + R_K1..12" labelX={766} labelY={268} />
      <WireNet d="M 520 314 L 520 374" net="ISENSE_ADC" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#b45309" label="ADC" labelX={542} labelY={366} />

      {/* Power -> LD33 -> MCU 3.3V */}
      <WireNet d="M 340 222 L 340 310 L 420 310 L 420 398 L 450 398" net="VDD_3V3" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#047857" label="+3.3V (2× LD33)" labelX={344} labelY={300} />

      {/* Control PWM MCU -> 3-phase inverter */}
      <WireNet d="M 650 404 L 825 404 L 825 228" net="PWM1H" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#2563eb" label="6× PWM → 6× 22R0 / 3× 10R0" labelX={742} labelY={396} />

      {/* J3 -> Opto -> MCU */}
      <WireNet d="M 192 426 L 245 426" net="STO_1+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color={showFaultFlags ? '#b91c1c' : '#047857'} label="STO1/2" labelX={218} labelY={417} />
      <WireNet d="M 420 426 L 450 426" net="STO_1+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color={showFaultFlags ? '#b91c1c' : '#047857'} />

      {/* J2 CAN <-> Iso Transformer <-> MCU */}
      <WireNet d="M 192 544 L 255 544" net="CAN_H" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color="#0369a1" label="CAN_H/L" labelX={224} labelY={534} />
      <WireNet d="M 425 544 L 490 544 L 490 486" net="ECAN1_TX" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#0369a1" label="ECAN1" labelX={460} labelY={534} />

      {/* USB -> MCU */}
      <WireNet d="M 940 544 L 650 544 L 650 486" net="USB_D+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#475569" label="USB D+/D- · R_MCU1..8 · 2× JST" labelX={795} labelY={534} />

      {/* Encoder + Temp -> MCU */}
      <WireNet d="M 1070 222 L 1070 434 L 650 434" net="ENC_QEI" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} dashed color="#64748b" label="4096 PPR + 3× Thermistors (120°C)" labelX={865} labelY={425} />

      {/* Top Power Blocks */}
      <BlockNode x={40} y={116} w={152} h={98} title="J1 POWER" lines={['M16 3-pin Male', '1: SHUNT +', '2: POWER_IN (9-75V)', '3: 0V (GND_PWR)']} status="VERIFIED" showStatusOverlays={showStatusOverlays} onDoubleClickSheet={2} onNavigateSheet={onNavigateSheet} />
      <BlockNode x={245} y={110} w={190} h={112} title="Input & SMPS Stage" lines={['Pads: 2, V, 3, B, 4, N, Ø', '2× D2PAK · 2× SMC/SMB', 'R_EDGE_1M: 1004 (1 MΩ)', 'Inductor: 100µH (2224NC)']} status={showFaultFlags ? 'FAULT' : 'LIKELY'} componentId="Q_IN" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onNavigateSheet(2)} onDoubleClickSheet={2} onNavigateSheet={onNavigateSheet} />
      <BlockNode x={495} y={116} w={160} h={98} title="DC Bus Bank" lines={['3× mO GPD 160µF/100V', '(White silicone glue)', '1× 8GH 10µF/100V', '+ C_TANT SMD']} status="VERIFIED" componentId="C_BULK" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onNavigateSheet(2)} onDoubleClickSheet={2} onNavigateSheet={onNavigateSheet} />
      <BlockNode x={725} y={110} w={200} h={118} title="3-Phase Inverter" lines={['3×2 D2PAK · Brown MLCC', '3× L5101 / AM [LIKELY]', '6× 22R0 · 3× 10R0', '3× D_BOOT · → Sheet 3']} status="LIKELY" componentId="Q_BRIDGE" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onNavigateSheet(3)} onDoubleClickSheet={3} onNavigateSheet={onNavigateSheet} />
      <BlockNode x={995} y={112} w={160} h={110} title="BLDC Stator" lines={['V (Vert / ירוק)', 'B (Blanc / לבן)', 'N (Noir / שחור XLPE)', '3× Thermistor 120°C']} status="VERIFIED" showStatusOverlays={showStatusOverlays} onDoubleClickSheet={3} onNavigateSheet={onNavigateSheet} />

      {/* Current Sensing Block */}
      <BlockNode x={488} y={244} w={212} h={74} title="U-Shunts & Resistor Banks" lines={['3× U-Shunts · R_K1..12 · L2J7', 'MRC914 · R_PWR_MID1..8', 'R_IN_BANK1..6 · 74LVC08A']} status="LIKELY" componentId="U_ISENSE" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onNavigateSheet(4)} onDoubleClickSheet={4} onNavigateSheet={onNavigateSheet} />

      {/* MCU Core Block */}
      <BlockNode x={450} y={374} w={200} h={112} title="dsPIC33EP512MU810" lines={['TQFP-100 · 234113T', 'TXC 8.00 / SZMQ + C_Y1/2', 'R_MCU1..8 · L_AUX', '4002E / 319JPH [TBD]']} status="VERIFIED" componentId="U_MCU" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onNavigateSheet(5)} onDoubleClickSheet={5} onNavigateSheet={onNavigateSheet} />

      {/* I/O + Opto Blocks */}
      <BlockNode x={40} y={374} w={152} h={98} title="J3 I/O + Enable" lines={['M16 18-pin (2×10 PCB)', 'AN_1..2 · INPUT_1..4', 'OUTPUT_1..4 *', 'STO 1± / STO 2±']} status="VERIFIED" showStatusOverlays={showStatusOverlays} onDoubleClickSheet={7} onNavigateSheet={onNavigateSheet} />
      <BlockNode x={245} y={376} w={175} h={96} title="Enable / STO Stage" lines={['2× TLP293 (P293 BLTB)', 'D_STO1/2 · TVS_STO1/2', 'R_STO1/2_S & Pull-Up', '→ Open Sheet 7']} status={showFaultFlags ? 'FAULT' : 'VERIFIED'} componentId="U_OPTO" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onNavigateSheet(7)} onDoubleClickSheet={7} onNavigateSheet={onNavigateSheet} />

      {/* CANopen Blocks */}
      <BlockNode x={40} y={502} w={152} h={86} title="J2 CAN (M12)" lines={['Molex 1200708205', 'CiA 303-1 · 1000 kbps', 'Node ID 0x20']} status="VERIFIED" showStatusOverlays={showStatusOverlays} onDoubleClickSheet={6} onNavigateSheet={onNavigateSheet} />
      <BlockNode x={255} y={498} w={170} h={94} title="CAN Isolation" lines={['2500 VAC BARRIER', 'WE 760390014 · 6R80', 'Schottky + SN6501 [REF]']} status="REF-TOPOLOGY" componentId="T1_WE" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onNavigateSheet(6)} onDoubleClickSheet={6} onNavigateSheet={onNavigateSheet} />

      {/* USB + JST Block */}
      <BlockNode x={940} y={502} w={215} h={86} title="J4 USB & 2× JST" lines={['Micro-USB B + ESD TVS', '2× White 5-pin JST [TBD]', '→ Open Sheet 7']} status="VERIFIED" showStatusOverlays={showStatusOverlays} onDoubleClickSheet={7} onNavigateSheet={onNavigateSheet} />

      {/* Real Field Failure Callouts (gated by showFaultFlags) */}
      <FaultFlagMarker
        x={245}
        y={228}
        label="INPUT-DIN-03"
        sublabel="D_IN1/2 Diode / TVS"
        show={showFaultFlags}
        onClick={() => onNavigateSheet(2)}
      />
      <FaultFlagMarker
        x={444}
        y={584}
        label="ENABLE-OPTO-01"
        sublabel="TLP293 Burnout (STO)"
        show={showFaultFlags}
        onClick={() => {
          onSelectComponent('U_OPTO');
          onNavigateSheet(7);
        }}
      />
      <FaultFlagMarker
        x={634}
        y={584}
        label="ENABLE-TVS-02"
        sublabel="D_STO / TVS_STO Short"
        show={showFaultFlags}
        onClick={() => {
          onSelectComponent('TVS_STO');
          onNavigateSheet(7);
        }}
      />
    </SchematicFrame>
  );
}

export function Sheet2PowerInput(props: SheetRenderProps) {
  const {
    doc,
    sheet,
    selectedNet,
    selectedComponent,
    showStatusOverlays,
    showFaultFlags,
    onSelectNet,
    onSelectComponent,
  } = props;

  return (
    <SchematicFrame doc={doc} sheet={sheet}>
      <text x={40} y={52} fontSize={13.5} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
        POWER INPUT, DIODES/TVS (D_IN1/2), R_EDGE_1M (1004), 100µH SMPS &amp; DUAL LD33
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

        <circle cx={312} cy={136} r={11} fill="#fff" stroke="#475569" strokeWidth={2} className="cursor-pointer" onClick={() => onSelectNet('PAD_2')} />
        <text x={312} y={140} textAnchor="middle" fontSize={10} fontWeight={700} fontFamily="var(--font-mono)" fill="#0f172a">2</text>
        <text x={330} y={139} fontSize={8.3} fontFamily="var(--font-mono)" className="fill-slate-700 dark:fill-slate-200">pad / below V</text>

        <circle cx={312} cy={196} r={11} fill="#fff" stroke="#475569" strokeWidth={2} className="cursor-pointer" onClick={() => onSelectNet('PAD_3')} />
        <text x={312} y={200} textAnchor="middle" fontSize={10} fontWeight={700} fontFamily="var(--font-mono)" fill="#0f172a">3</text>
        <text x={330} y={199} fontSize={8.3} fontFamily="var(--font-mono)" className="fill-slate-700 dark:fill-slate-200">between V↔B</text>

        <circle cx={312} cy={250} r={11} fill="#fef3c7" stroke="#b45309" strokeWidth={2} className="cursor-pointer" onClick={() => onSelectNet('PAD_4')} />
        <text x={312} y={254} textAnchor="middle" fontSize={10} fontWeight={700} fontFamily="var(--font-mono)" fill="#78350f">4</text>
        <text x={330} y={249} fontSize={8} fontFamily="var(--font-mono)" className="fill-slate-700 dark:fill-slate-200">plated hole</text>
        <text x={330} y={260} fontSize={7.6} fontFamily="var(--font-mono)" className="fill-slate-500 dark:fill-slate-400">between B↔N</text>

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
      <WireNet d="M 402 308 L 432 308 L 432 522 L 990 522" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.8} color="#0f172a" label="GND_PWR (0V)" labelX={580} labelY={514} />

      {/* Protection MOSFETs + Real Diode / TVS Symbols */}
      <rect
        x={442}
        y={92}
        width={254}
        height={226}
        rx={4}
        fill={showFaultFlags ? '#fef2f2' : 'none'}
        fillOpacity={0.35}
        stroke={showFaultFlags ? '#b91c1c' : '#64748b'}
        strokeWidth={showFaultFlags ? 1.6 : 1.3}
        strokeDasharray="6 4"
      />
      <text x={450} y={109} fontSize={8.5} fontWeight={700} fontFamily="var(--font-mono)" fill={showFaultFlags ? '#991b1b' : '#475569'}>
        Input Protection: 2× D2PAK + 2× SMC/SMB Diode/TVS
      </text>

      <MosfetSymbol x={492} y={158} label="Q_IN1" sublabel="Near V [TBD]" onClick={() => onSelectComponent('Q_IN')} />
      <MosfetSymbol x={492} y={248} label="Q_IN2" sublabel="Near N [TBD]" onClick={() => onSelectComponent('Q_IN')} />

      {/* D_IN1 (Series / Reverse Polarity Diode Symbol) */}
      <WireNet d="M 538 158 L 584 158" net="POWER_IN" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#dc2626" />
      <DiodeSymbol
        x={600}
        y={158}
        label="D_IN1"
        value="SMC/SMB [TBD]"
        direction="right"
        highlighted={showFaultFlags}
        onClick={() => onSelectComponent('Q_IN')}
      />
      <WireNet d="M 616 158 L 696 158 L 696 226" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color="#dc2626" />

      {/* D_IN2 (TVS Clamp to GND_PWR) */}
      <WireNet d="M 652 226 L 652 242" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} color="#dc2626" />
      <TvsSymbol
        x={652}
        y={260}
        label="D_IN2"
        value="TVS [TBD]"
        highlighted={showFaultFlags}
        onClick={() => onSelectComponent('Q_IN')}
      />
      <WireNet d="M 652 278 L 652 318" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.5} dashed color="#0f172a" />

      <FaultFlagMarker
        x={498}
        y={52}
        label="INPUT-DIN-03"
        sublabel="Check D_IN1/2 Diode Mode"
        show={showFaultFlags}
        onClick={() => onSelectComponent('Q_IN')}
      />

      {/* DC_BUS Rail */}
      <WireNet d="M 696 226 L 946 226" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={3.2} color="#dc2626" label="DC_BUS → Sheet 3" labelX={820} labelY={214} />
      <NetTag x={946} y={226} net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} />

      {/* DC-Bus Capacitor Bank */}
      <text x={718} y={258} fontSize={9.2} fontWeight={700} fontFamily="var(--font-mono)" className="fill-emerald-700 dark:fill-emerald-400">
        DC-BUS BANK (mO GPD / 8GH · Silicone) [VERIFIED]
      </text>
      <WireNet d="M 724 226 L 724 316" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#dc2626" />
      <WireNet d="M 796 226 L 796 316" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#dc2626" />
      <WireNet d="M 868 226 L 868 316" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#dc2626" />
      <WireNet d="M 940 226 L 940 316" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#dc2626" />

      <ElectrolyticCap x={724} y={340} label="C_BULK1" value="160µF/100V" />
      <ElectrolyticCap x={796} y={340} label="C_BULK2" value="160µF/100V" />
      <ElectrolyticCap x={868} y={340} label="C_BULK3" value="160µF/100V" />
      <ElectrolyticCap x={940} y={340} label="C_BULK4" value="10µF/100V" />

      <WireNet d="M 724 364 L 724 522" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#0f172a" />
      <WireNet d="M 796 364 L 796 522" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#0f172a" />
      <WireNet d="M 868 364 L 868 522" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#0f172a" />
      <WireNet d="M 940 364 L 940 522" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#0f172a" />

      {/* Internal SMPS with real InductorSymbol + Freewheeling Diode + Tantalum Cap */}
      <rect x={446} y={356} width={250} height={118} rx={4} className="fill-slate-50/70 dark:fill-slate-900/50 stroke-emerald-700" strokeWidth={1.2} />
      <text x={456} y={373} fontSize={8.8} fontWeight={700} fontFamily="var(--font-mono)" fill="#047857">
        Internal DC-DC SMPS [VERIFIED L_PWR]
      </text>
      <BlockNode x={456} y={386} w={84} h={58} title="Buck SW" lines={['DC_BUS', 'in [TBD]']} status="TBD" showStatusOverlays={false} onSelect={() => onSelectComponent('L_PWR')} />
      <WireNet d="M 540 415 L 552 415" net="VDRV_TBD" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#047857" />
      <InductorSymbol x={578} y={415} label="L_PWR" value="100µH (2224NC)" onClick={() => onSelectComponent('L_PWR')} />
      <WireNet d="M 604 415 L 680 415" net="VDRV_TBD" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} color="#047857" />
      <DiodeSymbol x={548} y={452} label="D_SMPS" value="TBD" direction="up" schottky onClick={() => onSelectComponent('L_PWR')} />
      <CapSymbol x={642} y={442} label="C_TANT" value="Tantalum" vertical />
      <WireNet d="M 642 415 L 642 426" net="VDRV_TBD" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.4} color="#047857" />
      <WireNet d="M 642 458 L 642 522" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.4} color="#0f172a" />

      <WireNet d="M 696 415 L 724 415" net="VDRV_TBD" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} dashed color="#64748b" />

      {/* Dual LD33 Regulators + Decoupling Caps */}
      <BlockNode x={1010} y={310} w={146} h={76} title="LD33 / E433" lines={['Controller Side', 'ST 3.3V LDO']} status="VERIFIED" componentId="U_LDO" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onSelectComponent('U_LDO')} />
      <BlockNode x={1010} y={404} w={146} h={76} title="LD33 / E848" lines={['Power Side', 'ST 3.3V LDO']} status="VERIFIED" componentId="U_LDO_PWR" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onSelectComponent('U_LDO_PWR')} />
      <WireNet d="M 940 348 L 1010 348" net="VDRV_TBD" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} dashed color="#64748b" />
      <NetTag x={1082} y={272} net="VDD_3V3" selectedNet={selectedNet} onSelectNet={onSelectNet} />
      <WireNet d="M 1082 282 L 1082 310" net="VDD_3V3" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#047857" />
      <CapSymbol x={1126} y={498} label="C_3V3" value="MLCC" vertical />
      <WireNet d="M 1082 480 L 1082 522 L 1126 522 L 1126 514" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.4} color="#0f172a" />

      <GroundSymbol x={432} y={522} />
      <GroundSymbol x={990} y={522} />

      {/* Clean controller-side SOIC-8 + VERIFIED 1004 (1 MΩ) resistor beside it! */}
      <BlockNode x={38} y={392} w={184} h={82} title="U_EDGE_SO8 [TBD]" lines={['Clean black SOIC-8', 'Controller side near N/4', 'Verify marking macro']} status="TBD" componentId="U_EDGE_SO8" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onSelectComponent('U_EDGE_SO8')} />
      <WireNet d="M 222 432 L 266 432" net="PAD_4" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} dashed color="#475569" />
      <ResistorSymbol
        x={288}
        y={432}
        label="R_EDGE_1M"
        value="1004 (1 MΩ)"
        onClick={() => onSelectComponent('R_EDGE_1M')}
      />
      <WireNet d="M 310 432 L 360 432 L 360 522 L 432 522" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.5} color="#0f172a" />
      <text x={288} y={460} textAnchor="middle" fontSize={7.8} fontFamily="var(--font-mono)" fill="#047857" fontWeight={700}>
        [VERIFIED marking]
      </text>

      <g transform="translate(38, 536)">
        <rect x={0} y={0} width={368} height={64} rx={3} className="fill-slate-50 dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth={1} />
        <text x={12} y={20} fontSize={9.2} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-800 dark:fill-slate-200">
          External Recommendations (Manual):
        </text>
        <text x={12} y={38} fontSize={8.8} fontFamily="var(--font-mono)" className="fill-slate-600 dark:fill-slate-400">
          Fuse UL248-5 · Ext Cap 1000 µF/A · R_BALLAST ~2.2 Ω
        </text>
        <text x={12} y={53} fontSize={8.2} fontFamily="var(--font-mono)" className="fill-slate-500 dark:fill-slate-400">
          Check D_IN1/2 (SMC/SMB) in diode mode before powering up.
        </text>
      </g>
    </SchematicFrame>
  );
}

export function Sheet3InverterBridge(props: SheetRenderProps) {
  const { doc, sheet, selectedNet, selectedComponent, showStatusOverlays, onSelectNet, onSelectComponent, onNavigateSheet } = props;

  const phases = [
    { idx: 1, x: 356, driver: 'U_DRV1', qh: 'Q_VH', ql: 'Q_VL', shunt: 'R_SH1', pwmH: 'PWM3H', pwmL: 'PWM3L', rgh: 'R_GH1', rgl: 'R_GL1', rb: 'R_B1', db: 'D_BOOT1', cb: 'C_B1', phaseNet: 'PHASE_V', phaseLabel: 'V (Vert)', phaseColor: '#047857', shuntNet: 'SHUNT_A_K' },
    { idx: 2, x: 646, driver: 'U_DRV2', qh: 'Q_BH', ql: 'Q_BL', shunt: 'R_SH2', pwmH: 'PWM2H', pwmL: 'PWM2L', rgh: 'R_GH2', rgl: 'R_GL2', rb: 'R_B2', db: 'D_BOOT2', cb: 'C_B2', phaseNet: 'PHASE_B', phaseLabel: 'B (Blanc)', phaseColor: '#64748b', shuntNet: 'SHUNT_B_K' },
    { idx: 3, x: 936, driver: 'U_DRV3', qh: 'Q_NH', ql: 'Q_NL', shunt: 'R_SH3', pwmH: 'PWM1H', pwmL: 'PWM1L', rgh: 'R_GH3', rgl: 'R_GL3', rb: 'R_B3', db: 'D_BOOT3', cb: 'C_B3', phaseNet: 'PHASE_N', phaseLabel: 'N (Noir)', phaseColor: '#0f172a', shuntNet: 'SHUNT_C_K' },
  ];

  return (
    <SchematicFrame doc={doc} sheet={sheet}>
      <text x={40} y={52} fontSize={13.2} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
        3-PHASE INVERTER (3×2 D2PAK), 6× 22R0 GATE RESISTORS, 3× 10R0 &amp; BOOTSTRAP DIODES
      </text>
      <text x={40} y={69} fontSize={9.6} className="fill-slate-500 dark:fill-slate-400">
        ליד כל דרייבר L5101 / AM בצד הבקר: זוג נגדי שער 22R0 (22 Ω) [VERIFIED], נגד 10R0 (10 Ω) [VERIFIED], דיודת Bootstrap וקבל MLCC
      </text>

      {/* Top DC_BUS Rail */}
      <NetTag x={56} y={102} net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} />
      <WireNet d="M 136 102 L 946 102" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={3.2} color="#dc2626" label="DC_BUS (9–75 VDC)" labelX={230} labelY={93} />

      {/* VDRV_TBD Supply hint */}
      <NetTag x={56} y={136} net="VDRV_TBD" selectedNet={selectedNet} onSelectNet={onSelectNet} />
      <WireNet d="M 160 136 L 832 136" net="VDRV_TBD" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} dashed color="#047857" />

      {/* Brown MLCC Decoupling Caps between columns */}
      {[504, 794].map((cx, i) => (
        <g key={cx} transform={`translate(${cx}, 168)`}>
          <rect x={-16} y={-28} width={32} height={56} rx={3} fill="#fef3c7" stroke="#92400e" strokeWidth={1} strokeDasharray="3 2" />
          <text x={0} y={-11} textAnchor="middle" fontSize={7.2} fontWeight={700} fontFamily="var(--font-mono)" fill="#92400e">MLCC{i + 1}</text>
          <line x1={-7} y1={1} x2={7} y2={1} stroke="#78350f" strokeWidth={2} />
          <line x1={-7} y1={7} x2={7} y2={7} stroke="#78350f" strokeWidth={2} />
          <text x={0} y={20} textAnchor="middle" fontSize={6.5} fontFamily="var(--font-mono)" fill="#92400e">TBD</text>
        </g>
      ))}

      {/* Bottom GND_PWR Rail */}
      <WireNet d="M 156 566 L 980 566" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={3} color="#0f172a" label="GND_PWR (0V)" labelX={248} labelY={584} />
      <GroundSymbol x={156} y={566} />

      {phases.map((p) => (
        <g key={p.idx}>
          {/* Driver Block */}
          <BlockNode
            x={p.x - 216}
            y={238}
            w={116}
            h={106}
            title={p.driver}
            lines={['21L9 / L5101', 'AM · SOIC-8', 'LM5101B?', 'HO / LO Out']}
            status="LIKELY"
            componentId={p.driver}
            selectedComponent={selectedComponent}
            showStatusOverlays={showStatusOverlays}
            onSelect={() => onSelectComponent(p.driver)}
          />

          {/* Bootstrap Diode + 10R0 Resistor + Bootstrap Cap */}
          <WireNet d={`M ${p.x - 160} 136 L ${p.x - 160} 164`} net="VDRV_TBD" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.3} color="#047857" />
          <DiodeSymbol
            x={p.x - 160}
            y={180}
            label={p.db}
            value="Boot"
            direction="down"
            onClick={() => onSelectComponent('R_GATE')}
          />
          <WireNet d={`M ${p.x - 160} 196 L ${p.x - 160} 206`} net="VDRV_TBD" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.2} color="#047857" />
          <ResistorSymbol
            x={p.x - 134}
            y={206}
            label={p.rb}
            value="10R0 (10Ω)"
            onClick={() => onSelectComponent('R_GATE')}
          />
          <WireNet d={`M ${p.x - 160} 206 L ${p.x - 156} 206`} net="VDRV_TBD" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.2} color="#047857" />
          <WireNet d={`M ${p.x - 112} 206 L ${p.x - 112} 238`} net="VDRV_TBD" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.2} color="#047857" />
          <CapSymbol x={p.x - 86} y={176} label={p.cb} value="TBD" vertical />

          {/* PWM inputs */}
          <NetTag x={p.x - 224} y={272} net={p.pwmH} selectedNet={selectedNet} onSelectNet={onSelectNet} align="right" />
          <WireNet d={`M ${p.x - 224} 272 L ${p.x - 216} 272`} net={p.pwmH} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#2563eb" />
          <NetTag x={p.x - 224} y={310} net={p.pwmL} selectedNet={selectedNet} onSelectNet={onSelectNet} align="right" />
          <WireNet d={`M ${p.x - 224} 310 L ${p.x - 216} 310`} net={p.pwmL} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#2563eb" />

          {/* DC_BUS to High-Side Drain */}
          <WireNet d={`M ${p.x + 10} 102 L ${p.x + 10} 166`} net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color="#dc2626" />

          {/* High-Side MOSFET + 22R0 Gate Resistor */}
          <MosfetSymbol x={p.x} y={194} label={p.qh} sublabel="D2PAK [TBD]" onClick={() => onSelectComponent('Q_BRIDGE')} />
          <WireNet d={`M ${p.x - 100} 262 L ${p.x - 88} 262`} net={p.pwmH} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.5} color="#2563eb" />
          <ResistorSymbol
            x={p.x - 66}
            y={262}
            label={p.rgh}
            value="22R0 (22Ω)"
            onClick={() => onSelectComponent('R_GATE')}
          />
          <WireNet d={`M ${p.x - 44} 262 L ${p.x - 36} 262 L ${p.x - 36} 194 L ${p.x - 28} 194`} net={p.pwmH} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.5} color="#2563eb" />

          {/* Phase midpoint */}
          <WireNet d={`M ${p.x + 10} 222 L ${p.x + 10} 366`} net={p.phaseNet} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.8} color={p.phaseColor} />
          <circle cx={p.x + 10} cy={292} r={4.5} fill={p.phaseColor} />
          <WireNet d={`M ${p.x + 10} 292 L ${p.x + 90} 292`} net={p.phaseNet} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={3} color={p.phaseColor} label={p.phaseLabel} labelX={p.x + 52} labelY={282} />
          <circle cx={p.x + 90} cy={292} r={7} fill="#ffffff" stroke={p.phaseColor} strokeWidth={2.2} className="cursor-pointer" onClick={() => onSelectNet(p.phaseNet)} />
          <text x={p.x + 90} y={295} textAnchor="middle" fontSize={8.5} fontWeight={700} fill={p.phaseColor}>
            {p.idx === 1 ? 'V' : p.idx === 2 ? 'B' : 'N'}
          </text>

          {/* Low-Side MOSFET + 22R0 Gate Resistor */}
          <MosfetSymbol x={p.x} y={394} label={p.ql} sublabel="D2PAK [TBD]" onClick={() => onSelectComponent('Q_BRIDGE')} />
          <WireNet d={`M ${p.x - 100} 322 L ${p.x - 88} 322`} net={p.pwmL} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.5} color="#2563eb" />
          <ResistorSymbol
            x={p.x - 66}
            y={322}
            label={p.rgl}
            value="22R0 (22Ω)"
            onClick={() => onSelectComponent('R_GATE')}
          />
          <WireNet d={`M ${p.x - 44} 322 L ${p.x - 36} 322 L ${p.x - 36} 394 L ${p.x - 28} 394`} net={p.pwmL} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.5} color="#2563eb" />

          {/* Shunt resistor + Kelvin tap */}
          <WireNet d={`M ${p.x + 10} 422 L ${p.x + 10} 474`} net={p.shuntNet} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#b45309" />
          <ShuntResistor x={p.x + 10} y={496} label={p.shunt} onClick={() => onNavigateSheet(4)} />
          <WireNet d={`M ${p.x + 10} 518 L ${p.x + 10} 566`} net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color="#0f172a" />
          <WireNet d={`M ${p.x + 2} 484 L ${p.x - 42} 484`} net={p.shuntNet} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.3} dashed color="#b45309" />
          <NetTag x={p.x - 42} y={484} net={p.shuntNet} selectedNet={selectedNet} onSelectNet={onSelectNet} align="right" />
        </g>
      ))}
    </SchematicFrame>
  );
}

export function Sheet4CurrentSensing(props: SheetRenderProps) {
  const { doc, sheet, selectedNet, selectedComponent, showStatusOverlays, onSelectNet, onSelectComponent } = props;

  return (
    <SchematicFrame doc={doc} sheet={sheet}>
      <text x={40} y={54} fontSize={13.5} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
        CURRENT SENSING (3× U-SHUNTS), KELVIN RESISTORS (R_K1..12), L2J7, R_PWR_MID &amp; 74LVC08A
      </text>

      <text x={52} y={98} fontSize={10} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-700 dark:fill-slate-300">
        3× U-Shaped Shunts → Matched Kelvin R/C Network (R_K1..12)
      </text>

      {/* Shunt 1 + Kelvin RC */}
      <ShuntResistor x={108} y={168} label="R_SH1 (V)" onClick={() => onSelectNet('SHUNT_A_K')} />
      <WireNet d="M 108 146 L 236 146" net="SHUNT_A_K" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#b45309" />
      <ResistorSymbol x={258} y={146} label="R_K1" value="TBD" onClick={() => onSelectComponent('U_ISENSE')} />
      <WireNet d="M 280 146 L 446 146 L 446 218 L 516 218" net="SHUNT_A_K" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#b45309" />
      <WireNet d="M 108 190 L 236 190" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#0f172a" />
      <ResistorSymbol x={258} y={190} label="R_K2" value="TBD" onClick={() => onSelectComponent('U_ISENSE')} />
      <WireNet d="M 280 190 L 424 190 L 424 242 L 516 242" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#0f172a" />
      <CapSymbol x={346} y={168} label="C_F1" value="TBD" vertical />
      <WireNet d="M 346 146 L 346 152" net="SHUNT_A_K" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.1} color="#b45309" />
      <WireNet d="M 346 184 L 346 190" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.1} color="#0f172a" />

      {/* Shunt 2 + Kelvin RC */}
      <ShuntResistor x={108} y={302} label="R_SH2 (B)" onClick={() => onSelectNet('SHUNT_B_K')} />
      <WireNet d="M 108 280 L 236 280" net="SHUNT_B_K" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#b45309" />
      <ResistorSymbol x={258} y={280} label="R_K3" value="TBD" onClick={() => onSelectComponent('U_ISENSE')} />
      <WireNet d="M 280 280 L 516 280" net="SHUNT_B_K" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#b45309" />
      <WireNet d="M 108 324 L 236 324" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#0f172a" />
      <ResistorSymbol x={258} y={324} label="R_K4" value="TBD" onClick={() => onSelectComponent('U_ISENSE')} />
      <WireNet d="M 280 324 L 424 324 L 424 306 L 516 306" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#0f172a" />
      <CapSymbol x={346} y={302} label="C_F2" value="TBD" vertical />
      <WireNet d="M 346 280 L 346 286" net="SHUNT_B_K" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.1} color="#b45309" />
      <WireNet d="M 346 318 L 346 324" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.1} color="#0f172a" />

      {/* Shunt 3 + Kelvin RC */}
      <ShuntResistor x={108} y={436} label="R_SH3 (N)" onClick={() => onSelectNet('SHUNT_C_K')} />
      <WireNet d="M 108 414 L 236 414" net="SHUNT_C_K" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#b45309" />
      <ResistorSymbol x={258} y={414} label="R_K5" value="TBD" onClick={() => onSelectComponent('U_ISENSE')} />
      <WireNet d="M 280 414 L 446 414 L 446 352 L 516 352" net="SHUNT_C_K" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#b45309" />
      <WireNet d="M 108 458 L 236 458" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#0f172a" />
      <ResistorSymbol x={258} y={458} label="R_K6" value="TBD" onClick={() => onSelectComponent('U_ISENSE')} />
      <WireNet d="M 280 458 L 464 458 L 464 376 L 516 376" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#0f172a" />
      <CapSymbol x={346} y={436} label="C_F3" value="TBD" vertical />
      <WireNet d="M 346 414 L 346 420" net="SHUNT_C_K" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.1} color="#b45309" />
      <WireNet d="M 346 452 L 346 458" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.1} color="#0f172a" />

      <text x={346} y={488} textAnchor="middle" fontSize={7.8} fontFamily="var(--font-mono)" fill="#64748b">
        + R_K7..12 feedback network [TBD]
      </text>

      <GroundSymbol x={108} y={502} />
      <WireNet d="M 108 458 L 108 502" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} color="#0f172a" />

      <BlockNode
        x={516}
        y={188}
        w={248}
        h={218}
        title="U_ISENSE — MRC914"
        lines={[
          'ST Microelectronics · TSSOP-14',
          'Marking: 9ZB1 / 334I / MRC914',
          'Quad Op-Amp [LIKELY: TSV914]',
          '',
          '• 12× Kelvin/Gain R_K1..12 [TBD]',
          '• Filter caps C_F1..3 [TBD]',
          '• Offset cal: CANopen 0x22A0–A3',
          '• Supply: +3.3V from LD33',
        ]}
        status="LIKELY"
        componentId="U_ISENSE"
        selectedComponent={selectedComponent}
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('U_ISENSE')}
      />
      <WireNet d="M 640 140 L 640 188" net="VDD_3V3" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#047857" />
      <NetTag x={606} y={128} net="VDD_3V3" selectedNet={selectedNet} onSelectNet={onSelectNet} />

      {/* Outputs + VERIFIED L2J7 Clamp/Switching Diodes */}
      <WireNet d="M 764 256 L 944 256" net="ISENSE_ADC" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color="#2563eb" label="ISENSE_A / B / C → ANx" labelX={854} labelY={246} />
      <WireNet d="M 764 298 L 944 298" net="ISENSE_ADC" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color="#2563eb" />
      <WireNet d="M 764 340 L 944 340" net="ISENSE_ADC" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color="#2563eb" />
      <NetTag x={944} y={298} net="ISENSE_ADC" selectedNet={selectedNet} onSelectNet={onSelectNet} />

      {/* Verified L2J7 pair right of MRC914 */}
      <g transform="translate(808, 376)">
        <rect x={-16} y={-28} width={150} height={82} rx={4} className="fill-emerald-50/70 dark:fill-emerald-950/30 stroke-emerald-700" strokeWidth={1.1} />
        <text x={59} y={-12} textAnchor="middle" fontSize={8} fontWeight={700} fontFamily="var(--font-mono)" fill="#047857">
          [VERIFIED] Near MRC914
        </text>
        <DiodeSymbol x={20} y={18} label="D_L2J7_1" value="L2J7" direction="up" onClick={() => onSelectComponent('D_L2J7')} />
        <DiodeSymbol x={92} y={18} label="D_L2J7_2" value="L2J7" direction="up" onClick={() => onSelectComponent('D_L2J7')} />
      </g>

      {/* R_PWR_MID1..8 (2×4 black SMD resistor array under TTE2 on Power Side) */}
      <g
        transform="translate(978, 126)"
        onClick={(e) => {
          e.stopPropagation();
          onSelectComponent('R_PWR_MID');
        }}
        className="cursor-pointer"
      >
        <rect x={0} y={0} width={174} height={240} rx={4} className="fill-slate-50 dark:fill-slate-900 stroke-slate-500" strokeWidth={1.1} strokeDasharray="5 3" />
        <text x={87} y={18} textAnchor="middle" fontSize={8.5} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-700 dark:fill-slate-200">
          R_PWR_MID1..8 [TBD]
        </text>
        <text x={87} y={31} textAnchor="middle" fontSize={7.2} fontFamily="var(--font-mono)" className="fill-slate-500 dark:fill-slate-400">
          Power Side · 2×4 under TTE2
        </text>
        {[0, 1, 2, 3].map((row) => (
          <g key={row}>
            <ResistorSymbol x={44} y={62 + row * 46} label={`RM${row + 1}`} value="TBD" />
            <ResistorSymbol x={128} y={62 + row * 46} label={`RM${row + 5}`} value="TBD" />
          </g>
        ))}
      </g>

      {/* Components Observed on Power Side Below Shunts */}
      <text x={228} y={528} fontSize={9.6} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-700 dark:fill-slate-300">
        Verified Power-Side ICs Adjacent to Shunts &amp; TTE2 / TTEMLB-A / E85416 / 94V-0:
      </text>

      <BlockNode x={228} y={542} w={218} h={74} title="U_SH1..3 [TBD]" lines={['3× Clean QFN / SOIC-8', 'Directly behind V/B/N shunts']} status="TBD" componentId="U_SH_QFN" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onSelectComponent('U_SH_QFN')} />
      <BlockNode x={466} y={542} w={218} h={74} title="U_SH_IC [TBD]" lines={['Mid-right QFN packages', 'Near TTE2 / E85416 silkscreen']} status="TBD" componentId="U_SH_IC" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onSelectComponent('U_SH_IC')} />
      <BlockNode x={704} y={542} w={218} h={74} title="U_LOGIC — 74LVC08A" lines={['NXP Quad 2-Input AND', 'TSSOP-14 (bottom-right corner)']} status="VERIFIED" componentId="U_LOGIC" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onSelectComponent('U_LOGIC')} />
      <BlockNode x={942} y={542} w={210} h={74} title="U_LDO_P — LD33" lines={['ST LD33 / E848 (SOT-223)', 'Power-side top-right corner']} status="VERIFIED" componentId="U_LDO_PWR" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onSelectComponent('U_LDO_PWR')} />
    </SchematicFrame>
  );
}
