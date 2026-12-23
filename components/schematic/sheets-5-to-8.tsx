'use client';

import React from 'react';
import {
  BlockNode,
  CapSymbol,
  DiodeSymbol,
  FaultFlagMarker,
  GroundSymbol,
  InductorSymbol,
  NetTag,
  OptoSymbol,
  ResistorSymbol,
  SchematicFrame,
  TvsSymbol,
  WireNet,
  type SheetRenderProps,
} from './primitives';

export function Sheet5McuCore(props: SheetRenderProps) {
  const { doc, sheet, selectedNet, selectedComponent, showStatusOverlays, onSelectNet, onSelectComponent } = props;

  const leftPorts = [
    { net: 'VDD_3V3', y: 185 },
    { net: 'OSC_8M', y: 248 },
    { net: 'ISENSE_ADC', y: 332 },
    { net: 'ENC_QEI', y: 386 },
    { net: 'STO_1+', y: 440 },
  ];

  const rightPorts = [
    { net: 'PWM1H', y: 175 },
    { net: 'PWM1L', y: 205 },
    { net: 'PWM2H', y: 245 },
    { net: 'PWM2L', y: 275 },
    { net: 'PWM3H', y: 315 },
    { net: 'PWM3L', y: 345 },
    { net: 'ECAN1_TX', y: 398 },
    { net: 'ECAN1_RX', y: 428 },
    { net: 'USB_D+', y: 472 },
    { net: 'USB_D-', y: 502 },
  ];

  return (
    <SchematicFrame doc={doc} sheet={sheet}>
      <text x={40} y={54} fontSize={14} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
        MCU CORE — dsPIC33EP512MU810-E/PT, C_Y1/2, 4002E, L_AUX &amp; R_MCU1..8
      </text>
      <text x={40} y={71} fontSize={9.8} fontFamily="var(--font-mono)" className="fill-amber-700 dark:fill-amber-400">
        NOTE: Logical interfaces + observed passive rows shown. Unprinted SMD values marked [TBD].
      </text>

      {/* Main MCU IC Box */}
      <BlockNode
        x={380}
        y={136}
        w={430}
        h={376}
        title="U_MCU: dsPIC33EP512MU810-E/PT"
        lines={[
          'Microchip 16-bit Motor Control DSC · TQFP-100',
          'Marking: 234113T · Supply: 3.0–3.6 VDC (LD33) [VERIFIED]',
          '',
          'Logical Peripherals Mapped:',
          '  • PWM1H/L, PWM2H/L, PWM3H/L → L5101 + 22R0 / 10R0',
          '  • ANx → Shunts, DC-Bus, AN_1/AN_2, Temp Sensors',
          '  • ECAN1 (TX/RX) → Isolated CANopen Interface',
          '  • USB D+/D- → J4 Micro-USB B + ESD TVS',
          '  • QEI / SPI → 4096 PPR Magnetic Encoder [TBD]',
          '  • STO_1/2 → Dual TLP293 Photocouplers (Sheet 7)',
        ]}
        status="VERIFIED"
        componentId="U_MCU"
        selectedComponent={selectedComponent}
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('U_MCU')}
      />

      {/* Bi-color LED indicator block */}
      <BlockNode
        x={440}
        y={422}
        w={310}
        h={68}
        title="Status LED (CiA 301)"
        lines={['LED_RUN (Green) / LED_ERR (Red)', 'Bi-color CANopen state indicator']}
        status="VERIFIED"
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('U_MCU')}
      />

      {/* Crystal Y1 + Load Caps C_Y1 / C_Y2 */}
      <BlockNode
        x={96}
        y={214}
        w={146}
        h={68}
        title="Y1 — TXC 8.00"
        lines={['TXC 8.00 / SZMQ', '8.00 MHz Dark Metal']}
        status="VERIFIED"
        componentId="Y1"
        selectedComponent={selectedComponent}
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('Y1')}
      />
      <WireNet d="M 242 248 L 380 248" net="OSC_8M" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#047857" label="8.00 MHz" labelX={316} labelY={240} />
      <CapSymbol x={274} y={280} label="C_Y1" value="TBD pF" vertical />
      <CapSymbol x={334} y={280} label="C_Y2" value="TBD pF" vertical />
      <WireNet d="M 274 248 L 274 264" net="OSC_8M" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.2} color="#047857" />
      <WireNet d="M 334 248 L 334 264" net="OSC_8M" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.2} color="#047857" />
      <WireNet d="M 274 296 L 274 308 L 334 308 L 334 296" net="GND_D" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.2} color="#0f172a" />

      {/* Left Ports */}
      {leftPorts.map((p) =>
        p.net === 'OSC_8M' ? null : (
          <g key={p.net}>
            <WireNet
              d={`M 242 ${p.y} L 380 ${p.y}`}
              net={p.net}
              selectedNet={selectedNet}
              onSelectNet={onSelectNet}
              strokeWidth={2}
              color={p.net === 'VDD_3V3' ? '#047857' : p.net === 'ISENSE_ADC' ? '#b45309' : p.net === 'STO_1+' ? '#dc2626' : '#334155'}
            />
            <NetTag x={242} y={p.y} net={p.net} selectedNet={selectedNet} onSelectNet={onSelectNet} align="right" />
          </g>
        )
      )}

      {/* Right Ports */}
      {rightPorts.map((p) => (
        <g key={p.net}>
          <WireNet
            d={`M 810 ${p.y} L 948 ${p.y}`}
            net={p.net}
            selectedNet={selectedNet}
            onSelectNet={onSelectNet}
            strokeWidth={2}
            color={p.net.startsWith('PWM') ? '#2563eb' : p.net.startsWith('ECAN') ? '#0369a1' : '#475569'}
          />
          <NetTag x={948} y={p.y} net={p.net} selectedNet={selectedNet} onSelectNet={onSelectNet} align="left" />
        </g>
      ))}

      {/* Internal LD33 reference + decoupling caps */}
      <BlockNode
        x={96}
        y={114}
        w={146}
        h={58}
        title="LD33 / E433"
        lines={['3.3V LDO (Sheet 2)']}
        status="VERIFIED"
        componentId="U_LDO"
        selectedComponent={selectedComponent}
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('U_LDO')}
      />
      <WireNet d="M 242 144 L 306 144 L 306 185" net="VDD_3V3" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#047857" />
      <CapSymbol x={346} y={160} label="C_VDD" value="MLCC" vertical />
      <WireNet d="M 306 144 L 346 144" net="VDD_3V3" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.2} color="#047857" />

      {/* Aux Microchip 4002E / 319JPH + Small Choke L_AUX */}
      <BlockNode
        x={44}
        y={496}
        w={176}
        h={74}
        title="U_MC_AUX [TBD]"
        lines={['Microchip 4002E / 319JPH', 'SMD-8 (top-right PCB)']}
        status="TBD"
        componentId="U_MC_AUX"
        selectedComponent={selectedComponent}
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('U_MC_AUX')}
      />
      <g transform="translate(242, 502)">
        <rect x={0} y={0} width={118} height={64} rx={4} className="fill-slate-50 dark:fill-slate-900 stroke-slate-400" strokeWidth={1} strokeDasharray="4 2" />
        <InductorSymbol x={59} y={36} label="L_AUX" value="SMD [TBD]" />
        <text x={59} y={56} textAnchor="middle" fontSize={6.8} fontFamily="var(--font-mono)" fill="#64748b">
          Near 261B / QFN
        </text>
      </g>

      {/* Neat R_MCU1..8 Passive Row observed directly below dsPIC33 */}
      <g transform="translate(380, 528)">
        <rect x={0} y={0} width={430} height={82} rx={4} className="fill-slate-50 dark:fill-slate-900 stroke-slate-400" strokeWidth={1.1} strokeDasharray="5 3" />
        <text x={14} y={16} fontSize={8.4} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-700 dark:fill-slate-200">
          R_MCU1..8 — Ordered SMD Resistor Row Below dsPIC33 [TBD]
        </text>
        {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
          <ResistorSymbol key={i} x={30 + i * 52} y={48} label={`R${i + 1}`} value="TBD" />
        ))}
      </g>

      {/* Ground */}
      <WireNet d="M 960 564 L 960 594" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#0f172a" />
      <GroundSymbol x={960} y={594} label="GND_D / VSS" />
    </SchematicFrame>
  );
}

