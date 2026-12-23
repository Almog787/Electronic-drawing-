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
      <text x={40} y={52} fontSize={13.6} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
        SYSTEM BLOCK DIAGRAM — CROUZET 80350001 V1 (REV A: I144-03H1 / REV B: I144-03H3)
      </text>
      <text x={40} y={69} fontSize={9.8} className="fill-slate-500 dark:fill-slate-400">
        מסילות מתח: 9–75V DC_BUS · ~12V Buck (LM5116) · 3.3V (2× LD33 + נתיך 630mA) · 5V_ISO (WE 760390014) · בידוד CAN ו-STO
      </text>

      {/* Power Domain Backdrop */}
      <rect x={32} y={88} width={1136} height={240} rx={5} fill="none" stroke="#94a3b8" strokeWidth={1} strokeDasharray="6 4" />
      <text x={44} y={102} fontSize={8.8} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-500 dark:fill-slate-400">
        POWER DOMAIN (9–75 VDC · 12.5A label / 15.4A typ · 75A peak · E471143 / M1 709 / 94V-0)
      </text>

      {/* Isolation & Silkscreen Barrier */}
      <g transform="translate(40, 336)">
        <rect x={0} y={0} width={1120} height={18} rx={2} fill="#fef9c3" stroke="#ca8a04" strokeWidth={0.9} />
        <text x={560} y={12.5} textAnchor="middle" fontSize={8.8} fontWeight={700} fontFamily="var(--font-mono)" fill="#854d0e">
          ▲ POWER ↔ LOGIC SEPARATION · UL94V0 · FUSE E / 630mA · 2500 VAC CAN / 3750 Vrms STO ▲
        </text>
      </g>

      {/* Main Power Path */}
      <WireNet d="M 192 162 L 245 162" net="POWER_IN" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={3} color="#dc2626" label="POWER_IN" labelX={218} labelY={152} />
      <WireNet d="M 435 162 L 495 162" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={3} color="#dc2626" label="DC_BUS" labelX={465} labelY={152} />
      <WireNet d="M 695 162 L 735 162" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={3} color="#dc2626" />
      <WireNet d="M 935 140 L 995 140" net="PHASE_N" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.5} color="#0f172a" label="N (Noir)" labelX={965} labelY={132} />
      <WireNet d="M 935 166 L 995 166" net="PHASE_B" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.5} color="#64748b" label="B (Blanc)" labelX={965} labelY={158} />
      <WireNet d="M 935 192 L 995 192" net="PHASE_V" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.5} color="#047857" label="V (Vert)" labelX={965} labelY={184} />

      {/* Buck -> 3.3V -> MCU */}
      <WireNet d="M 595 224 L 595 256" net="V12_BUCK" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color="#047857" label="12V Buck" labelX={626} labelY={244} />
      <WireNet d="M 520 318 L 520 374" net="VDD_3V3" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#047857" label="3.3V (F1 630mA)" labelX={466} labelY={365} />

      {/* Sensing -> MCU */}
      <WireNet d="M 835 228 L 835 282 L 735 282" net="SHUNT_A_K" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#b45309" label="3× WCL2726 (1mΩ)" labelX={784} labelY={273} />
      <WireNet d="M 650 318 L 650 374" net="ISENSE_ADC" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#b45309" label="ADC/SPI" labelX={682} labelY={365} />

      {/* PWM MCU -> Inverter */}
      <WireNet d="M 650 404 L 910 404 L 910 228" net="PWM1H" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#2563eb" label="6× PWM → 3× LM5101" labelX={778} labelY={396} />

      {/* J3 / STO -> MCU */}
      <WireNet d="M 192 426 L 245 426" net="STO_1+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color={showFaultFlags ? '#b91c1c' : '#047857'} label="STO1/2" labelX={218} labelY={417} />
      <WireNet d="M 420 426 L 450 426" net="STO_1+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color={showFaultFlags ? '#b91c1c' : '#047857'} />

      {/* J2 CAN <-> Iso <-> MCU */}
      <WireNet d="M 192 544 L 255 544" net="CAN_H" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color="#0369a1" label="CAN_H/L" labelX={224} labelY={534} />
      <WireNet d="M 425 544 L 490 544 L 490 486" net="ECAN1_TX" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#0369a1" label="ECAN1" labelX={460} labelY={534} />

      {/* USB-UART -> MCU */}
      <WireNet d="M 940 544 L 650 544 L 650 486" net="UART_TX" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#475569" label="FT232RQ UART · JST4" labelX={795} labelY={534} />

      {/* Encoder -> MCU */}
      <WireNet d="M 1070 222 L 1070 434 L 650 434" net="ENC_QEI" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} dashed color="#64748b" label="AS5047P/AS5017P (4096 PPR)" labelX={865} labelY={425} />

      {/* Top Power Blocks */}
      <BlockNode x={40} y={116} w={152} h={98} title="J1 POWER" lines={['M16 3-pin · 79298664', '1: SHUNT + (2.2 Ω)', '2: POWER_IN (9-75V)', '3: GND_PWR (0V)']} status={showFaultFlags ? 'FAULT' : 'VERIFIED'} showStatusOverlays={showStatusOverlays} onDoubleClickSheet={2} onNavigateSheet={onNavigateSheet} />
      <BlockNode x={245} y={110} w={190} h={112} title="Input & Ballast (S2)" lines={['Pads: 2, 3, 4, 1', '0Ω Bridge 3↔1 [FAULT]', 'B127/G6P · B652/TGP', '3×160µF + 10µF (GPD)']} status={showFaultFlags ? 'FAULT' : 'LIKELY'} componentId="Q_IN" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onNavigateSheet(2)} onDoubleClickSheet={2} onNavigateSheet={onNavigateSheet} />
      <BlockNode x={495} y={110} w={200} h={114} title="LM5116 Buck (S3)" lines={['TI LM5116 (6–100V)', '2× FDMS86252L (150V)', 'WE • 101 (100 µH)', '→ Open Sheet 3']} status="VERIFIED" componentId="U_BUCK" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onNavigateSheet(3)} onDoubleClickSheet={3} onNavigateSheet={onNavigateSheet} />
      <BlockNode x={735} y={110} w={200} h={118} title="3-Phase Inverter (S4)" lines={['3×2 D2PAK [TBD]', 'Brown MLCC 1210/1812', '3× LM5101 (L5101/AM)', '→ Open Sheet 4']} status="LIKELY" componentId="Q_BRIDGE" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onNavigateSheet(4)} onDoubleClickSheet={4} onNavigateSheet={onNavigateSheet} />
      <BlockNode x={995} y={112} w={160} h={110} title="BLDC Stator" lines={['N (Noir / שחור)', 'B (Blanc / לבן)', 'V (Vert / ירוק)', '3000 RPM · 12.5A']} status="VERIFIED" showStatusOverlays={showStatusOverlays} onDoubleClickSheet={4} onNavigateSheet={onNavigateSheet} />

      {/* Sensing & LD33 Row */}
      <BlockNode x={470} y={252} w={140} h={66} title="2× LD33 + F1" lines={['F1: E / 630mA', 'F848 / E433 (3.3V)']} status="VERIFIED" componentId="F_630" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onNavigateSheet(3)} onDoubleClickSheet={3} onNavigateSheet={onNavigateSheet} />
      <BlockNode x={622} y={252} w={195} h={66} title="Sensing & Enc (S5)" lines={['WCL2726 (1mΩ) · MCP6294', 'AS5047P/AS5017P · MRC914']} status="VERIFIED" componentId="U_MCP6294" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onNavigateSheet(5)} onDoubleClickSheet={5} onNavigateSheet={onNavigateSheet} />

      {/* MCU Core */}
      <BlockNode x={450} y={374} w={200} h={112} title="dsPIC33EP512MU810" lines={['TQFP-100 · FOC / QEI', 'TXC 8.00 MHz Crystal', '2× ECAN · ADC · UART', '→ Open Sheet 6']} status="VERIFIED" componentId="U_MCU" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onNavigateSheet(6)} onDoubleClickSheet={6} onNavigateSheet={onNavigateSheet} />

      {/* I/O & STO */}
      <BlockNode x={40} y={374} w={152} h={98} title="J3 I/O + STO" lines={['M16 18-pin · 79513106', '2×10 Header on PCB', 'AN/IN/OUT · STO1/2', '>4.6V Required']} status="VERIFIED" showStatusOverlays={showStatusOverlays} onDoubleClickSheet={8} onNavigateSheet={onNavigateSheet} />
      <BlockNode x={245} y={376} w={175} h={96} title="2× TLP293 (S8)" lines={['P293 BLTB (3750 Vrms)', 'TVS/Diode Protection', '→ Open Sheet 8']} status={showFaultFlags ? 'FAULT' : 'VERIFIED'} componentId="U_OPTO" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onNavigateSheet(8)} onDoubleClickSheet={8} onNavigateSheet={onNavigateSheet} />

      {/* CANopen */}
      <BlockNode x={40} y={502} w={152} h={86} title="J2 CAN (M12)" lines={['27358015 · CiA 303-1', '1000 kbps · 0x20', 'Term: 27358014']} status="VERIFIED" showStatusOverlays={showStatusOverlays} onDoubleClickSheet={7} onNavigateSheet={onNavigateSheet} />
      <BlockNode x={255} y={498} w={170} h={94} title="CAN Isolation (S7)" lines={['2500 VAC · WE 760390014', 'SN6501 [REF-TOPOLOGY]', 'SI8621EC [LIKELY]']} status="REF-TOPOLOGY" componentId="T1_WE" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onNavigateSheet(7)} onDoubleClickSheet={7} onNavigateSheet={onNavigateSheet} />

      {/* USB-UART + JST */}
      <BlockNode x={940} y={498} w={215} h={94} title="FT232RQ & JST4 (S8)" lines={['Micro-USB B · QFN-32', 'White 4-pin JST [BURNT]', '→ Open Sheet 8']} status={showFaultFlags ? 'FAULT' : 'VERIFIED'} componentId="U_USB" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onNavigateSheet(8)} onDoubleClickSheet={8} onNavigateSheet={onNavigateSheet} />

      {/* Exact 3 Reported Fault Flags */}
      <FaultFlagMarker x={245} y={228} label="FAULT-FLAG-01" sublabel="0Ω Bridge 3↔1 (Dead Short)" show={showFaultFlags} onClick={() => onNavigateSheet(2)} />
      <FaultFlagMarker x={446} y={584} label="FAULT-FLAG-02" sublabel="Scorched 4-pin JST (USB)" show={showFaultFlags} onClick={() => { onSelectComponent('J_JST4'); onNavigateSheet(8); }} />
      <FaultFlagMarker x={636} y={584} label="FAULT-FLAG-03" sublabel="TLP293 · B127/B652 · F1 630mA" show={showFaultFlags} onClick={() => { onSelectComponent('U_OPTO'); onNavigateSheet(8); }} />
    </SchematicFrame>
  );
}

