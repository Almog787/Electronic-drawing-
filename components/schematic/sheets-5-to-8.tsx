'use client';

import React from 'react';
import {
  BlockNode,
  GroundSymbol,
  NetTag,
  SchematicFrame,
  WireNet,
  type SheetRenderProps,
} from './primitives';

export function Sheet5McuCore(props: SheetRenderProps) {
  const { doc, sheet, selectedNet, selectedComponent, showStatusOverlays, onSelectNet, onSelectComponent } = props;

  const leftPorts = [
    { net: 'VDD_3V3', y: 185 },
    { net: 'OSC_8M', y: 235 },
    { net: 'ISENSE_ADC', y: 310 },
    { net: 'ENC_QEI', y: 365 },
    { net: 'STO_1+', y: 420 },
  ];

  const rightPorts = [
    { net: 'PWM1H', y: 185 },
    { net: 'PWM1L', y: 215 },
    { net: 'PWM2H', y: 255 },
    { net: 'PWM2L', y: 285 },
    { net: 'PWM3H', y: 325 },
    { net: 'PWM3L', y: 355 },
    { net: 'ECAN1_TX', y: 410 },
    { net: 'ECAN1_RX', y: 440 },
    { net: 'USB_D+', y: 485 },
    { net: 'USB_D-', y: 515 },
  ];

  return (
    <SchematicFrame doc={doc} sheet={sheet}>
      <text x={40} y={54} fontSize={14} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
        MCU CORE — dsPIC33EP512MU810-E/PT (100-PIN TQFP)
      </text>
      <text x={40} y={71} fontSize={10} fontFamily="var(--font-mono)" className="fill-amber-700 dark:fill-amber-400">
        NOTE: Logical interfaces shown. Exact pin numbers must be verified against PCB/Datasheet before final netlist.
      </text>

      {/* Main MCU IC Box */}
      <BlockNode
        x={380}
        y={140}
        w={430}
        h={420}
        title="U_MCU: dsPIC33EP512MU810-E/PT"
        lines={[
          'Microchip 16-bit Motor Control DSC · TQFP-100',
          'Marking: 234113T · Supply: 3.0–3.6 VDC (LD33) [VERIFIED]',
          '',
          'Logical Peripherals Mapped:',
          '  • PWM1H/L, PWM2H/L, PWM3H/L → L5101 Drivers',
          '  • ANx → Shunts, DC-Bus, AN_1/AN_2, Temp Sensors',
          '  • ECAN1 (TX/RX) → Isolated CANopen Interface',
          '  • USB D+/D- → J4 Micro-USB B',
          '  • QEI / SPI → 4096 PPR Magnetic Encoder [TBD]',
          '  • Aux IC: Microchip 4002E / 319JPH [TBD]',
        ]}
        status="VERIFIED"
        componentId="U_MCU"
        selectedComponent={selectedComponent}
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('U_MCU')}
      />

      {/* Bi-color LED indicator block inside bottom of MCU sheet */}
      <BlockNode
        x={440}
        y={422}
        w={310}
        h={74}
        title="Status LED (CiA 301)"
        lines={['LED_RUN (Green) / LED_ERR (Red)', 'Bi-color CANopen state indicator']}
        status="VERIFIED"
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('U_MCU')}
      />

      {/* Crystal Y1 */}
      <BlockNode
        x={120}
        y={202}
        w={148}
        h={68}
        title="Y1 — TXC 8.00"
        lines={['TXC 8.00 / SZMQ', '8.00 MHz Dark Metal']}
        status="VERIFIED"
        componentId="Y1"
        selectedComponent={selectedComponent}
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('Y1')}
      />
      <WireNet d="M 268 235 L 380 235" net="OSC_8M" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#047857" label="8.00 MHz" labelX={324} labelY={227} />

      {/* Left Ports */}
      {leftPorts.map((p) =>
        p.net === 'OSC_8M' ? null : (
          <g key={p.net}>
            <WireNet
              d={`M 268 ${p.y} L 380 ${p.y}`}
              net={p.net}
              selectedNet={selectedNet}
              onSelectNet={onSelectNet}
              strokeWidth={2}
              color={p.net === 'VDD_3V3' ? '#047857' : p.net === 'ISENSE_ADC' ? '#b45309' : '#334155'}
            />
            <NetTag x={268} y={p.y} net={p.net} selectedNet={selectedNet} onSelectNet={onSelectNet} align="right" />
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

      {/* Internal LD33 reference */}
      <BlockNode
        x={120}
        y={114}
        w={148}
        h={58}
        title="LD33 (Sheet 2)"
        lines={['3.3V LDO Supply']}
        status="VERIFIED"
        componentId="U_LDO"
        selectedComponent={selectedComponent}
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('U_LDO')}
      />
      <WireNet d="M 268 144 L 315 144 L 315 185" net="VDD_3V3" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#047857" />

      {/* Ground */}
      <WireNet d="M 595 560 L 595 595" net="GND_PWR" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#0f172a" />
      <GroundSymbol x={595} y={595} label="GND_D / VSS" />
    </SchematicFrame>
  );
}

