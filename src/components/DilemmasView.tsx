import React from 'react';
import { Printer } from 'lucide-react';
import { AnalysisResult, Interaction, MessagesNote } from '../types/confroman';
import { TugOfWar } from './TugOfWar';

interface Props {
  inter: Interaction;
  analysis: AnalysisResult;
  onUpdateMessage: (field: keyof MessagesNote, val: string) => void;
  onOpenReport: () => void;
}

export const DilemmasView: React.FC<Props> = ({ inter, analysis, onUpdateMessage, onOpenReport }) => {
  const msgs = inter.messages || { rationale: '', evidence: '', comprehensibility: '', emotionalAcceptability: '', coordination: '' };

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h2 className="font-bold text-brand-navy text-base">Tug of War — {inter.name}</h2>
            <p className="text-xs text-slate-500">Visualizes which parties pull away from the threatened future [t] toward each position.</p>
          </div>
          <button onClick={onOpenReport} className="px-3.5 py-1.5 rounded-lg bg-brand-cobalt hover:bg-brand-cobaltHover text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm">
            <Printer className="w-3.5 h-3.5" /> Open Full Report
          </button>
        </div>
        <div className="bg-slate-50/60 rounded-lg border border-slate-100 p-3">
          <TugOfWar inter={inter} analysis={analysis} />
        </div>
      </div>

      <div className="space-y-5">
        {inter.parties.map((p) => {
          const list = analysis.dilemmasByParty[p.id] || [];
          return (
            <section key={p.id} className="space-y-3">
              <div className="flex items-center gap-2.5">
                <span className="w-3.5 h-3.5 rounded-sm shrink-0" style={{ background: p.color }} />
                <h3 className="font-bold text-slate-900 text-base">{p.name}'s Dilemmas ({list.length})</h3>
              </div>
              {list.length === 0 ? (
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-xs text-emerald-800">{p.name} currently has no unresolved dilemmas.</div>
              ) : (
                list.map((d, idx) => (
                  <div key={idx} className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm space-y-3 text-xs">
                    <div className="flex items-start justify-between gap-2">
                      <h4 className="font-bold text-slate-900 text-sm">{d.title}</h4>
                      <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-rose-100 text-rose-800 border border-rose-200 shrink-0">
                        {d.type} Dilemma
                      </span>
                    </div>
                    <p className="text-slate-700"><strong>{d.problem}</strong> {d.belief}</p>
                    {d.underThreatened && d.underThreatened.length > 0 && (
                      <div>
                        <div className="font-medium text-slate-600 mb-1">Under the threatened future:</div>
                        <ul className="list-disc pl-5 space-y-0.5 text-slate-700">
                          {d.underThreatened.map((s, i) => <li key={i}>{s}</li>)}
                        </ul>
                      </div>
                    )}
                    {d.type === 'Rejection' && (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
                        <div className="bg-emerald-50/70 border border-emerald-200 rounded-lg p-3 space-y-1.5">
                          <div className="font-bold text-emerald-900">1st Course of Action: Conciliation or Compromise</div>
                          <p className="text-emerald-800">There is common ground between {d.party.name} and {d.other.name}.</p>
                          {d.insistence && d.insistence.length > 0 && (
                            <ul className="list-disc pl-4 text-emerald-800 space-y-0.5">{d.insistence.map((s, i) => <li key={i}>{s}</li>)}</ul>
                          )}
                          <p className="text-emerald-700 italic">Projected emotion: positive toward {d.other.name}.</p>
                        </div>
                        <div className="bg-rose-50/70 border border-rose-200 rounded-lg p-3 space-y-1.5">
                          <div className="font-bold text-rose-900">2nd Course of Action: Rejection</div>
                          <p className="text-rose-800">{d.party.name} sends messages to convince {d.other.name} it prefers the threatened future.</p>
                          {d.tPointsOut && d.tPointsOut.length > 0 && (
                            <ul className="list-disc pl-4 text-rose-800 space-y-0.5">{d.tPointsOut.map((s, i) => <li key={i}>{s}</li>)}</ul>
                          )}
                          <p className="text-rose-700 italic">Projected emotion: Negative or neutral toward {d.other.name}.</p>
                        </div>
                      </div>
                    )}
                  </div>
                ))
              )}
            </section>
          );
        })}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 shadow-sm space-y-4">
        <div>
          <h3 className="font-bold text-slate-900 text-base">Messages to Eliminate Dilemmas</h3>
          <p className="text-xs text-slate-500">Communication notes included at the end of the generated report.</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {([
            ['rationale', 'Rationale'],
            ['evidence', 'Evidence'],
            ['comprehensibility', 'Comprehensibility'],
            ['emotionalAcceptability', 'Emotional Acceptability'],
            ['coordination', 'Coordination']
          ] as [keyof MessagesNote, string][]).map(([key, label]) => (
            <div key={key} className={key === 'coordination' ? 'md:col-span-2' : ''}>
              <label className="block font-semibold text-slate-700 mb-1">{label}</label>
              <textarea
                rows={2}
                value={msgs[key] || ''}
                onChange={(e) => onUpdateMessage(key, e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs focus:ring-2 focus:ring-brand-cobalt outline-none"
                placeholder={`Enter ${label.toLowerCase()} notes…`}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