export function Sheet6CanInterface(props: SheetRenderProps) {
  const { doc, sheet, selectedNet, selectedComponent, showStatusOverlays, onSelectNet, onSelectComponent } = props;

  return (
    <SchematicFrame doc={doc} sheet={sheet}>
      <text x={40} y={54} fontSize={13.5} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
        ISOLATED CANOPEN — SN6501, WE 760390014, R_CAN_6R8 (6R80) &amp; SCHOTTKY [REF-TOPOLOGY]
      </text>
      <text x={40} y={71} fontSize={9.4} fontFamily="var(--font-mono)" fill="#0369a1">
        SN6501 → WE 760390014 (2500 VAC) → 6R80 (6.8 Ω [VERIFIED]) → Dual Schottky + Filter Caps + Opt. TPS76350 → CAN Xcvr + TVS → J2
      </text>

      {/* Isolation Barrier dashed vertical line */}
      <line x1={470} y1={96} x2={470} y2={610} stroke="#0369a1" strokeWidth={2} strokeDasharray="8 6" />
      <rect x={392} y={96} width={156} height={24} rx={3} fill="#e0f2fe" stroke="#0369a1" strokeWidth={1} />
      <text x={470} y={112} textAnchor="middle" fontSize={9.5} fontWeight={700} fontFamily="var(--font-mono)" fill="#0c4a6e">
        2500 VAC ISOLATION
      </text>

      <text x={225} y={132} textAnchor="middle" fontSize={10} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-600 dark:fill-slate-300">
        LOGIC DOMAIN (MCU Side · GND_D)
      </text>
      <text x={830} y={132} textAnchor="middle" fontSize={10} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-600 dark:fill-slate-300">
        ISOLATED CAN DOMAIN (Bus Side · GND_ISO)
      </text>

      {/* TI App Note Primary Supply */}
      <NetTag x={38} y={222} net="V5_LOGIC" selectedNet={selectedNet} onSelectNet={onSelectNet} />
      <WireNet d="M 130 222 L 185 222" net="V5_LOGIC" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} dashed color="#0369a1" label="5V" labelX={158} labelY={214} />

      {/* SN6501 Push-Pull Transformer Driver [REF-TOPOLOGY] */}
      <BlockNode
        x={185}
        y={162}
        w={170}
        h={120}
        title="U_SN6501"
        lines={[
          'TI Push-Pull Driver',
          'SOT-23-5 · 5V → 5V',
          'Center-Tap Primary',
          '(Verify on PCB)',
        ]}
        status="REF-TOPOLOGY"
        componentId="U_SN6501"
        selectedComponent={selectedComponent}
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('U_SN6501')}
      />
      <GroundSymbol x={270} y={282} label="GND_D" />

      {/* Push-Pull Drive lines (D1, Center-Tap, D2) */}
      <WireNet d="M 355 198 L 395 198" net="V5_LOGIC" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} dashed color="#0369a1" label="D1" labelX={375} labelY={191} />
      <WireNet d="M 355 222 L 395 222" net="V5_LOGIC" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#0369a1" label="CT" labelX={375} labelY={215} />
      <WireNet d="M 355 246 L 395 246" net="V5_LOGIC" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} dashed color="#0369a1" label="D2" labelX={375} labelY={239} />

      {/* Transformer WE 760390014 */}
      <BlockNode
        x={395}
        y={156}
        w={150}
        h={136}
        title="T1: WE 760390014"
        lines={[
          'WE-PPTI Push-Pull',
          'Ratio: 1:1.3',
          '475 µH min',
          '2500 VAC Iso',
        ]}
        status="VERIFIED"
        componentId="T1_WE"
        selectedComponent={selectedComponent}
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('T1_WE')}
      />

      {/* Verified 6R80 (6.8 Ω) damping/series resistor near WE 760390014 */}
      <WireNet d="M 545 202 L 560 202" net="VCC_ISO_5V" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} color="#0369a1" />
      <ResistorSymbol
        x={582}
        y={202}
        label="R_CAN_6R8"
        value="6R80 (6.8Ω)"
        onClick={() => onSelectComponent('R_CAN_6R8')}
      />
      <WireNet d="M 604 202 L 626 202" net="VCC_ISO_5V" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} color="#0369a1" />
      <WireNet d="M 545 244 L 626 244" net="VCC_ISO_5V" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} dashed color="#0369a1" />

      {/* Real Dual Schottky Rectifier Symbols + Filter Cap [REF-TOPOLOGY] */}
      <g transform="translate(626, 166)">
        <rect x={0} y={0} width={132} height={114} rx={4} fill="#f0f9ff" stroke="#0369a1" strokeWidth={1.2} strokeDasharray="5 3" />
        <text x={66} y={14} textAnchor="middle" fontSize={7.6} fontWeight={700} fontFamily="var(--font-mono)" fill="#0369a1">
          Schottky Rect. [REF]
        </text>
        <DiodeSymbol x={34} y={40} label="D_ISO1" direction="right" schottky onClick={() => onSelectComponent('D_ISO_RECT')} />
        <DiodeSymbol x={34} y={82} label="D_ISO2" direction="right" schottky onClick={() => onSelectComponent('D_ISO_RECT')} />
        <line x1={50} y1={40} x2={78} y2={40} stroke="#0369a1" strokeWidth={1.5} />
        <line x1={50} y1={82} x2={78} y2={82} stroke="#0369a1" strokeWidth={1.5} />
        <line x1={78} y1={40} x2={78} y2={82} stroke="#0369a1" strokeWidth={1.6} />
        <CapSymbol x={102} y={76} label="C_ISO" value="TBD" vertical />
        <line x1={78} y1={60} x2={132} y2={60} stroke="#0369a1" strokeWidth={1.6} />
      </g>

      {/* Optional TPS76350 5V LDO [REF-TOPOLOGY] */}
      <WireNet d="M 758 226 L 800 226" net="VCC_ISO_5V" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} dashed color="#0369a1" />
      <BlockNode
        x={800}
        y={168}
        w={165}
        h={106}
        title="U_ISO_LDO (Opt.)"
        lines={[
          'e.g. TPS76350',
          '5V LDO Regulator',
          'Optional in App Note',
        ]}
        status="REF-TOPOLOGY"
        componentId="U_ISO_LDO"
        selectedComponent={selectedComponent}
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('U_ISO_LDO')}
      />

      {/* Isolated 5V rail down to CAN Transceiver */}
      <WireNet
        d="M 882 274 L 882 318 L 716 318 L 716 350"
        net="VCC_ISO_5V"
        selectedNet={selectedNet}
        onSelectNet={onSelectNet}
        strokeWidth={2.2}
        dashed
        color="#0369a1"
        label="VCC_ISO_5V [REF-TOPOLOGY]"
        labelX={800}
        labelY={310}
      />

      {/* MCU ECAN1 nets crossing isolation */}
      <NetTag x={150} y={398} net="ECAN1_TX" selectedNet={selectedNet} onSelectNet={onSelectNet} />
      <NetTag x={150} y={448} net="ECAN1_RX" selectedNet={selectedNet} onSelectNet={onSelectNet} />
      <WireNet d="M 240 398 L 620 398" net="ECAN1_TX" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#2563eb" />
      <WireNet d="M 240 448 L 620 448" net="ECAN1_RX" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#2563eb" />
      <text x={380} y={426} textAnchor="middle" fontSize={8.5} fontFamily="var(--font-mono)" fill="#0369a1">
        Digital Iso / Iso Transceiver [TBD]
      </text>

      {/* CAN Transceiver [TBD] */}
      <BlockNode
        x={620}
        y={350}
        w={190}
        h={136}
        title="U_CAN [TBD]"
        lines={[
          'CAN Transceiver',
          '(Isolated / Non-isolated)',
          'Part Number [TBD]',
          'CiA DS 301 / 402',
          'Baud: 1000 kbps · 0x20',
        ]}
        status="TBD"
        componentId="U_CAN_XCVR"
        selectedComponent={selectedComponent}
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('U_CAN_XCVR')}
      />

      {/* Real TVS Protection + Termination Hint on CAN_H / CAN_L */}
      <WireNet d="M 810 392 L 995 392" net="CAN_H" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color="#0369a1" label="CAN_H (3.5V)" labelX={905} labelY={383} />
      <WireNet d="M 810 432 L 995 432" net="CAN_L" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color="#0284c7" label="CAN_L (1.5V)" labelX={905} labelY={423} />
      <TvsSymbol x={868} y={472} label="TVS_CAN" value="ESD [TBD]" onClick={() => onSelectNet('CAN_H')} />
      <WireNet d="M 868 392 L 868 454" net="CAN_H" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.2} color="#0369a1" />
      <WireNet d="M 868 490 L 868 530" net="GND_ISO" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.2} color="#0f172a" />
      <ResistorSymbol x={936} y={412} label="R_TERM" value="120Ω ext" vertical />
      <WireNet d="M 936 392 L 936 390" net="CAN_H" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1} color="#64748b" />

      <WireNet d="M 716 486 L 716 530 L 995 530" net="GND_ISO" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#0f172a" label="GND_ISO" labelX={865} labelY={522} />
      <GroundSymbol x={716} y={530} label="GND_ISO" />
      <GroundSymbol x={682} y={282} label="GND_ISO" />

      {/* J2 Connector */}
      <BlockNode
        x={995}
        y={326}
        w={160}
        h={232}
        title="J2 — CAN (M12)"
        lines={[
          'Molex 1200708205',
          '5-pin Male CiA 303-1',
          '',
          '1: NC',
          '2: NC',
          '3: GND_ISO',
          '4: CAN_H (CAN_P)',
          '5: CAN_L (CAN_N)',
        ]}
        status="VERIFIED"
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectNet('CAN_H')}
      />
    </SchematicFrame>
  );
}

