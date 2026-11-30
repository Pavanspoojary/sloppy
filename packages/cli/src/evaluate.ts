type Pair = { id: string; pageType: string; picked: 'A' | 'B' | 'tie'; A: 'sloppy' | 'baseline'; B: 'sloppy' | 'baseline' };
type RuleCase = { expected: boolean; actual: boolean };

function ratio(numerator: number, denominator: number): number | null {
  return denominator ? Number((numerator / denominator).toFixed(4)) : null;
}

/** Summarize blinded visual preferences and explicitly labeled detector cases. */
export function summarizeEvaluation(raw: unknown) {
  if (!raw || typeof raw !== 'object') throw new Error('Evaluation input must be a JSON object.');
  const data = raw as { pairs?: unknown; rules?: unknown };
  const pairs = data.pairs ?? [];
  const rules = data.rules ?? [];
  if (!Array.isArray(pairs) || !Array.isArray(rules)) throw new Error('"pairs" and "rules" must be arrays.');

  const preference = { sloppy: 0, baseline: 0, tie: 0 };
  for (const [index, item] of pairs.entries()) {
    const pair = item as Partial<Pair>;
    if (!pair.id || !pair.pageType || !['A', 'B', 'tie'].includes(pair.picked || '') || !['sloppy', 'baseline'].includes(pair.A || '') || !['sloppy', 'baseline'].includes(pair.B || '') || pair.A === pair.B) {
      throw new Error(`Pair #${index + 1} needs id, pageType, picked A/B/tie, and one baseline plus one sloppy condition.`);
    }
    const pickedCondition = pair.picked === 'tie' ? 'tie' : pair[pair.picked as 'A' | 'B'];
    preference[pickedCondition as keyof typeof preference] += 1;
  }

  const perRule: Record<string, { tp: number; fp: number; tn: number; fn: number; precision: number | null; recall: number | null }> = {};
  for (const [index, item] of rules.entries()) {
    const row = item as { rule?: unknown; cases?: unknown };
    if (typeof row.rule !== 'string' || !row.rule || !Array.isArray(row.cases)) throw new Error(`Rule set #${index + 1} needs a rule ID and cases array.`);
    const counts = { tp: 0, fp: 0, tn: 0, fn: 0 };
    for (const [caseIndex, rawCase] of row.cases.entries()) {
      const testCase = rawCase as Partial<RuleCase>;
      if (typeof testCase.expected !== 'boolean' || typeof testCase.actual !== 'boolean') throw new Error(`${row.rule} case #${caseIndex + 1} needs boolean expected and actual labels.`);
      if (testCase.expected && testCase.actual) counts.tp += 1;
      else if (!testCase.expected && testCase.actual) counts.fp += 1;
      else if (!testCase.expected && !testCase.actual) counts.tn += 1;
      else counts.fn += 1;
    }
    perRule[row.rule] = { ...counts, precision: ratio(counts.tp, counts.tp + counts.fp), recall: ratio(counts.tp, counts.tp + counts.fn) };
  }

  const nonTies = preference.sloppy + preference.baseline;
  return {
    pairs: { total: pairs.length, ...preference, sloppyShareOfNonTies: ratio(preference.sloppy, nonTies) },
    rules: perRule,
    note: 'Preference is not a usability or quality score. Detector precision and recall cover only the labeled cases supplied.'
  };
}
