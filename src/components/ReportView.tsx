import React from 'react';
import { Printer } from 'lucide-react';
import { AnalysisResult, Interaction, Mission } from '../types/confroman';
import { formatDateCM, isLightColor } from '../data/defaultMission';
import { formatOptionClauses, getPosVal, getPref, getStatedVal } from '../engine/dramaTheory';
import { DoubleArrow, IntentionSymbol, PositionSymbol } from './Symbols';
import { TugOfWar } from './TugOfWar';

export const ReportView: React.FC<{ mission: Mission; inter: Interaction; analysis: AnalysisResult }> = ({
  mission, inter, analysis
}) => {
  const parties = inter.parties;
  const cols: ({ type: 'party'; party: typeof parties[0] } | { type: 'threat' })[] = [];
  if (parties.length > 0) cols.push({ type: 'party', party: parties[0] });
  cols.push({ type: 'threat' });
  for (let i = 1; i < parties.length; i++) cols.push({ type: 'party', party: parties[i] });
  const threatIdx = cols.findIndex((c) => c.type === 'threat');
  const msgs = inter.messages || { rationale: '', evidence: '', comprehensibility: '', emotionalAcceptability: '', coordination: '' };

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <div className="flex items-center justify-between flex-wrap gap-2 no-print">
        <div>
          <h1 className="text-base font-bold text-brand-navy">Confrontation Analysis Report</h1>
          <p className="text-xs text-slate-500">Printable Drama Theory II report · Confroman by ariemay.com</p>
        </div>
        <button onClick={() => window.print()} className="px-3.5 py-1.5 rounded-lg bg-brand-cobalt hover:bg-brand-cobaltHover text-white text-xs font-semibold flex items-center gap-1.5 shadow-sm">
          <Printer className="w-3.5 h-3.5" /> Print / Save as PDF
        </button>
      </div>

      <article id="report-printable" className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 sm:p-10 space-y-4 text-slate-900 text-xs leading-relaxed">
        <div className="flex items-center justify-between border-b border-slate-200 pb-2.5 text-slate-500">
          <div className="flex items-center gap-2">
            <img src="/icons/favicon-64.png" alt="Confroman" className="w-5 h-5 rounded" />
            <span className="font-semibold text-brand-navy">Confroman — Confrontation Analysis Report</span>
          </div>
          <span>{formatDateCM()}</span>
        </div>

        <section>
          <h2 className="text-base font-bold mb-1">Description</h2>
          <p>This is a report on the interaction "{inter.name}" that is part of the "{mission.name}" mission. It was created on {formatDateCM(inter.createdAt)}.</p>
        </section>

        <section>
          <h2 className="text-base font-bold mb-1">Parties</h2>
          <p>The interaction involves the following parties:</p>
          <ul className="list-disc pl-6 mt-1">{parties.map((p) => <li key={p.id}>{p.name}</li>)}</ul>
        </section>

        <section>
          <h2 className="text-base font-bold mb-1">Options</h2>
          {parties.map((p) => (
            <div key={p.id} className="mt-1.5">
              <div>{p.name} can:</div>
              <ul className="list-disc pl-6">
                {inter.options.filter((o) => o.partyId === p.id).map((o) => <li key={o.id}>{o.text}</li>)}
              </ul>
            </div>
          ))}
        </section>

        <section className="print-break-before pt-2">
          <h2 className="text-base font-bold mb-2">Options Board</h2>
          <table className="w-full border-collapse text-xs my-2">
            <thead>
              <tr>
                <th className="w-1/2" />
                {cols.map((col, idx) =>
                  col.type === 'threat' ? (
                    <th key={`t_${idx}`} className="pb-2 text-center w-14 font-bold">t</th>
                  ) : (
                    <th key={col.party.id} className="pb-2 text-center w-14">
                      <span style={{ display: 'inline-block', padding: '3px 9px', background: col.party.color, color: isLightColor(col.party.color) ? '#000' : '#fff', fontWeight: 700 }}>
                        {col.party.code}
                      </span>
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody className="border border-slate-900">
              {parties.map((party) => {
                const pOpts = inter.options.filter((o) => o.partyId === party.id);
                const tc = isLightColor(party.color) ? '#000' : '#fff';
                return (
                  <React.Fragment key={party.id}>
                    <tr className="border-t border-slate-400">
                      <td className="p-1.5 border-r border-slate-900">
                        <div style={{ background: party.color, color: tc, fontWeight: 700, padding: '4px 8px' }}>{party.name}</div>
                      </td>
                      {cols.map((col, cIdx) => {
                        if (col.type === 'threat') return <td key={`th_${cIdx}`} className="bg-amber-50" />;
                        if (col.party.id === party.id) return <td key={col.party.id} />;
                        const pref = getPref(inter, party.id, col.party.id);
                        const isRight = cIdx > threatIdx;
                        const dir = pref === 'prefer_pos' ? (isRight ? 'right' : 'left') : (isRight ? 'left' : 'right');
                        return <td key={col.party.id} className="text-center"><DoubleArrow direction={dir} color={party.color} /></td>;
                      })}
                    </tr>
                    {pOpts.map((opt) => (
                      <tr key={opt.id} className="border-t border-slate-300">
                        <td className="px-2.5 py-1.5 border-r border-slate-900">{opt.text}</td>
                        {cols.map((col, cIdx) =>
                          col.type === 'threat' ? (
                            <td key={`t_${cIdx}`} className="bg-amber-50 text-center py-1"><IntentionSymbol val={getStatedVal(inter, opt.id)} color={party.color} /></td>
                          ) : (
                            <td key={col.party.id} className="text-center py-1"><PositionSymbol val={getPosVal(inter, col.party.id, opt.id)} color={col.party.color} /></td>
                          )
                        )}
                      </tr>
                    ))}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </section>

        <section className="pt-2 print-avoid-break">
          <h2 className="text-base font-bold mb-2">Tug of War</h2>
          <TugOfWar inter={inter} analysis={analysis} />
        </section>

        <section className="print-break-before pt-2 space-y-3">
          <div>
            <h2 className="text-base font-bold mb-1">Present intentions</h2>
            {analysis.presentEntries.length === 0 ? <p>There are no present intentions.</p> : (
              <ul className="list-disc pl-6">{formatOptionClauses(inter, analysis.presentEntries, 'will').map((s, i) => <li key={i}>{s}</li>)}</ul>
            )}
          </div>
          <div>
            <h2 className="text-base font-bold mb-1">Positions</h2>
            {parties.map((p) => {
              const entries = inter.options.map((opt) => ({ opt, val: getPosVal(inter, p.id, opt.id) })).filter((e) => e.val !== 'any');
              return (
                <div key={p.id} className="mt-1.5">
                  <div>{p.name}'s position ({p.code}) is that:</div>
                  <ul className="list-disc pl-6">{formatOptionClauses(inter, entries, 'should').map((c, i) => <li key={i}>{c}</li>)}</ul>
                </div>
              );
            })}
          </div>
          <div>
            <h2 className="text-base font-bold mb-1">Stated intentions</h2>
            <p>{analysis.threatenedFuture ? 'The stated intentions constitute a threatened future.' : 'The stated intentions do not conflict with any position.'}</p>
            <p className="mt-1">If this is carried out:</p>
            <ul className="list-disc pl-6">{formatOptionClauses(inter, analysis.statedEntries, 'will').map((c, i) => <li key={i}>{c}</li>)}</ul>
          </div>
          <div>
            <h2 className="text-base font-bold mb-1">Compatibilities</h2>
            {parties.map((p) => {
              const comp = analysis.compatMap[p.id] || [];
              return <p key={p.id}>{comp.length === 0 ? `${p.name}'s position is incompatible with all other positions.` : `${p.name}'s position is compatible with: ${comp.map((x) => x.name).join(', ')}.`}</p>;
            })}
          </div>
          <div>
            <h2 className="text-base font-bold mb-1">Doubts</h2>
            {analysis.doubtsList.length === 0 ? <p>There are no doubts.</p> : (
              <ul className="list-disc pl-6">{analysis.doubtsList.map((d, i) => <li key={i}>{d.text}</li>)}</ul>
            )}
          </div>
          <div>
            <h2 className="text-base font-bold mb-1">Preferences</h2>
            {parties.map((p) => (
              <div key={p.id} className="mt-1">
                <div>{p.name}:</div>
                <ul className="list-disc pl-6">
                  {parties.filter((o) => o.id !== p.id).map((o) => (
                    <li key={o.id}>
                      {getPref(inter, p.id, o.id) === 'prefer_pos'
                        ? `prefers, or has no preference for, ${o.code} over the threatened future.`
                        : `strictly prefers the threatened future over ${o.code}.`}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </section>

        <section className="print-break-before pt-2 space-y-3">
          <h2 className="text-base font-bold">Dilemmas</h2>
          {parties.map((p) => {
            const list = analysis.dilemmasByParty[p.id] || [];
            return (
              <div key={p.id} className="space-y-2">
                <h3 className="font-bold italic text-sm">{p.name}'s dilemmas</h3>
                {list.length === 0 ? <p>{p.name} has no dilemmas.</p> : list.map((d, idx) => (
                  <div key={idx} className="space-y-1 print-avoid-break mb-3">
                    <h4 className="font-bold">{d.title}</h4>
                    <p>{d.problem}</p>
                    <p>{d.belief}</p>
                    {d.underThreatened && d.underThreatened.length > 0 && (
                      <>
                        <p>Under the threatened future:</p>
                        <ul className="list-disc pl-6">{d.underThreatened.map((s, i) => <li key={i}>{s}</li>)}</ul>
                      </>
                    )}
                    {d.type === 'Rejection' && (
                      <>
                        <h5 className="font-bold pt-1">Projected course of action for {d.party.name}</h5>
                        <p>First possible course of action: conciliation or compromise — common ground exists. Projected emotion: positive toward {d.other.name}.</p>
                        <p>Second possible course of action: rejection — convince {d.other.name} that {d.party.name} prefers the threatened future. Projected emotion: Negative or neutral toward {d.other.name}.</p>
                      </>
                    )}
                  </div>
                ))}
              </div>
            );
          })}
        </section>

        <section className="pt-2 print-avoid-break">
          <h2 className="text-base font-bold mb-1">Messages</h2>
          <p>Describe messages that should be communicated to eliminate dilemmas. Remember to address:</p>
          <ul className="list-disc pl-6">
            <li>rationale{msgs.rationale ? `: ${msgs.rationale}` : ';'}</li>
            <li>evidence{msgs.evidence ? `: ${msgs.evidence}` : ';'}</li>
            <li>comprehensibility{msgs.comprehensibility ? `: ${msgs.comprehensibility}` : ';'}</li>
            <li>emotional acceptability{msgs.emotionalAcceptability ? `: ${msgs.emotionalAcceptability}` : ';'}</li>
            <li>coordination{msgs.coordination ? `: ${msgs.coordination}` : '.'}</li>
          </ul>
        </section>
      </article>
    </div>
  );
};