export function Sheet6CanInterface(props: SheetRenderProps) {
  const { doc, sheet, selectedNet, selectedComponent, showStatusOverlays, onSelectNet, onSelectComponent } = props;

  return (
    <SchematicFrame doc={doc} sheet={sheet}>
      <text x={40} y={54} fontSize={14} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
        ISOLATED CANOPEN INTERFACE — SN6501 + WE 760390014 [REF-TOPOLOGY]
      </text>
      <text x={40} y={71} fontSize={9.6} fontFamily="var(--font-mono)" fill="#0369a1">
        TI App Note Reference: SN6501 (SOT-23-5) → WE 760390014 (1:1.3, 475 µH, 2500 VAC) → Schottky + Filter + Opt. TPS76350 → J2
      </text>

      {/* Isolation Barrier dashed vertical line */}
      <line x1={485} y1={96} x2={485} y2={610} stroke="#0369a1" strokeWidth={2} strokeDasharray="8 6" />
      <rect x={407} y={96} width={156} height={24} rx={3} fill="#e0f2fe" stroke="#0369a1" strokeWidth={1} />
      <text x={485} y={112} textAnchor="middle" fontSize={9.5} fontWeight={700} fontFamily="var(--font-mono)" fill="#0c4a6e">
        2500 VAC ISOLATION
      </text>

      <text x={235} y={132} textAnchor="middle" fontSize={10} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-600 dark:fill-slate-300">
        LOGIC DOMAIN (MCU Side · GND_D)
      </text>
      <text x={830} y={132} textAnchor="middle" fontSize={10} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-600 dark:fill-slate-300">
        ISOLATED CAN DOMAIN (Bus Side · GND_ISO)
      </text>

      {/* TI App Note Primary Supply */}
      <NetTag x={42} y={222} net="V5_LOGIC" selectedNet={selectedNet} onSelectNet={onSelectNet} />
      <WireNet d="M 134 222 L 195 222" net="V5_LOGIC" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} dashed color="#0369a1" label="5V" labelX={164} labelY={214} />

      {/* SN6501 Push-Pull Transformer Driver [REF-TOPOLOGY] */}
      <BlockNode
        x={195}
        y={162}
        w={175}
        h={120}
        title="U_SN6501"
        lines={[
          'TI Push-Pull Driver',
          'SOT-23-5 · 5V → 5V',
          'Drives Center-Tap Pri.',
          '(Verify on PCB)',
        ]}
        status="REF-TOPOLOGY"
        componentId="U_SN6501"
        selectedComponent={selectedComponent}
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('U_SN6501')}
      />
      <GroundSymbol x={282} y={282} label="GND_D" />

      {/* Push-Pull Drive lines (D1, Center-Tap, D2) */}
      <WireNet d="M 370 198 L 410 198" net="V5_LOGIC" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} dashed color="#0369a1" label="D1" labelX={390} labelY={191} />
      <WireNet d="M 370 222 L 410 222" net="V5_LOGIC" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#0369a1" label="CT" labelX={390} labelY={215} />
      <WireNet d="M 370 246 L 410 246" net="V5_LOGIC" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} dashed color="#0369a1" label="D2" labelX={390} labelY={239} />

      {/* Transformer WE 760390014 */}
      <BlockNode
        x={410}
        y={156}
        w={152}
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

      {/* Secondary Dual Schottky Rectifier + Filter Caps [REF-TOPOLOGY] */}
      <WireNet d="M 562 204 L 605 204" net="VCC_ISO_5V" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} dashed color="#0369a1" />
      <WireNet d="M 562 244 L 605 244" net="VCC_ISO_5V" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} dashed color="#0369a1" />
      <BlockNode
        x={605}
        y={162}
        w={154}
        h={120}
        title="D_ISO1..2"
        lines={[
          'Dual Schottky Rect.',
          '+ Filter Caps',
          'TI App Note Ref.',
          'Output ~5.3V–5.5V',
        ]}
        status="REF-TOPOLOGY"
        componentId="D_ISO_RECT"
        selectedComponent={selectedComponent}
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('D_ISO_RECT')}
      />

      {/* Optional TPS76350 5V LDO [REF-TOPOLOGY] */}
      <WireNet d="M 759 222 L 800 222" net="VCC_ISO_5V" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} dashed color="#0369a1" />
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
      <text x={392} y={426} textAnchor="middle" fontSize={8.5} fontFamily="var(--font-mono)" fill="#0369a1">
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

      {/* ESD/TVS Block */}
      <BlockNode
        x={856}
        y={366}
        w={96}
        h={98}
        title="ESD/TVS"
        lines={['Bus Prot.', '[TBD]']}
        status="TBD"
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectNet('CAN_H')}
      />

      {/* CAN_H / CAN_L / GND_ISO to J2 */}
      <WireNet d="M 810 392 L 995 392" net="CAN_H" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color="#0369a1" label="CAN_H (3.5V)" labelX={905} labelY={383} />
      <WireNet d="M 810 432 L 995 432" net="CAN_L" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color="#0284c7" label="CAN_L (1.5V)" labelX={905} labelY={423} />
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
  const { doc, sheet, selectedNet, selectedComponent, showStatusOverlays, onSelectNet, onSelectComponent } = props;

  return (
    <SchematicFrame doc={doc} sheet={sheet}>
      <text x={40} y={54} fontSize={14} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
        I/O STAGE (J3 M16 18-PIN), STO SAFETY (2× TLP293) & USB (J4)
      </text>

      {/* J3 Connector Block */}
      <BlockNode
        x={44}
        y={104}
        w={222}
        h={356}
        title="J3 — I/O (M16 18-pin)"
        lines={[
          'Board hdr: 2×10 (20-pin)',
          'HUMMEL 7.850.000.000',
          'Insert: 7.003.988.101',
          '',
          '1: VLOGIC (9–75 VDC)',
          '2, 9, 14: GND_D (0V)',
          '3: AN_1 (Z=107.2 kΩ)',
          '4: AN_2 (Z=107.2 kΩ)',
          '5–8: INPUT_1..4 (Z=200 kΩ)',
          '10–13: OUTPUT_1..4 *',
          '15: STO_2-   16: STO_2+',
          '17: STO_1-   18: STO_1+',
        ]}
        status="VERIFIED"
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectNet('VLOGIC')}
      />

      {/* Wires from J3 to stages */}
      <WireNet d="M 266 154 L 385 154" net="VLOGIC" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#dc2626" label="VLOGIC" labelX={324} labelY={146} />
      <WireNet d="M 266 206 L 385 206" net="AN_1" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#0369a1" label="AN_1 / AN_2" labelX={324} labelY={198} />
      <WireNet d="M 266 254 L 385 254" net="INPUT_1..4" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#047857" label="INPUT_1..4" labelX={324} labelY={246} />
      <WireNet d="M 266 322 L 385 322" net="OUTPUT_1..4" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#b45309" label="OUTPUT_1..4 *" labelX={324} labelY={314} />
      <WireNet d="M 266 392 L 385 392" net="STO_1+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color="#047857" label="STO_1±" labelX={324} labelY={384} />
      <WireNet d="M 266 426 L 385 426" net="STO_2+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color="#047857" label="STO_2±" labelX={324} labelY={418} />

      {/* Input Conditioning Stage */}
      <BlockNode
        x={385}
        y={132}
        w={290}
        h={148}
        title="Input Dividers & Protection"
        lines={[
          'AN_1 / AN_2: Z = 107.2 kΩ',
          '  Low -90..2V · High 4.6..90V · 0-10V 10b',
          'INPUT_1..4: Z = 200 kΩ',
          '  Low -90..2.4V · High 4.5..90V',
          'Exact resistor values [TBD]',
        ]}
        status="LIKELY"
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectNet('INPUT_1..4')}
      />

      {/* Output Stage */}
      <BlockNode
        x={385}
        y={296}
        w={290}
        h={68}
        title="OUTPUT_1..4 Stage *"
        lines={['Open-drain/MOSFET · V_OL 5mV (max 10mV)', 'Max 24V (Brake / PLC command)']}
        status="LIKELY"
        componentId="U_OUT_STAGE"
        selectedComponent={selectedComponent}
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('U_OUT_STAGE')}
      />

      {/* Optocouplers TLP293 */}
      <BlockNode
        x={385}
        y={380}
        w={290}
        h={84}
        title="2× TLP293 (235 P293 BLTB)"
        lines={['Toshiba Black SO4 [VERIFIED]', '3750 Vrms · 80V Vceo', 'STO Low -2..4V · High 4.6..75V']}
        status="VERIFIED"
        componentId="U_OPTO"
        selectedComponent={selectedComponent}
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('U_OPTO')}
      />

      {/* Doc Conflict Callout */}
      <g transform="translate(715, 286)">
        <rect x={0} y={0} width={440} height={86} rx={3} fill="#fffbeb" stroke="#b45309" strokeWidth={1.4} />
        <text x={12} y={20} fontSize={10} fontWeight={700} fontFamily="var(--font-mono)" fill="#92400e">
          * DOCUMENTATION CONFLICT — VERIFY ON PCB
        </text>
        <text x={12} y={38} fontSize={9.2} fontFamily="var(--font-mono)" fill="#78350f">
          Datasheet: I_out max = 50 mA · I_sink max = 600 mA
        </text>
        <text x={12} y={54} fontSize={9.2} fontFamily="var(--font-mono)" fill="#78350f">
          Product User Manual table: I_OUT_MAX = 10 mA
        </text>
        <text x={12} y={71} fontSize={8.8} fontFamily="var(--font-mono)" fill="#92400e">
          Do not load above 10 mA until hardware output stage is confirmed.
        </text>
      </g>

      {/* MCU Right Tags */}
      <WireNet d="M 675 206 L 780 206" net="AN_1" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} color="#0369a1" />
      <NetTag x={780} y={206} net="ISENSE_ADC" selectedNet={selectedNet} onSelectNet={onSelectNet} />

      <WireNet d="M 675 418 L 780 418" net="STO_1+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#047857" />
      <NetTag x={780} y={418} net="STO_1+" selectedNet={selectedNet} onSelectNet={onSelectNet} />

      {/* J4 Micro-USB B */}
      <BlockNode
        x={44}
        y={494}
        w={222}
        h={126}
        title="J4 — Micro-USB B"
        lines={[
          '0: SHIELD · 1: VBUS',
          '2: USB_D- · 3: USB_D+',
          '4: NC · 5: GND_USB',
        ]}
        status="VERIFIED"
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectNet('USB_D+')}
      />
      <WireNet d="M 266 534 L 385 534" net="VBUS" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} color="#dc2626" label="VBUS" labelX={324} labelY={526} />
      <WireNet d="M 266 560 L 490 560" net="USB_D+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#475569" label="USB_D+" labelX={324} labelY={553} />
      <WireNet d="M 266 584 L 490 584" net="USB_D-" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#475569" label="USB_D-" labelX={324} labelY={577} />
      <BlockNode
        x={385}
        y={522}
        w={188}
        h={82}
        title="USB ESD Array"
        lines={['VBUS / D+ / D- Prot.', 'Part Number [TBD]']}
        status="TBD"
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectNet('USB_D+')}
      />
      <BlockNode
        x={715}
        y={494}
        w={248}
        h={98}
        title="2× White 5-pin JST [TBD]"
        lines={[
          'Flanking Micro-USB B',
          'Encoder / Brake / Prog [TBD]',
          'Bottom edge controller side',
        ]}
        status="TBD"
        componentId="J_JST"
        selectedComponent={selectedComponent}
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('J_JST')}
      />
      <NetTag x={615} y={554} net="USB_D+" selectedNet={selectedNet} onSelectNet={onSelectNet} />
      <NetTag x={615} y={584} net="USB_D-" selectedNet={selectedNet} onSelectNet={onSelectNet} />
      <WireNet d="M 573 554 L 615 554" net="USB_D+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} color="#475569" />
      <WireNet d="M 573 584 L 615 584" net="USB_D-" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} color="#475569" />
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
        VERIFICATION CHECKLIST, BOM READINESS & CONTINUITY MATRIX
      </text>

      {/* Live BOM Status Matrix */}
      {[
        { label: 'VERIFIED', count: counts.VERIFIED, color: '#047857', bg: '#ecfdf5', note: 'Confirmed PCB/Doc' },
        { label: 'REF-TOPOLOGY', count: counts['REF-TOPOLOGY'], color: '#0369a1', bg: '#f0f9ff', note: 'TI App Note Ref.' },
        { label: 'LIKELY', count: counts.LIKELY, color: '#b45309', bg: '#fffbeb', note: 'LM5101 / MRC914' },
        { label: 'TBD / VERIFY', count: counts.TBD, color: '#475569', bg: '#f1f5f9', note: 'Values / Pinout' },
        { label: 'USER FLAGS', count: counts.FAULT, color: '#b91c1c', bg: '#fef2f2', note: 'Custom user notes' },
      ].map((card, i) => (
        <g key={card.label} transform={`translate(${44 + i * 224}, 96)`}>
          <rect x={0} y={0} width={212} height={116} rx={4} fill={card.bg} stroke={card.color} strokeWidth={1.3} />
          <text x={14} y={28} fontSize={9.2} fontWeight={700} fontFamily="var(--font-mono)" fill={card.color}>
            {card.label}
          </text>
          <text x={14} y={76} fontSize={34} fontWeight={700} fontFamily="var(--font-mono)" fill={card.color}>
            {card.count}
          </text>
          <text x={14} y={98} fontSize={9} fontFamily="var(--font-mono)" fill="#334155">
            {card.note}
          </text>
        </g>
      ))}

      {/* Checklist Progress Bar */}
      <g transform="translate(44, 248)">
        <rect x={0} y={0} width={1108} height={86} rx={4} className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth={1.2} />
        <text x={20} y={30} fontSize={11.5} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
          PRE-POWER CONTINUITY & VERIFICATION PROGRESS: {checkedCount} / {totalChecks} ({pct}%)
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
          <text x={560} y={18} fontSize={9.6} className="fill-slate-500 dark:fill-slate-400">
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
