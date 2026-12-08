import { AppState } from '../types/confroman';

export const PARTY_PALETTE = [
  '#234ED2', '#139F87', '#F6B137', '#8c96ff', '#7f0000',
  '#008000', '#0284c7', '#7e22ce', '#be123c', '#162440'
];

export function uid(prefix = 'id'): string {
  return prefix + '_' + Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);
}

export function formatDateCM(iso?: string): string {
  const d = iso ? new Date(iso) : new Date();
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  const day = String(d.getDate()).padStart(2, '0');
  const mon = months[d.getMonth()];
  const yr = d.getFullYear();
  let h = d.getHours();
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12 || 12;
  const m = String(d.getMinutes()).padStart(2, '0');
  const s = String(d.getSeconds()).padStart(2, '0');
  return `${day}-${mon}-${yr} ${h}:${m}:${s} ${ampm}`;
}

export function isLightColor(hex: string): boolean {
  const c = (hex || '#000000').replace('#', '');
  if (c.length !== 6) return false;
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  return 0.299 * r + 0.587 * g + 0.114 * b > 155;
}

export function createDefaultState(): AppState {
  const mId = 'm_default';
  const iId = 'i_phase1';
  const pL = 'p_lcc', pS = 'p_sss', pT = 'p_tx';
  const o1 = 'o_appoint', o2 = 'o_fee', o3 = 'o_sue', o4 = 'o_pay', o5 = 'o_appeal';

  return {
    version: '1.3.1.14-confroman-react',
    selectedMissionId: mId,
    selectedInteractionId: iId,
    activeTab: 'board',
    boardZoom: 100,
    showPresentIntentions: false,
    missions: [
      {
        id: mId,
        name: 'Untitled mission',
        managedBy: 'Solution Architect / Group 4',
        telephone: '',
        email: '',
        description: 'Pre-loaded Phase 1 scenario (LCC, SSS, TX) matching Confrontation Manager 1.3.1.14 report.',
        createdAt: '2026-12-05T13:44:12.000Z',
        interactions: [
          {
            id: iId,
            name: 'Phase 1',
            description: 'Initial confrontation between LCC, SSS, and TX regarding curator appointment, fees, debt payment, and cassation appeal.',
            createdAt: '2026-12-05T13:44:12.000Z',
            parties: [
              { id: pL, name: 'LCC', code: 'L', color: '#8c96ff' },
              { id: pS, name: 'SSS', code: 'S', color: '#7f0000' },
              { id: pT, name: 'TX',  code: 'T', color: '#008000' }
            ],
            options: [
              { id: o1, partyId: pL, text: 'Appoint curators for PT TX and SSS' },
              { id: o2, partyId: pL, text: 'Determine fee for curators' },
              { id: o3, partyId: pS, text: 'Sue PT TX to pay debts' },
              { id: o4, partyId: pT, text: 'Pay its debts' },
              { id: o5, partyId: pT, text: 'File cassation appeal to SC' }
            ],
            positions: {
              [pL]: { [o1]: 'yes', [o2]: 'yes', [o3]: 'yes', [o4]: 'yes', [o5]: 'any' },
              [pS]: { [o1]: 'yes', [o2]: 'no',  [o3]: 'yes', [o4]: 'yes', [o5]: 'no'  },
              [pT]: { [o1]: 'yes', [o2]: 'no',  [o3]: 'no',  [o4]: 'no',  [o5]: 'yes' }
            },
            statedIntentions: {
              [o1]: 'any', [o2]: 'any', [o3]: 'yes', [o4]: 'no', [o5]: 'yes'
            },
            presentIntentions: {
              [o1]: 'any', [o2]: 'any', [o3]: 'any', [o4]: 'any', [o5]: 'any'
            },
            preferences: {
              [`${pL}:${pS}`]: 'prefer_pos', [`${pL}:${pT}`]: 'prefer_pos',
              [`${pS}:${pL}`]: 'prefer_pos', [`${pS}:${pT}`]: 'prefer_pos',
              [`${pT}:${pL}`]: 'prefer_pos', [`${pT}:${pS}`]: 'prefer_pos'
            },
            positioningPrefs: {},
            doubts: { threat: {}, coop: {} },
            messages: {
              rationale: '', evidence: '', comprehensibility: '',
              emotionalAcceptability: '', coordination: ''
            }
          }
        ]
      }
    ]
  };
}
