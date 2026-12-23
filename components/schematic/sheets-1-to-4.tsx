'use client';

import React from 'react';
import {
  BlockNode,
  ElectrolyticCap,
  FaultFlagMarker,
  GroundSymbol,
  MosfetSymbol,
  NetTag,
  SchematicFrame,
  ShuntResistor,
  WireNet,
  type SheetRenderProps,
} from './primitives';

export function Sheet1SystemBlock(props: SheetRenderProps) {
  const { doc, sheet, selectedNet, selectedComponent, showStatusOverlays, showFaultFlags, onSelectNet, onSelectComponent, onNavigateSheet } = props;

  return (
    <SchematicFrame doc={doc} sheet={sheet}>
      {/* Sheet header banner */}
      <text x={40} y={54} fontSize={14} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
        SYSTEM ARCHITECTURE — CROUZET 80350001 V1 (SQ75 / SMi22 CANopen)
      </text>
      <text x={40} y={71} fontSize={10.5} className="fill-slate-500 dark:fill-slate-400">
        לחץ על כל בלוק למעבר לגיליון המתאים · לחץ על קו חיבור להארת הרשת across sheets
      </text>

      {/* Main Power Path Wires */}
      <WireNet d="M 192 162 L 245 162" net="POWER_IN" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={3} color="#dc2626" label="POWER_IN" labelX={218} labelY={152} />
      <WireNet d="M 435 162 L 495 162" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={3} color="#dc2626" label="DC_BUS" labelX={465} labelY={152} />
      <WireNet d="M 655 162 L 725 162" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={3} color="#dc2626" />
      <WireNet d="M 925 136 L 995 136" net="PHASE_N" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.5} color="#0f172a" label="N (Black)" labelX={960} labelY={128} />
      <WireNet d="M 925 162 L 995 162" net="PHASE_B" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.5} color="#64748b" label="B (White)" labelX={960} labelY={154} />
      <WireNet d="M 925 188 L 995 188" net="PHASE_V" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.5} color="#047857" label="V (Green)" labelX={960} labelY={180} />

      {/* Feedback path: Shunts -> Amp -> MCU */}
      <WireNet d="M 825 224 L 825 268 L 700 268" net="ISENSE_ADC" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#b45309" label="3× Shunts Kelvin" labelX={780} labelY={260} />
      <WireNet d="M 520 310 L 520 368" net="ISENSE_ADC" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#b45309" label="ADC" labelX={540} labelY={344} />

      {/* Power -> LD33 -> MCU 3.3V */}
      <WireNet d="M 340 218 L 340 310 L 420 310" net="VDD_3V3" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#047857" label="+3.3V (LD33)" labelX={342} labelY={300} />

      {/* Control PWM MCU -> 3-phase inverter */}
      <WireNet d="M 650 400 L 825 400 L 825 224" net="PWM1H" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#2563eb" label="6× PWM (L5101 Drivers)" labelX={742} labelY={392} />

      {/* J3 -> Opto -> MCU */}
      <WireNet d="M 192 405 L 255 405" net="STO_1+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#047857" label="STO1/2" labelX={224} labelY={395} />
      <WireNet d="M 410 405 L 450 405" net="STO_1+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#047857" />

      {/* J2 CAN <-> Iso Transformer <-> MCU */}
      <WireNet d="M 192 530 L 255 530" net="CAN_H" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color="#0369a1" label="CAN_H/L" labelX={224} labelY={520} />
      <WireNet d="M 425 530 L 490 530 L 490 480" net="ECAN1_TX" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#0369a1" label="ECAN1" labelX={460} labelY={520} />

      {/* USB -> MCU */}
      <WireNet d="M 940 530 L 650 530 L 650 480" net="USB_D+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#475569" label="USB D+/D-" labelX={795} labelY={520} />

      {/* Encoder + Temp -> MCU */}
      <WireNet d="M 1070 220 L 1070 430 L 650 430" net="ENC_QEI" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} dashed color="#64748b" label="4096 PPR + 3× Thermistors (120°C)" labelX={865} labelY={421} />

      {/* Top Power Blocks */}
      <BlockNode x={40} y={114} w={152} h={96} title="J1 POWER" lines={['M16 3-pin Male', '1: SHUNT_PLUS', '2: POWER_IN (9-75V)', '3: GND_PWR']} status="VERIFIED" showStatusOverlays={showStatusOverlays} onDoubleClickSheet={2} onNavigateSheet={onNavigateSheet} />
      <BlockNode x={245} y={108} w={190} h={110} title="Input Protection" lines={['Reverse Polarity & Ballast', '2× D2PAK MOSFET [TBD]', '2× SMC/SMB Diode [TBD]', 'SMPS Inductor L [TBD]']} status="TBD" componentId="Q_IN" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onNavigateSheet(2)} onDoubleClickSheet={2} onNavigateSheet={onNavigateSheet} />
      <BlockNode x={495} y={114} w={160} h={96} title="DC Bus Bank" lines={['3× 160µF / 100V', '1× 10µF / 100V', 'GPD / 8GH Caps']} status="VERIFIED" componentId="C_BULK" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onNavigateSheet(2)} onDoubleClickSheet={2} onNavigateSheet={onNavigateSheet} />
      <BlockNode x={725} y={104} w={200} h={120} title="3-Phase Inverter" lines={['6× N-Ch MOSFET [TBD]', '3× L5101 Driver [LIKELY]', '3× Low-Side Shunts', '→ Open Sheet 3']} status="FAULT" componentId="Q_BRIDGE" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onNavigateSheet(3)} onDoubleClickSheet={3} onNavigateSheet={onNavigateSheet} />
      <BlockNode x={995} y={108} w={160} h={112} title="BLDC Stator" lines={['N (Noir / שחור)', 'B (Blanc / לבן)', 'V (Vert / ירוק)', '3× Thermistor 120°C']} status="VERIFIED" showStatusOverlays={showStatusOverlays} onDoubleClickSheet={3} onNavigateSheet={onNavigateSheet} />

      {/* Current Sensing Block */}
      <BlockNode x={505} y={248} w={195} h={64} title="Current Sense Amp" lines={['MRC914 TSSOP-14 [VERIFY]', 'FDMA... + R_SH3 [FAULT]']} status="FAULT" componentId="U_ISENSE" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onNavigateSheet(4)} onDoubleClickSheet={4} onNavigateSheet={onNavigateSheet} />

      {/* MCU Core Block */}
      <BlockNode x={450} y={368} w={200} h={112} title="dsPIC33EP512MU810" lines={['100-pin TQFP · 3.3V', 'TXC 8.00 MHz Crystal', 'ECAN1 · PWM · ADC · USB', 'QEI/SPI · LED_RUN/ERR']} status="VERIFIED" componentId="U_MCU" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onNavigateSheet(5)} onDoubleClickSheet={5} onNavigateSheet={onNavigateSheet} />

      {/* I/O + Opto Blocks */}
      <BlockNode x={40} y={358} w={152} h={96} title="J3 I/O + STO" lines={['M16 18-pin (2×10 PCB)', 'AN_1..2 · INPUT_1..4', 'OUTPUT_1..4 *', 'STO_1± / STO_2±']} status="VERIFIED" showStatusOverlays={showStatusOverlays} onDoubleClickSheet={7} onNavigateSheet={onNavigateSheet} />
      <BlockNode x={255} y={366} w={155} h={80} title="2× TLP293 Opto" lines={['P293 BLTB (SO4)', '3750 Vrms · 80V Vceo', '→ Open Sheet 7']} status="VERIFIED" componentId="U_OPTO" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onNavigateSheet(7)} onDoubleClickSheet={7} onNavigateSheet={onNavigateSheet} />

      {/* CANopen Blocks */}
      <BlockNode x={40} y={488} w={152} h={86} title="J2 CAN (M12)" lines={['Molex 1200708205', 'CiA 303-1 · 1000 kbps', 'Node ID 0x20']} status="VERIFIED" showStatusOverlays={showStatusOverlays} onDoubleClickSheet={6} onNavigateSheet={onNavigateSheet} />
      <BlockNode x={255} y={484} w={170} h={94} title="CAN Isolation" lines={['WE 760390014 (2500 VAC)', 'Iso 5V + Xcvr [TBD]', '→ Open Sheet 6']} status="LIKELY" componentId="T1_WE" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onNavigateSheet(6)} onDoubleClickSheet={6} onNavigateSheet={onNavigateSheet} />

      {/* USB Block */}
      <BlockNode x={940} y={488} w={215} h={84} title="J4 Micro-USB B" lines={['VBUS · D- · D+ · GND · SHIELD', 'ESD Protection [TBD]', '→ Open Sheet 7']} status="VERIFIED" showStatusOverlays={showStatusOverlays} onDoubleClickSheet={7} onNavigateSheet={onNavigateSheet} />

      {/* Fault Callouts */}
      <FaultFlagMarker x={735} y={44} label="FAULT-FLAG-01" sublabel="N/B/V & pads 2/3/4 rework" show={showFaultFlags} onClick={() => onNavigateSheet(3)} />
      <FaultFlagMarker x={515} y={204} label="FAULT-FLAG-02" sublabel="Under right shunt R_SH3" show={showFaultFlags} onClick={() => onNavigateSheet(4)} />
    </SchematicFrame>
  );
}

