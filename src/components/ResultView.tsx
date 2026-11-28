import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  HelpCircle,
  ShieldAlert,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { UI_STRINGS } from '../engine/i18n';
import type { AnalysisResult, LanguageCode, Verdict } from '../engine/types';
import { isSpeechSynthesisSupported, speakWarning, stopSpeaking } from './SpeechHelper';

interface ResultViewProps {
  result: AnalysisResult;
  language: LanguageCode;
  explanationMode: 'simple' | 'detailed';
  onModeChange: (mode: 'simple' | 'detailed') => void;
  onReset?: () => void;
}

const VERDICT_STYLES: Record<
  Verdict,
  {
    surface: string;
    border: string;
    heading: string;
    accentText: string;
    buttonBg: string;
  }
> = {
  'HIGH RISK': {
    surface: 'bg-red-50',
    border: 'border-red-300',
    heading: 'text-red-950',
    accentText: 'text-red-700',
    buttonBg: 'bg-red-700 hover:bg-red-800 text-white',
  },
  CAUTION: {
    surface: 'bg-amber-50',
    border: 'border-amber-300',
    heading: 'text-amber-950',
    accentText: 'text-amber-800',
    buttonBg: 'bg-amber-700 hover:bg-amber-800 text-white',
  },
  'LOW RISK': {
    // Intentionally calm slate-blue rather than bright green to avoid falsely guaranteeing safety
    surface: 'bg-sky-50',
    border: 'border-sky-300',
    heading: 'text-slate-900',
    accentText: 'text-sky-800',
    buttonBg: 'bg-slate-900 hover:bg-slate-800 text-white',
  },
  UNKNOWN: {
    surface: 'bg-slate-100',
    border: 'border-slate-300',
    heading: 'text-slate-900',
    accentText: 'text-slate-700',
    buttonBg: 'bg-slate-800 hover:bg-slate-900 text-white',
  },
};

function VerdictIcon({ verdict, className }: { verdict: Verdict; className?: string }) {
  if (verdict === 'HIGH RISK') return <ShieldAlert className={className} aria-hidden="true" />;
  if (verdict === 'CAUTION') return <AlertTriangle className={className} aria-hidden="true" />;
  if (verdict === 'LOW RISK') return <ShieldCheck className={className} aria-hidden="true" />;
  return <HelpCircle className={className} aria-hidden="true" />;
}

