import { SPEECH_LANG_CODES } from '../engine/i18n';
import type { LanguageCode } from '../engine/types';

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function stopSpeaking(): void {
  if (isSpeechSynthesisSupported()) {
    window.speechSynthesis.cancel();
  }
}

export function speakWarning(
  text: string,
  lang: LanguageCode,
  onStart?: () => void,
  onEnd?: () => void
): boolean {
  if (!isSpeechSynthesisSupported() || !text.trim()) {
    return false;
  }

  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  const targetLang = SPEECH_LANG_CODES[lang];
  utterance.lang = targetLang;
  utterance.rate = 0.95;

  const voices = window.speechSynthesis.getVoices();
  const exactVoice = voices.find((v) => v.lang.toLowerCase() === targetLang.toLowerCase());
  const prefixVoice = voices.find((v) =>
    v.lang.toLowerCase().startsWith(targetLang.split('-')[0].toLowerCase())
  );
  if (exactVoice || prefixVoice) {
    utterance.voice = exactVoice ?? prefixVoice ?? null;
  }

  utterance.onstart = () => onStart?.();
  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onEnd?.();

  window.speechSynthesis.speak(utterance);
  return true;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as Record<string, unknown>;
  return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
}

export function startSpeechRecognition(
  lang: LanguageCode,
  onTranscript: (text: string) => void,
  onError: (message: string) => void,
  onEnd: () => void
): (() => void) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as Record<string, new () => SpeechRecognitionInstance>;
  const SpeechRec = w.SpeechRecognition || w.webkitSpeechRecognition;

  if (!SpeechRec) {
    onError('Voice input is not supported in this browser. Please type or paste text below.');
    onEnd();
    return null;
  }

  try {
    const recognition = new SpeechRec();
    recognition.lang = SPEECH_LANG_CODES[lang];
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript ?? '';
      if (transcript.trim()) {
        onTranscript(transcript.trim());
      }
    };
    recognition.onerror = (event) => {
      onError(`Voice input unavailable (${event.error}). Please type or paste text instead.`);
      onEnd();
    };
    recognition.onend = () => {
      onEnd();
    };

    recognition.start();
    return () => recognition.stop();
  } catch {
    onError('Could not start voice recognition. Please type or paste text instead.');
    onEnd();
    return null;
  }
}