export function Sheet2PowerInput(props: SheetRenderProps) {
  const { doc, sheet, selectedNet, selectedComponent, showStatusOverlays, showFaultFlags, onSelectNet, onSelectComponent } = props;

  return (
    <SchematicFrame doc={doc} sheet={sheet}>
      <text x={40} y={52} fontSize={13.5} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
        POWER INPUT, EDGE PADS (2 / 3 / 4 / 1), 0Ω BRIDGE (FAULT-FLAG-01) &amp; B127 / B652
      </text>

      {/* J1 Connector */}
      <BlockNode x={38} y={108} w={172} h={168} title="J1 (M16 3-Pin Male)" lines={['Cable: 79298664 (AWG18)', 'HUMMEL 7.850.000.000', '', '1: SHUNT + (2.2 Ω ext)', '2: POWER_IN (9–75 VDC)', '3: GND_PWR (0V)']} status="VERIFIED" showStatusOverlays={showStatusOverlays} onSelect={() => onSelectNet('POWER_IN')} />

      {/* Dashed continuity J1 -> Edge Pads */}
      <WireNet d="M 210 198 L 250 198 L 250 144 L 284 144" net="POWER_IN" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} dashed color="#dc2626" />
      <WireNet d="M 210 218 L 260 218 L 260 196 L 284 196" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} dashed color="#0f172a" />
      <WireNet d="M 210 238 L 284 298" net="SHUNT_PLUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} dashed color="#b45309" />

      {/* Edge Pads 2, 3, 4, 1 WITH RED 0 Ω SHORTING BRIDGE (FAULT-FLAG-01) */}
      <g>
        <rect x={284} y={96} width={126} height={246} rx={4} className="fill-slate-100/90 dark:fill-slate-800/70 stroke-slate-500" strokeWidth={1.2} strokeDasharray="5 3" />
        <text x={347} y={111} textAnchor="middle" fontSize={8.4} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-600 dark:fill-slate-300">
          REV A EDGE PADS
        </text>

        <circle cx={312} cy={144} r={11} fill="#fff" stroke="#475569" strokeWidth={2} className="cursor-pointer" onClick={() => onSelectNet('PAD_2')} />
        <text x={312} y={148} textAnchor="middle" fontSize={10} fontWeight={700} fontFamily="var(--font-mono)" fill="#0f172a">2</text>
        <text x={332} y={147} fontSize={8.2} fontFamily="var(--font-mono)" className="fill-slate-700 dark:fill-slate-200">POWER_IN</text>

        <circle cx={312} cy={196} r={11} fill={showFaultFlags ? '#fef2f2' : '#fff'} stroke={showFaultFlags ? '#b91c1c' : '#475569'} strokeWidth={2} className="cursor-pointer" onClick={() => onSelectNet('PAD_3')} />
        <text x={312} y={200} textAnchor="middle" fontSize={10} fontWeight={700} fontFamily="var(--font-mono)" fill="#0f172a">3</text>
        <text x={332} y={199} fontSize={8.2} fontFamily="var(--font-mono)" fill={showFaultFlags ? '#991b1b' : '#334155'}>GND_PWR</text>

        <circle cx={312} cy={248} r={11} fill="#fef3c7" stroke="#b45309" strokeWidth={2} className="cursor-pointer" onClick={() => onSelectNet('PAD_4')} />
        <text x={312} y={252} textAnchor="middle" fontSize={10} fontWeight={700} fontFamily="var(--font-mono)" fill="#78350f">4</text>
        <text x={332} y={251} fontSize={8.2} fontFamily="var(--font-mono)" className="fill-slate-600 dark:fill-slate-300">under bridge</text>

        <circle cx={312} cy={298} r={11} fill={showFaultFlags ? '#fef2f2' : '#fff'} stroke={showFaultFlags ? '#b91c1c' : '#475569'} strokeWidth={2} className="cursor-pointer" onClick={() => onSelectNet('PAD_1')} />
        <text x={312} y={302} textAnchor="middle" fontSize={10} fontWeight={700} fontFamily="var(--font-mono)" fill="#0f172a">1</text>
        <text x={332} y={301} fontSize={8.2} fontFamily="var(--font-mono)" fill={showFaultFlags ? '#991b1b' : '#334155'}>SHUNT +</text>

        {/* Black 0Ω shorting jumper arching from Pad 3 directly over Pad 4 to Pad 1 */}
        {showFaultFlags && (
          <g>
            <path d="M 300 196 C 272 214, 272 282, 300 298" fill="none" stroke="#b91c1c" strokeWidth={4} />
            <text x={274} y={250} textAnchor="end" fontSize={8.5} fontWeight={700} fontFamily="var(--font-mono)" fill="#b91c1c">
              0 Ω!
            </text>
          </g>
        )}
      </g>

      <FaultFlagMarker x={236} y={356} label="FAULT-FLAG-01" sublabel="0Ω Bridge 3↔1 (NO 2.2Ω)" show={showFaultFlags} onClick={() => onSelectComponent('Q_IN')} />

      {/* Main Rails */}
      <WireNet d="M 410 144 L 446 144" net="POWER_IN" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={3} color="#dc2626" />
      <WireNet d="M 410 196 L 430 196 L 430 518 L 990 518" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.8} color="#0f172a" label="GND_PWR (0V — Ground Bounce Path)" labelX={585} labelY={510} />

      {/* Input MOSFETs + SMC/DO-214AB Diodes (B127/G6P & B652/TGP) */}
      <rect x={446} y={96} width={256} height={224} rx={4} fill={showFaultFlags ? '#fef2f2' : 'none'} fillOpacity={0.35} stroke={showFaultFlags ? '#b91c1c' : '#64748b'} strokeWidth={showFaultFlags ? 1.6 : 1.2} strokeDasharray="6 4" />
      <text x={456} y={113} fontSize={8.4} fontWeight={700} fontFamily="var(--font-mono)" fill={showFaultFlags ? '#991b1b' : '#475569'}>
        2× D2PAK [TBD] + SMC B127/G6P &amp; B652/TGP
      </text>
      <MosfetSymbol x={496} y={160} label="Q_IN1" sublabel="Left of N [TBD]" onClick={() => onSelectComponent('Q_IN')} />
      <MosfetSymbol x={496} y={248} label="Q_IN2" sublabel="Near V [TBD]" onClick={() => onSelectComponent('Q_IN')} />

      <WireNet d="M 542 160 L 584 160" net="POWER_IN" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#dc2626" />
      <DiodeSymbol x={600} y={160} label="B127 / G6P" value="SMC [LIKELY]" direction="right" highlighted={showFaultFlags} onClick={() => onSelectComponent('Q_IN')} />
      <WireNet d="M 616 160 L 702 160 L 702 226" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color="#dc2626" />

      <TvsSymbol x={648} y={256} label="B652 / TGP" value="TVS [LIKELY]" highlighted={showFaultFlags} onClick={() => onSelectComponent('Q_IN')} />
      <WireNet d="M 648 226 L 648 238" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#dc2626" />
      <WireNet d="M 648 274 L 648 318" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.5} dashed color="#0f172a" />

      {/* DC_BUS Rail + Bulk Cap Bank */}
      <WireNet d="M 702 226 L 948 226" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={3.2} color="#dc2626" label="DC_BUS → Sheet 3 (LM5116) & Sheet 4" labelX={824} labelY={214} />
      <NetTag x={948} y={226} net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} />

      <text x={720} y={258} fontSize={9.2} fontWeight={700} fontFamily="var(--font-mono)" className="fill-emerald-700 dark:fill-emerald-400">
        DC-BUS BULK: 3× bJ GPD 160µF/100V + 8GH 10µF/100V [VERIFIED]
      </text>
      {[728, 800, 872, 944].map((cx, i) => (
        <g key={cx}>
          <WireNet d={`M ${cx} 226 L ${cx} 316`} net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#dc2626" />
          <ElectrolyticCap x={cx} y={340} label={`C_BULK${i + 1}`} value={i < 3 ? '160µF/100V' : '10µF/100V'} />
          <WireNet d={`M ${cx} 364 L ${cx} 518`} net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#0f172a" />
        </g>
      ))}
      <CapSymbol x={1028} y={340} label="C_EGF1/2" value="eGF [VER]" vertical />
      <WireNet d="M 944 226 L 1028 226 L 1028 324" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.4} color="#dc2626" />
      <WireNet d="M 1028 356 L 1028 518 L 990 518" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.4} color="#0f172a" />

      {/* Fuse E / 630mA + R_1004 / R_2002 */}
      <BlockNode x={456} y={356} w={238} h={84} title="F1: E / 630mA (SMD Fuse)" lines={['Gold/Yellow body under MRC914', 'Logic / Interface protection', 'CRITICAL: Verify in FAULT-FLAG-03']} status={showFaultFlags ? 'FAULT' : 'VERIFIED'} componentId="F_630" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onSelectComponent('F_630')} />

      <g transform="translate(38, 424)">
        <rect x={0} y={0} width={356} height={82} rx={4} className="fill-slate-50 dark:fill-slate-900 stroke-slate-400" strokeWidth={1.1} strokeDasharray="5 3" />
        <text x={12} y={18} fontSize={8.5} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-700 dark:fill-slate-200">
          Passives Near B/N (Controller Side [VERIFIED]):
        </text>
        <ResistorSymbol x={86} y={48} label="R_1004" value="100kΩ / 1MΩ" />
        <ResistorSymbol x={218} y={48} label="R_2002" value="20 kΩ" />
        <text x={294} y={51} fontSize={7.6} fontFamily="var(--font-mono)" fill="#64748b">+ SOIC-8 [TBD]</text>
      </g>

      <GroundSymbol x={430} y={518} />
      <GroundSymbol x={990} y={518} />

      <g transform="translate(456, 456)">
        <rect x={0} y={0} width={696} height={44} rx={3} fill="#fef2f2" stroke="#b91c1c" strokeWidth={1.2} />
        <text x={12} y={18} fontSize={9} fontWeight={700} fontFamily="var(--font-mono)" fill="#991b1b">
          V = L · dI/dt (Non-standard Cable + 0Ω Bridge on 3↔1):
        </text>
        <text x={12} y={34} fontSize={8.2} fontFamily="var(--font-mono)" fill="#7f1d1d">
          Ballast Dead Short → Destroys MOSFETs → Inductive Spike blows B127/B652 TVS → Ground Bounce damages TLP293.
        </text>
      </g>
    </SchematicFrame>
  );
}