export function ResultView({
  result,
  language,
  explanationMode,
  onModeChange,
  onReset,
}: ResultViewProps) {
  const ui = UI_STRINGS[language];
  const style = VERDICT_STYLES[result.verdict];
  const [speaking, setSpeaking] = useState(false);
  const [voiceFallbackMsg, setVoiceFallbackMsg] = useState('');
  const [showRawJson, setShowRawJson] = useState(false);

  useEffect(() => {
    return () => stopSpeaking();
  }, [result]);

  const handleToggleSpeech = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    const textToSpeak =
      explanationMode === 'simple'
        ? `${result.simple_warning} ${result.recommended_action}`
        : `${ui.verdictLabels[result.verdict]}. ${result.explanation} ${result.recommended_action}`;

    const started = speakWarning(
      textToSpeak,
      language,
      () => {
        setSpeaking(true);
        setVoiceFallbackMsg('');
      },
      () => setSpeaking(false)
    );
    if (!started || !isSpeechSynthesisSupported()) {
      setVoiceFallbackMsg(ui.voiceNotSupported);
    }
  };

  return (
    <section
      aria-label="Scam analysis result"
      className="bg-white border border-slate-200 rounded-xl p-6 space-y-6"
      data-testid="analysis-result-panel"
    >
      {/* Controls bar: Simple vs Detailed toggle + Voice Warning */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-200">
        <div
          role="group"
          aria-label="Explanation mode"
          className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg"
        >
          <button
            type="button"
            onClick={() => onModeChange('simple')}
            aria-pressed={explanationMode === 'simple'}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 ${
              explanationMode === 'simple'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 active:bg-slate-200'
            }`}
          >
            {ui.simpleModeLabel}
          </button>
          <button
            type="button"
            onClick={() => onModeChange('detailed')}
            aria-pressed={explanationMode === 'detailed'}
            className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 ${
              explanationMode === 'detailed'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 active:bg-slate-200'
            }`}
          >
            {ui.detailedModeLabel}
          </button>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={handleToggleSpeech}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold rounded-lg border border-slate-300 bg-white text-slate-800 hover:bg-slate-50 active:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
          >
            {speaking ? (
              <VolumeX className="w-4 h-4 text-red-700" aria-hidden="true" />
            ) : (
              <Volume2 className="w-4 h-4 text-blue-700" aria-hidden="true" />
            )}
            <span>{speaking ? ui.stopVoice : ui.listenWarning}</span>
          </button>

          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="px-3.5 py-2 text-xs font-medium text-slate-600 rounded-md hover:text-slate-900 hover:bg-slate-100 active:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
            >
              {ui.clearButton}
            </button>
          )}
        </div>
      </div>

      {voiceFallbackMsg && (
        <p className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
          {voiceFallbackMsg}
        </p>
      )}

      {/* SIMPLE MODE VIEW */}
      {explanationMode === 'simple' ? (
        <div className={`rounded-xl border ${style.border} ${style.surface} p-6 sm:p-8 space-y-6`}>
          <div className="flex flex-col sm:flex-row sm:items-start gap-5">
            <div className={`p-4 rounded-xl bg-white border ${style.border} shrink-0 self-start`}>
              <VerdictIcon verdict={result.verdict} className={`w-12 h-12 ${style.accentText}`} />
            </div>

            <div className="space-y-3">
              <p className={`text-sm font-bold tracking-wide ${style.accentText}`}>
                {ui.verdictLabels[result.verdict]}
              </p>
              <h3 className={`font-display text-2xl sm:text-3xl font-bold leading-snug ${style.heading}`}>
                {result.simple_warning}
              </h3>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-5 space-y-2">
            <p className="text-xs font-semibold text-slate-500">Recommended Action</p>
            <p className="text-base sm:text-lg font-semibold text-slate-900">
              {result.recommended_action}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-slate-600">
            <span>{result.reporting_info}</span>
            <button
              type="button"
              onClick={() => onModeChange('detailed')}
              className="font-semibold text-blue-700 rounded-sm px-1 py-0.5 hover:underline active:text-blue-900 whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
            >
              View Detailed Technical Breakdown
            </button>
          </div>
        </div>
      ) : (
        /* DETAILED MODE VIEW */
        <div className="space-y-6">
          {/* Primary Verdict Header */}
          <div className={`rounded-xl border ${style.border} ${style.surface} p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6`}>
            <div className="flex items-start gap-4">
              <div className={`p-3 rounded-lg bg-white border ${style.border} shrink-0`}>
                <VerdictIcon verdict={result.verdict} className={`w-8 h-8 ${style.accentText}`} />
              </div>
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600">
                  <span className={`font-bold ${style.accentText}`}>
                    {ui.verdictLabels[result.verdict]}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>{result.category}</span>
                  <span aria-hidden="true">·</span>
                  <span>Confidence: {result.confidence}</span>
                </div>
                <p className={`text-base font-medium leading-relaxed ${style.heading}`}>
                  {result.explanation}
                </p>
              </div>
            </div>

            <div className="shrink-0 bg-white border border-slate-200 rounded-lg px-5 py-3 text-left lg:text-right">
              <p className="text-xs text-slate-500">Heuristic Risk Score</p>
              <p className={`font-mono text-3xl font-bold tabular-nums ${style.accentText}`}>
                {result.risk_score}
                <span className="text-sm font-normal text-slate-500"> / 100</span>
              </p>
              <p className="text-[11px] text-slate-500">Not a calibrated probability</p>
            </div>
          </div>

          {/* Recommended Action + Reporting */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="border border-slate-200 rounded-lg p-5 space-y-1.5">
              <h4 className="text-sm font-semibold text-slate-900">Recommended Safe Action</h4>
              <p className="text-sm text-slate-700 leading-relaxed">{result.recommended_action}</p>
            </div>
            <div className="border border-slate-200 rounded-lg p-5 space-y-1.5">
              <h4 className="text-sm font-semibold text-slate-900">Official Cybercrime Reporting</h4>
              <p className="text-sm text-slate-700 leading-relaxed">{result.reporting_info}</p>
            </div>
          </div>

          {/* Triggered Indicators & Evidence */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-slate-900">
                Detected Indicators ({result.indicators.length})
              </h4>
              <ul className="divide-y divide-slate-200 border border-slate-200 rounded-lg">
                {result.indicators.map((ind, idx) => (
                  <li key={idx} className="px-4 py-2.5 text-sm text-slate-700 flex items-start gap-2.5">
                    <CheckCircle2 className="w-4 h-4 text-slate-500 mt-0.5 shrink-0" aria-hidden="true" />
                    <span>{ind}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-slate-900">
                Evidence & Context Notes
              </h4>
              <div className="border border-slate-200 rounded-lg p-4 space-y-2.5 text-sm text-slate-700">
                {result.evidence.length > 0 ? (
                  <ul className="space-y-2 list-disc pl-4">
                    {result.evidence.map((ev, idx) => (
                      <li key={idx} className="font-mono text-xs text-slate-700 break-words">
                        {ev}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-slate-500 text-xs">
                    No high-risk phrase snippets extracted.
                  </p>
                )}

                {result.context_notes.length > 0 && (
                  <div className="pt-2 border-t border-slate-200 space-y-1">
                    {result.context_notes.map((note, idx) => (
                      <p key={idx} className="text-xs text-slate-600">
                        {note}
                      </p>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Hybrid Layer Breakdown (Rules, URL, ML) */}
          <div className="border border-slate-200 rounded-lg p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="text-sm font-semibold text-slate-900">
                Hybrid Engine Signal Breakdown
              </h4>
              <span className="text-xs text-slate-500">
                {result.safety_override_triggered
                  ? 'Critical safety override active'
                  : result.source}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1">
                <p className="font-semibold text-slate-900">1. Rule Engine</p>
                <p className="text-slate-600 tabular-nums">
                  {result.rule_matches.length} rule match(es) triggered
                </p>
                {result.rule_matches.slice(0, 2).map((r) => (
                  <p key={r.id} className="text-slate-700">
                    • {r.category} (+{r.severity})
                  </p>
                ))}
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1">
                <p className="font-semibold text-slate-900">2. TF-IDF ML Classifier</p>
                <p className="text-slate-700">
                  Prediction: <span className="font-semibold">{result.ml_prediction.label}</span>
                </p>
                <p className="text-slate-600 tabular-nums">
                  Relative margin: {result.ml_prediction.margin} · Fallback:{' '}
                  {result.ml_prediction.fallbackUsed ? 'Yes' : 'No'}
                </p>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1">
                <p className="font-semibold text-slate-900">3. URL Risk Analyzer</p>
                {result.url_reports.length === 0 ? (
                  <p className="text-slate-600">No URLs submitted or extracted.</p>
                ) : (
                  result.url_reports.map((u, i) => (
                    <p key={i} className="text-slate-700 truncate">
                      {u.hostname} — {u.verdict} ({u.riskScore}/100)
                    </p>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Limitations & Expandable Structured JSON */}
          <div className="space-y-3">
            <p className="text-xs text-slate-600">
              <span className="font-semibold text-slate-800">Limitations:</span> {result.limitations}
            </p>

            <div>
              <button
                type="button"
                onClick={() => setShowRawJson((prev) => !prev)}
                aria-expanded={showRawJson}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-blue-700 rounded-sm px-1 py-0.5 hover:underline active:text-blue-900 whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
              >
                {showRawJson ? (
                  <ChevronUp className="w-4 h-4" />
                ) : (
                  <ChevronDown className="w-4 h-4" />
                )}
                <span>{showRawJson ? 'Hide Structured JSON Response' : 'Inspect Structured JSON Response'}</span>
              </button>

              {showRawJson && (
                <pre className="mt-2 p-4 bg-slate-900 text-slate-100 rounded-lg text-xs font-mono overflow-x-auto">
                  {JSON.stringify(
                    {
                      verdict: result.verdict,
                      risk_score: result.risk_score,
                      category: result.category,
                      confidence: result.confidence,
                      indicators: result.indicators,
                      explanation: result.explanation,
                      recommended_action: result.recommended_action,
                      language: result.language,
                      source: result.source,
                    },
                    null,
                    2
                  )}
                </pre>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
