import { analyzeHybrid } from './contextScoring.ts';
import { loadScamDataset } from './datasetLoader.ts';
import { classifyTextWithMl } from './mlClassifier.ts';
import { runRuleEngine } from './rules.ts';
import type {
  BreakdownMetric,
  DatasetSample,
  EvaluationReport,
  EvaluationSampleResult,
  LanguageCode,
  ModeMetrics,
  Verdict,
} from './types.ts';
import { analyzeUrl, extractUrlsFromText } from './urlAnalyzer.ts';

const DATASET = loadScamDataset();

function checkTrainTestLeakage(samples: DatasetSample[]): boolean {
  const trainTexts = new Set(
    samples
      .filter((s) => s.split === 'train')
      .map((s) => s.text.trim().toLowerCase())
  );
  const testSamples = samples.filter((s) => s.split === 'test');
  return testSamples.every((s) => !trainTexts.has(s.text.trim().toLowerCase()));
}

function rulesOnlyVerdict(sample: DatasetSample): Verdict {
  const { matches } = runRuleEngine(sample.text);
  const urls = Array.from(
    new Set([...(sample.url ? [sample.url] : []), ...extractUrlsFromText(sample.text)])
  );
  const urlScore = urls.length > 0 ? Math.max(...urls.map((u) => analyzeUrl(u).riskScore)) : 0;
  const sum = matches.reduce((a, m) => a + m.severity, 0) + Math.round(urlScore * 0.5);
  if (sum >= 50 || matches.some((m) => m.criticalSafety)) return 'HIGH RISK';
  if (sum >= 20) return 'CAUTION';
  return 'LOW RISK';
}

function computeMetrics(
  name: ModeMetrics['name'],
  rows: Array<{ expected: DatasetSample['label']; predictedFlag: boolean; isUncertain: boolean }>
): ModeMetrics {
  let tp = 0;
  let fp = 0;
  let tn = 0;
  let fn = 0;
  let unknownOrCautionOnAmbiguous = 0;

  for (const r of rows) {
    if (r.expected === 'ambiguous') {
      if (r.isUncertain) unknownOrCautionOnAmbiguous++;
      continue;
    }
    if (r.expected === 'scam') {
      if (r.predictedFlag) tp++;
      else fn++;
    } else {
      if (r.predictedFlag) fp++;
      else tn++;
    }
  }

  const scamSamples = tp + fn;
  const legitimateSamples = fp + tn;
  const precision = tp + fp > 0 ? Number((tp / (tp + fp)).toFixed(3)) : 0;
  const recall = scamSamples > 0 ? Number((tp / scamSamples).toFixed(3)) : 0;
  const f1Score =
    precision + recall > 0 ? Number(((2 * precision * recall) / (precision + recall)).toFixed(3)) : 0;
  const falsePositiveRate =
    legitimateSamples > 0 ? Number((fp / legitimateSamples).toFixed(3)) : 0;
  const falseNegativeRate = scamSamples > 0 ? Number((fn / scamSamples).toFixed(3)) : 0;

  return {
    name,
    totalEvaluated: rows.length,
    scamSamples,
    legitimateSamples,
    truePositives: tp,
    falsePositives: fp,
    trueNegatives: tn,
    falseNegatives: fn,
    unknownOrCautionOnAmbiguous,
    precision,
    recall,
    f1Score,
    falsePositiveRate,
    falseNegativeRate,
  };
}

