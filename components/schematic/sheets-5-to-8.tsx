'use client';

import React from 'react';
import {
  BlockNode,
  CapSymbol,
  DiodeSymbol,
  FaultFlagMarker,
  GroundSymbol,
  NetTag,
  OptoSymbol,
  ResistorSymbol,
  SchematicFrame,
  ShuntResistor,
  TvsSymbol,
  WireNet,
  type SheetRenderProps,
} from './primitives';

/**
 * SHEET 5 — Current Sensing (3× WCL2726 0.001Ω 1% + MCP6294 + MRC914)
 *           & Magnetic Encoder (ams AS5047P / AS5017P · T901 M3P)
 * (Exported as Sheet5McuCore to preserve viewer imports)
 */
export function Sheet5McuCore(props: SheetRenderProps) {
  const { doc, sheet, selectedNet, selectedComponent, showStatusOverlays, onSelectNet, onSelectComponent } = props;

  const shunts = [
    { id: 'R_SH1', phase: 'PHASE_V', kelvin: 'SHUNT_A_K', y: 158 },
    { id: 'R_SH2', phase: 'PHASE_B', kelvin: 'SHUNT_B_K', y: 274 },
    { id: 'R_SH3', phase: 'PHASE_N', kelvin: 'SHUNT_C_K', y: 390 },
  ];

  return (
    <SchematicFrame doc={doc} sheet={sheet}>
      <text x={40} y={54} fontSize={13.5} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
        CURRENT SENSING (3× WCL2726 0.001Ω 1% · MCP6294 · MRC914) &amp; MAGNETIC ENCODER (AS5047P / AS5017P)
      </text>
      <text x={40} y={71} fontSize={9.4} fontFamily="var(--font-mono)" className="fill-emerald-700 dark:fill-emerald-400">
        Power Side U-Shunts (1849) → Kelvin Filter → Microchip MCP6294 (6294EST / 1713) → ISENSE_ADC · Shaft Center: ams T901 M3P
      </text>

      {/* Left: 3× WCL2726 Copper U-Shunts + Kelvin Filter Networks */}
      {shunts.map((sh, idx) => (
        <g key={sh.id}>
          <NetTag x={38} y={sh.y - 14} net={sh.phase} selectedNet={selectedNet} onSelectNet={onSelectNet} />
          <WireNet
            d={`M 122 ${sh.y - 14} L 154 ${sh.y - 14}`}
            net={sh.phase}
            selectedNet={selectedNet}
            onSelectNet={onSelectNet}
            strokeWidth={2.2}
            color="#047857"
          />
          <ShuntResistor
            x={154}
            y={sh.y + 8}
            label={`${sh.id} · WCL2726`}
            value="0.001Ω 1%"
            onClick={() => onSelectComponent('R_SHUNT')}
          />
          <WireNet
            d={`M 154 ${sh.y + 30} L 154 ${sh.y + 42}`}
            net="GND_PWR"
            selectedNet={selectedNet}
            onSelectNet={onSelectNet}
            strokeWidth={1.8}
            color="#0f172a"
          />
          <GroundSymbol x={154} y={sh.y + 42} label="GND_PWR" />

          {/* Kelvin differential pair */}
          <WireNet
            d={`M 154 ${sh.y - 4} L 310 ${sh.y - 4}`}
            net={sh.kelvin}
            selectedNet={selectedNet}
            onSelectNet={onSelectNet}
            strokeWidth={1.6}
            color="#b45309"
          />
          <WireNet
            d={`M 154 ${sh.y + 20} L 310 ${sh.y + 20}`}
            net={sh.kelvin}
            selectedNet={selectedNet}
            onSelectNet={onSelectNet}
            strokeWidth={1.6}
            color="#64748b"
          />
          <ResistorSymbol x={332} y={sh.y - 4} label={`R_K${idx * 2 + 1}`} value="TBD" />
          <ResistorSymbol x={332} y={sh.y + 20} label={`R_K${idx * 2 + 2}`} value="TBD" />
          <CapSymbol x={392} y={sh.y + 8} label={`C_F${idx + 1}`} value="TBD" vertical />
          <WireNet
            d={`M 354 ${sh.y - 4} L 456 ${sh.y - 4}`}
            net={sh.kelvin}
            selectedNet={selectedNet}
            onSelectNet={onSelectNet}
            strokeWidth={1.6}
            color="#b45309"
          />
          <WireNet
            d={`M 354 ${sh.y + 20} L 456 ${sh.y + 20}`}
            net={sh.kelvin}
            selectedNet={selectedNet}
            onSelectNet={onSelectNet}
            strokeWidth={1.6}
            color="#64748b"
          />
        </g>
      ))}

      {/* Center: Microchip MCP6294 (verified under left shunt) */}
      <BlockNode
        x={456}
        y={130}
        w={276}
        h={282}
        title="U_MCP6294 — Quad Op-Amp"
        lines={[
          'Microchip MCP6294 (TSSOP-14)',
          'Marking: 6294EST / 1713 [VERIFIED]',
          'Bandwidth: 10 MHz · Rail-to-Rail',
          'Location: Power Side, under left shunt',
          '',
          'Inputs: Kelvin pairs from 3× WCL2726',
          'Supply: VDD_3V3 (from LD33 + F1 630mA)',
          'Outputs: Scaled phase currents → ADC',
        ]}
        status="VERIFIED"
        componentId="U_MCP6294"
        selectedComponent={selectedComponent}
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('U_MCP6294')}
      />

      {/* Supply into MCP6294 */}
      <NetTag x={538} y={104} net="VDD_3V3" selectedNet={selectedNet} onSelectNet={onSelectNet} align="right" />
      <WireNet d="M 538 104 L 594 104 L 594 130" net="VDD_3V3" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} color="#047857" />

      {/* MCP6294 Output -> ISENSE_ADC */}
      <WireNet
        d="M 732 274 L 832 274"
        net="ISENSE_ADC"
        selectedNet={selectedNet}
        onSelectNet={onSelectNet}
        strokeWidth={2.2}
        color="#047857"
        label="I_A / I_B / I_C"
        labelX={782}
        labelY={266}
      />
      <NetTag x={832} y={274} net="ISENSE_ADC" selectedNet={selectedNet} onSelectNet={onSelectNet} />

      {/* Right-Top: ST MRC914 (Controller Side, right of WE • 101) */}
      <BlockNode
        x={832}
        y={108}
        w={316}
        h={126}
        title="U_MRC914 — ST TSSOP-14"
        lines={[
          'Marking: ST GZB1 / 34E / MRC914',
          'Location: Controller Side, right of WE • 101',
          'Above gold SMD fuse E / 630mA',
          'Role: Analog Conditioning [VERIFY]',
        ]}
        status="LIKELY"
        componentId="U_MRC914"
        selectedComponent={selectedComponent}
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('U_MRC914')}
      />
      <WireNet d="M 732 172 L 832 172" net="ISENSE_ADC" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} dashed color="#b45309" />

      {/* Right-Middle: ams AS5047P / AS5017P Magnetic Encoder */}
      <BlockNode
        x={832}
        y={318}
        w={316}
        h={152}
        title="U_ENC — Magnetic Encoder"
        lines={[
          'ams AS5047P / AS5017P [LIKELY - VERIFY]',
          'Marking: T901 M3P · QFN package',
          '4096 PPR · 14-bit · SPI / ABI interface',
          'Location: Power Side, center of motor shaft',
          'Check middle digit (4 vs 1) under macro lens',
        ]}
        status="LIKELY"
        componentId="U_ENC"
        selectedComponent={selectedComponent}
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('U_ENC')}
      />
      <WireNet d="M 732 394 L 832 394" net="ENC_QEI" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} dashed color="#b45309" label="SPI / ABI" labelX={782} labelY={386} />
      <NetTag x={630} y={394} net="ENC_QEI" selectedNet={selectedNet} onSelectNet={onSelectNet} align="right" />
      <NetTag x={990} y={294} net="VDD_3V3" selectedNet={selectedNet} onSelectNet={onSelectNet} align="right" />
      <WireNet d="M 990 294 L 990 318" net="VDD_3V3" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#047857" />

      {/* Bottom Callout: Verified SMD Passive Markings */}
      <g transform="translate(40, 496)">
        <rect
          x={0}
          y={0}
          width={1108}
          height={110}
          rx={4}
          className="fill-slate-50 dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700"
          strokeWidth={1.2}
        />
        <text x={16} y={22} fontSize={10} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
          OBSERVED SMD PASSIVE CODES ACROSS REV A / REV B PHOTOS [LIKELY - VERIFY]:
        </text>
        {[
          { code: '1004', note: '100 kΩ / 1 MΩ (verify)', x: 20 },
          { code: '2002', note: '20 kΩ (1%)', x: 235 },
          { code: '102', note: '1 kΩ', x: 405 },
          { code: '105', note: '1 MΩ', x: 540 },
          { code: '331', note: '330 Ω', x: 675 },
          { code: 'R620', note: '0.62 Ω (sense)', x: 810 },
          { code: '0298', note: 'Marking [VERIFY]', x: 965 },
        ].map((item) => (
          <g key={item.code} transform={`translate(${item.x}, 40)`}>
            <rect x={0} y={0} width={item.code === '1004' ? 195 : 122} height={54} rx={4} className="fill-white dark:fill-slate-800 stroke-slate-300 dark:stroke-slate-600" strokeWidth={1} />
            <text x={12} y={24} fontSize={13} fontWeight={700} fontFamily="var(--font-mono)" className="fill-blue-700 dark:fill-blue-400">
              {item.code}
            </text>
            <text x={12} y={42} fontSize={8.5} fontFamily="var(--font-mono)" className="fill-slate-600 dark:fill-slate-300">
              {item.note}
            </text>
          </g>
        ))}
      </g>
    </SchematicFrame>
  );
}

