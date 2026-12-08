import { AnalysisResult, CellValue, DilemmaItem, Interaction, OptionItem, PrefValue } from '../types/confroman';

export const getPosVal = (inter: Interaction, partyId: string, optId: string): CellValue =>
  inter.positions?.[partyId]?.[optId] || 'any';

export const getStatedVal = (inter: Interaction, optId: string): CellValue =>
  inter.statedIntentions?.[optId] || 'any';

export const getPresentVal = (inter: Interaction, optId: string): CellValue =>
  inter.presentIntentions?.[optId] || 'any';

export const getPref = (inter: Interaction, partyId: string, targetId: string): PrefValue =>
  inter.preferences?.[`${partyId}:${targetId}`] || 'prefer_pos';

export const getPositioningPref = (inter: Interaction, partyId: string, targetId: string): boolean =>
  Boolean(inter.positioningPrefs?.[`${partyId}:${targetId}`]);

export const getDoubt = (inter: Interaction, type: 'threat' | 'coop', doubterId: string, targetId: string): boolean =>
  Boolean(inter.doubts?.[type]?.[`${doubterId}:${targetId}`]);

export function arePositionsCompatible(inter: Interaction, pAId: string, pBId: string): boolean {
  for (const opt of inter.options) {
    const a = getPosVal(inter, pAId, opt.id);
    const b = getPosVal(inter, pBId, opt.id);
    if ((a === 'yes' && b === 'no') || (a === 'no' && b === 'yes')) return false;
  }
  return true;
}

export function isStatedThreatenedFuture(inter: Interaction): boolean {
  for (let i = 0; i < inter.parties.length; i++) {
    for (let j = i + 1; j < inter.parties.length; j++) {
      if (!arePositionsCompatible(inter, inter.parties[i].id, inter.parties[j].id)) return true;
    }
  }
  for (const p of inter.parties) {
    for (const opt of inter.options) {
      const pv = getPosVal(inter, p.id, opt.id);
      const tv = getStatedVal(inter, opt.id);
      if ((pv === 'yes' && tv === 'no') || (pv === 'no' && tv === 'yes')) return true;
    }
  }
  return false;
}

export function formatOptionClauses(
  inter: Interaction,
  optionEntries: { opt: OptionItem; val: CellValue }[],
  mode: 'should' | 'will' | 'would'
): string[] {
  const byOwner: string[] = [];
  for (const owner of inter.parties) {
    const items = optionEntries.filter((e) => e.opt.partyId === owner.id);
    if (!items.length) continue;
    const clauses = items.map(({ opt, val }) => {
      if (val === 'yes') return `${mode} ${opt.text}`;
      if (val === 'no') return `${mode} not ${opt.text}`;
      return `may or may not ${opt.text}`;
    });
    byOwner.push(`${owner.name} ${clauses.join('; ')}.`);
  }
  return byOwner;
}

