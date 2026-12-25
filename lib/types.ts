export type VerificationStatus = 'VERIFIED' | 'REF-TOPOLOGY' | 'LIKELY' | 'TBD' | 'FAULT';

export type FaultState = 'pending' | 'inspecting' | 'ok' | 'defect';

export interface SystemParameter {
  id: string;
  label: string;
  value: string;
  source: string;
  status: VerificationStatus;
}

export interface ConnectorPin {
  pin: string;
  netName: string;
  role: string;
  type?: string;
  notes?: string;
}

export interface ConnectorSpec {
  id: string;
  title: string;
  subtitle: string;
  partNumbers: string;
  status: VerificationStatus;
  warning?: string;
  sheetId: number;
  pins: ConnectorPin[];
}

export interface BomItem {
  id: string;
  designator: string;
  qty: number;
  marking: string;
  description: string;
  package: string;
  status: VerificationStatus;
  sheetIds: number[];
  notes?: string;
  datasheetUrl?: string;
}

export interface FaultFlag {
  id: string;
  code: string;
  title: string;
  location: string;
  severity: 'critical' | 'warning';
  sheetId: number;
  relatedNets: string[];
  description: string;
  recommendedAction: string;
}

export interface EmergencyCode {
  code: string;
  title: string;
  category: string;
  sheetIds: number[];
  relatedFaultFlag?: string;
  relatedNets: string[];
  description: string;
  probePoints: string[];
  nextChecks: string[];
}

export interface ContinuityCheckItem {
  id: string;
  group: string;
  title: string;
  target: string;
  expected: string;
  sheetId: number;
  critical?: boolean;
}

export interface OfficialLink {
  label: string;
  category: string;
  url: string;
}

export interface OfficialAccessory {
  id: string;
  item: string;
  partNumber: string;
  spec: string;
}

export interface NetMetadata {
  name: string;
  displayLabel?: string;
  domain: string;
  status: VerificationStatus;
  voltageSpec: string;
  sheets: number[];
  description: string;
}

export interface ComponentNodeInfo {
  id: string;
  designator: string;
  title: string;
  value: string;
  package: string;
  status: VerificationStatus;
  sheetId: number;
  relatedNets: string[];
  description: string;
  warning?: string;
  datasheetUrl?: string;
}

export interface SchematicSheetMeta {
  id: number;
  code: string;
  titleHe: string;
  titleEn: string;
  summary: string;
  status: VerificationStatus;
  faultFlags: string[];
  keyNets: string[];
}

export interface BoardZone {
  id: string;
  order: string;
  title: string;
  side: string;
  details: string[];
}

export interface StatusLedEntry {
  id: string;
  color: 'green' | 'red' | 'both';
  pattern: string;
  state: string;
  meaning: string;
  action: string;
}

export interface EquivalentCircuitSpec {
  id: string;
  name: string;
  impedance: string;
  lowThreshold: string;
  highThreshold: string;
  topology: string;
}

export interface BoardDocument {
  id: string;
  title: string;
  subtitle: string;
  manufacturer: string;
  partNumber: string;
  replacementPartNumber?: string;
  softwareCode?: string;
  lifecycleStatus?: string;
  pcbCode: string;
  controllerLabel: string;
  boardMarking: string;
  docNotice: string;
  revisionDate: string;
  isBuiltIn: boolean;
  boardSummary?: string;
  boardZones?: BoardZone[];
  thermalNotes?: string[];
  officialAccessories?: OfficialAccessory[];
  equivalentCircuits?: EquivalentCircuitSpec[];
  protectionNotes?: string[];
  statusLedTable?: StatusLedEntry[];
  systemParameters: SystemParameter[];
  connectors: ConnectorSpec[];
  sheets: SchematicSheetMeta[];
  bom: BomItem[];
  faultFlags: FaultFlag[];
  emergencyCodes: EmergencyCode[];
  checklist: ContinuityCheckItem[];
  nets: Record<string, NetMetadata>;
  components: Record<string, ComponentNodeInfo>;
  officialLinks: OfficialLink[];
}

export interface TechnicianState {
  checkedItems: Record<string, boolean>;
  measurements: Record<string, string>;
  faultStates: Record<string, FaultState>;
  faultNotes: Record<string, string>;
  customChecks: ContinuityCheckItem[];
}

export interface ReContinuityLink {
  id: string;
  fromRef: string;
  toRef: string;
  netName: string;
  measuredOhm: string;
  verified: boolean;
  layerHint: 'Top' | 'Bottom' | 'Inner' | 'Unknown';
  notes: string;
}

export type AppView =
  | 'schematics'
  | 'pcb3d'
  | 'simulation'
  | 'cadlab'
  | 'diagnostics'
  | 'specs'
  | 'documents';