/**
 * SHEET 6 — MCU Core (dsPIC33EP512MU810-E/PT, TXC 8.00 MHz, PWM/ADC/ECAN/QEI/UART)
 * (Exported as Sheet6CanInterface to preserve viewer imports)
 */
export function Sheet6CanInterface(props: SheetRenderProps) {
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
    { net: 'UART_TX', y: 472 },
    { net: 'UART_RX', y: 502 },
  ];

  return (
    <SchematicFrame doc={doc} sheet={sheet}>
      <text x={40} y={54} fontSize={14} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
        MCU CORE — dsPIC33EP512MU810-E/PT (TQFP-100) &amp; TXC 8.00 MHz
      </text>
      <text x={40} y={71} fontSize={9.6} fontFamily="var(--font-mono)" className="fill-amber-700 dark:fill-amber-400">
        STRICT RULE: Logical peripheral mapping only — unverified dsPIC33 pin numbers are intentionally omitted.
      </text>

      {/* Main MCU IC Box */}
      <BlockNode
        x={380}
        y={136}
        w={430}
        h={382}
        title="U_MCU: dsPIC33EP512MU810-E/PT"
        lines={[
          'Microchip 16-bit Motor Control DSC · TQFP-100',
          'Supply: 3.3 VDC (2× ST LD33 + F1 630mA) [VERIFIED]',
          '',
          'Logical Peripherals Mapped:',
          '  • PWM1H/L, PWM2H/L, PWM3H/L → 3× LM5101 (Sheet 4)',
          '  • ADC (ANx) ← MCP6294 / WCL2726 0.001Ω (Sheet 5)',
          '  • QEI / SPI ← ams AS5047P/AS5017P (Sheet 5)',
          '  • ECAN1 TX/RX → SI8621EC + WE 760390014 (Sheet 7)',
          '  • UART TX/RX ↔ FTDI FT232RQ / Micro-USB (Sheet 8)',
          '  • STO_1/2 ← 2× Toshiba TLP293 (Sheet 8)',
        ]}
        status="VERIFIED"
        componentId="U_MCU"
        selectedComponent={selectedComponent}
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('U_MCU')}
      />

      {/* Bi-color Status LED */}
      <BlockNode
        x={440}
        y={428}
        w={310}
        h={68}
        title="Status LED (CiA 301)"
        lines={['LED_RUN (Green) / LED_ERR (Red)', 'Bi-color CANopen state indicator']}
        status="VERIFIED"
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('U_MCU')}
      />

      {/* Crystal Y1 + Load Caps */}
      <BlockNode
        x={96}
        y={214}
        w={146}
        h={68}
        title="Y1 — TXC 8.00"
        lines={['TXC 8.00 MHz', 'SMD Metal Crystal']}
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
            color={p.net.startsWith('PWM') ? '#2563eb' : p.net.startsWith('ECAN') ? '#0369a1' : '#047857'}
          />
          <NetTag x={948} y={p.y} net={p.net} selectedNet={selectedNet} onSelectNet={onSelectNet} align="left" />
        </g>
      ))}

      {/* Internal LD33 + F1 630mA reference */}
      <BlockNode
        x={96}
        y={108}
        w={146}
        h={62}
        title="LD33 + F1 630mA"
        lines={['F848 / E433 (Sheet 3)', '3.3V Regulated Rail']}
        status="VERIFIED"
        componentId="U_LDO"
        selectedComponent={selectedComponent}
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('U_LDO')}
      />
      <WireNet d="M 242 140 L 306 140 L 306 185" net="VDD_3V3" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#047857" />
      <CapSymbol x={346} y={160} label="C_VDD" value="MLCC" vertical />
      <WireNet d="M 306 140 L 346 140" net="VDD_3V3" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.2} color="#047857" />

      {/* Grounding */}
      <WireNet d="M 595 518 L 595 568" net="GND_D" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#0f172a" />
      <GroundSymbol x={595} y={568} label="GND_D / VSS" />

      {/* Note card */}
      <g transform="translate(80, 502)">
        <rect x={0} y={0} width={268} height={92} rx={4} className="fill-slate-50 dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth={1.1} strokeDasharray="5 3" />
        <text x={12} y={20} fontSize={8.8} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-700 dark:fill-slate-200">
          App / Firmware Reference
        </text>
        <text x={12} y={40} fontSize={8.2} fontFamily="var(--font-mono)" className="fill-slate-600 dark:fill-slate-300">
          Crouzet App File: 79513254
        </text>
        <text x={12} y={57} fontSize={8.2} fontFamily="var(--font-mono)" className="fill-slate-600 dark:fill-slate-300">
          CANopen Node ID: 0x20 · 1000 kbps
        </text>
        <text x={12} y={74} fontSize={8.2} fontFamily="var(--font-mono)" className="fill-slate-500 dark:fill-slate-400">
          USB-UART via FT232RQ (Sheet 8)
        </text>
      </g>
    </SchematicFrame>
  );
}

