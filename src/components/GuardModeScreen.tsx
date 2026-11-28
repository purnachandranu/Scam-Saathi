import {
  AlertTriangle,
  MessageSquareWarning,
  PhoneCall,
  PhoneOff,
  ShieldAlert,
  ShieldCheck,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { UI_STRINGS } from '../engine/i18n';
import type { AnalysisResult, LanguageCode } from '../engine/types';
import { ResultView } from './ResultView';
import { isSpeechSynthesisSupported, speakWarning, stopSpeaking } from './SpeechHelper';

interface GuardModeScreenProps {
  language: LanguageCode;
  explanationMode: 'simple' | 'detailed';
  onModeChange: (mode: 'simple' | 'detailed') => void;
  autoPresetOtpCall?: boolean;
  onPresetConsumed?: () => void;
}

const CALLER_PRESETS = [
  {
    id: 'bank-kyc',
    label: 'Unknown Caller: "Bank Card Verification Desk"',
    claim: 'Bank Card Verification Desk',
    text: 'Simulated active phone call from an unverified number claiming to be Bank Card Verification Desk.',
  },
  {
    id: 'digital-arrest',
    label: 'Unknown Caller: "Cyber Crime Police (Digital Arrest)"',
    claim: 'Mumbai Cyber Crime Officer',
    text: 'Caller claims an illegal parcel was linked to your Aadhaar and warns you are under digital arrest on video call.',
  },
  {
    id: 'remote-refund',
    label: 'Unknown Caller: "Customer Care Refund Support"',
    claim: 'Customer Care Refund Agent',
    text: 'Simulated active support call offering to process a pending refund.',
  },
  {
    id: 'legit-automated',
    label: 'Control Test: Automated Delivery / Reminder Call',
    claim: 'Courier Arrival Notification',
    text: 'Automated reminder confirming package arrival at gate. No OTP, PIN, or app install requested.',
  },
];

export function GuardModeScreen({
  language,
  explanationMode,
  onModeChange,
  autoPresetOtpCall,
  onPresetConsumed,
}: GuardModeScreenProps) {
  const ui = UI_STRINGS[language];

  const [guardActive, setGuardActive] = useState(true);
  const [selectedPresetId, setSelectedPresetId] = useState(CALLER_PRESETS[0].id);
  const [activeCall, setActiveCall] = useState(false);
  const [otpArrivedDuringCall, setOtpArrivedDuringCall] = useState(false);
  const [askedForOtp, setAskedForOtp] = useState(false);
  const [askedForRemoteAccess, setAskedForRemoteAccess] = useState(false);
  const [askedForPaymentApproval, setAskedForPaymentApproval] = useState(false);
  const [askedForSecrecy, setAskedForSecrecy] = useState(false);

  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [guardError, setGuardError] = useState('');
  const [speaking, setSpeaking] = useState(false);
  const [voiceNote, setVoiceNote] = useState('');

  const selectedPreset =
    CALLER_PRESETS.find((p) => p.id === selectedPresetId) ?? CALLER_PRESETS[0];

  useEffect(() => {
    if (!autoPresetOtpCall) return;
    setGuardActive(true);
    setSelectedPresetId('bank-kyc');
    setActiveCall(true);
    setOtpArrivedDuringCall(true);
    setAskedForOtp(true);
    setAskedForRemoteAccess(false);
    setAskedForPaymentApproval(false);
    setAskedForSecrecy(false);
    onPresetConsumed?.();
  }, [autoPresetOtpCall]);

  useEffect(() => {
    return () => stopSpeaking();
  }, []);

  const evaluateGuardContext = async () => {
    if (!guardActive) {
      setResult(null);
      setGuardError('');
      return;
    }

    if (
      !activeCall &&
      !otpArrivedDuringCall &&
      !askedForOtp &&
      !askedForRemoteAccess &&
      !askedForPaymentApproval &&
      !askedForSecrecy
    ) {
      setResult(null);
      setGuardError('');
      return;
    }

    setLoading(true);
    setGuardError('');
    try {
      const res = await fetch('/api/guard-simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          language,
          activeCall,
          otpArrivedDuringCall,
          askedForOtp,
          askedForRemoteAccess,
          askedForScreenShare: askedForRemoteAccess,
          askedForPaymentApproval,
          askedForQrScan: askedForPaymentApproval,
          askedForSecrecy,
          callerClaim: activeCall ? selectedPreset.claim : '',
          text: activeCall ? selectedPreset.text : 'Simulated SMS / payment context check.',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Guard context evaluation failed.');
      }
      setResult(data as AnalysisResult);
    } catch (err) {
      setGuardError(err instanceof Error ? err.message : 'Unable to evaluate guard context.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void evaluateGuardContext();
  }, [
    guardActive,
    selectedPresetId,
    activeCall,
    otpArrivedDuringCall,
    askedForOtp,
    askedForRemoteAccess,
    askedForPaymentApproval,
    askedForSecrecy,
    language,
  ]);

  const handleEndCallReset = () => {
    stopSpeaking();
    setSpeaking(false);
    setActiveCall(false);
    setOtpArrivedDuringCall(false);
    setAskedForOtp(false);
    setAskedForRemoteAccess(false);
    setAskedForPaymentApproval(false);
    setAskedForSecrecy(false);
    setResult(null);
  };

  const handleSpeakHighAlert = () => {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    const text = result
      ? `${result.simple_warning} ${result.recommended_action}`
      : `${ui.otpCallWarning} ${ui.otpCallAction}`;

    const ok = speakWarning(
      text,
      language,
      () => {
        setSpeaking(true);
        setVoiceNote('');
      },
      () => setSpeaking(false)
    );
    if (!ok || !isSpeechSynthesisSupported()) {
      setVoiceNote(ui.voiceNotSupported);
    }
  };

  const isHighRiskAlert = result?.verdict === 'HIGH RISK';

  return (
    <div className="space-y-8">
      {/* Header & Guard Activation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            {ui.guardTitle}
          </h1>
          <p className="text-sm sm:text-base text-slate-600 max-w-3xl">{ui.guardSubtitle}</p>
        </div>

        <button
          type="button"
          onClick={() => setGuardActive((prev) => !prev)}
          aria-pressed={guardActive}
          className={`inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2 ${
            guardActive
              ? 'bg-slate-900 text-white hover:bg-slate-800 active:bg-slate-950'
              : 'bg-blue-700 text-white hover:bg-blue-800 active:bg-blue-900'
          }`}
        >
          <ShieldCheck className="w-4 h-4" aria-hidden="true" />
          <span>{guardActive ? ui.deactivateGuard : ui.activateGuard}</span>
        </button>
      </div>

      {/* PROMINENT RED WARNING SCREEN WHEN HIGH RISK TRIGGERS */}
      {guardActive && isHighRiskAlert && result && (
        <section
          role="alert"
          aria-live="assertive"
          data-testid="guard-red-warning-screen"
          className="rounded-xl bg-red-700 text-white p-6 sm:p-8 space-y-6 border-2 border-red-900 shadow-sm"
        >
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="p-3.5 rounded-xl bg-red-900/60 shrink-0">
                <ShieldAlert className="w-10 h-10 text-white" aria-hidden="true" />
              </div>
              <div className="space-y-2">
                <p className="text-xs font-bold tracking-wider uppercase text-red-100">
                  {ui.verdictLabels[result.verdict]} · Context Alert ({result.risk_score}/100)
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold leading-snug text-white">
                  {result.simple_warning}
                </h2>
                <p className="text-sm text-red-100 max-w-2xl leading-relaxed">
                  {result.explanation}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-red-950/50 border border-red-400/30 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold text-red-200">One Clear Safe Action</p>
              <p className="text-base font-bold text-white">{result.recommended_action}</p>
            </div>

            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <button
                type="button"
                onClick={handleSpeakHighAlert}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold bg-white text-red-900 rounded-lg hover:bg-red-50 active:bg-red-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-red-700"
              >
                {speaking ? (
                  <VolumeX className="w-4 h-4" aria-hidden="true" />
                ) : (
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                )}
                <span>{speaking ? ui.stopVoice : ui.listenWarning}</span>
              </button>

              <button
                type="button"
                onClick={handleEndCallReset}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold bg-red-950 text-white border border-red-300/40 rounded-lg hover:bg-black active:bg-red-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-red-700"
              >
                <PhoneOff className="w-4 h-4" aria-hidden="true" />
                <span>End Simulated Call Safely</span>
              </button>
            </div>
          </div>

          {voiceNote && <p className="text-xs text-red-100">{voiceNote}</p>}
        </section>
      )}

      {/* Simulation Controls Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Simulated Phone & SMS Event Generator */}
        <section className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 space-y-6">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-bold text-slate-900">
              1. Simulate Call & OTP Events
            </h2>
            <p className="text-xs text-slate-600">
              Safe synthetic simulator. Never accesses real calls, never records audio, and never exposes real OTP digits.
            </p>
          </div>

          <div className="space-y-2">
            <label htmlFor="guard-caller-preset" className="block text-sm font-semibold text-slate-800">
              Simulated Caller Identity
            </label>
            <select
              id="guard-caller-preset"
              value={selectedPresetId}
              onChange={(e) => setSelectedPresetId(e.target.value)}
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg"
            >
              {CALLER_PRESETS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setActiveCall((prev) => !prev)}
              aria-pressed={activeCall}
              className={`inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 ${
                activeCall
                  ? 'bg-amber-50 border-amber-400 text-amber-900 hover:bg-amber-100 active:bg-amber-200'
                  : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50 active:bg-slate-100'
              }`}
            >
              <PhoneCall className="w-4 h-4" aria-hidden="true" />
              <span>{activeCall ? 'Simulated Call Active' : 'Start Simulated Call'}</span>
            </button>

            <button
              type="button"
              onClick={() => setOtpArrivedDuringCall((prev) => !prev)}
              aria-pressed={otpArrivedDuringCall}
              className={`inline-flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 ${
                otpArrivedDuringCall
                  ? 'bg-red-50 border-red-400 text-red-900 hover:bg-red-100 active:bg-red-200'
                  : 'bg-white border-slate-300 text-slate-800 hover:bg-slate-50 active:bg-slate-100'
              }`}
            >
              <MessageSquareWarning className="w-4 h-4" aria-hidden="true" />
              <span>
                {otpArrivedDuringCall ? 'OTP Event Triggered' : 'Simulate OTP SMS Event'}
              </span>
            </button>
          </div>

          {/* Redacted Simulated OTP Banner */}
          {otpArrivedDuringCall && (
            <div className="bg-slate-900 text-slate-100 rounded-lg p-4 space-y-1 text-xs">
              <p className="font-semibold text-amber-300">Simulated Bank SMS Event (OTP Not Stored)</p>
              <p className="font-mono">
                "Your verification code is [OTP-REDACTED]. Never share this code with any caller."
              </p>
            </div>
          )}

          {/* Contextual Threat Prompts */}
          <fieldset className="space-y-2.5 pt-2 border-t border-slate-200">
            <legend className="text-sm font-semibold text-slate-800">
              2. Contextual Risk Signals During Interaction
            </legend>

            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={askedForOtp}
                onChange={(e) => setAskedForOtp(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-blue-700"
              />
              <span>Caller asks you to read or forward the OTP</span>
            </label>

            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={askedForRemoteAccess}
                onChange={(e) => setAskedForRemoteAccess(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-blue-700"
              />
              <span>Caller asks to install AnyDesk / TeamViewer or share screen</span>
            </label>

            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={askedForPaymentApproval}
                onChange={(e) => setAskedForPaymentApproval(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-blue-700"
              />
              <span>Caller asks to scan QR or enter UPI PIN to "receive" money</span>
            </label>

            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={askedForSecrecy}
                onChange={(e) => setAskedForSecrecy(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-blue-700"
              />
              <span>Caller demands secrecy from family or bank staff</span>
            </label>
          </fieldset>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setGuardActive(true);
                setSelectedPresetId('bank-kyc');
                setActiveCall(true);
                setOtpArrivedDuringCall(true);
                setAskedForOtp(true);
                setAskedForRemoteAccess(false);
                setAskedForPaymentApproval(false);
                setAskedForSecrecy(false);
              }}
              className="px-4 py-2 text-xs font-semibold text-white bg-red-700 rounded-lg hover:bg-red-800 active:bg-red-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 focus-visible:ring-offset-1"
            >
              Run Full OTP-During-Call Attack Demo
            </button>
            <button
              type="button"
              onClick={handleEndCallReset}
              className="px-4 py-2 text-xs font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 active:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
            >
              Reset Simulation
            </button>
          </div>
        </section>

        {/* Right: Live Guard Context Status */}
        <section className="lg:col-span-6 space-y-4">
          {!guardActive ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-2">
              <h3 className="font-display text-base font-bold text-slate-900">
                Guard Mode is Paused
              </h3>
              <p className="text-sm text-slate-600">
                Click "Activate Guard Mode" above to evaluate simulated call and OTP context events.
              </p>
            </div>
          ) : guardError ? (
            <div role="alert" className="bg-red-50 border border-red-200 rounded-xl p-6 text-sm text-red-800">
              {guardError}
            </div>
          ) : loading ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 text-sm text-slate-600">
              Evaluating contextual risk signals...
            </div>
          ) : result && isHighRiskAlert && explanationMode === 'simple' ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h3 className="font-display text-base font-bold text-slate-900">
                Why Guard Mode Triggered This Alert
              </h3>
              <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700">
                {result.indicators.map((ind, i) => (
                  <li key={i}>{ind}</li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => onModeChange('detailed')}
                className="text-xs font-semibold text-blue-700 rounded-sm px-1 py-0.5 hover:underline active:text-blue-900 cursor-pointer transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
              >
                Switch to Detailed Mode (Risk Score, ML & Structured JSON)
              </button>
            </div>
          ) : result ? (
            <ResultView
              result={result}
              language={language}
              explanationMode={explanationMode}
              onModeChange={onModeChange}
            />
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <div className="flex items-center gap-2.5 text-slate-800">
                <AlertTriangle className="w-5 h-5 text-blue-700" aria-hidden="true" />
                <h3 className="font-display text-base font-bold">
                  Guard Mode Ready — Waiting for Simulated Event
                </h3>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                Start a simulated phone call and trigger an OTP SMS event on the left to watch how ScamShield combines context rather than flagging every OTP blindly.
              </p>
              <button
                type="button"
                onClick={() => {
                  setActiveCall(true);
                  setOtpArrivedDuringCall(true);
                  setAskedForOtp(false);
                }}
                className="px-4 py-2 text-xs font-semibold text-blue-700 bg-blue-50 rounded-lg hover:bg-blue-100 active:bg-blue-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
              >
                Test Passive OTP Arrival (CAUTION without false certainty)
              </button>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