export function Sheet7IoStoUsb(props: SheetRenderProps) {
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
      <text x={40} y={50} fontSize={13.4} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
        ENABLE / STO (2× TLP293, DIODE, TVS, R_STO) · I/O DIVIDERS (R_IN_BANK1..6) · USB ESD
      </text>

      {/* Primary Field Failure Callouts at Top Right */}
      <FaultFlagMarker
        x={794}
        y={28}
        label="ENABLE-OPTO-01"
        sublabel="TLP293 Burnout (1 or 2)"
        show={showFaultFlags}
        onClick={() => onSelectComponent('U_OPTO')}
      />
      <FaultFlagMarker
        x={984}
        y={28}
        label="ENABLE-TVS-02"
        sublabel="D_STO / TVS_STO Short"
        show={showFaultFlags}
        onClick={() => onSelectComponent('TVS_STO')}
      />

      {/* J3 Connector Block */}
      <BlockNode
        x={36}
        y={92}
        w={188}
        h={376}
        title="J3 — I/O (M16 18-pin)"
        lines={[
          'PCB hdr: 2×10 (20-pin)',
          'HUMMEL 7.850.000.000',
          'Insert: 7.003.988.101',
          '',
          '1: VLOGIC (9–75 VDC)',
          '2, 9, 14: GND_D (0V)',
          '3: AN_1 (Z=107.2 kΩ)',
          '4: AN_2 (Z=107.2 kΩ)',
          '5–8: INPUT_1..4 (200 kΩ)',
          '10–13: OUTPUT_1..4 *',
          '',
          '15: STO_2-   16: STO_2+',
          '17: STO_1-   18: STO_1+',
        ]}
        status="VERIFIED"
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectNet('VLOGIC')}
      />

      {/* ---------- TOP RIGHT: FULL I/O RESISTOR DIVIDERS (AN_1..2 & INPUT_1..4) ---------- */}
      <g>
        <rect x={260} y={84} width={604} height={134} rx={4} className="fill-slate-50/70 dark:fill-slate-900/50 stroke-slate-400" strokeWidth={1.1} strokeDasharray="5 3" />
        <text x={272} y={100} fontSize={8.5} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-700 dark:fill-slate-200">
          AN_1..2 &amp; INPUT_1..4 Resistor Dividers (R_IN_BANK1..6 Power Side [TBD])
        </text>

        {/* AN_1 / AN_2 */}
        <WireNet d="M 224 134 L 316 134" net="AN_1" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} color="#0369a1" label="AN_1/2" labelX={272} labelY={126} />
        <ResistorSymbol x={338} y={134} label="R_IN_BANK1" value="Z=107.2k" onClick={() => onSelectComponent('R_IN_BANK')} />
        <WireNet d="M 360 134 L 460 134" net="AN_1" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#0369a1" />
        <ResistorSymbol x={408} y={162} label="R_PD1" value="TBD" vertical onClick={() => onSelectComponent('R_IN_BANK')} />
        <CapSymbol x={450} y={162} label="C_AN" value="TBD" vertical />
        <WireNet d="M 408 134 L 408 140" net="AN_1" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.1} color="#0369a1" />
        <WireNet d="M 450 134 L 450 146" net="AN_1" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.1} color="#0369a1" />
        <NetTag x={460} y={134} net="ISENSE_ADC" selectedNet={selectedNet} onSelectNet={onSelectNet} />

        {/* INPUT_1..4 */}
        <WireNet d="M 224 188 L 570 188" net="INPUT_1..4" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} color="#047857" label="INPUT_1..4" labelX={282} labelY={180} />
        <ResistorSymbol x={592} y={188} label="R_IN_BANK2..6" value="Z=200k" onClick={() => onSelectComponent('R_IN_BANK')} />
        <WireNet d="M 614 188 L 716 188" net="INPUT_1..4" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#047857" />
        <ResistorSymbol x={662} y={160} label="R_PD2" value="TBD" vertical onClick={() => onSelectComponent('R_IN_BANK')} />
        <TvsSymbol x={716} y={160} label="ESD_IN" value="TBD" onClick={() => onSelectComponent('R_IN_BANK')} />
        <NetTag x={744} y={188} net="INPUT_1..4" selectedNet={selectedNet} onSelectNet={onSelectNet} />
      </g>

      {/* Output Stage + Doc conflict box */}
      <WireNet d="M 224 246 L 260 246" net="OUTPUT_1..4" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} color="#b45309" />
      <BlockNode
        x={260}
        y={224}
        w={256}
        h={50}
        title="OUTPUT_1..4 * (J3 pins 10–13)"
        lines={['Open-drain/MOSFET · V_OL 5mV · max 24V']}
        status="LIKELY"
        componentId="U_OUT_STAGE"
        selectedComponent={selectedComponent}
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('U_OUT_STAGE')}
      />

      <g transform="translate(882, 84)">
        <rect x={0} y={0} width={276} height={134} rx={3} fill="#fffbeb" stroke="#b45309" strokeWidth={1.2} />
        <text x={12} y={19} fontSize={8.8} fontWeight={700} fontFamily="var(--font-mono)" fill="#92400e">
          * OUTPUT DOC CONFLICT
        </text>
        <text x={12} y={40} fontSize={8.2} fontFamily="var(--font-mono)" fill="#78350f">
          Datasheet: I_out 50 mA / I_sink 600 mA
        </text>
        <text x={12} y={58} fontSize={8.2} fontFamily="var(--font-mono)" fill="#78350f">
          User Manual table: I_OUT_MAX = 10 mA
        </text>
        <text x={12} y={84} fontSize={8} fontFamily="var(--font-mono)" fill="#92400e">
          Do not exceed 10 mA until hardware
        </text>
        <text x={12} y={100} fontSize={8} fontFamily="var(--font-mono)" fill="#92400e">
          output MOSFET/driver is verified.
        </text>
      </g>

      {/* ---------- CENTER HERO: FULL DUAL-CHANNEL ENABLE / STO SCHEMATIC ---------- */}
      <rect
        x={252}
        y={284}
        width={906}
        height={202}
        rx={5}
        fill={showFaultFlags ? '#fef2f2' : '#f8fafc'}
        fillOpacity={showFaultFlags ? 0.55 : 0.7}
        stroke={showFaultFlags ? '#b91c1c' : '#047857'}
        strokeWidth={showFaultFlags ? 1.9 : 1.4}
      />
      <text x={266} y={302} fontSize={9.8} fontWeight={700} fontFamily="var(--font-mono)" fill={showFaultFlags ? '#991b1b' : '#065f46'}>
        ENABLE / STO DUAL ISOLATED SAFETY STAGE (PRIMARY FIELD FAILURE AREA — CHECK DIODE MODE!)
      </text>

      {/* STO Channel 1 (J3 pins 18+ / 17-) */}
      <g>
        <WireNet d="M 224 342 L 320 342" net="STO_1+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color={showFaultFlags ? '#b91c1c' : '#047857'} label="18: STO_1+" labelX={272} labelY={334} />
        <WireNet d="M 224 370 L 584 370" net="STO_1-" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} color="#475569" label="17: STO_1-" labelX={272} labelY={383} />

        {/* TVS_STO1 */}
        <TvsSymbol
          x={320}
          y={356}
          label="TVS_STO1"
          value="TVS [TBD]"
          highlighted={showFaultFlags}
          onClick={() => onSelectComponent('TVS_STO')}
        />
        {/* D_STO1 anti-parallel input protection diode */}
        <DiodeSymbol
          x={404}
          y={356}
          label="D_STO1"
          value="Input Diode"
          direction="up"
          highlighted={showFaultFlags}
          onClick={() => onSelectComponent('TVS_STO')}
        />
        <WireNet d="M 320 342 L 486 342" net="STO_1+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color={showFaultFlags ? '#b91c1c' : '#047857'} />
        {/* R_STO1_S series current limit resistor */}
        <ResistorSymbol
          x={508}
          y={342}
          label="R_STO1_S"
          value="Series [TBD]"
          highlighted={showFaultFlags}
          onClick={() => onSelectComponent('R_STO')}
        />
        <WireNet d="M 530 342 L 584 342" net="STO_1+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color={showFaultFlags ? '#b91c1c' : '#047857'} />

        {/* U_OPTO1: Real TLP293 Optocoupler Symbol */}
        <OptoSymbol
          x={632}
          y={356}
          label="U_OPTO1 · TLP293"
          sublabel="235 / P293 BLTB (SO4)"
          highlighted={showFaultFlags}
          onClick={() => onSelectComponent('U_OPTO')}
        />

        {/* Output pull-up to +3.3V -> MCU */}
        <WireNet d="M 680 342 L 786 342" net="STO_1+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} color="#047857" />
        <ResistorSymbol x={754} y={322} label="R_STO1_PU" value="3.3V PU" vertical onClick={() => onSelectComponent('R_STO')} />
        <NetTag x={786} y={342} net="STO_1+" selectedNet={selectedNet} onSelectNet={onSelectNet} />
        <WireNet d="M 680 370 L 708 370 L 708 386" net="GND_D" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.4} color="#0f172a" />
      </g>

      {/* STO Channel 2 (J3 pins 16+ / 15-) */}
      <g>
        <WireNet d="M 224 424 L 320 424" net="STO_2+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color={showFaultFlags ? '#b91c1c' : '#047857'} label="16: STO_2+" labelX={272} labelY={416} />
        <WireNet d="M 224 452 L 584 452" net="STO_2-" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} color="#475569" label="15: STO_2-" labelX={272} labelY={465} />

        {/* TVS_STO2 */}
        <TvsSymbol
          x={320}
          y={438}
          label="TVS_STO2"
          value="TVS [TBD]"
          highlighted={showFaultFlags}
          onClick={() => onSelectComponent('TVS_STO')}
        />
        {/* D_STO2 anti-parallel input protection diode */}
        <DiodeSymbol
          x={404}
          y={438}
          label="D_STO2"
          value="Input Diode"
          direction="up"
          highlighted={showFaultFlags}
          onClick={() => onSelectComponent('TVS_STO')}
        />
        <WireNet d="M 320 424 L 486 424" net="STO_2+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color={showFaultFlags ? '#b91c1c' : '#047857'} />
        {/* R_STO2_S series current limit resistor */}
        <ResistorSymbol
          x={508}
          y={424}
          label="R_STO2_S"
          value="Series [TBD]"
          highlighted={showFaultFlags}
          onClick={() => onSelectComponent('R_STO')}
        />
        <WireNet d="M 530 424 L 584 424" net="STO_2+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color={showFaultFlags ? '#b91c1c' : '#047857'} />

        {/* U_OPTO2: Real TLP293 Optocoupler Symbol */}
        <OptoSymbol
          x={632}
          y={438}
          label="U_OPTO2 · TLP293"
          sublabel="235 / P293 BLTB (SO4)"
          highlighted={showFaultFlags}
          onClick={() => onSelectComponent('U_OPTO')}
        />

        {/* Output pull-up to +3.3V -> MCU */}
        <WireNet d="M 680 424 L 786 424" net="STO_2+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} color="#047857" />
        <ResistorSymbol x={754} y={404} label="R_STO2_PU" value="3.3V PU" vertical onClick={() => onSelectComponent('R_STO')} />
        <NetTag x={786} y={424} net="STO_2+" selectedNet={selectedNet} onSelectNet={onSelectNet} />
        <WireNet d="M 680 452 L 708 452 L 708 468" net="GND_D" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.4} color="#0f172a" />
      </g>

      {/* Diagnostic Quick Reference Box inside STO stage */}
      <g transform="translate(888, 314)">
        <rect x={0} y={0} width={256} height={156} rx={4} fill="#ffffff" stroke="#b91c1c" strokeWidth={1.2} />
        <text x={12} y={20} fontSize={8.8} fontWeight={700} fontFamily="var(--font-mono)" fill="#991b1b">
          DIODE-MODE CHECK (ENABLE):
        </text>
        <text x={12} y={40} fontSize={7.8} fontFamily="var(--font-mono)" fill="#0f172a">
          1. TLP293 pins 1↔2 (LED):
        </text>
        <text x={20} y={53} fontSize={7.4} fontFamily="var(--font-mono)" fill="#475569">
          ~1.10–1.25 V / OL (0V or OL = BAD)
        </text>
        <text x={12} y={73} fontSize={7.8} fontFamily="var(--font-mono)" fill="#0f172a">
          2. TLP293 pins 3↔4 (Out):
        </text>
        <text x={20} y={86} fontSize={7.4} fontFamily="var(--font-mono)" fill="#475569">
          OL off-state (no short to GND_D)
        </text>
        <text x={12} y={106} fontSize={7.8} fontFamily="var(--font-mono)" fill="#0f172a">
          3. D_STO1/2 &amp; TVS_STO1/2:
        </text>
        <text x={20} y={119} fontSize={7.4} fontFamily="var(--font-mono)" fill="#475569">
          No bidirectional short (0.00–0.05V)
        </text>
        <text x={12} y={139} fontSize={7.8} fontFamily="var(--font-mono)" fill="#0f172a">
          4. R_STO1/2_S: match both ch.
        </text>
      </g>

      {/* ---------- BOTTOM: J4 Micro-USB B + ESD TVS + 2× JST ---------- */}
      <BlockNode
        x={36}
        y={500}
        w={188}
        h={120}
        title="J4 — Micro-USB B"
        lines={['0: SHIELD · 1: VBUS', '2: USB_D- · 3: USB_D+', '4: NC · 5: GND_USB']}
        status="VERIFIED"
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectNet('USB_D+')}
      />
      <WireNet d="M 224 532 L 352 532" net="VBUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#dc2626" label="VBUS" labelX={282} labelY={525} />
      <WireNet d="M 224 560 L 352 560" net="USB_D+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} color="#475569" label="D+" labelX={282} labelY={553} />
      <WireNet d="M 224 588 L 352 588" net="USB_D-" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} color="#475569" label="D-" labelX={282} labelY={581} />
      <ResistorSymbol x={374} y={560} label="R_USB+" value="TBD" />
      <ResistorSymbol x={374} y={588} label="R_USB-" value="TBD" />
      <TvsSymbol x={464} y={568} label="TVS_USB" value="ESD [TBD]" onClick={() => onSelectNet('USB_D+')} />
      <WireNet d="M 396 560 L 520 560" net="USB_D+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#475569" />
      <WireNet d="M 396 588 L 520 588" net="USB_D-" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#475569" />
      <NetTag x={520} y={560} net="USB_D+" selectedNet={selectedNet} onSelectNet={onSelectNet} />
      <NetTag x={520} y={588} net="USB_D-" selectedNet={selectedNet} onSelectNet={onSelectNet} />

      <BlockNode
        x={716}
        y={502}
        w={246}
        h={98}
        title="2× White 5-pin JST [TBD]"
        lines={['Flanking Micro-USB B', 'Encoder / Brake / Prog [TBD]', 'Bottom edge controller side']}
        status="TBD"
        componentId="J_JST"
        selectedComponent={selectedComponent}
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('J_JST')}
      />
    </SchematicFrame>
  );
}

