import React from 'react';
import { Copy, HelpCircle, ListPlus, Pencil, Plus, Trash2, UserPlus } from 'lucide-react';
import { AnalysisResult, Interaction, Party } from '../types/confroman';
import { getPosVal, getPref, getPresentVal, getStatedVal } from '../engine/dramaTheory';
import { isLightColor } from '../data/defaultMission';
import { DoubleArrow, IntentionSymbol, PositionSymbol } from './Symbols';

interface Props {
  inter: Interaction;
  analysis: AnalysisResult;
  zoom: number;
  showPresent: boolean;
  onZoomChange: (z: number) => void;
  onTogglePresent: (v: boolean) => void;
  onCyclePos: (partyId: string, optId: string) => void;
  onCycleStated: (optId: string) => void;
  onCyclePresent: (optId: string) => void;
  onTogglePref: (partyId: string, targetId: string) => void;
  onAddParty: () => void;
  onEditParty: (p: Party) => void;
  onDeleteParty: (p: Party) => void;
  onAddOption: (presetPartyId?: string) => void;
  onEditOption: (optId: string) => void;
  onDeleteOption: (optId: string) => void;
  onDuplicate: () => void;
  onOpenDoubts: () => void;
  onGoDilemmas: () => void;
}

export const OptionsBoard: React.FC<Props> = ({
  inter, analysis, zoom, showPresent, onZoomChange, onTogglePresent,
  onCyclePos, onCycleStated, onCyclePresent, onTogglePref,
  onAddParty, onEditParty, onDeleteParty, onAddOption, onEditOption, onDeleteOption,
  onDuplicate, onOpenDoubts, onGoDilemmas
}) => {
  const parties = inter.parties;
  type Col = { type: 'party'; party: Party } | { type: 'threat' } | { type: 'present' };
  const cols: Col[] = [];
  if (parties.length > 0) cols.push({ type: 'party', party: parties[0] });
  if (showPresent) cols.push({ type: 'present' });
  cols.push({ type: 'threat' });
  for (let i = 1; i < parties.length; i++) cols.push({ type: 'party', party: parties[i] });
  const threatIdx = cols.findIndex((c) => c.type === 'threat');
  const scale = zoom / 100;

  return (
    <div className="max-w-6xl mx-auto space-y-4">
      <div className="bg-white rounded-xl border border-slate-200/90 p-3 shadow-sm flex items-center justify-between flex-wrap gap-2">
        <div className="flex items-center gap-2 flex-wrap">
          <button onClick={onAddParty} className="px-3 py-1.5 rounded-lg bg-brand-cobalt hover:bg-brand-cobaltHover text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm">
            <UserPlus className="w-3.5 h-3.5" /> Add Party
          </button>
          <button onClick={() => onAddOption()} disabled={parties.length === 0} className="px-3 py-1.5 rounded-lg bg-brand-teal hover:bg-brand-tealDark disabled:opacity-40 text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm">
            <ListPlus className="w-3.5 h-3.5" /> Add Option
          </button>
          <button onClick={onDuplicate} className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-brand-navy text-xs font-semibold flex items-center gap-1.5">
            <Copy className="w-3.5 h-3.5" /> Duplicate Scenario
          </button>
          <button onClick={onOpenDoubts} className="px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-900 border border-brand-gold/50 text-xs font-semibold flex items-center gap-1.5">
            <HelpCircle className="w-3.5 h-3.5 text-amber-600" /> Doubts & Positioning ({analysis.doubtsList.length})
          </button>
        </div>

        <div className="flex items-center gap-3 text-xs">
          <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-600">
            <input type="checkbox" checked={showPresent} onChange={(e) => onTogglePresent(e.target.checked)} className="rounded border-slate-300 text-brand-teal" />
            <span>Present Intentions (p)</span>
          </label>
          <select value={zoom} onChange={(e) => onZoomChange(Number(e.target.value))} className="border border-slate-300 rounded px-2 py-1 text-xs bg-white text-brand-navy">
            <option value={85}>85%</option>
            <option value={100}>100%</option>
            <option value={115}>115%</option>
          </select>
        </div>
      </div>

      <div className="bg-brand-navy/[0.04] border border-brand-border/15 rounded-lg px-3 py-2 flex items-center flex-wrap gap-x-5 gap-y-1.5 text-[11px] text-slate-600">
        <span className="font-semibold text-brand-navy">Click any cell to toggle:</span>
        <span className="inline-flex items-center gap-1"><span className="w-3 h-3 bg-brand-cobalt inline-block" /> Should (Yes)</span>
        <span className="inline-flex items-center gap-1"><span className="w-3 h-3 border-2 border-brand-cobalt inline-block" /> Should not (No)</span>
        <span className="inline-flex items-center gap-1"><span className="w-3.5 h-1.5 bg-slate-500 inline-block" /> Don't care / May or may not</span>
        <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 bg-brand-gold rotate-45 inline-block mx-0.5 border border-amber-700/40" /> Will (Stated)</span>
        <span className="inline-flex items-center gap-1"><span className="w-2.5 h-2.5 border-2 border-brand-teal rotate-45 inline-block mx-0.5" /> Will not</span>
        <span className="inline-flex items-center gap-1"><span className="font-bold text-brand-cobalt">⇒ / ⇐</span> Click arrows in Party rows to flip preference vs. t</span>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-x-auto p-4">
        <div style={{ transform: `scale(${scale})`, transformOrigin: 'top left', width: `${(100 / scale).toFixed(2)}%` }}>
          <table className="w-full border-collapse text-sm">
            <thead>
              <tr>
                <th className="text-left pb-3 pr-4 min-w-[240px] align-bottom text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Parties & Options
                </th>
                {cols.map((col, idx) => {
                  if (col.type === 'party') {
                    const tc = isLightColor(col.party.color) ? '#0f172a' : '#ffffff';
                    return (
                      <th key={col.party.id} className="pb-3 px-2 text-center w-20 align-bottom">
                        <div className="w-9 h-8 mx-auto rounded flex items-center justify-center font-bold text-xs shadow-sm" style={{ background: col.party.color, color: tc }}>
                          {col.party.code}
                        </div>
                      </th>
                    );
                  }
                  if (col.type === 'threat') {
                    return (
                      <th key={`t_${idx}`} className="pb-3 px-2 text-center w-20 align-bottom">
                        <div className="w-9 h-8 mx-auto rounded flex items-center justify-center font-bold text-xs bg-amber-100 text-amber-950 border border-brand-gold shadow-sm">t</div>
                      </th>
                    );
                  }
                  return (
                    <th key={`p_${idx}`} className="pb-3 px-2 text-center w-20 align-bottom">
                      <div className="w-9 h-8 mx-auto rounded flex items-center justify-center font-bold text-xs bg-teal-50 text-brand-tealDark border border-brand-teal/50 shadow-sm">p</div>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody className="border border-slate-300">
              {parties.map((party) => {
                const partyOpts = inter.options.filter((o) => o.partyId === party.id);
                const tc = isLightColor(party.color) ? '#0f172a' : '#ffffff';
                return (
                  <React.Fragment key={party.id}>
                    <tr className="border-t-2 border-slate-300">
                      <td className="p-2 bg-white border-r border-slate-300">
                        <div className="flex items-center justify-between gap-2 px-3 py-1.5 rounded font-bold text-sm" style={{ background: party.color, color: tc }}>
                          <span className="truncate">{party.name}</span>
                          <div className="flex items-center gap-1 shrink-0">
                            <button onClick={() => onAddOption(party.id)} className="p-0.5 rounded hover:bg-black/15" title="Add Option"><Plus className="w-3.5 h-3.5" /></button>
                            <button onClick={() => onEditParty(party)} className="p-0.5 rounded hover:bg-black/15" title="Edit Party"><Pencil className="w-3.5 h-3.5" /></button>
                            <button onClick={() => onDeleteParty(party)} className="p-0.5 rounded hover:bg-black/15" title="Delete Party"><Trash2 className="w-3.5 h-3.5" /></button>
                          </div>
                        </div>
                      </td>
                      {cols.map((col, cIdx) => {
                        if (col.type === 'threat') return <td key={`th_${cIdx}`} className="threat-col border-r border-slate-200" />;
                        if (col.type === 'present') return <td key={`pr_${cIdx}`} className="present-col border-r border-slate-200" />;
                        if (col.party.id === party.id) return <td key={col.party.id} className="bg-slate-50/70 border-r border-slate-200 text-center text-[10px] text-slate-400">Own</td>;
                        const pref = getPref(inter, party.id, col.party.id);
                        const isRight = cIdx > threatIdx;
                        const dir = pref === 'prefer_pos' ? (isRight ? 'right' : 'left') : (isRight ? 'left' : 'right');
                        return (
                          <td key={col.party.id} onClick={() => onTogglePref(party.id, col.party.id)} className="board-cell border-r border-slate-200 text-center py-2">
                            <DoubleArrow direction={dir} color={party.color} />
                            <div className="text-[9px] text-slate-400 leading-none mt-0.5">{pref === 'prefer_pos' ? `${col.party.code}≥t` : `t>${col.party.code}`}</div>
                          </td>
                        );
                      })}
                    </tr>
                    {partyOpts.map((opt) => (
                      <tr key={opt.id} className="border-t border-slate-200 group">
                        <td className="pl-4 pr-2 py-2 bg-white border-r border-slate-300">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-slate-800 text-xs sm:text-sm">{opt.text}</span>
                            <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition shrink-0">
                              <button onClick={() => onEditOption(opt.id)} className="p-1 rounded hover:bg-slate-100 text-slate-400 hover:text-slate-700"><Pencil className="w-3.5 h-3.5" /></button>
                              <button onClick={() => onDeleteOption(opt.id)} className="p-1 rounded hover:bg-rose-50 text-slate-400 hover:text-rose-600"><Trash2 className="w-3.5 h-3.5" /></button>
                            </div>
                          </div>
                        </td>
                        {cols.map((col, cIdx) => {
                          if (col.type === 'party') {
                            return (
                              <td key={col.party.id} onClick={() => onCyclePos(col.party.id, opt.id)} className="board-cell border-r border-slate-200 text-center py-2">
                                <PositionSymbol val={getPosVal(inter, col.party.id, opt.id)} color={col.party.color} />
                              </td>
                            );
                          }
                          if (col.type === 'threat') {
                            return (
                              <td key={`t_${cIdx}`} onClick={() => onCycleStated(opt.id)} className="board-cell threat-col border-r border-slate-200 text-center py-2">
                                <IntentionSymbol val={getStatedVal(inter, opt.id)} color={party.color} />
                              </td>
                            );
                          }
                          return (
                            <td key={`p_${cIdx}`} onClick={() => onCyclePresent(opt.id)} className="board-cell present-col border-r border-slate-200 text-center py-2">
                              <IntentionSymbol val={getPresentVal(inter, opt.id)} color={party.color} />
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        <div className="bg-white rounded-xl border border-slate-200/90 p-3.5 shadow-sm border-l-4 border-l-brand-cobalt">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Threatened Future</div>
          <div className="mt-1 font-bold text-brand-navy text-sm">{analysis.threatenedFuture ? 'Active Confrontation (Incompatible)' : 'Compatible / No Confrontation'}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200/90 p-3.5 shadow-sm border-l-4 border-l-brand-gold">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Detected Dilemmas</div>
          <div className="mt-1 font-bold text-amber-700 text-sm">{analysis.totalDilemmas} total across {parties.length} parties</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-200/90 p-3.5 shadow-sm border-l-4 border-l-brand-teal flex items-center justify-between">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Next Step</div>
            <div className="mt-1 font-semibold text-brand-navy text-xs">Review dilemmas & generate PDF</div>
          </div>
          <button onClick={onGoDilemmas} className="px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-brand-navy to-brand-surface hover:brightness-125 text-white text-xs font-semibold shadow-sm">Analyze →</button>
        </div>
      </div>
    </div>
  );
};