export function Sheet2PowerInput(props: SheetRenderProps) {
  const { doc, sheet, selectedNet, selectedComponent, showStatusOverlays, showFaultFlags, onSelectNet, onSelectComponent, onNavigateSheet } = props;

  return (
    <SchematicFrame doc={doc} sheet={sheet}>
      <text x={40} y={54} fontSize={14} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
        POWER INPUT, REVERSE POLARITY, BALLAST & DC-BUS BANK
      </text>

      {/* J1 Connector */}
      <BlockNode x={48} y={130} w={180} h={172} title="J1 (M16 3-Pin Male)" lines={['HUMMEL 7.850.000.000', 'Insert: 7.003.983.101', 'Pin: 7.010.982.001', '', 'Pin 1: SHUNT_PLUS', 'Pin 2: POWER_IN (+VDC)', 'Pin 3: GND_PWR (0V)']} status="VERIFIED" showStatusOverlays={showStatusOverlays} onSelect={() => onSelectNet('POWER_IN')} />

      {/* Connector wires */}
      <WireNet d="M 228 214 L 300 214 L 300 132 L 350 132" net="SHUNT_PLUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color="#b45309" label="SHUNT_PLUS (R_BALLAST ~2.2Ω)" labelX={272} labelY={120} />
      <WireNet d="M 228 236 L 350 236" net="POWER_IN" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={3} color="#dc2626" label="POWER_IN (9–75 VDC)" labelX={288} labelY={228} />
      <WireNet d="M 228 258 L 280 258 L 280 490 L 960 490" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.8} color="#0f172a" label="GND_PWR (0V)" labelX={520} labelY={482} />

      {/* Protection MOSFETs + Diodes */}
      <rect x={350} y={96} width={255} height={212} rx={4} fill="none" stroke="#64748b" strokeWidth={1.3} strokeDasharray="6 4" />
      <text x={360} y={114} fontSize={9.5} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-600 dark:fill-slate-300">
        [TBD] Under Thermal Pad (near N & B)
      </text>
      <MosfetSymbol x={410} y={162} label="Q_IN1" sublabel="Ballast/Rev [TBD]" onClick={() => onSelectComponent('Q_IN')} />
      <MosfetSymbol x={410} y={248} label="Q_IN2" sublabel="D2PAK [TBD]" onClick={() => onSelectComponent('Q_IN')} />

      {/* Diodes hint */}
      <BlockNode x={498} y={136} w={92} h={52} title="D_IN1" lines={['SMC/SMB [TBD]']} status="TBD" componentId="Q_IN" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onSelectComponent('Q_IN')} />
      <BlockNode x={498} y={222} w={92} h={52} title="D_IN2" lines={['SMC/SMB [TBD]']} status="TBD" componentId="Q_IN" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onSelectComponent('Q_IN')} />

      {/* DC_BUS Rail */}
      <WireNet d="M 420 236 L 860 236" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={3.2} color="#dc2626" label="DC_BUS (to Sheet 3 Inverter)" labelX={730} labelY={224} />
      <NetTag x={860} y={236} net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} />

      {/* DC-Bus Capacitor Bank */}
      <text x={662} y={272} fontSize={10} fontWeight={700} fontFamily="var(--font-mono)" className="fill-emerald-700 dark:fill-emerald-400">
        DC-BUS CAP BANK [VERIFIED]
      </text>
      <WireNet d="M 650 236 L 650 320" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#dc2626" />
      <WireNet d="M 735 236 L 735 320" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#dc2626" />
      <WireNet d="M 820 236 L 820 320" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#dc2626" />
      <WireNet d="M 905 236 L 905 320" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#dc2626" />

      <ElectrolyticCap x={650} y={344} label="C_BULK1" value="160µF/100V" />
      <ElectrolyticCap x={735} y={344} label="C_BULK2" value="160µF/100V" />
      <ElectrolyticCap x={820} y={344} label="C_BULK3" value="160µF/100V" />
      <ElectrolyticCap x={905} y={344} label="C_BULK4" value="10µF/100V" />

      <WireNet d="M 650 368 L 650 490" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#0f172a" />
      <WireNet d="M 735 368 L 735 490" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#0f172a" />
      <WireNet d="M 820 368 L 820 490" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#0f172a" />
      <WireNet d="M 905 368 L 905 490" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#0f172a" />

      {/* Internal Logic & Driver Supply */}
      <WireNet d="M 540 236 L 540 358 L 365 358" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} color="#dc2626" />
      <BlockNode x={340} y={366} w={150} h={84} title="SMPS + L_PWR" lines={['Big grey inductor L', 'Physical [VERIFIED]', 'Value µH [TBD]']} status="TBD" componentId="L_PWR" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onSelectComponent('L_PWR')} />
      <WireNet d="M 490 408 L 570 408" net="VDRV_TBD" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} dashed color="#64748b" label="10V/12V [TBD]" labelX={530} labelY={398} />

      <BlockNode x={968} y={336} w={162} h={96} title="LD33 (U_LDO)" lines={['ST 3.3V LDO Reg', 'MCU Logic Supply', '3.0–3.6V range']} status="VERIFIED" componentId="U_LDO" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onSelectComponent('U_LDO')} />
      <WireNet d="M 905 384 L 968 384" net="VDRV_TBD" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} dashed color="#64748b" />
      <NetTag x={1050} y={310} net="VDD_3V3" selectedNet={selectedNet} onSelectNet={onSelectNet} />
      <WireNet d="M 1050 320 L 1050 336" net="VDD_3V3" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#047857" />

      {/* Ground Symbol */}
      <GroundSymbol x={280} y={490} />
      <GroundSymbol x={960} y={490} />

      {/* External Fuse recommendation note */}
      <g transform="translate(48, 336)">
        <rect x={0} y={0} width={215} height={74} rx={3} className="fill-slate-50 dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth={1} />
        <text x={10} y={18} fontSize={9.5} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-800 dark:fill-slate-200">
          External Recommendations:
        </text>
        <text x={10} y={34} fontSize={8.8} fontFamily="var(--font-mono)" className="fill-slate-600 dark:fill-slate-400">
          • Fuse: UL248-5 recommended
        </text>
        <text x={10} y={48} fontSize={8.8} fontFamily="var(--font-mono)" className="fill-slate-600 dark:fill-slate-400">
          • Ext Cap: 1000 µF/A
        </text>
        <text x={10} y={62} fontSize={8.8} fontFamily="var(--font-mono)" className="fill-slate-600 dark:fill-slate-400">
          • R_BALLAST typical: 2.2 Ω
        </text>
      </g>

      <FaultFlagMarker x={346} y={44} label="FAULT-FLAG-01" sublabel="Check short to POWER_IN/GND" show={showFaultFlags} onClick={() => onNavigateSheet(3)} />
    </SchematicFrame>
  );
}

