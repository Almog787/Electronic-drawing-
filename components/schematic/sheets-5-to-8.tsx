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
          'Supply: 3.0–3.6 VDC (3.3V from LD33) [VERIFIED]',
          '',
          'Logical Peripherals Mapped:',
          '  • PWM1H/L, PWM2H/L, PWM3H/L → L5101 Drivers',
          '  • ANx → Shunts, DC-Bus, AN_1/AN_2, Temp Sensors',
          '  • ECAN1 (TX/RX) → Isolated CANopen Interface',
          '  • USB D+/D- → J4 Micro-USB B',
          '  • QEI / SPI → 4096 PPR Magnetic Encoder [TBD]',
          '  • LED_RUN / LED_ERR → Bi-color CiA 301 Status',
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
        lines={['8.00 MHz Crystal', 'Load caps [TBD]']}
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
        ISOLATED CANOPEN INTERFACE — WE 760390014 & J2 (M12 5-PIN)
      </text>

      {/* Isolation Barrier dashed vertical line */}
      <line x1={520} y1={96} x2={520} y2={585} stroke="#0369a1" strokeWidth={2} strokeDasharray="8 6" />
      <rect x={442} y={96} width={156} height={24} rx={3} fill="#e0f2fe" stroke="#0369a1" strokeWidth={1} />
      <text x={520} y={112} textAnchor="middle" fontSize={9.5} fontWeight={700} fontFamily="var(--font-mono)" fill="#0c4a6e">
        2500 VAC ISOLATION
      </text>

      <text x={240} y={132} textAnchor="middle" fontSize={10} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-600 dark:fill-slate-300">
        LOGIC DOMAIN (MCU Side)
      </text>
      <text x={820} y={132} textAnchor="middle" fontSize={10} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-600 dark:fill-slate-300">
        ISOLATED CAN DOMAIN (Bus Side)
      </text>

      {/* Transformer WE 760390014 */}
      <BlockNode
        x={415}
        y={170}
        w={210}
        h={126}
        title="T1: WE 760390014"
        lines={[
          'Würth Elektronik WE-PPTI',
          'Push-Pull Transformer',
          'Isolation: 2500 VAC',
          'Ratio: 1:1.3 · 475 µH min',
          'Isolated 5V→5V [LIKELY]',
        ]}
        status="VERIFIED"
        componentId="T1_WE"
        selectedComponent={selectedComponent}
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('T1_WE')}
      />

      {/* Primary/Secondary power rails */}
      <NetTag x={165} y={232} net="VDD_3V3" selectedNet={selectedNet} onSelectNet={onSelectNet} />
      <WireNet d="M 245 232 L 415 232" net="VDD_3V3" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#047857" label="Logic Supply" labelX={332} labelY={222} />

      <WireNet d="M 625 232 L 730 232 L 730 340" net="VISO_5V" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} dashed color="#b45309" label="VISO_5V [LIKELY]" labelX={688} labelY={222} />

      {/* MCU ECAN1 nets */}
      <NetTag x={165} y={392} net="ECAN1_TX" selectedNet={selectedNet} onSelectNet={onSelectNet} />
      <NetTag x={165} y={442} net="ECAN1_RX" selectedNet={selectedNet} onSelectNet={onSelectNet} />
      <WireNet d="M 255 392 L 640 392" net="ECAN1_TX" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#2563eb" />
      <WireNet d="M 255 442 L 640 442" net="ECAN1_RX" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#2563eb" />

      {/* CAN Transceiver [TBD] */}
      <BlockNode
        x={640}
        y={340}
        w={188}
        h={138}
        title="U_CAN [TBD]"
        lines={[
          'CAN Transceiver',
          '(Isolated / Non-isolated)',
          'Part Number [TBD]',
          'CiA DS 301 / 402',
          'Baud: 1000 kbps',
          'Node ID: 0x20',
        ]}
        status="TBD"
        componentId="U_CAN_XCVR"
        selectedComponent={selectedComponent}
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('U_CAN_XCVR')}
      />

      {/* ESD/TVS Block */}
      <BlockNode
        x={868}
        y={358}
        w={90}
        h={98}
        title="ESD/TVS"
        lines={['Bus Prot.', '[TBD]']}
        status="TBD"
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectNet('CAN_H')}
      />

      {/* CAN_H / CAN_L / GND_ISO to J2 */}
      <WireNet d="M 828 386 L 995 386" net="CAN_H" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color="#0369a1" label="CAN_H (3.5V)" labelX={914} labelY={376} />
      <WireNet d="M 828 424 L 995 424" net="CAN_L" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color="#0284c7" label="CAN_L (1.5V)" labelX={914} labelY={414} />
      <WireNet d="M 734 478 L 734 522 L 995 522" net="GND_ISO" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#0f172a" label="GND_ISO" labelX={865} labelY={514} />
      <GroundSymbol x={734} y={522} label="GND_ISO" />

      {/* J2 Connector */}
      <BlockNode
        x={995}
        y={316}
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
        title="2× TLP293 (P293 BLTB)"
        lines={['Toshiba Photocoupler · SO4 [VERIFIED]', '3750 Vrms · 80V Vceo', 'STO Low -2..4V · High 4.6..75V']}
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
        title="2× White JST [TBD]"
        lines={[
          'Small white board connectors',
          'Encoder / Brake / Prog [TBD]',
          'Next to Micro-USB B',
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
    { VERIFIED: 0, LIKELY: 0, TBD: 0, FAULT: 0 }
  );

  const pct = totalChecks > 0 ? Math.round((checkedCount / totalChecks) * 100) : 0;

  return (
    <SchematicFrame doc={doc} sheet={sheet}>
      <text x={40} y={54} fontSize={14} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
        VERIFICATION CHECKLIST, BOM READINESS & CONTINUITY MATRIX
      </text>

      {/* Live BOM Status Matrix */}
      {[
        { label: 'VERIFIED COMPONENTS', count: counts.VERIFIED, color: '#047857', bg: '#ecfdf5', note: 'Confirmed on PCB / Datasheet' },
        { label: 'LIKELY (TO VERIFY)', count: counts.LIKELY, color: '#b45309', bg: '#fffbeb', note: 'LM5101 / MRC914 / Output' },
        { label: 'TBD / HIDDEN', count: counts.TBD, color: '#475569', bg: '#f1f5f9', note: 'Under thermal pads / unmarked' },
        { label: 'FAULT CANDIDATES', count: counts.FAULT, color: '#b91c1c', bg: '#fef2f2', note: 'Requires IPA & continuity test' },
      ].map((card, i) => (
        <g key={card.label} transform={`translate(${44 + i * 282}, 96)`}>
          <rect x={0} y={0} width={262} height={116} rx={4} fill={card.bg} stroke={card.color} strokeWidth={1.3} />
          <text x={16} y={28} fontSize={9.5} fontWeight={700} fontFamily="var(--font-mono)" fill={card.color}>
            {card.label}
          </text>
          <text x={16} y={76} fontSize={36} fontWeight={700} fontFamily="var(--font-mono)" fill={card.color}>
            {card.count}
          </text>
          <text x={16} y={98} fontSize={9.5} fontFamily="var(--font-mono)" fill="#334155">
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
          <text x={1090} y={18} textAnchor="end" fontSize={9.6} fontWeight={700} fontFamily="var(--font-mono)" fill={s.status === 'FAULT' ? '#b91c1c' : s.status === 'LIKELY' ? '#b45309' : '#047857'}>
            [{s.status}] →
          </text>
        </g>
      ))}
    </SchematicFrame>
  );
}
