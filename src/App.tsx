import { useEffect, useState } from 'react';
import { LANGUAGE_NATIVE_NAMES, UI_STRINGS } from './engine/i18n';
import type { DemoScenario } from './engine/demos';
import type { ContextSignals, InputChannel, LanguageCode } from './engine/types';
import { CheckModeScreen, type CheckTab } from './components/CheckModeScreen';
import { EvaluationScreen } from './components/EvaluationScreen';
import { GuardModeScreen } from './components/GuardModeScreen';
import { OverviewScreen } from './components/OverviewScreen';
import { PrivacyScreen } from './components/PrivacyScreen';
import { ScamGuideScreen } from './components/ScamGuideScreen';
import { TopBar, type ScreenId } from './components/TopBar';

export default function App() {
  const [activeScreen, setActiveScreen] = useState<ScreenId>('overview');
  const [language, setLanguage] = useState<LanguageCode>('en');
  const [explanationMode, setExplanationMode] = useState<'simple' | 'detailed'>('simple');
  const [checkDraft, setCheckDraft] = useState<{
    tab?: CheckTab;
    text?: string;
    url?: string;
    visibleLinkText?: string;
    channel?: InputChannel;
    context?: ContextSignals;
    autoAnalyze?: boolean;
  } | null>(null);
  const [guardAutoPreset, setGuardAutoPreset] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [activeScreen]);

  const ui = UI_STRINGS[language];

  const handleRunDemo = (demo: DemoScenario) => {
    setLanguage(demo.language);
    if (demo.mode === 'guard') {
      setGuardAutoPreset(true);
      setActiveScreen('guard');
      return;
    }
    setCheckDraft({
      tab: 'message',
      text: demo.text,
      url: demo.url ?? '',
      visibleLinkText: demo.visibleLinkText,
      channel: demo.channel,
      context: demo.context,
      autoAnalyze: true,
    });
    setActiveScreen('check');
  };

  const handleTestFromGuide = (sampleText: string) => {
    setCheckDraft({
      tab: 'message',
      text: sampleText,
      channel: 'sms',
      autoAnalyze: true,
    });
    setActiveScreen('check');
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <TopBar activeScreen={activeScreen} onNavigate={setActiveScreen} language={language} />

      {/* Workspace Control Strip: Multilingual Selector + Quick Secondary Links */}
      <div className="bg-white border-b border-slate-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-xs font-semibold text-slate-500">Language:</span>
            <div
              role="group"
              aria-label="Language selector"
              className="inline-flex items-center gap-1 p-0.5 bg-slate-100 rounded-lg border border-slate-200"
            >
              {(['en', 'hi', 'kn'] as LanguageCode[]).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => setLanguage(code)}
                  aria-pressed={language === code}
                  className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 ${
                    language === code
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 active:bg-slate-200'
                  }`}
                >
                  {LANGUAGE_NATIVE_NAMES[code]}
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
            <button
              type="button"
              onClick={() => setActiveScreen('privacy')}
              className={`rounded-sm px-1 py-0.5 hover:text-slate-900 active:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 ${
                activeScreen === 'privacy' ? 'text-blue-700 font-semibold underline' : ''
              }`}
            >
              {ui.navPrivacy}
            </button>
            <span aria-hidden="true" className="text-slate-300">
              ·
            </span>
            <button
              type="button"
              onClick={() => setActiveScreen('guide')}
              className="rounded-sm px-1 py-0.5 hover:text-slate-900 active:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
            >
              Helpline: 1930
            </button>
          </div>
        </div>
      </div>

      {/* Main Content Container */}
      <main className="flex-1 flex flex-col max-w-6xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-10">
        {activeScreen === 'overview' && (
          <OverviewScreen
            language={language}
            onNavigate={setActiveScreen}
            onRunDemo={handleRunDemo}
          />
        )}

        {activeScreen === 'check' && (
          <CheckModeScreen
            language={language}
            explanationMode={explanationMode}
            onModeChange={setExplanationMode}
            initialDraft={checkDraft}
            onDraftConsumed={() => setCheckDraft(null)}
          />
        )}

        {activeScreen === 'guard' && (
          <GuardModeScreen
            language={language}
            explanationMode={explanationMode}
            onModeChange={setExplanationMode}
            autoPresetOtpCall={guardAutoPreset}
            onPresetConsumed={() => setGuardAutoPreset(false)}
          />
        )}

        {activeScreen === 'guide' && (
          <ScamGuideScreen onTestInCheckMode={handleTestFromGuide} />
        )}

        {activeScreen === 'evaluation' && <EvaluationScreen />}

        {activeScreen === 'privacy' && <PrivacyScreen />}
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-slate-200 bg-white mt-auto">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-slate-500">
          <p>
            ScamShield · Defensive scam awareness & context-aware risk analysis prototype · Zero OTP storage
          </p>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setActiveScreen('privacy')}
              className="rounded-sm px-1 py-0.5 hover:text-slate-800 active:text-slate-950 whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
            >
              Privacy Policy
            </button>
            <button
              type="button"
              onClick={() => setActiveScreen('evaluation')}
              className="rounded-sm px-1 py-0.5 hover:text-slate-800 active:text-slate-950 whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
            >
              Test Suite & Limitations
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