export function analyzeInteraction(inter: Interaction): AnalysisResult {
  const { parties, options } = inter;
  const threatenedFuture = isStatedThreatenedFuture(inter);

  const compatMap: Record<string, typeof parties> = {};
  for (const pA of parties) {
    compatMap[pA.id] = parties.filter((pB) => pB.id !== pA.id && arePositionsCompatible(inter, pA.id, pB.id));
  }

  const presentEntries = options.map((opt) => ({ opt, val: getPresentVal(inter, opt.id) })).filter((e) => e.val !== 'any');
  const statedEntries = options.map((opt) => ({ opt, val: getStatedVal(inter, opt.id) }));

  const doubtsList: AnalysisResult['doubtsList'] = [];
  for (const pA of parties) {
    for (const pB of parties) {
      if (pA.id === pB.id) continue;
      if (getDoubt(inter, 'threat', pA.id, pB.id)) {
        doubtsList.push({ type: 'threat', doubter: pA, target: pB, text: `${pA.name} doubts that ${pB.name} will carry out its stated intention (threat).` });
      }
      if (getDoubt(inter, 'coop', pA.id, pB.id)) {
        doubtsList.push({ type: 'coop', doubter: pA, target: pB, text: `${pA.name} doubts that ${pB.name} would carry out its part of a compatible position.` });
      }
    }
  }

  const dilemmasByParty: Record<string, DilemmaItem[]> = {};
  let totalDilemmas = 0;

  for (const pA of parties) {
    const list: DilemmaItem[] = [];
    for (const pB of parties) {
      if (pA.id === pB.id) continue;
      const compatible = arePositionsCompatible(inter, pA.id, pB.id);
      const prefAB = getPref(inter, pA.id, pB.id);
      const prefBA = getPref(inter, pB.id, pA.id);

      if (!compatible) {
        if (prefAB === 'prefer_pos') {
          const whyBetter: { opt: OptionItem; val: CellValue }[] = [];
          const insistence: { opt: OptionItem; val: CellValue }[] = [];
          const tAdvantages: { opt: OptionItem; val: CellValue }[] = [];

          for (const opt of options) {
            const aVal = getPosVal(inter, pA.id, opt.id);
            const bVal = getPosVal(inter, pB.id, opt.id);
            const tVal = getStatedVal(inter, opt.id);
            if (aVal !== 'any' && bVal === aVal && tVal !== aVal) whyBetter.push({ opt, val: tVal });
            if ((aVal === 'yes' && bVal === 'no') || (aVal === 'no' && bVal === 'yes')) {
              insistence.push({ opt, val: bVal });
              if (tVal !== bVal) tAdvantages.push({ opt, val: tVal });
            }
          }
          list.push({
            type: 'Rejection',
            party: pA,
            other: pB,
            title: `Description of ${pA.name}'s Rejection dilemma with respect to ${pB.name}`,
            problem: `${pA.name}'s problem: its rejection of ${pB.name}'s position is not credible.`,
            belief: `${pB.name} believes that ${pA.name} may prefer its (${pB.name}'s) position to the threatened future.`,
            underThreatened: formatOptionClauses(inter, whyBetter, 'would'),
            insistence: formatOptionClauses(inter, insistence, 'should'),
            tPointsOut: formatOptionClauses(inter, tAdvantages, 'would')
          });
        }
        if (prefBA === 'prefer_t') {
          const bObjectsTo = options
            .filter((opt) => {
              const aVal = getPosVal(inter, pA.id, opt.id);
              const bVal = getPosVal(inter, pB.id, opt.id);
              return (aVal === 'yes' && bVal === 'no') || (aVal === 'no' && bVal === 'yes');
            })
            .map((opt) => ({ opt, val: getPosVal(inter, pA.id, opt.id) }));

          list.push({
            type: 'Persuasion',
            party: pA,
            other: pB,
            title: `Description of ${pA.name}'s Persuasion dilemma with respect to ${pB.name}`,
            problem: `${pA.name}'s problem: it cannot persuade ${pB.name} to accept ${pA.name}'s position.`,
            belief: `${pB.name} strictly prefers the threatened future to ${pA.name}'s position (${pA.code}).`,
            objections: formatOptionClauses(inter, bObjectsTo, 'should')
          });
        }
        if (getDoubt(inter, 'threat', pB.id, pA.id)) {
          list.push({
            type: 'Threat',
            party: pA,
            other: pB,
            title: `Description of ${pA.name}'s Threat dilemma with respect to ${pB.name}`,
            problem: `${pA.name}'s problem: its threat (stated intention) is not credible to ${pB.name}.`,
            belief: `${pB.name} doubts that ${pA.name} would actually carry out its threatened actions if no agreement is reached.`
          });
        }
        if (getPositioningPref(inter, pA.id, pB.id)) {
          list.push({
            type: 'Positioning',
            party: pA,
            other: pB,
            title: `Description of ${pA.name}'s Positioning dilemma with respect to ${pB.name}`,
            problem: `${pA.name}'s problem: it actually prefers ${pB.name}'s position to its own stated position.`,
            belief: `Maintaining its current position against ${pB.name} contradicts ${pA.name}'s own preferences.`
          });
        }
      } else {
        if (getDoubt(inter, 'coop', pB.id, pA.id)) {
          list.push({
            type: 'Cooperation',
            party: pA,
            other: pB,
            title: `Description of ${pA.name}'s Cooperation dilemma with respect to ${pB.name}`,
            problem: `${pA.name}'s problem: its promise to carry out the agreed compatible position is not credible to ${pB.name}.`,
            belief: `${pB.name} doubts that ${pA.name} will resist the temptation to defect once agreement is reached.`
          });
        }
        if (getDoubt(inter, 'coop', pA.id, pB.id)) {
          list.push({
            type: 'Trust',
            party: pA,
            other: pB,
            title: `Description of ${pA.name}'s Trust dilemma with respect to ${pB.name}`,
            problem: `${pA.name}'s problem: it cannot trust ${pB.name} to carry out its part of the compatible position.`,
            belief: `${pA.name} suspects ${pB.name} has an incentive to defect after ${pA.name} commits.`
          });
        }
      }
    }
    dilemmasByParty[pA.id] = list;
    totalDilemmas += list.length;
  }

  return { threatenedFuture, compatMap, presentEntries, statedEntries, doubtsList, dilemmasByParty, totalDilemmas };
}