export function Sheet3InverterBridge(props: SheetRenderProps) {
  const { doc, sheet, selectedNet, selectedComponent, showStatusOverlays, onSelectNet, onSelectComponent } = props;

  return (
    <SchematicFrame doc={doc} sheet={sheet}>
      <text x={40} y={52} fontSize={13.5} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
        SYNCHRONOUS BUCK POWER SUPPLY — TI LM5116 + 2× FDMS86252L + WE 100µH + LD33
      </text>
      <text x={40} y={69} fontSize={9.6} className="fill-slate-500 dark:fill-slate-400">
        [VERIFIED] TI LM5116 (~89AJIXU / MH, 6–100V) · onsemi FDMS86252L (150V/12A/56mΩ) · WE • 101 (100 µH) · ST LD33 (3.3V)
      </text>

      <NetTag x={52} y={168} net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} />
      <WireNet d="M 134 168 L 560 168" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={3} color="#dc2626" label="DC_BUS (9–75 VDC)" labelX={290} labelY={158} />

      {/* TI LM5116 Controller */}
      <BlockNode
        x={126}
        y={238}
        w={248}
        h={192}
        title="U_BUCK: TI LM5116"
        lines={[
          'Marking: ~89AJIXU / LM5116 / MH',
          'Package: HTSSOP-20 [VERIFIED]',
          'Range: 6–100 VDC Input',
          '',
          '• HO → High-Side FDMS86252L',
          '• LO → Low-Side FDMS86252L',
          '• SW → WE • 101 (100 µH)',
          '• FB / COMP / CS [REF-TOPOLOGY]',
        ]}
        status="VERIFIED"
        componentId="U_BUCK"
        selectedComponent={selectedComponent}
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('U_BUCK')}
      />
      <WireNet d="M 250 168 L 250 238" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#dc2626" />
      <CapSymbol x={182} y={202} label="C_IN" value="MLCC" vertical />

      {/* High-Side & Low-Side FDMS86252L */}
      <MosfetSymbol x={550} y={226} label="Q_BUCK_H" sublabel="FDMS86252L" onClick={() => onSelectComponent('Q_BUCK')} />
      <MosfetSymbol x={550} y={396} label="Q_BUCK_L" sublabel="FDMS86252L" onClick={() => onSelectComponent('Q_BUCK')} />
      <WireNet d="M 560 168 L 560 198" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.5} color="#dc2626" />
      <WireNet d="M 374 282 L 496 282 L 496 226 L 522 226" net="V12_BUCK" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#2563eb" label="HO" labelX={436} labelY={274} />
      <WireNet d="M 374 366 L 496 366 L 496 396 L 522 396" net="V12_BUCK" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#2563eb" label="LO" labelX={436} labelY={358} />
      <WireNet d="M 560 254 L 560 368" net="V12_BUCK" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.6} color="#047857" />
      <WireNet d="M 560 424 L 560 518" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.4} color="#0f172a" />

      {/* WE • 101 (100 µH) Power Inductor */}
      <WireNet d="M 560 310 L 636 310" net="V12_BUCK" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.6} color="#047857" label="SW" labelX={594} labelY={300} />
      <InductorSymbol x={662} y={310} label="L_PWR (WE • 101)" value="100 µH [VERIFIED]" onClick={() => onSelectComponent('L_PWR')} />
      <WireNet d="M 688 310 L 908 310" net="V12_BUCK" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.8} color="#047857" label="V12_BUCK (~12V → LM5101 Drivers)" labelX={798} labelY={298} />

      <CapSymbol x={752} y={356} label="C_OUT1" value="TBD" vertical />
      <WireNet d="M 752 310 L 752 340" net="V12_BUCK" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.4} color="#047857" />
      <WireNet d="M 752 372 L 752 518" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.4} color="#0f172a" />

      {/* Fuse E / 630mA + Dual ST LD33 3.3V */}
      <BlockNode x={818} y={362} w={132} h={64} title="F1: E / 630mA" lines={['Gold/Yellow SMD', 'Logic Protection']} status="VERIFIED" componentId="F_630" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onSelectComponent('F_630')} />
      <WireNet d="M 884 310 L 884 362" net="V12_BUCK" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#047857" />
      <WireNet d="M 950 394 L 986 394" net="VDD_3V3" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#047857" />

      <BlockNode x={986} y={288} w={168} h={74} title="U_LDO_C — LD33" lines={['F848 / E433 (Rev A)', 'Controller 3.3V']} status="VERIFIED" componentId="U_LDO" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onSelectComponent('U_LDO')} />
      <BlockNode x={986} y={380} w={168} h={74} title="U_LDO_P — LD33" lines={['F848 (SOT-223)', 'Power-Side 3.3V']} status="VERIFIED" componentId="U_LDO" selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onSelectComponent('U_LDO')} />
      <NetTag x={1070} y={252} net="VDD_3V3" selectedNet={selectedNet} onSelectNet={onSelectNet} />
      <WireNet d="M 1070 262 L 1070 288" net="VDD_3V3" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color="#047857" />

      {/* Ground Bus */}
      <WireNet d="M 250 430 L 250 518 L 1070 518 L 1070 454" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color="#0f172a" />
      <GroundSymbol x={250} y={518} />
      <GroundSymbol x={560} y={518} />
    </SchematicFrame>
  );
}