export function Sheet8VerificationSummary(props: SheetRenderProps) {
  const { doc, sheet, checkedCount, totalChecks, onNavigateSheet } = props;

  const counts = doc.bom.reduce(
    (acc, item) => {
      acc[item.status] += item.qty;
      return acc;
    },
    { VERIFIED: 0, 'REF-TOPOLOGY': 0, LIKELY: 0, TBD: 0, FAULT: 0 }
  );

  const pct = totalChecks > 0 ? Math.round((checkedCount / totalChecks) * 100) : 0;

  return (
    <SchematicFrame doc={doc} sheet={sheet}>
      <text x={40} y={54} fontSize={14} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
        VERIFICATION CHECKLIST, FULL PASSIVE BOM &amp; ENABLE/STO FIELD ISSUES
      </text>

      {/* Live BOM Status Matrix */}
      {[
        { label: 'VERIFIED', count: counts.VERIFIED, color: '#047857', bg: '#ecfdf5', note: '22R0, 10R0, 1004, 6R80' },
        { label: 'REF-TOPOLOGY', count: counts['REF-TOPOLOGY'], color: '#0369a1', bg: '#f0f9ff', note: 'TI App Note Ref.' },
        { label: 'LIKELY', count: counts.LIKELY, color: '#b45309', bg: '#fffbeb', note: 'LM5101 / MRC914 / Boot' },
        { label: 'TBD / VERIFY', count: counts.TBD, color: '#475569', bg: '#f1f5f9', note: 'Unprinted SMD values' },
        { label: 'FIELD ISSUES', count: counts.FAULT, color: '#b91c1c', bg: '#fef2f2', note: 'TLP293 · D_STO · TVS' },
      ].map((card, i) => (
        <g key={card.label} transform={`translate(${44 + i * 224}, 96)`}>
          <rect x={0} y={0} width={212} height={116} rx={4} fill={card.bg} stroke={card.color} strokeWidth={1.3} />
          <text x={14} y={28} fontSize={9.2} fontWeight={700} fontFamily="var(--font-mono)" fill={card.color}>
            {card.label}
          </text>
          <text x={14} y={76} fontSize={34} fontWeight={700} fontFamily="var(--font-mono)" fill={card.color}>
            {card.count}
          </text>
          <text x={14} y={98} fontSize={8.8} fontFamily="var(--font-mono)" fill="#334155">
            {card.note}
          </text>
        </g>
      ))}

      {/* Checklist Progress Bar */}
      <g transform="translate(44, 248)">
        <rect x={0} y={0} width={1108} height={86} rx={4} className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth={1.2} />
        <text x={20} y={30} fontSize={11.5} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
          DIODE-MODE &amp; VERIFICATION PROGRESS: {checkedCount} / {totalChecks} ({pct}%)
        </text>
        <rect x={20} y={46} width={1068} height={18} rx={4} className="fill-slate-200 dark:fill-slate-800" />
        <rect x={20} y={46} width={Math.max(8, (1068 * pct) / 100)} height={18} rx={4} fill={pct === 100 ? '#047857' : '#2563eb'} />
      </g>

      {/* Quick Sheet Index Table */}
      <text x={44} y={374} fontSize={11.5} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-800 dark:fill-slate-200">
        MULTI-SHEET NAVIGATION INDEX (Click any row to jump):
      </text>
      {doc.sheets.slice(0, 7).map((s, idx) => (
        <g
          key={s.id}
          transform={`translate(44, ${388 + idx * 32})`}
          onClick={() => onNavigateSheet(s.id)}
          className="cursor-pointer group"
        >
          <rect
            x={0}
            y={0}
            width={1108}
            height={28}
            rx={2}
            className="fill-white dark:fill-slate-900 stroke-slate-200 dark:stroke-slate-700 group-hover:fill-blue-50 dark:group-hover:fill-slate-800"
            strokeWidth={0.9}
          />
          <text x={14} y={18} fontSize={10} fontWeight={700} fontFamily="var(--font-mono)" className="fill-blue-700 dark:fill-blue-400">
            {s.code}
          </text>
          <text x={112} y={18} fontSize={10.2} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
            {s.titleEn}
          </text>
          <text x={580} y={18} fontSize={9.4} className="fill-slate-500 dark:fill-slate-400">
            {s.titleHe}
          </text>
          <text
            x={1090}
            y={18}
            textAnchor="end"
            fontSize={9.6}
            fontWeight={700}
            fontFamily="var(--font-mono)"
            fill={
              s.status === 'FAULT'
                ? '#b91c1c'
                : s.status === 'LIKELY'
                ? '#b45309'
                : s.status === 'REF-TOPOLOGY'
                ? '#0369a1'
                : s.status === 'TBD'
                ? '#475569'
                : '#047857'
            }
          >
            [{s.status}] →
          </text>
        </g>
      ))}
    </SchematicFrame>
  );
}