export function runEvaluationSuite(): EvaluationReport {
  const trainSamples = DATASET.filter((s) => s.split === 'train');
  const valSamples = DATASET.filter((s) => s.split === 'validation');
  const testSamples = DATASET.filter((s) => s.split === 'test');
  const leakageCheckPassed = checkTrainTestLeakage(DATASET);

  const rulesRows: Array<{ expected: DatasetSample['label']; predictedFlag: boolean; isUncertain: boolean }> = [];
  const mlRows: Array<{ expected: DatasetSample['label']; predictedFlag: boolean; isUncertain: boolean }> = [];
  const hybridRows: Array<{ expected: DatasetSample['label']; predictedFlag: boolean; isUncertain: boolean }> = [];

  const testCases: EvaluationSampleResult[] = [];
  const catMap = new Map<string, { total: number; expectedScams: number; flaggedScams: number; fp: number }>();
  const langMap = new Map<LanguageCode, { total: number; expectedScams: number; flaggedScams: number; fp: number }>();

  for (const sample of testSamples) {
    const rVerdict = rulesOnlyVerdict(sample);
    const mlPred = classifyTextWithMl(`${sample.text} ${sample.url ?? ''}`);
    const hybrid = analyzeHybrid({
      text: sample.text,
      url: sample.url,
      language: sample.language,
      context: sample.context,
    });

    const rFlag = rVerdict === 'HIGH RISK' || rVerdict === 'CAUTION';
    const mlFlag =
      !mlPred.fallbackUsed && mlPred.label !== 'Safe-looking' && mlPred.label !== 'Unknown';
    const hFlag = hybrid.verdict === 'HIGH RISK' || hybrid.verdict === 'CAUTION';

    rulesRows.push({
      expected: sample.label,
      predictedFlag: rFlag,
      isUncertain: rVerdict === 'CAUTION' || rVerdict === 'UNKNOWN',
    });
    mlRows.push({
      expected: sample.label,
      predictedFlag: mlFlag,
      isUncertain: mlPred.fallbackUsed || mlPred.label === 'Unknown',
    });
    hybridRows.push({
      expected: sample.label,
      predictedFlag: hFlag,
      isUncertain: hybrid.verdict === 'CAUTION' || hybrid.verdict === 'UNKNOWN',
    });

    const cEntry = catMap.get(sample.taxonomy_module) ?? {
      total: 0,
      expectedScams: 0,
      flaggedScams: 0,
      fp: 0,
    };
    cEntry.total++;
    if (sample.label === 'scam') {
      cEntry.expectedScams++;
      if (hFlag) cEntry.flaggedScams++;
    } else if (sample.label === 'legitimate' && hFlag) {
      cEntry.fp++;
    }
    catMap.set(sample.taxonomy_module, cEntry);

    const lEntry = langMap.get(sample.language) ?? {
      total: 0,
      expectedScams: 0,
      flaggedScams: 0,
      fp: 0,
    };
    lEntry.total++;
    if (sample.label === 'scam') {
      lEntry.expectedScams++;
      if (hFlag) lEntry.flaggedScams++;
    } else if (sample.label === 'legitimate' && hFlag) {
      lEntry.fp++;
    }
    langMap.set(sample.language, lEntry);

    testCases.push({
      id: sample.id,
      language: sample.language,
      taxonomyModule: sample.taxonomy_module,
      expectedLabel: sample.label,
      unseen: Boolean(sample.unseen),
      rulesVerdict: rVerdict,
      mlLabel: mlPred.label,
      hybridVerdict: hybrid.verdict,
      hybridScore: hybrid.risk_score,
      textPreview: sample.text.slice(0, 110) + (sample.text.length > 110 ? '...' : ''),
    });
  }

  const perCategory: BreakdownMetric[] = Array.from(catMap.entries()).map(([key, v]) => ({
    key,
    total: v.total,
    expectedScams: v.expectedScams,
    flaggedScams: v.flaggedScams,
    recall: v.expectedScams > 0 ? Number((v.flaggedScams / v.expectedScams).toFixed(3)) : 1,
    falsePositives: v.fp,
  }));

  const perLanguage: BreakdownMetric[] = Array.from(langMap.entries()).map(([key, v]) => ({
    key: key === 'en' ? 'English' : key === 'hi' ? 'Hindi' : 'Kannada',
    total: v.total,
    expectedScams: v.expectedScams,
    flaggedScams: v.flaggedScams,
    recall: v.expectedScams > 0 ? Number((v.flaggedScams / v.expectedScams).toFixed(3)) : 1,
    falsePositives: v.fp,
  }));

  return {
    datasetSummary: {
      totalSamples: DATASET.length,
      trainCount: trainSamples.length,
      validationCount: valSamples.length,
      testCount: testSamples.length,
      leakageCheckPassed,
      languagesCovered: ['en', 'hi', 'kn'],
    },
    comparisons: [
      computeMetrics('Rules-Only', rulesRows),
      computeMetrics('ML-Only', mlRows),
      computeMetrics('Hybrid Engine', hybridRows),
    ],
    perCategory,
    perLanguage,
    testCases,
    limitations: [
      'Metrics above are computed live on our curated synthetic + sanitized multilingual test split (not claimed as universal real-world accuracy).',
      'Public spam/phishing datasets often lag behind regional UPI, Digital Arrest, and Kannada/Hindi social-engineering scripts.',
      'Legitimate bank messages containing OTP safety advisories are explicitly tested to measure false-positive resistance.',
      'Ambiguous short messages are evaluated separately to verify that ScamShield returns UNKNOWN or CAUTION instead of falsely reassuring users.',
    ],
  };
}