/**
 * SHEET 7 — Isolated CANopen (SN6501 → WE 760390014 → SI8621EC → CAN Xcvr → J2)
 * (Exported as Sheet7IoStoUsb to preserve viewer imports)
 */
export function Sheet7IoStoUsb(props: SheetRenderProps) {
  const { doc, sheet, selectedNet, selectedComponent, showStatusOverlays, onSelectNet, onSelectComponent } = props;

  return (
    <SchematicFrame doc={doc} sheet={sheet}>
      <text x={40} y={54} fontSize={13.5} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
        ISOLATED CANOPEN — SN6501, WE 760390014 (ZH2129), SI8621EC &amp; J2 [REF-TOPOLOGY]
      </text>
      <text x={40} y={71} fontSize={9.4} fontFamily="var(--font-mono)" fill="#0369a1">
        SN6501 → WE 760390014 (2500 VAC, 1:1.3, 475 µH) → Dual Schottky + Opt. TPS76350 · Digital Isolator: SI8621EC [LIKELY - VERIFY]
      </text>

      {/* Isolation Barrier dashed vertical line */}
      <line x1={470} y1={96} x2={470} y2={606} stroke="#0369a1" strokeWidth={2.1} strokeDasharray="8 6" />
      <rect x={392} y={96} width={156} height={24} rx={3} fill="#e0f2fe" stroke="#0369a1" strokeWidth={1.1} />
      <text x={470} y={112} textAnchor="middle" fontSize={9.5} fontWeight={700} fontFamily="var(--font-mono)" fill="#0c4a6e">
        2500 VAC ISOLATION
      </text>

      <text x={225} y={132} textAnchor="middle" fontSize={10} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-600 dark:fill-slate-300">
        LOGIC DOMAIN (MCU Side · GND_D)
      </text>
      <text x={820} y={132} textAnchor="middle" fontSize={10} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-600 dark:fill-slate-300">
        ISOLATED CAN DOMAIN (Bus Side · GND_ISO)
      </text>

      {/* Primary Supply */}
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

      {/* Push-Pull Drive lines */}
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
          'ZH2129 / ST1838',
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

      {/* Secondary damping resistor + Dual Schottky Rectifier */}
      <WireNet d="M 545 202 L 560 202" net="VCC_ISO_5V" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} color="#0369a1" />
      <ResistorSymbol x={582} y={202} label="R_ISO" value="6R80 / TBD" />
      <WireNet d="M 604 202 L 626 202" net="VCC_ISO_5V" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} color="#0369a1" />
      <WireNet d="M 545 244 L 626 244" net="VCC_ISO_5V" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} dashed color="#0369a1" />

      <g transform="translate(626, 166)">
        <rect x={0} y={0} width={132} height={114} rx={4} fill="#f0f9ff" stroke="#0369a1" strokeWidth={1.2} strokeDasharray="5 3" />
        <text x={66} y={14} textAnchor="middle" fontSize={7.6} fontWeight={700} fontFamily="var(--font-mono)" fill="#0369a1">
          Dual Schottky [REF]
        </text>
        <DiodeSymbol x={34} y={40} label="D_ISO1" direction="right" schottky />
        <DiodeSymbol x={34} y={82} label="D_ISO2" direction="right" schottky />
        <line x1={50} y1={40} x2={78} y2={40} stroke="#0369a1" strokeWidth={1.5} />
        <line x1={50} y1={82} x2={78} y2={82} stroke="#0369a1" strokeWidth={1.5} />
        <line x1={78} y1={40} x2={78} y2={82} stroke="#0369a1" strokeWidth={1.6} />
        <CapSymbol x={102} y={76} label="C_ISO" value="TBD" vertical />
        <line x1={78} y1={60} x2={132} y2={60} stroke="#0369a1" strokeWidth={1.6} />
      </g>

      {/* Optional TPS76350 */}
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
          'Optional [REF-TOPOLOGY]',
        ]}
        status="REF-TOPOLOGY"
        showStatusOverlays={showStatusOverlays}
      />

      <WireNet
        d="M 882 274 L 882 318 L 716 318 L 716 352"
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

      {/* Digital Isolator SI8621EC straddling the 2500 VAC barrier */}
      <NetTag x={110} y={398} net="ECAN1_TX" selectedNet={selectedNet} onSelectNet={onSelectNet} />
      <NetTag x={110} y={448} net="ECAN1_RX" selectedNet={selectedNet} onSelectNet={onSelectNet} />
      <WireNet d="M 200 398 L 368 398" net="ECAN1_TX" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#2563eb" />
      <WireNet d="M 200 448 L 368 448" net="ECAN1_RX" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#2563eb" />

      <BlockNode
        x={368}
        y={358}
        w={204}
        h={124}
        title="U_ISO_DIG — SI8621EC"
        lines={[
          'Silicon Labs SI8621EC [LIKELY]',
          'Marking: K19386P / L01Y',
          'Package: SOIC-8 (Power Side)',
          '2-ch Digital Isolator (VERIFY)',
        ]}
        status="LIKELY"
        componentId="U_ISO_DIG"
        selectedComponent={selectedComponent}
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('U_ISO_DIG')}
      />

      <WireNet d="M 572 398 L 626 398" net="ECAN1_TX" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#2563eb" />
      <WireNet d="M 572 448 L 626 448" net="ECAN1_RX" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#2563eb" />

      {/* CAN Transceiver */}
      <BlockNode
        x={626}
        y={352}
        w={186}
        h={136}
        title="U_CAN [TBD]"
        lines={[
          'CAN Transceiver',
          'Part Number [TBD]',
          'CiA DS 301 / 402',
          'Baud: 1000 kbps · 0x20',
        ]}
        status="TBD"
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectNet('CAN_H')}
      />

      {/* CAN_H / CAN_L + TVS + R_TERM -> J2 */}
      <WireNet d="M 812 392 L 995 392" net="CAN_H" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color="#0369a1" label="CAN_H" labelX={904} labelY={383} />
      <WireNet d="M 812 432 L 995 432" net="CAN_L" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2.2} color="#0284c7" label="CAN_L" labelX={904} labelY={423} />
      <TvsSymbol x={868} y={472} label="TVS_CAN" value="ESD [TBD]" onClick={() => onSelectNet('CAN_H')} />
      <WireNet d="M 868 392 L 868 454" net="CAN_H" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.2} color="#0369a1" />
      <WireNet d="M 868 490 L 868 530" net="GND_ISO" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.2} color="#0f172a" />
      <ResistorSymbol x={936} y={412} label="R_TERM" value="120Ω ext" vertical />
      <WireNet d="M 936 392 L 936 390" net="CAN_H" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1} color="#64748b" />

      <WireNet d="M 716 488 L 716 530 L 995 530" net="GND_ISO" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={2} color="#0f172a" label="GND_ISO" labelX={865} labelY={522} />
      <GroundSymbol x={716} y={530} label="GND_ISO" />
      <GroundSymbol x={682} y={280} label="GND_ISO" />

      {/* J2 Connector */}
      <BlockNode
        x={995}
        y={326}
        w={160}
        h={232}
        title="J2 — CAN (M12)"
        lines={[
          'Molex 1200708205',
          'Cable: 27358015 (1m)',
          'Term: 27358014 (120Ω)',
          '',
          '1–2: NC',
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

/**
 * SHEET 8 — I/O (2×10), STO (2× TLP293), Scorched 4-pin JST (FAULT-FLAG-02),
 *           FTDI FT232RQ + Micro-USB B & Verification / BOM Matrix
 * (Exported as Sheet8VerificationSummary to preserve viewer imports)
 */
export function Sheet8VerificationSummary(props: SheetRenderProps) {
  const {
    doc,
    sheet,
    selectedNet,
    selectedComponent,
    showStatusOverlays,
    showFaultFlags,
    checkedCount,
    totalChecks,
    onSelectNet,
    onSelectComponent,
    onNavigateSheet,
  } = props;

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
      <text x={38} y={50} fontSize={13} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
        I/O (2×10), STO (2× TLP293), JST4 BURN (FLAG-02), FT232RQ + USB &amp; BOM MATRIX
      </text>

      {/* Top Fault Callouts */}
      <FaultFlagMarker
        x={794}
        y={28}
        label="FAULT-FLAG-02"
        sublabel="Scorched 4-pin JST / USB"
        show={showFaultFlags}
        onClick={() => onSelectComponent('J_JST4')}
      />
      <FaultFlagMarker
        x={984}
        y={28}
        label="FAULT-FLAG-03"
        sublabel="TLP293 · B127/B652 · F1"
        show={showFaultFlags}
        onClick={() => onSelectComponent('U_OPTO')}
      />

      {/* Left: J3 (2×10) Connector */}
      <BlockNode
        x={36}
        y={84}
        w={186}
        h={314}
        title="J3 — I/O (2×10 / M16)"
        lines={[
          'Cable: 79513106 (3m)',
          'HUMMEL 7.850.000.000',
          '1: VLOGIC (9–75 VDC)',
          '2,9,14: GND_D (0V)',
          '3–4: AN_1/2 (107.2 kΩ)',
          '5–8: INPUT_1..4 (200k)',
          '10–13: OUTPUT_1..4 *',
          '',
          '15: STO_2-  16: STO_2+',
          '17: STO_1-  18: STO_1+',
        ]}
        status="VERIFIED"
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectNet('VLOGIC')}
      />

      {/* Doc Conflict Strip */}
      <g transform="translate(236, 84)">
        <rect x={0} y={0} width={452} height={46} rx={3} fill="#fffbeb" stroke="#b45309" strokeWidth={1.1} />
        <text x={12} y={18} fontSize={8.4} fontWeight={700} fontFamily="var(--font-mono)" fill="#92400e">
          * OUTPUT_1..4 (J3 10–13) — Manual V7 p.15 vs p.25:
        </text>
        <text x={12} y={35} fontSize={7.8} fontFamily="var(--font-mono)" fill="#78350f">
          p.15 table: 10 mA | p.25 diagram: 5 mA Source (3.3V) / 600 mA Sink (Brake/PLC) · VOL 5mV typ
        </text>
      </g>

      {/* Center-Left: Compact Dual-Channel STO Safety Stage (2× TLP293) */}
      <rect
        x={236}
        y={142}
        width={452}
        height={256}
        rx={5}
        fill={showFaultFlags ? '#fef2f2' : '#f8fafc'}
        fillOpacity={showFaultFlags ? 0.5 : 0.7}
        stroke={showFaultFlags ? '#b91c1c' : '#047857'}
        strokeWidth={showFaultFlags ? 1.8 : 1.3}
      />
      <text x={248} y={160} fontSize={8.5} fontWeight={700} fontFamily="var(--font-mono)" fill={showFaultFlags ? '#991b1b' : '#065f46'}>
        STO / ENABLE — 2× TLP293 (p.24: 10k+10k → TVS/D → LED | 12V → 47k/20k/10nF → µP)
      </text>

      {/* Channel 1 */}
      <WireNet d="M 222 204 L 278 204" net="STO_1+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.9} color={showFaultFlags ? '#b91c1c' : '#047857'} />
      <WireNet d="M 222 232 L 486 232" net="STO_1-" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#475569" />
      <TvsSymbol x={278} y={218} label="TVS1" value="p.24" highlighted={showFaultFlags} onClick={() => onSelectComponent('TVS_STO')} />
      <DiodeSymbol x={344} y={218} label="D1" direction="up" highlighted={showFaultFlags} onClick={() => onSelectComponent('TVS_STO')} />
      <WireNet d="M 278 204 L 398 204" net="STO_1+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} color={showFaultFlags ? '#b91c1c' : '#047857'} />
      <ResistorSymbol x={420} y={204} label="R1_S" value="10k+10k" highlighted={showFaultFlags} />
      <WireNet d="M 442 204 L 486 204" net="STO_1+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} color={showFaultFlags ? '#b91c1c' : '#047857'} />
      <OptoSymbol x={534} y={218} label="U_OPTO1 · TLP293" sublabel="1–2: ~1.15V · 3–4: OL" highlighted={showFaultFlags} onClick={() => onSelectComponent('U_OPTO')} />
      <WireNet d="M 582 204 L 622 204" net="STO_1+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#047857" />
      <NetTag x={614} y={204} net="STO_1+" selectedNet={selectedNet} onSelectNet={onSelectNet} />

      {/* Channel 2 */}
      <WireNet d="M 222 316 L 278 316" net="STO_2+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.9} color={showFaultFlags ? '#b91c1c' : '#047857'} />
      <WireNet d="M 222 344 L 486 344" net="STO_2-" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#475569" />
      <TvsSymbol x={278} y={330} label="TVS2" value="p.24" highlighted={showFaultFlags} onClick={() => onSelectComponent('TVS_STO')} />
      <DiodeSymbol x={344} y={330} label="D2" direction="up" highlighted={showFaultFlags} onClick={() => onSelectComponent('TVS_STO')} />
      <WireNet d="M 278 316 L 398 316" net="STO_2+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} color={showFaultFlags ? '#b91c1c' : '#047857'} />
      <ResistorSymbol x={420} y={316} label="R2_S" value="10k+10k" highlighted={showFaultFlags} />
      <WireNet d="M 442 316 L 486 316" net="STO_2+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} color={showFaultFlags ? '#b91c1c' : '#047857'} />
      <OptoSymbol x={534} y={330} label="U_OPTO2 · TLP293" sublabel="1–2: ~1.15V · 3–4: OL" highlighted={showFaultFlags} onClick={() => onSelectComponent('U_OPTO')} />
      <WireNet d="M 582 316 L 622 316" net="STO_2+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.6} color="#047857" />
      <NetTag x={614} y={316} net="STO_2+" selectedNet={selectedNet} onSelectNet={onSelectNet} />
      <text x={248} y={386} fontSize={7.6} fontFamily="var(--font-mono)" fill="#475569">
        Manual V7 p.24 · Output side: +12V → TLP293 → 47kΩ → 20kΩ/10nF → µP | Thresholds: Low -2..4V · High 4.6..75V
      </text>

      {/* Right Column: Scorched 4-pin JST (FAULT-FLAG-02) + Micro-USB B + FTDI FT232RQ */}
      <BlockNode
        x={708}
        y={84}
        w={446}
        h={126}
        title="J_JST4 — White 4-pin JST [SCORCHED!]"
        lines={[
          'Location: Above Micro-USB B (yellow wire, Rev B)',
          'Visible black soot / scorch marks on pins!',
          'ACTION: Desolder, clean PCB & check shorts',
          'to POWER_IN, GND_D, and both TLP293 units.',
        ]}
        status="FAULT"
        componentId="J_JST4"
        selectedComponent={selectedComponent}
        showStatusOverlays={showStatusOverlays}
        fillClass="fill-red-50 dark:fill-red-950/60"
        onSelect={() => onSelectComponent('J_JST4')}
      />

      {/* Micro-USB B -> FTDI FT232RQ -> UART_TX / UART_RX */}
      <BlockNode
        x={708}
        y={236}
        w={164}
        h={120}
        title="J4 — Micro-USB B"
        lines={[
          '0: SHIELD · 1: VBUS',
          '2: USB_D- · 3: USB_D+',
          '4: NC · 5: GND_USB',
          'DCmind Soft Service',
        ]}
        status="VERIFIED"
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectNet('USB_D+')}
      />
      <WireNet d="M 872 280 L 922 280" net="USB_D+" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} color="#475569" label="D+" labelX={897} labelY={273} />
      <WireNet d="M 872 308 L 922 308" net="USB_D-" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} color="#475569" label="D-" labelX={897} labelY={301} />
      <BlockNode
        x={922}
        y={236}
        w={232}
        h={120}
        title="U_USB — FTDI FT232RQ"
        lines={[
          'USB-to-UART Bridge [VERIFIED]',
          'Package: QFN-32 (right of USB)',
          'Connects DCmind Soft ↔ dsPIC33',
        ]}
        status="VERIFIED"
        componentId="U_USB"
        selectedComponent={selectedComponent}
        showStatusOverlays={showStatusOverlays}
        onSelect={() => onSelectComponent('U_USB')}
      />
      <WireNet d="M 980 356 L 980 382" net="UART_TX" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} color="#047857" />
      <WireNet d="M 1094 356 L 1094 382" net="UART_RX" selectedNet={selectedNet} onSelectNet={onSelectNet} strokeWidth={1.8} color="#047857" />
      <NetTag x={944} y={382} net="UART_TX" selectedNet={selectedNet} onSelectNet={onSelectNet} />
      <NetTag x={1058} y={382} net="UART_RX" selectedNet={selectedNet} onSelectNet={onSelectNet} />

      {/* Bottom Strip: Live BOM Status Matrix + Checklist Progress + Quick Jump */}
      {[
        { label: 'VERIFIED', count: counts.VERIFIED, color: '#047857', bg: '#ecfdf5', note: 'LM5116 · FDMS · WCL · FT232' },
        { label: 'REF-TOPOLOGY', count: counts['REF-TOPOLOGY'], color: '#0369a1', bg: '#f0f9ff', note: 'SN6501 · CAN Iso' },
        { label: 'LIKELY', count: counts.LIKELY, color: '#b45309', bg: '#fffbeb', note: 'AS5047P · SI8621 · B127' },
        { label: 'TBD / VERIFY', count: counts.TBD, color: '#475569', bg: '#f1f5f9', note: '8× D2PAK · R_G values' },
        { label: 'FAULT FLAGS', count: counts.FAULT, color: '#b91c1c', bg: '#fef2f2', note: '0Ω Bridge · JST4 · TLP293' },
      ].map((card, i) => (
        <g key={card.label} transform={`translate(${36 + i * 226}, 418)`}>
          <rect x={0} y={0} width={214} height={86} rx={4} fill={card.bg} stroke={card.color} strokeWidth={1.2} />
          <text x={12} y={20} fontSize={8.8} fontWeight={700} fontFamily="var(--font-mono)" fill={card.color}>
            {card.label}
          </text>
          <text x={12} y={54} fontSize={26} fontWeight={700} fontFamily="var(--font-mono)" fill={card.color}>
            {card.count}
          </text>
          <text x={12} y={73} fontSize={7.8} fontFamily="var(--font-mono)" fill="#334155">
            {card.note}
          </text>
        </g>
      ))}

      {/* Checklist Progress Bar + Quick Jump pills */}
      <g transform="translate(36, 518)">
        <rect x={0} y={0} width={1118} height={54} rx={4} className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth={1.1} />
        <text x={16} y={22} fontSize={10} fontWeight={700} fontFamily="var(--font-mono)" className="fill-slate-900 dark:fill-slate-100">
          DIODE-MODE &amp; REV A/B CHECKLIST PROGRESS: {checkedCount} / {totalChecks} ({pct}%)
        </text>
        <rect x={16} y={32} width={1086} height={12} rx={3} className="fill-slate-200 dark:fill-slate-800" />
        <rect x={16} y={32} width={Math.max(8, (1086 * pct) / 100)} height={12} rx={3} fill={pct === 100 ? '#047857' : '#2563eb'} />
      </g>

      {/* Compact Sheet Jump Bar */}
      <g transform="translate(36, 582)">
        {doc.sheets.slice(0, 7).map((s, idx) => (
          <g
            key={s.id}
            transform={`translate(${idx * 160}, 0)`}
            onClick={() => onNavigateSheet(s.id)}
            className="cursor-pointer group"
          >
            <rect
              x={0}
              y={0}
              width={154}
              height={28}
              rx={3}
              className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700 group-hover:fill-blue-50 dark:group-hover:fill-slate-800"
              strokeWidth={0.9}
            />
            <text
              x={77}
              y={18}
              textAnchor="middle"
              fontSize={9}
              fontWeight={700}
              fontFamily="var(--font-mono)"
              fill={s.status === 'FAULT' ? '#b91c1c' : s.status === 'REF-TOPOLOGY' ? '#0369a1' : s.status === 'LIKELY' ? '#b45309' : '#047857'}
            >
              {s.code} →
            </text>
          </g>
        ))}
      </g>
    </SchematicFrame>
  );
}