export function Sheet3InverterBridge(props: SheetRenderProps) {
  const { doc, sheet, selectedNet, selectedComponent, showStatusOverlays, showFaultFlags, onSelectNet, onSelectComponent, onNavigateSheet } = props;

  const phases = [
    {
      idx: 1,
      x: 360,
      driver: 'U_DRV1',
      qh: 'Q_UH',
      ql: 'Q_UL',
      shunt: 'R_SH1',
      pwmH: 'PWM1H',
      pwmL: 'PWM1L',
      phaseNet: 'PHASE_N',
      phaseLabel: 'N (Noir / שחור)',
      phaseColor: '#0f172a',
      shuntNet: 'SHUNT_A_K',
    },
    {
      idx: 2,
      x: 640,
      driver: 'U_DRV2',
      qh: 'Q_VH',
      ql: 'Q_VL',
      shunt: 'R_SH2',
      pwmH: 'PWM2H',
      pwmL: 'PWM2L',
      phaseNet: 'PHASE_B',
      phaseLabel: 'B (Blanc / לבן)',
      phaseColor: '#64748b',
      shuntNet: 'SHUNT_B_K',
    },
    {
      idx: 3,
      x: 920,
      driver: 'U_DRV3',
      qh: 'Q_WH',
      ql: 'Q_WL',
      shunt: 'R_SH3',
      pwmH: 'PWM3H',
      pwmL: 'PWM3L',
      phaseNet: 'PHASE_V',
      phaseLabel: 'V (Vert / ירוק)',
      phaseColor: '#047857',
      shuntNet: 'SHUNT_C_K',
    },
  ];

  return (
    <SchematicFrame doc={doc} sheet={sheet}>
      <text x={40} y={54} fontSize={14} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
        3-PHASE INVERTER BRIDGE, GATE DRIVERS & PHASE OUTPUTS (N / B / V)
      </text>

      {/* Top DC_BUS Rail */}
      <NetTag x={60} y={108} net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} />
      <WireNet d="M 140 108 L 930 108" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={3.2} color="#dc2626" label="DC_BUS (9–75 VDC)" labelX={230} labelY={98} />

      {/* VDRV_TBD Supply hint */}
      <NetTag x={60} y={144} net="VDRV_TBD" selectedNet={selectedNet} onSelectNet={onSelectNet} />
      <WireNet d="M 164 144 L 835 144" net="VDRV_TBD" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} dashed color="#64748b" />

      {/* Bottom GND_PWR Rail */}
      <WireNet d="M 160 548 L 960 548" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={3} color="#0f172a" label="GND_PWR (0V)" labelX={250} labelY={568} />
      <GroundSymbol x={160} y={548} />

      {phases.map((p) => (
        <g key={p.idx}>
          {/* Driver Block */}
          <BlockNode
            x={p.x - 185}
            y={238}
            w={128}
            h={106}
            title={p.driver}
            lines={['L5101 / AM', 'LM5101B?', 'SOIC-8', 'Boot + R_G [TBD]']}
            status="LIKELY"
            componentId={p.driver}
            selectedComponent={selectedComponent}
            showStatusOverlays={showStatusOverlays}
            onSelect={() => onSelectComponent(p.driver)}
          />

          {/* PWM inputs to Driver */}
          <NetTag x={p.x - 196} y={272} net={p.pwmH} selectedNet={selectedNet} onSelectNet={onSelectNet} align="right" />
          <WireNet d={`M ${p.x - 196} 272 L ${p.x - 185} 272`} net={p.pwmH} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#2563eb" />
          <NetTag x={p.x - 196} y={310} net={p.pwmL} selectedNet={selectedNet} onSelectNet={onSelectNet} align="right" />
          <WireNet d={`M ${p.x - 196} 310 L ${p.x - 185} 310`} net={p.pwmL} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#2563eb" />

          {/* VDRV supply tap */}
          <WireNet d={`M ${p.x - 120} 144 L ${p.x - 120} 238`} net="VDRV_TBD" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.2} dashed color="#64748b" />

          {/* Drain connection from DC_BUS to High-side FET */}
          <WireNet d={`M ${p.x + 10} 108 L ${p.x + 10} 166`} net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color="#dc2626" />

          {/* High-side MOSFET */}
          <MosfetSymbol x={p.x} y={194} label={p.qh} sublabel="D2PAK [TBD]" onClick={() => onSelectComponent('Q_BRIDGE')} />
          {/* Gate drive wire high */}
          <WireNet d={`M ${p.x - 57} 260 L ${p.x - 42} 260 L ${p.x - 42} 194 L ${p.x - 28} 194`} net={p.pwmH} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.5} color="#2563eb" />

          {/* Midpoint Phase Node */}
          <WireNet d={`M ${p.x + 10} 222 L ${p.x + 10} 352`} net={p.phaseNet} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.8} color={p.phaseColor} />
          <circle cx={p.x + 10} cy={292} r={4.5} fill={p.phaseColor} />
          <WireNet d={`M ${p.x + 10} 292 L ${p.x + 95} 292`} net={p.phaseNet} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={3} color={p.phaseColor} label={p.phaseLabel} labelX={p.x + 56} labelY={282} />
          {/* Solder pad circle */}
          <circle cx={p.x + 95} cy={292} r={7} fill="#ffffff" stroke="#b91c1c" strokeWidth={2.2} className="cursor-pointer" onClick={() => onSelectNet(p.phaseNet)} />
          <text x={p.x + 95} y={295} textAnchor="middle" fontSize={8.5} fontWeight={700} fill="#b91c1c">
            {p.idx + 1}
          </text>

          {/* Low-side MOSFET */}
          <MosfetSymbol x={p.x} y={380} label={p.ql} sublabel="D2PAK [TBD]" onClick={() => onSelectComponent('Q_BRIDGE')} />
          {/* Gate drive wire low */}
          <WireNet d={`M ${p.x - 57} 320 L ${p.x - 42} 320 L ${p.x - 42} 380 L ${p.x - 28} 380`} net={p.pwmL} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.5} color="#2563eb" />

          {/* Shunt connection */}
          <WireNet d={`M ${p.x + 10} 408 L ${p.x + 10} 458`} net={p.shuntNet} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#b45309" />
          <ShuntResistor x={p.x + 10} y={480} label={p.shunt} highlighted={p.idx === 3 && showFaultFlags} onClick={() => onNavigateSheet(4)} />
          <WireNet d={`M ${p.x + 10} 502 L ${p.x + 10} 548`} net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color="#0f172a" />

          {/* Kelvin tap tag to Sheet 4 */}
          <WireNet d={`M ${p.x + 2} 468 L ${p.x - 40} 468`} net={p.shuntNet} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.3} dashed color="#b45309" />
          <NetTag x={p.x - 40} y={468} net={p.shuntNet} selectedNet={selectedNet} onSelectNet={onSelectNet} align="right" />
        </g>
      ))}

      <FaultFlagMarker x={950} y={44} label="FAULT-FLAG-01" sublabel="Rework: N/B/V & pads 2/3/4" show={showFaultFlags} onClick={() => onSelectNet('PHASE_N')} />
      <FaultFlagMarker x={968} y={460} label="FAULT-FLAG-02" sublabel="Inspect under R_SH3 (Sheet 4)" show={showFaultFlags} onClick={() => onNavigateSheet(4)} />
    </SchematicFrame>
  );
}

