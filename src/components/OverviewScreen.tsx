import { ArrowRight, Lock, PhoneCall, Search, Shield, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { DEMO_SCENARIOS, type DemoScenario } from '../engine/demos';
import { UI_STRINGS } from '../engine/i18n';
import type { LanguageCode } from '../engine/types';
import type { ScreenId } from './TopBar';

interface OverviewScreenProps {
  language: LanguageCode;
  onNavigate: (screen: ScreenId) => void;
  onRunDemo: (demo: DemoScenario) => void;
}

const HERO_IMAGE_PATH = '/src/assets/images/hero_scamshield_protection_1795792455988.jpg';

export function OverviewScreen({ language, onNavigate, onRunDemo }: OverviewScreenProps) {
  const ui = UI_STRINGS[language];
  const [imageError, setImageError] = useState(false);

  return (
    <div className="space-y-12">
      {/* Split Hero */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-8 sm:p-10 flex flex-col justify-between gap-8">
          <div className="space-y-4">
            <p className="text-xs font-semibold text-blue-700 tracking-wide">
              Multilingual Digital Fraud Defense · English · हिन्दी · ಕನ್ನಡ
            </p>
            <h1 className="font-display text-3xl sm:text-4xl lg:text-[2.6rem] font-bold text-slate-900 leading-tight text-balance">
              {ui.heroTitle}
            </h1>
            <p className="text-base text-slate-600 leading-relaxed max-w-2xl">
              {ui.heroSubtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('check')}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 active:bg-blue-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              <Search className="w-4 h-4" aria-hidden="true" />
              <span>{ui.heroStartCheck}</span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('guard')}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-900 bg-slate-100 border border-slate-300 rounded-lg hover:bg-slate-200 active:bg-slate-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              <PhoneCall className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <span>{ui.heroStartGuard}</span>
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl overflow-hidden flex items-center justify-center min-h-[280px]">
          {!imageError ? (
            <img
              src={HERO_IMAGE_PATH}
              alt="Illustration of smartphone protected by a digital shield against phishing and OTP scams"
              referrerPolicy="no-referrer"
              onError={() => setImageError(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full bg-slate-50 flex flex-col items-center justify-center p-8 text-center space-y-3">
              <ShieldCheck className="w-16 h-16 text-blue-700" aria-hidden="true" />
              <p className="font-display text-lg font-semibold text-slate-900">
                Hybrid Context-Aware Protection
              </p>
              <p className="text-sm text-slate-600 max-w-xs">
                Combines rule heuristics, URL inspection, TF-IDF ML, and active-call context.
              </p>
            </div>
          )}
        </div>
      </section>

      {/* 4-Layer Hybrid Engine Architecture Strip */}
      <section aria-label="Hybrid detection layers" className="space-y-4">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-xl font-bold text-slate-900">
            01. Hybrid Context-Aware Detection Architecture
          </h2>
          <button
            type="button"
            onClick={() => onNavigate('evaluation')}
            className="text-sm font-semibold text-blue-700 rounded-sm px-1 py-0.5 hover:underline active:text-blue-900 whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
          >
            View Live Test Metrics
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
            <p className="text-xs font-semibold text-slate-500">Layer 1</p>
            <h3 className="font-display text-base font-bold text-slate-900">
              Extensible Rule Engine
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Detects OTP requests, KYC threats, digital arrest, UPI collect traps, and remote-access cues across English, Hindi, and Kannada.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
            <p className="text-xs font-semibold text-slate-500">Layer 2</p>
            <h3 className="font-display text-base font-bold text-slate-900">
              Static URL Risk Analyzer
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Inspects brand lookalikes, IP hostnames, URL shorteners, punycode, and link mismatches without visiting links.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
            <p className="text-xs font-semibold text-slate-500">Layer 3</p>
            <h3 className="font-display text-base font-bold text-slate-900">
              TF-IDF ML Classifier
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Lightweight Naive Bayes text classifier with safe fallback so low ML confidence never overrides critical safety rules.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2">
            <p className="text-xs font-semibold text-slate-500">Layer 4</p>
            <h3 className="font-display text-base font-bold text-slate-900">
              Context & Uncertainty
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Evaluates active calls + OTP arrival events and assigns UNKNOWN or CAUTION whenever evidence is sparse.
            </p>
          </div>
        </div>
      </section>

      {/* Interactive Synthetic Demo Scenarios */}
      <section aria-label="Interactive demo scenarios" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <div>
            <h2 className="font-display text-xl font-bold text-slate-900">
              02. Interactive Synthetic Demo Scenarios
            </h2>
            <p className="text-sm text-slate-600">
              One-click safe synthetic scenarios to test Check Mode, Guard Mode OTP prevention, and false-positive resistance.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('privacy')}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 rounded-sm px-1 py-0.5 hover:text-slate-900 active:text-blue-800 whitespace-nowrap shrink-0 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
          >
            <Lock className="w-4 h-4" aria-hidden="true" />
            <span>Privacy & Zero-OTP Storage Policy</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {DEMO_SCENARIOS.map((demo) => (
            <div
              key={demo.id}
              className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <p className="text-xs font-medium text-slate-500">{demo.tag}</p>
                <h3 className="font-display text-base font-bold text-slate-900">{demo.title}</h3>
                <p className="text-sm text-slate-600 leading-relaxed">{demo.summary}</p>
              </div>

              <button
                type="button"
                onClick={() => onRunDemo(demo)}
                className="inline-flex items-center justify-between w-full px-4 py-2.5 text-sm font-semibold text-blue-700 bg-blue-50 rounded-lg hover:bg-blue-100 active:bg-blue-200 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
              >
                <span className="whitespace-nowrap">{demo.mode === 'guard' ? 'Launch OTP Guard Demo' : 'Run Check Demo'}</span>
                <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Honest Disclaimer Footer Banner */}
      <section className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <Shield className="w-5 h-5 text-slate-700 mt-0.5 shrink-0" aria-hidden="true" />
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-900">
              Built for safety, explainability, and honest uncertainty
            </p>
            <p className="text-xs text-slate-600">
              {ui.limitationsText}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => onNavigate('guide')}
          className="px-4 py-2 text-xs font-semibold text-slate-800 border border-slate-300 rounded-lg hover:bg-slate-50 active:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
        >
          Explore Scam Taxonomy
        </button>
      </section>
    </div>
  );
}
