import { FileAudio, Image as ImageIcon, Link2, MessageSquareText, Mic, MicOff, Square, Upload } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { DEMO_SCENARIOS } from '../engine/demos';
import { UI_STRINGS } from '../engine/i18n';
import type {
  AnalysisResult,
  ContextSignals,
  InputChannel,
  LanguageCode,
  UrlRiskReport,
} from '../engine/types';
import { ResultView } from './ResultView';
import { isSpeechRecognitionSupported, startSpeechRecognition } from './SpeechHelper';

export type CheckTab = 'message' | 'url' | 'screenshot';

interface CheckModeScreenProps {
  language: LanguageCode;
  explanationMode: 'simple' | 'detailed';
  onModeChange: (mode: 'simple' | 'detailed') => void;
  initialDraft?: {
    tab?: CheckTab;
    text?: string;
    url?: string;
    visibleLinkText?: string;
    channel?: InputChannel;
    context?: ContextSignals;
    autoAnalyze?: boolean;
  } | null;
  onDraftConsumed?: () => void;
}

export function CheckModeScreen({
  language,
  explanationMode,
  onModeChange,
  initialDraft,
  onDraftConsumed,
}: CheckModeScreenProps) {
  const ui = UI_STRINGS[language];
  const [activeTab, setActiveTab] = useState<CheckTab>('message');

  // Message Tab State
  const [channel, setChannel] = useState<InputChannel>('sms');
  const [messageText, setMessageText] = useState('');
  const [attachedUrl, setAttachedUrl] = useState('');
  const [unknownSender, setUnknownSender] = useState(true);
  const [duringActiveCall, setDuringActiveCall] = useState(false);
  const [askedForOtp, setAskedForOtp] = useState(false);
  const [askedForRemoteAccess, setAskedForRemoteAccess] = useState(false);

  // Voice-to-Text & Audio Transcription state
  const [listening, setListening] = useState(false);
  const [stopListeningFn, setStopListeningFn] = useState<(() => void) | null>(null);
  const [recordingAudio, setRecordingAudio] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [transcribingAudio, setTranscribingAudio] = useState(false);
  const [sttNotice, setSttNotice] = useState('');
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<number | null>(null);
  const audioFileInputRef = useRef<HTMLInputElement | null>(null);

  // URL Checker Tab State
  const [urlInput, setUrlInput] = useState('');
  const [visibleLinkText, setVisibleLinkText] = useState('');
  const [urlReport, setUrlReport] = useState<UrlRiskReport | null>(null);

  // Screenshot Checker Tab State
  const [screenshotFileName, setScreenshotFileName] = useState('');
  const [screenshotBase64, setScreenshotBase64] = useState('');
  const [screenshotMime, setScreenshotMime] = useState('image/png');
  const [screenshotConsent, setScreenshotConsent] = useState(false);
  const [manualScreenshotText, setManualScreenshotText] = useState('');
  const [extractedPreview, setExtractedPreview] = useState('');

  // Shared request state
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const resultRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    return () => {
      if (recordingTimerRef.current !== null) {
        window.clearInterval(recordingTimerRef.current);
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop();
      }
      mediaStreamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  const scrollToResult = () => {
    setTimeout(() => {
      resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const runMessageAnalysis = async (payload: {
    text: string;
    url: string;
    visibleLinkText?: string;
    context: ContextSignals;
  }) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: payload.text,
          url: payload.url,
          visibleLinkText: payload.visibleLinkText,
          language,
          context: payload.context,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Analysis failed.');
      }
      setResult(data as AnalysisResult);
      scrollToResult();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to complete analysis.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!initialDraft) return;
    if (initialDraft.tab) setActiveTab(initialDraft.tab);
    if (initialDraft.text !== undefined) setMessageText(initialDraft.text);
    if (initialDraft.url !== undefined) setAttachedUrl(initialDraft.url);
    if (initialDraft.channel) setChannel(initialDraft.channel);
    if (initialDraft.context) {
      setUnknownSender(Boolean(initialDraft.context.unknownSender ?? true));
      setDuringActiveCall(Boolean(initialDraft.context.activeCall));
      setAskedForOtp(Boolean(initialDraft.context.askedForOtp));
      setAskedForRemoteAccess(Boolean(initialDraft.context.askedForRemoteAccess));
    }

    if (initialDraft.autoAnalyze) {
      void runMessageAnalysis({
        text: initialDraft.text ?? '',
        url: initialDraft.url ?? '',
        visibleLinkText: initialDraft.visibleLinkText,
        context: initialDraft.context ?? { channel: initialDraft.channel ?? 'sms' },
      });
    }
    onDraftConsumed?.();
  }, [initialDraft]);

  // Re-translate active result when user switches language across all tabs
  useEffect(() => {
    if (!result) return;
    if (activeTab === 'message' && (messageText.trim() || attachedUrl.trim())) {
      void runMessageAnalysis({
        text: messageText,
        url: attachedUrl,
        context: {
          channel,
          unknownSender,
          activeCall: duringActiveCall,
          askedForOtp,
          askedForRemoteAccess,
        },
      });
    } else if (activeTab === 'url' && urlInput.trim()) {
      void runUrlAnalysis(urlInput.trim(), visibleLinkText.trim() || undefined);
    } else if (activeTab === 'screenshot' && (extractedPreview || manualScreenshotText.trim())) {
      void runMessageAnalysis({
        text: extractedPreview || manualScreenshotText,
        url: '',
        context: { channel: 'screenshot' },
      });
    }
  }, [language]);

  const handleMessageSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!messageText.trim() && !attachedUrl.trim()) {
      setErrorMsg('Please paste a message, call transcript, payment prompt, or URL to analyze.');
      return;
    }
    await runMessageAnalysis({
      text: messageText,
      url: attachedUrl,
      context: {
        channel,
        unknownSender,
        activeCall: duringActiveCall,
        askedForOtp,
        askedForRemoteAccess,
      },
    });
  };

  const runUrlAnalysis = async (urlToInspect: string, linkText?: string) => {
    setLoading(true);
    setErrorMsg('');
    try {
      const res = await fetch('/api/analyze-url', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: urlToInspect,
          visibleLinkText: linkText,
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'URL inspection failed.');
      }
      setUrlReport(data.report as UrlRiskReport);
      setResult(data.hybrid as AnalysisResult);
      scrollToResult();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to inspect URL.');
    } finally {
      setLoading(false);
    }
  };

  const handleUrlSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!urlInput.trim()) {
      setErrorMsg('Please enter a suspicious URL to inspect.');
      return;
    }
    await runUrlAnalysis(urlInput.trim(), visibleLinkText.trim() || undefined);
  };

  const handleScreenshotFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setScreenshotFileName(file.name);
    setScreenshotMime(file.type || 'image/png');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setScreenshotBase64(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleScreenshotSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!screenshotConsent) {
      setErrorMsg(
        'Please confirm privacy consent before processing a screenshot or pasted screenshot text.'
      );
      return;
    }
    if (!screenshotBase64 && !manualScreenshotText.trim()) {
      setErrorMsg('Please upload a screenshot image or paste the screenshot text.');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/analyze-screenshot', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: screenshotBase64,
          mimeType: screenshotMime,
          consentGranted: screenshotConsent,
          manualText: manualScreenshotText,
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Screenshot analysis failed.');
      }
      setExtractedPreview(data.extractedText || '');
      setResult(data.analysis as AnalysisResult);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Screenshot check failed.');
    } finally {
      setLoading(false);
    }
  };

  const transcribeAudioBlob = async (blob: Blob, mimeType: string) => {
    if (blob.size > 6 * 1024 * 1024) {
      setErrorMsg('Audio file is too large (max ~6MB raw audio). Please record a shorter clip.');
      return;
    }

    setTranscribingAudio(true);
    setErrorMsg('');
    setSttNotice('Transcribing audio securely and checking for scam indicators...');

    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          if (typeof reader.result === 'string') {
            resolve(reader.result);
          } else {
            reject(new Error('Could not read audio data.'));
          }
        };
        reader.onerror = () => reject(new Error('Failed to read audio file.'));
        reader.readAsDataURL(blob);
      });

      const res = await fetch('/api/transcribe-audio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          audioBase64: dataUrl,
          mimeType,
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Audio transcription failed.');
      }

      const transcriptText = typeof data.transcript === 'string' ? data.transcript : '';
      setMessageText(transcriptText);
      setChannel('call_transcript');
      setSttNotice('Audio transcribed (any OTP digits automatically redacted) and analyzed below.');
      if (data.analysis) {
        setResult(data.analysis as AnalysisResult);
        scrollToResult();
      }
    } catch (err) {
      setSttNotice('');
      setErrorMsg(err instanceof Error ? err.message : 'Audio transcription failed.');
    } finally {
      setTranscribingAudio(false);
    }
  };

  const handleAudioRecordToggle = async () => {
    if (recordingAudio && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setRecordingAudio(false);
      if (recordingTimerRef.current !== null) {
        window.clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
      }
      return;
    }

    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices?.getUserMedia ||
      typeof MediaRecorder === 'undefined'
    ) {
      setSttNotice(
        'Microphone recording is not available in this browser. Use Upload Audio or Live Dictation instead.'
      );
      return;
    }

    setErrorMsg('');
    setSttNotice('');

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaStreamRef.current = stream;

      const preferredTypes = ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'];
      const supportedMime =
        preferredTypes.find((type) => MediaRecorder.isTypeSupported(type)) || '';
      const recorder = supportedMime
        ? new MediaRecorder(stream, { mimeType: supportedMime })
        : new MediaRecorder(stream);

      audioChunksRef.current = [];
      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
        if (recordingTimerRef.current !== null) {
          window.clearInterval(recordingTimerRef.current);
          recordingTimerRef.current = null;
        }
        setRecordingAudio(false);

        const actualMime = recorder.mimeType || supportedMime || 'audio/webm';
        const audioBlob = new Blob(audioChunksRef.current, { type: actualMime });
        if (audioBlob.size > 0) {
          void transcribeAudioBlob(audioBlob, actualMime);
        } else {
          setSttNotice('No audio was captured. Please try speaking again or paste text directly.');
        }
      };

      mediaRecorderRef.current = recorder;
      setRecordingSeconds(0);
      setRecordingAudio(true);
      recorder.start();
      recordingTimerRef.current = window.setInterval(() => {
        setRecordingSeconds((prev) => prev + 1);
      }, 1000);
    } catch {
      setRecordingAudio(false);
      setSttNotice(
        'Microphone permission was denied or unavailable. You can upload an audio file or paste text directly.'
      );
    }
  };

  const handleAudioFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    void transcribeAudioBlob(file, file.type || 'audio/mpeg');
  };

  const handleVoiceInputToggle = () => {
    if (listening && stopListeningFn) {
      stopListeningFn();
      setListening(false);
      return;
    }
    if (!isSpeechRecognitionSupported()) {
      setSttNotice(
        'Browser speech-to-text is unavailable here. Use Record Audio, Upload Audio, or paste text directly.'
      );
      return;
    }
    setSttNotice('');
    setListening(true);
    const stop = startSpeechRecognition(
      language,
      (transcript) => {
        setMessageText((prev) => (prev ? `${prev} ${transcript}` : transcript));
      },
      (err) => setSttNotice(err),
      () => setListening(false)
    );
    setStopListeningFn(() => stop);
  };

  const handleReset = () => {
    setResult(null);
    setUrlReport(null);
    setErrorMsg('');
    setExtractedPreview('');
    setSttNotice('');
  };

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
          {ui.checkModeTitle}
        </h1>
        <p className="text-sm sm:text-base text-slate-600 max-w-3xl">{ui.checkModeSubtitle}</p>
      </div>

      {/* Sub-mode tabs */}
      <div
        role="tablist"
        aria-label="Check Mode input tools"
        className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 border border-slate-200 rounded-lg"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'message'}
          onClick={() => {
            setActiveTab('message');
            setErrorMsg('');
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 ${
            activeTab === 'message'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 active:bg-slate-200'
          }`}
        >
          <MessageSquareText className="w-4 h-4" aria-hidden="true" />
          <span>{ui.tabMessage}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'url'}
          onClick={() => {
            setActiveTab('url');
            setErrorMsg('');
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 ${
            activeTab === 'url'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 active:bg-slate-200'
          }`}
        >
          <Link2 className="w-4 h-4" aria-hidden="true" />
          <span>{ui.tabUrl}</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'screenshot'}
          onClick={() => {
            setActiveTab('screenshot');
            setErrorMsg('');
          }}
          className={`inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 ${
            activeTab === 'screenshot'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 active:bg-slate-200'
          }`}
        >
          <ImageIcon className="w-4 h-4" aria-hidden="true" />
          <span>{ui.tabScreenshot}</span>
        </button>
      </div>

      {/* TAB 1: MESSAGE / TRANSCRIPT / PAYMENT ANALYSER */}
      {activeTab === 'message' && (
        <form
          onSubmit={handleMessageSubmit}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="check-channel" className="block text-sm font-semibold text-slate-800">
                Message Source / Channel
              </label>
              <select
                id="check-channel"
                value={channel}
                onChange={(e) => setChannel(e.target.value as InputChannel)}
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              >
                <option value="sms">SMS Message</option>
                <option value="whatsapp">WhatsApp / Chat</option>
                <option value="email">Email Body</option>
                <option value="payment">UPI / Payment Request</option>
                <option value="call_transcript">Call Transcript / Caller Claim</option>
                <option value="social_media">Social Media Message</option>
              </select>
            </div>

            <div className="space-y-1.5">
              <label htmlFor="check-optional-url" className="block text-sm font-semibold text-slate-800">
                Suspicious Link (Optional)
              </label>
              <input
                id="check-optional-url"
                type="text"
                value={attachedUrl}
                onChange={(e) => setAttachedUrl(e.target.value)}
                placeholder="e.g. http://sbi-kyc-verify.xyz/login"
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="check-message-text" className="block text-sm font-semibold text-slate-800">
                Message, Call Transcript, or Payment Instruction
              </label>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => void handleAudioRecordToggle()}
                  disabled={transcribingAudio || loading}
                  aria-pressed={recordingAudio}
                  data-testid="record-audio-btn"
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 ${
                    recordingAudio
                      ? 'border-red-400 bg-red-50 text-red-800 hover:bg-red-100 active:bg-red-200'
                      : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50 active:bg-slate-100'
                  }`}
                >
                  {recordingAudio ? (
                    <Square className="w-3.5 h-3.5 text-red-600" aria-hidden="true" />
                  ) : (
                    <Mic className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                  )}
                  <span className="tabular-nums">
                    {transcribingAudio
                      ? 'Transcribing...'
                      : recordingAudio
                        ? `Stop & Transcribe (${recordingSeconds}s)`
                        : 'Record Audio'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => audioFileInputRef.current?.click()}
                  disabled={transcribingAudio || recordingAudio || loading}
                  data-testid="upload-audio-btn"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white text-slate-700 hover:bg-slate-50 active:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
                >
                  <FileAudio className="w-3.5 h-3.5 text-blue-700" aria-hidden="true" />
                  <span>Upload Audio</span>
                </button>
                <input
                  ref={audioFileInputRef}
                  type="file"
                  accept="audio/*"
                  onChange={handleAudioFileChange}
                  className="sr-only"
                  aria-label="Upload audio recording for transcription"
                />

                <button
                  type="button"
                  onClick={handleVoiceInputToggle}
                  disabled={transcribingAudio || recordingAudio}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold border border-slate-300 rounded-lg bg-white text-slate-700 hover:bg-slate-50 active:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
                >
                  {listening ? (
                    <MicOff className="w-3.5 h-3.5 text-red-600" aria-hidden="true" />
                  ) : (
                    <Mic className="w-3.5 h-3.5 text-slate-600" aria-hidden="true" />
                  )}
                  <span>{listening ? 'Stop Dictation' : 'Quick Dictate'}</span>
                </button>
              </div>
            </div>

            <textarea
              id="check-message-text"
              rows={3}
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder="Paste the SMS, WhatsApp text, email, UPI payment prompt, or record/upload call audio to transcribe..."
              className="w-full px-3.5 py-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
            {sttNotice && <p className="text-xs text-amber-800">{sttNotice}</p>}
          </div>

          {/* Context Checkboxes */}
          <fieldset className="space-y-2">
            <legend className="text-xs font-semibold text-slate-600">
              Optional Interaction Context (improves context-aware scoring)
            </legend>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={unknownSender}
                  onChange={(e) => setUnknownSender(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-700"
                />
                <span>Unknown sender / number</span>
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={duringActiveCall}
                  onChange={(e) => setDuringActiveCall(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-700"
                />
                <span>Happened during a call</span>
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={askedForOtp}
                  onChange={(e) => setAskedForOtp(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-700"
                />
                <span>Asked for OTP / PIN</span>
              </label>
              <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={askedForRemoteAccess}
                  onChange={(e) => setAskedForRemoteAccess(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-300 text-blue-700"
                />
                <span>Asked for screen-share / app</span>
              </label>
            </div>
          </fieldset>

          {/* Quick-fill synthetic presets */}
          <div className="flex flex-wrap items-center gap-2 pt-1 text-xs">
            <span className="text-slate-500 font-medium">Load sample:</span>
            {DEMO_SCENARIOS.filter((d) => d.mode === 'check').map((d) => (
              <button
                key={d.id}
                type="button"
                onClick={() => {
                  setMessageText(d.text);
                  setAttachedUrl(d.url ?? '');
                  setChannel(d.channel);
                  setErrorMsg('');
                }}
                className="px-2.5 py-1.5 rounded-md border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 active:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
              >
                {d.title.replace(/^Demo \d+:\s*/, '')}
              </button>
            ))}
          </div>

          {errorMsg && (
            <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">
              {errorMsg}
            </p>
          )}

          <div className="flex items-center gap-3">
            <button
              type="submit"
              disabled={loading || transcribingAudio}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 active:bg-blue-900 disabled:opacity-60 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
            >
              {loading ? 'Analyzing...' : ui.analyzeButton}
            </button>
            <button
              type="button"
              onClick={() => {
                setMessageText('');
                setAttachedUrl('');
                handleReset();
              }}
              className="px-4 py-2.5 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg hover:bg-slate-50 active:bg-slate-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
            >
              {ui.clearButton}
            </button>
          </div>
        </form>
      )}

      {/* TAB 2: URL CHECKER */}
      {activeTab === 'url' && (
        <form
          onSubmit={handleUrlSubmit}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="url-checker-input" className="block text-sm font-semibold text-slate-800">
                Actual URL to Inspect
              </label>
              <input
                id="url-checker-input"
                type="text"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
                placeholder="https://sbi-kyc-update.xyz/login"
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="url-visible-text" className="block text-sm font-semibold text-slate-800">
                Visible Link Text Shown in Message (Optional)
              </label>
              <input
                id="url-visible-text"
                type="text"
                value={visibleLinkText}
                onChange={(e) => setVisibleLinkText(e.target.value)}
                placeholder="e.g. https://onlinesbi.sbi"
                className="w-full px-3.5 py-2.5 text-sm font-mono bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-500 font-medium">Test URLs:</span>
            <button
              type="button"
              onClick={() => {
                setUrlInput('http://sbi-kyc-verify.xyz/login');
                setVisibleLinkText('https://onlinesbi.sbi/kyc');
              }}
              className="px-2.5 py-1.5 rounded-md border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 active:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
            >
              Lookalike + Mismatch
            </button>
            <button
              type="button"
              onClick={() => {
                setUrlInput('http://192.168.45.12/kyc_update.apk');
                setVisibleLinkText('');
              }}
              className="px-2.5 py-1.5 rounded-md border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 active:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
            >
              IP Host + APK Link
            </button>
            <button
              type="button"
              onClick={() => {
                setUrlInput('https://bit.ly/indiapost-reschedule-now');
                setVisibleLinkText('');
              }}
              className="px-2.5 py-1.5 rounded-md border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 active:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
            >
              URL Shortener
            </button>
          </div>

          <p className="text-xs text-slate-600">
            ScamShield inspects URL structure statically without visiting the site or executing remote content. HTTPS alone never proves legitimacy.
          </p>

          {errorMsg && (
            <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 active:bg-blue-900 disabled:opacity-60 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            {loading ? 'Inspecting URL...' : 'Inspect URL Risk'}
          </button>

          {urlReport && (
            <div className="border-t border-slate-200 pt-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-sm font-semibold text-slate-900">
                  Structural Host Inspection: <span className="font-mono">{urlReport.hostname}</span>
                </p>
                <span className="text-xs font-mono text-slate-600 tabular-nums">
                  Protocol: {urlReport.protocol.toUpperCase()} · URL Risk: {urlReport.riskScore}/100
                </span>
              </div>
              <p className="text-sm text-slate-700">{urlReport.explanation}</p>
              <p className="text-xs text-slate-500">{urlReport.limitationNote}</p>
            </div>
          )}
        </form>
      )}

      {/* TAB 3: SCREENSHOT CHECKER */}
      {activeTab === 'screenshot' && (
        <form
          onSubmit={handleScreenshotSubmit}
          className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
        >
          <div className="space-y-2">
            <label htmlFor="screenshot-file" className="block text-sm font-semibold text-slate-800">
              Upload Suspicious Screenshot (PNG, JPG, WebP)
            </label>
            <div className="flex flex-wrap items-center gap-4">
              <label
                htmlFor="screenshot-file"
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-800 bg-slate-50 border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <Upload className="w-4 h-4" aria-hidden="true" />
                <span>{screenshotFileName ? `Selected: ${screenshotFileName}` : 'Choose Screenshot Image'}</span>
              </label>
              <input
                id="screenshot-file"
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={handleScreenshotFileChange}
                className="sr-only"
              />
              {screenshotBase64 && (
                <button
                  type="button"
                  onClick={() => {
                    setScreenshotBase64('');
                    setScreenshotFileName('');
                  }}
                  className="text-xs font-medium text-slate-600 rounded-sm px-1.5 py-1 hover:text-slate-900 hover:bg-slate-100 active:bg-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
                >
                  Remove image
                </button>
              )}
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="manual-screenshot-text" className="block text-sm font-semibold text-slate-800">
              Or Paste Screenshot Text Directly (Offline Fallback)
            </label>
            <textarea
              id="manual-screenshot-text"
              rows={4}
              value={manualScreenshotText}
              onChange={(e) => setManualScreenshotText(e.target.value)}
              placeholder="Paste text visible in the WhatsApp/payment/SMS screenshot if you prefer local-only text analysis..."
              className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
            />
          </div>

          <label className="flex items-start gap-2.5 text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-4 cursor-pointer">
            <input
              type="checkbox"
              checked={screenshotConsent}
              onChange={(e) => setScreenshotConsent(e.target.checked)}
              className="w-4 h-4 mt-0.5 rounded border-slate-300 text-blue-700"
            />
            <span>
              I consent to extracting visible text from this screenshot for scam analysis. No screenshot image or OTP digits are stored after analysis.
            </span>
          </label>

          {extractedPreview && (
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 space-y-1">
              <p className="text-xs font-semibold text-slate-600">Extracted Text (OTP-Redacted)</p>
              <p className="text-xs font-mono text-slate-800 whitespace-pre-wrap">{extractedPreview}</p>
            </div>
          )}

          {errorMsg && (
            <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg px-4 py-2.5">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 active:bg-blue-900 disabled:opacity-60 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          >
            {loading ? 'Processing Screenshot...' : 'Analyze Screenshot'}
          </button>
        </form>
      )}

      {/* RESULT DISPLAY */}
      {result && (
        <div ref={resultRef}>
          <ResultView
            result={result}
            language={language}
            explanationMode={explanationMode}
            onModeChange={onModeChange}
            onReset={handleReset}
          />
        </div>
      )}
    </div>
  );
}