export function Sheet4CurrentSensing(props: SheetRenderProps) {
  const { doc, sheet, selectedNet, selectedComponent, showStatusOverlays, showFaultFlags, onSelectNet, onSelectComponent } = props;

  return (
    <SchematicFrame doc={doc} sheet={sheet}>
      <text x={40} y={54} fontSize={14} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
        CURRENT SENSING, KELVIN LINES & ANALOG CONDITIONING (MRC914)
      </text>

      {/* Three Shunts column on left */}
      <text x={70} y={102} fontSize={10.5} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-700 dark:fill-slate-300">
        Low-Side Copper Shunts (from Sheet 3)
      </text>

      <ShuntResistor x={130} y={168} label="R_SH1 (A / N)" onClick={() => onSelectNet('SHUNT_A_K')} />
      <ShuntResistor x={130} y={308} label="R_SH2 (B / B)" onClick={() => onSelectNet('SHUNT_B_K')} />
      <ShuntResistor x={130} y={448} label="R_SH3 (C / V)" highlighted={showFaultFlags} onClick={() => onSelectNet('SHUNT_C_K')} />

      {/* Kelvin Sense Wires -> MRC914 */}
      <WireNet d="M 130 146 L 440 146 L 440 220 L 520 220" net="SHUNT_A_K" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#b45309" label="SHUNT_A_K (Kelvin)" labelX={310} labelY={138} />
      <WireNet d="M 130 190 L 420 190 L 420 245 L 520 245" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#0f172a" />

      <WireNet d="M 130 286 L 520 286" net="SHUNT_B_K" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#b45309" label="SHUNT_B_K (Kelvin)" labelX={310} labelY={278} />
      <WireNet d="M 130 330 L 400 330 L 400 310 L 520 310" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#0f172a" />

      <WireNet d="M 130 426 L 440 426 L 440 356 L 520 356" net="SHUNT_C_K" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#b91c1c" label="SHUNT_C_K (Kelvin)" labelX={310} labelY={418} />
      <WireNet d="M 130 470 L 460 470 L 460 380 L 520 380" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#0f172a" />

      {/* Ground */}
      <GroundSymbol x={130} y={505} />
      <WireNet d="M 130 470 L 130 505" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} color="#0f172a" />

      {/* Op-Amp MRC914 */}
      <BlockNode
        x={520}
        y={192}
        w={250}
        h={218}
        title="U_ISENSE — MRC914"
        lines={[
          'ST Microelectronics · TSSOP-14',
          'Quad Op-Amp [LIKELY / VERIFY]',
          '(Possibly TSV914)',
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
      {/* VDD_3V3 feed */}
      <WireNet d="M 645 144 L 645 192" net="VDD_3V3" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#047857" />
      <NetTag x={612} y={132} net="VDD_3V3" selectedNet={selectedNet} onSelectNet={onSelectNet} />

      {/* Output to MCU ADC */}
      <WireNet d="M 770 262 L 940 262" net="ISENSE_ADC" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.4} color="#2563eb" label="ISENSE_A / B / C → ANx" labelX={852} labelY={252} />
      <WireNet d="M 770 302 L 940 302" net="ISENSE_ADC" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.4} color="#2563eb" />
      <WireNet d="M 770 342 L 940 342" net="ISENSE_ADC" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.4} color="#2563eb" />
      <NetTag x={940} y={302} net="ISENSE_ADC" selectedNet={selectedNet} onSelectNet={onSelectNet} />

      {/* Documented SMD Components under Shunts */}
      <text x={250} y={534} fontSize={10} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-700 dark:fill-slate-300">
        SMD Components Observed Under Shunts (Power Side):
      </text>

      <BlockNode
        x={250}
        y={548}
        w={225}
        h={84}
        title="Q_MID_SH — FDMA..."
        lines={['Under middle shunt (R_SH2)', 'onsemi/Fairchild MicroFET', 'Full P/N [TBD]']}
        status="TBD"
        componentId="Q_MID_SH"
        selectedComponent={selectedComponent}
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('Q_MID_SH')}
      />

      <BlockNode
        x={500}
        y={548}
        w={225}
        h={84}
        title="U_SH_R_FAULT [FAULT]"
        lines={['Under right shunt (R_SH3)', 'Blister/glossy crack suspect', 'Clean IPA + Macro Photo!']}
        status="FAULT"
        componentId="U_SH_R_FAULT"
        selectedComponent={selectedComponent}
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('U_SH_R_FAULT')}
        fillClass="fill-red-50/80 dark:fill-red-950/35"
      />

      <FaultFlagMarker x={500} y={482} label="FAULT-FLAG-02" sublabel="Clean IPA & verify before power!" show={showFaultFlags} onClick={() => onSelectComponent('U_SH_R_FAULT')} />
    </SchematicFrame>
  );
}
