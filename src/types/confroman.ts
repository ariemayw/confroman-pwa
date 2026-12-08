export type CellValue = 'yes' | 'no' | 'any';
export type PrefValue = 'prefer_pos' | 'prefer_t';
export type ActiveTab = 'manager' | 'mission' | 'board' | 'dilemmas' | 'report';

export interface Party {
  id: string;
  name: string;
  code: string;
  color: string;
}

export interface OptionItem {
  id: string;
  partyId: string;
  text: string;
}

export interface MessagesNote {
  rationale: string;
  evidence: string;
  comprehensibility: string;
  emotionalAcceptability: string;
  coordination: string;
}

export interface Interaction {
  id: string;
  name: string;
  description: string;
  createdAt: string;
  parties: Party[];
  options: OptionItem[];
  positions: Record<string, Record<string, CellValue>>;
  statedIntentions: Record<string, CellValue>;
  presentIntentions: Record<string, CellValue>;
  preferences: Record<string, PrefValue>;
  positioningPrefs: Record<string, boolean>;
  doubts: {
    threat: Record<string, boolean>;
    coop: Record<string, boolean>;
  };
  messages: MessagesNote;
}

export interface Mission {
  id: string;
  name: string;
  managedBy: string;
  telephone: string;
  email: string;
  description: string;
  createdAt: string;
  interactions: Interaction[];
}

export interface AppState {
  version: string;
  selectedMissionId: string;
  selectedInteractionId: string;
  activeTab: ActiveTab;
  boardZoom: number;
  showPresentIntentions: boolean;
  missions: Mission[];
}

export interface DilemmaItem {
  type: 'Rejection' | 'Persuasion' | 'Threat' | 'Positioning' | 'Cooperation' | 'Trust';
  party: Party;
  other: Party;
  title: string;
  problem: string;
  belief: string;
  underThreatened?: string[];
  insistence?: string[];
  tPointsOut?: string[];
  objections?: string[];
}

export interface AnalysisResult {
  threatenedFuture: boolean;
  compatMap: Record<string, Party[]>;
  presentEntries: { opt: OptionItem; val: CellValue }[];
  statedEntries: { opt: OptionItem; val: CellValue }[];
  doubtsList: { type: 'threat' | 'coop'; doubter: Party; target: Party; text: string }[];
  dilemmasByParty: Record<string, DilemmaItem[]>;
  totalDilemmas: number;
}
