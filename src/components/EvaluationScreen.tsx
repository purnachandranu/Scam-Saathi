import { useEffect, useState } from 'react';
import type { EvaluationReport } from '../engine/types';

export function EvaluationScreen() {
  const [report, setReport] = useState<EvaluationReport | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [langFilter, setLangFilter] = useState<'all' | 'en' | 'hi' | 'kn'>('all');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await fetch('/api/evaluation');
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Failed to load evaluation metrics');
        if (active) setReport(data as EvaluationReport);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'Unable to load evaluation');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 text-sm text-slate-600">
        Computing real evaluation metrics on held-out test split...
      </div>
    );
  }

  if (error || !report) {
    return (
      <div role="alert" className="bg-red-50 border border-red-200 rounded-xl p-6 text-sm text-red-800">
        {error || 'Evaluation report unavailable.'}
      </div>
    );
  }

  const filteredCases =
    langFilter === 'all'
      ? report.testCases
      : report.testCases.filter((tc) => tc.language === langFilter);

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
          Evaluation & Test Suite Dashboard
        </h1>
        <p className="text-sm sm:text-base text-slate-600 max-w-3xl">
          Live computed benchmarks comparing Rules-Only, TF-IDF ML-Only, and the Hybrid Engine on our strictly separated synthetic multilingual test split. Zero fabricated accuracy numbers.
        </p>
      </div>

      {/* Dataset Split & Leakage Check Summary */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <p className="text-xs text-slate-500">Total Dataset</p>
          <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {report.datasetSummary.totalSamples}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <p className="text-xs text-slate-500">Train Split</p>
          <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {report.datasetSummary.trainCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <p className="text-xs text-slate-500">Validation Split</p>
          <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {report.datasetSummary.validationCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1">
          <p className="text-xs text-slate-500">Held-Out Test Split</p>
          <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {report.datasetSummary.testCount}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-1 col-span-2 lg:col-span-1">
          <p className="text-xs text-slate-500">Train-Test Leakage Check</p>
          <p className="font-mono text-lg font-bold text-blue-700">
            {report.datasetSummary.leakageCheckPassed ? 'PASSED (0 overlap)' : 'FAILED'}
          </p>
        </div>
      </div>

      {/* Rules vs ML vs Hybrid Comparison Table */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200">
          <h2 className="font-display text-base font-bold text-slate-900">
            01. Mode Comparison on Held-Out Test Split
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="px-4 py-3">Detection Mode</th>
                <th className="px-4 py-3 text-right">Precision</th>
                <th className="px-4 py-3 text-right">Recall</th>
                <th className="px-4 py-3 text-right">F1-Score</th>
                <th className="px-4 py-3 text-right">FPR</th>
                <th className="px-4 py-3 text-right">FNR</th>
                <th className="px-4 py-3 text-right">TP / FP / TN / FN</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {report.comparisons.map((row) => (
                <tr key={row.name} className="hover:bg-slate-50">
                  <td className="px-4 py-3 font-semibold text-slate-900">{row.name}</td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    {(row.precision * 100).toFixed(1)}%
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    {(row.recall * 100).toFixed(1)}%
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-semibold text-blue-700 tabular-nums">
                    {(row.f1Score * 100).toFixed(1)}%
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    {(row.falsePositiveRate * 100).toFixed(1)}%
                  </td>
                  <td className="px-4 py-3 text-right font-mono tabular-nums">
                    {(row.falseNegativeRate * 100).toFixed(1)}%
                  </td>
                  <td className="px-4 py-3 text-right font-mono text-xs text-slate-600 tabular-nums">
                    {row.truePositives} / {row.falsePositives} / {row.trueNegatives} / {row.falseNegatives}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Per-Language & Per-Category Breakdowns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="font-display text-base font-bold text-slate-900">
              02. Hybrid Performance by Language
            </h2>
          </div>
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="px-4 py-2.5">Language</th>
                <th className="px-4 py-2.5 text-right">Samples</th>
                <th className="px-4 py-2.5 text-right">Scam Recall</th>
                <th className="px-4 py-2.5 text-right">False Positives</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {report.perLanguage.map((item) => (
                <tr key={item.key}>
                  <td className="px-4 py-2.5 font-medium text-slate-900">{item.key}</td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums">{item.total}</td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                    {(item.recall * 100).toFixed(0)}%
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                    {item.falsePositives}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="font-display text-base font-bold text-slate-900">
              03. Hybrid Performance by Taxonomy Module
            </h2>
          </div>
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-semibold text-slate-600">
                <th className="px-4 py-2.5">Module</th>
                <th className="px-4 py-2.5 text-right">Samples</th>
                <th className="px-4 py-2.5 text-right">Flagged / Expected</th>
                <th className="px-4 py-2.5 text-right">False Pos.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {report.perCategory.map((item) => (
                <tr key={item.key}>
                  <td className="px-4 py-2.5 font-medium text-slate-900">{item.key}</td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums">{item.total}</td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                    {item.expectedScams > 0 ? `${item.flaggedScams} / ${item.expectedScams}` : 'Control'}
                  </td>
                  <td className="px-4 py-2.5 text-right font-mono tabular-nums">
                    {item.falsePositives}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      </div>

      {/* Individual Held-Out Test Case Inspector */}
      <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-base font-bold text-slate-900">
            04. Held-Out Test Cases (Including Unseen & Legitimate Controls)
          </h2>

          <div role="group" aria-label="Filter test cases by language" className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg text-xs">
            {(['all', 'en', 'hi', 'kn'] as const).map((code) => (
              <button
                key={code}
                type="button"
                onClick={() => setLangFilter(code)}
                aria-pressed={langFilter === code}
                className={`px-3 py-1.5 rounded-md font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 ${
                  langFilter === code
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 active:bg-slate-200'
                }`}
              >
                {code === 'all' ? 'All' : code.toUpperCase()}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                <th className="px-4 py-2.5">ID</th>
                <th className="px-4 py-2.5">Lang</th>
                <th className="px-4 py-2.5">Expected</th>
                <th className="px-4 py-2.5">Rules</th>
                <th className="px-4 py-2.5">ML</th>
                <th className="px-4 py-2.5">Hybrid Verdict</th>
                <th className="px-4 py-2.5">Sanitized Test Input</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredCases.map((tc) => (
                <tr key={tc.id} className="hover:bg-slate-50">
                  <td className="px-4 py-2.5 font-mono text-slate-700 whitespace-nowrap">
                    {tc.id}
                    {tc.unseen ? ' (unseen)' : ''}
                  </td>
                  <td className="px-4 py-2.5 font-mono uppercase">{tc.language}</td>
                  <td className="px-4 py-2.5 font-medium capitalize">{tc.expectedLabel}</td>
                  <td className="px-4 py-2.5 font-mono">{tc.rulesVerdict}</td>
                  <td className="px-4 py-2.5">{tc.mlLabel}</td>
                  <td className="px-4 py-2.5 font-semibold whitespace-nowrap">
                    {tc.hybridVerdict} ({tc.hybridScore})
                  </td>
                  <td className="px-4 py-2.5 text-slate-700 max-w-md">{tc.textPreview}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Honest Dataset Limitations */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
        <h2 className="font-display text-base font-bold text-slate-900">
          Dataset Limitations & Honest Reporting
        </h2>
        <ul className="list-disc pl-5 space-y-1 text-sm text-slate-600">
          {report.limitations.map((item, idx) => (
            <li key={idx}>{item}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