export function Sheet4CurrentSensing(props: SheetRenderProps) {
  const { doc, sheet, selectedNet, selectedComponent, showStatusOverlays, onSelectNet, onSelectComponent, onNavigateSheet } = props;

  const phases = [
    { idx: 1, x: 356, driver: 'U_DRV1', qh: 'Q_VH', ql: 'Q_VL', shunt: 'R_SH1', pwmH: 'PWM3H', pwmL: 'PWM3L', rgh: 'R_GH1', rgl: 'R_GL1', rb: 'R_B1', db: 'D_BOOT1', phaseNet: 'PHASE_V', phaseLabel: 'V (Vert)', phaseColor: '#047857', shuntNet: 'SHUNT_A_K' },
    { idx: 2, x: 646, driver: 'U_DRV2', qh: 'Q_BH', ql: 'Q_BL', shunt: 'R_SH2', pwmH: 'PWM2H', pwmL: 'PWM2L', rgh: 'R_GH2', rgl: 'R_GL2', rb: 'R_B2', db: 'D_BOOT2', phaseNet: 'PHASE_B', phaseLabel: 'B (Blanc)', phaseColor: '#64748b', shuntNet: 'SHUNT_B_K' },
    { idx: 3, x: 936, driver: 'U_DRV3', qh: 'Q_NH', ql: 'Q_NL', shunt: 'R_SH3', pwmH: 'PWM1H', pwmL: 'PWM1L', rgh: 'R_GH3', rgl: 'R_GL3', rb: 'R_B3', db: 'D_BOOT3', phaseNet: 'PHASE_N', phaseLabel: 'N (Noir)', phaseColor: '#0f172a', shuntNet: 'SHUNT_C_K' },
  ];

  return (
    <SchematicFrame doc={doc} sheet={sheet}>
      <text x={40} y={52} fontSize={13.2} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
        3-PHASE INVERTER BRIDGE (6× D2PAK), 3× LM5101 (L5101/AM) &amp; 22R6 / 10R0
      </text>
      <text x={40} y={69} fontSize={9.6} className="fill-slate-500 dark:fill-slate-400">
        מטריצה 3×2 D2PAK [TBD] · קבלי MLCC חומים 1210/1812 · 3× WCL2726 (0.001 Ω ±1%) → Sheet 5
      </text>

      <NetTag x={56} y={102} net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} />
      <WireNet d="M 136 102 L 946 102" net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={3.2} color="#dc2626" label="DC_BUS (9–75 VDC)" labelX={230} labelY={93} />

      <NetTag x={56} y={136} net="V12_BUCK" selectedNet={selectedNet} onSelectNet={onSelectNet} />
      <WireNet d="M 164 136 L 832 136" net="V12_BUCK" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} dashed color="#047857" />

      {[504, 794].map((cx, i) => (
        <g key={cx} transform={`translate(${cx}, 168)`}>
          <rect x={-16} y={-28} width={32} height={56} rx={3} fill="#fef3c7" stroke="#92400e" strokeWidth={1} strokeDasharray="3 2" />
          <text x={0} y={-11} textAnchor="middle" fontSize={7.2} fontWeight={700} fontFamily="var(--font-mono)" fill="#92400e">MLCC{i + 1}</text>
          <line x1={-7} y1={1} x2={7} y2={1} stroke="#78350f" strokeWidth={2} />
          <line x1={-7} y1={7} x2={7} y2={7} stroke="#78350f" strokeWidth={2} />
          <text x={0} y={20} textAnchor="middle" fontSize={6.5} fontFamily="var(--font-mono)" fill="#92400e">1210</text>
        </g>
      ))}

      <WireNet d="M 156 566 L 980 566" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={3} color="#0f172a" label="GND_PWR (0V)" labelX={248} labelY={584} />
      <GroundSymbol x={156} y={566} />

      {phases.map((p) => (
        <g key={p.idx}>
          <BlockNode x={p.x - 216} y={238} w={116} h={106} title={p.driver} lines={['L5101 / AM', 'TI LM5101', '100V/118V', 'SOIC-8']} status="LIKELY" componentId={p.driver} selectedComponent={selectedComponent} showStatusOverlays={showStatusOverlays} onSelect={() => onSelectComponent(p.driver)} />
          <WireNet d={`M ${p.x - 160} 136 L ${p.x - 160} 164`} net="V12_BUCK" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.3} color="#047857" />
          <DiodeSymbol x={p.x - 160} y={180} label={p.db} value="Boot" direction="down" />
          <ResistorSymbol x={p.x - 134} y={206} label={p.rb} value="10R0" />
          <WireNet d={`M ${p.x - 160} 196 L ${p.x - 156} 206`} net="V12_BUCK" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.2} color="#047857" />
          <WireNet d={`M ${p.x - 112} 206 L ${p.x - 112} 238`} net="V12_BUCK" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.2} color="#047857" />

          <NetTag x={p.x - 224} y={272} net={p.pwmH} selectedNet={selectedNet} onSelectNet={onSelectNet} align="right" />
          <WireNet d={`M ${p.x - 224} 272 L ${p.x - 216} 272`} net={p.pwmH} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#2563eb" />
          <NetTag x={p.x - 224} y={310} net={p.pwmL} selectedNet={selectedNet} onSelectNet={onSelectNet} align="right" />
          <WireNet d={`M ${p.x - 224} 310 L ${p.x - 216} 310`} net={p.pwmL} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#2563eb" />

          <WireNet d={`M ${p.x + 10} 102 L ${p.x + 10} 166`} net="DC_BUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color="#dc2626" />
          <MosfetSymbol x={p.x} y={194} label={p.qh} sublabel="D2PAK [TBD]" onClick={() => onSelectComponent('Q_BRIDGE')} />
          <WireNet d={`M ${p.x - 100} 262 L ${p.x - 88} 262`} net={p.pwmH} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.5} color="#2563eb" />
          <ResistorSymbol x={p.x - 66} y={262} label={p.rgh} value="22R6/22R0" />
          <WireNet d={`M ${p.x - 44} 262 L ${p.x - 36} 262 L ${p.x - 36} 194 L ${p.x - 28} 194`} net={p.pwmH} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.5} color="#2563eb" />

          <WireNet d={`M ${p.x + 10} 222 L ${p.x + 10} 366`} net={p.phaseNet} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.8} color={p.phaseColor} />
          <circle cx={p.x + 10} cy={292} r={4.5} fill={p.phaseColor} />
          <WireNet d={`M ${p.x + 10} 292 L ${p.x + 90} 292`} net={p.phaseNet} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={3} color={p.phaseColor} label={p.phaseLabel} labelX={p.x + 52} labelY={282} />
          <circle cx={p.x + 90} cy={292} r={7} fill="#ffffff" stroke={p.phaseColor} strokeWidth={2.2} className="cursor-pointer" onClick={() => onSelectNet(p.phaseNet)} />
          <text x={p.x + 90} y={295} textAnchor="middle" fontSize={8.5} fontWeight={700} fill={p.phaseColor}>
            {p.idx === 1 ? 'V' : p.idx === 2 ? 'B' : 'N'}
          </text>

          <MosfetSymbol x={p.x} y={394} label={p.ql} sublabel="D2PAK [TBD]" onClick={() => onSelectComponent('Q_BRIDGE')} />
          <WireNet d={`M ${p.x - 100} 322 L ${p.x - 88} 322`} net={p.pwmL} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.5} color="#2563eb" />
          <ResistorSymbol x={p.x - 66} y={322} label={p.rgl} value="22R6/22R0" />
          <WireNet d={`M ${p.x - 44} 322 L ${p.x - 36} 322 L ${p.x - 36} 394 L ${p.x - 28} 394`} net={p.pwmL} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.5} color="#2563eb" />

          <WireNet d={`M ${p.x + 10} 422 L ${p.x + 10} 474`} net={p.shuntNet} selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#b45309" />
          <ShuntResistor x={p.x + 10} y={496} label={`${p.shunt} 1mΩ`} onClick={() => onNavigateSheet(5)} />
          <WireNet d={`M ${p.x + 10} 518 L ${p.x + 10} 566`} net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color="#0f172a" />
          <NetTag x={p.x - 42} y={484} net={p.shuntNet} selectedNet={selectedNet} onSelectNet={onSelectNet} align="right" />
        </g>
      ))}
    </SchematicFrame>
  );
}
