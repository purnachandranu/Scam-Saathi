import { LANGUAGE_LABELS, translateExplanation, UI_STRINGS } from './i18n.ts';
import { classifyTextWithMl } from './mlClassifier.ts';
import { runRuleEngine } from './rules.ts';
import type {
  AnalysisRequest,
  AnalysisResult,
  Confidence,
  ContextSignals,
  LanguageCode,
  RuleMatch,
  UrlRiskReport,
  Verdict,
} from './types.ts';
import { analyzeUrl, extractUrlsFromText } from './urlAnalyzer.ts';

/**
 * Redacts potential 4-8 digit OTP sequences before echoing evidence or context
 * so actual OTP values are never exposed or stored.
 */
export function redactOtpDigits(input: string): string {
  return input.replace(
    /\b((?:otp|code|pin|password)\s*(?:is|:|-)?\s*)(\d{4,8})\b/gi,
    '$1[OTP-REDACTED]'
  );
}

function detectLanguageHint(text: string, fallback: LanguageCode = 'en'): LanguageCode {
  if (/[\u0C80-\u0CFF]/.test(text)) return 'kn';
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  return fallback;
}

function evaluateContextSignals(context?: ContextSignals): {
  contextScore: number;
  contextIndicators: string[];
  contextNotes: string[];
  criticalOtpCallRisk: boolean;
  criticalContextOverride: boolean;
} {
  if (!context) {
    return {
      contextScore: 0,
      contextIndicators: [],
      contextNotes: [],
      criticalOtpCallRisk: false,
      criticalContextOverride: false,
    };
  }

  let contextScore = 0;
  const contextIndicators: string[] = [];
  const contextNotes: string[] = [];
  let criticalOtpCallRisk = false;
  let criticalContextOverride = false;

  if (context.activeCall && context.otpArrivedDuringCall) {
    contextScore += 36;
    contextIndicators.push('OTP event arrived while a phone call was active');
    contextNotes.push(
      'Receiving an OTP during a live call is not proof of fraud by itself, but combined with caller claims or OTP requests it is a primary social-engineering pattern.'
    );
  }

  if (context.askedForOtp) {
    contextScore += context.activeCall ? 50 : 42;
    contextIndicators.push('Caller or sender asked for confidential OTP/verification code');
    criticalContextOverride = true;
    if (context.activeCall || context.otpArrivedDuringCall) {
      criticalOtpCallRisk = true;
    }
  }

  if (context.askedForRemoteAccess || context.askedForScreenShare) {
    contextScore += 48;
    contextIndicators.push('Instruction to install remote-access app or share screen');
    criticalContextOverride = true;
    if (context.activeCall) {
      criticalOtpCallRisk = true;
    }
  }

  if (context.askedForPaymentApproval || context.askedForQrScan) {
    contextScore += 42;
    contextIndicators.push('Prompt to scan QR code or approve UPI payment to receive funds');
    criticalContextOverride = true;
  }

  if (context.askedForSecrecy) {
    contextScore += 24;
    contextIndicators.push('Demanded secrecy from family or bank staff');
  }

  if (context.callerClaim && context.callerClaim.trim()) {
    contextScore += context.activeCall ? 14 : 6;
    contextNotes.push(`Simulated/reported caller identity claim: "${context.callerClaim.trim()}".`);
  }

  if (context.unknownSender) {
    contextScore += 8;
    contextIndicators.push('Unverified or unknown sender/caller');
  }

  return {
    contextScore,
    contextIndicators,
    contextNotes,
    criticalOtpCallRisk,
    criticalContextOverride,
  };
}

export function analyzeHybrid(request: AnalysisRequest): AnalysisResult {
  const rawText = (request.text ?? '').trim();
  const safeText = redactOtpDigits(rawText);
  const explicitUrl = (request.url ?? '').trim();
  const lang: LanguageCode = request.language ?? detectLanguageHint(rawText, 'en');
  const ui = UI_STRINGS[lang];

  // 1. Rules-based detection
  const { matches: ruleMatches, advisoryDetected } = runRuleEngine(rawText);

  // 2. URL risk analysis (from explicit URL field + URLs inside text)
  const embeddedUrls = extractUrlsFromText(rawText);
  const allUrls = Array.from(
    new Set([...(explicitUrl ? [explicitUrl] : []), ...embeddedUrls])
  ).slice(0, 5);

  const urlReports: UrlRiskReport[] = allUrls.map((u, idx) =>
    analyzeUrl(u, idx === 0 ? request.visibleLinkText : undefined)
  );

  // 3. Lightweight ML classification (never sole decision-maker)
  const mlCombinedInput = [rawText, explicitUrl].filter(Boolean).join(' ');
  const mlPrediction = classifyTextWithMl(mlCombinedInput);

  // 4. Context signals
  const ctxEval = evaluateContextSignals(request.context);

  // 5. Combine scores & enforce critical safety overrides
  const ruleScore = Math.min(
    80,
    ruleMatches.reduce((acc, m) => acc + m.severity, 0)
  );

  const maxUrlScore = urlReports.length > 0 ? Math.max(...urlReports.map((u) => u.riskScore)) : 0;
  const urlContribution = urlReports.length > 0 ? Math.round(maxUrlScore * 0.65) : 0;

  let mlContribution = 0;
  if (mlPrediction.available && !mlPrediction.fallbackUsed) {
    if (mlPrediction.label === 'Safe-looking') {
      mlContribution = -6;
    } else if (mlPrediction.label !== 'Unknown') {
      const hasCorroboratingSignal =
        ruleMatches.length > 0 || urlReports.length > 0 || ctxEval.contextIndicators.length > 0;
      mlContribution = hasCorroboratingSignal
        ? Math.round(14 + mlPrediction.confidenceScore * 14)
        : Math.round(10 + mlPrediction.confidenceScore * 12);
    }
  }

  // Combine independent signals
  let riskScore = Math.max(
    0,
    Math.min(99, ruleScore + urlContribution + ctxEval.contextScore + mlContribution)
  );

  // Anti-false-positive dampening when genuine bank advisory ("NEVER share OTP") is present
  // and no scam rules/risky URLs/coercive context fired.
  if (
    advisoryDetected &&
    ruleMatches.length === 0 &&
    maxUrlScore < 30 &&
    !ctxEval.criticalContextOverride &&
    !ctxEval.criticalOtpCallRisk
  ) {
    riskScore = Math.min(riskScore, 14);
  }

  // Critical Safety Override:
  // A low ML score must NEVER suppress explicit requests for OTP/PIN/CVV,
  // remote-access apps, digital-arrest threats, or OTP-during-call attacks.
  const hasCriticalRule = ruleMatches.some((r) => r.criticalSafety);
  const hasHighRiskUrl = urlReports.some((u) => u.verdict === 'HIGH RISK' || u.visibleTextMismatch);
  const safetyOverrideTriggered =
    hasCriticalRule || ctxEval.criticalContextOverride || ctxEval.criticalOtpCallRisk;

  if (safetyOverrideTriggered && riskScore < 78) {
    riskScore = Math.max(riskScore, ctxEval.criticalOtpCallRisk ? 92 : 82);
  } else if (hasHighRiskUrl && riskScore < 72) {
    riskScore = 74;
  }

  // Special case: Active call + OTP SMS arrived WITHOUT explicit "asked for OTP" or scam rules yet
  // -> must warn with CAUTION (never auto-prove fraud, explain context clearly)
  const passiveOtpDuringCall =
    Boolean(request.context?.activeCall && request.context?.otpArrivedDuringCall) &&
    !request.context?.askedForOtp &&
    !safetyOverrideTriggered &&
    ruleMatches.length === 0;

  if (passiveOtpDuringCall) {
    riskScore = Math.min(Math.max(riskScore, 52), 58);
  }

  // 6. Determine Verdict & Uncertainty Handling
  const wordCount = rawText.split(/\s+/).filter(Boolean).length;
  const totalSignalCount =
    ruleMatches.length +
    urlReports.reduce((a, u) => a + u.indicators.length, 0) +
    ctxEval.contextIndicators.length;

  let verdict: Verdict;
  let confidence: Confidence;

  if (!rawText && urlReports.length === 0 && ctxEval.contextIndicators.length === 0) {
    verdict = 'UNKNOWN';
    confidence = 'LOW';
    riskScore = 0;
  } else if (
    wordCount > 0 &&
    wordCount < 9 &&
    totalSignalCount === 0 &&
    urlReports.length === 0 &&
    !advisoryDetected &&
    (mlPrediction.fallbackUsed || mlPrediction.label === 'Unknown' || mlPrediction.margin < 0.25)
  ) {
    // Sparse/ambiguous short message without clear benign or malicious proof -> UNKNOWN
    verdict = 'UNKNOWN';
    confidence = 'LOW';
    riskScore = Math.max(riskScore, 35);
  } else if (riskScore >= 68 || safetyOverrideTriggered) {
    verdict = 'HIGH RISK';
    confidence = totalSignalCount >= 2 || safetyOverrideTriggered ? 'HIGH' : 'MEDIUM';
  } else if (riskScore >= 28 || passiveOtpDuringCall || (urlReports.length > 0 && maxUrlScore >= 25)) {
    verdict = 'CAUTION';
    confidence = totalSignalCount >= 2 ? 'MEDIUM' : 'LOW';
  } else if (advisoryDetected || (wordCount >= 8 && mlPrediction.label === 'Safe-looking' && totalSignalCount === 0)) {
    verdict = 'LOW RISK';
    confidence = advisoryDetected ? 'HIGH' : 'MEDIUM';
  } else {
    // Conservative fallback when evidence is thin
    verdict = wordCount < 6 ? 'UNKNOWN' : 'CAUTION';
    confidence = 'LOW';
  }

  // 7. Determine primary category
  const primaryCategory = deriveCategory(ruleMatches, urlReports, ctxEval.criticalOtpCallRisk, mlPrediction.label, verdict);

  // 8. Collect unique indicators & redacted evidence
  const indicators = Array.from(
    new Set([
      ...ctxEval.contextIndicators,
      ...ruleMatches.map((r) => r.label),
      ...urlReports.flatMap((u) => u.indicators.map((i) => i.label)),
      ...(advisoryDetected && verdict === 'LOW RISK'
        ? ['Contains legitimate anti-fraud advisory ("Never share OTP")']
        : []),
    ])
  );

  const evidence = Array.from(
    new Set([
      ...ruleMatches.flatMap((r) => r.evidence.map((e) => redactOtpDigits(e))),
      ...urlReports.flatMap((u) => u.indicators.map((i) => i.detail)),
      ...ctxEval.contextNotes,
    ])
  ).slice(0, 8);

  if (mlPrediction.available && !mlPrediction.fallbackUsed && mlPrediction.label !== 'Safe-looking' && mlPrediction.label !== 'Unknown') {
    indicators.push(`ML text pattern similarity: ${mlPrediction.label}`);
  }

  // 9. Generate multilingual explanation & action
  const localized = translateExplanation(
    lang,
    verdict,
    primaryCategory,
    indicators,
    ctxEval.criticalOtpCallRisk
  );

  const contextNotes = [...ctxEval.contextNotes];
  if (advisoryDetected) {
    contextNotes.push('Detected standard bank safety wording warning users not to share OTP/PIN.');
  }
  if (passiveOtpDuringCall) {
    contextNotes.push(
      'Receiving an OTP during a phone call does not automatically prove fraud, but if the caller asks for that code, end the call immediately.'
    );
  }
  if (safeText && safeText !== rawText) {
    contextNotes.push('Sensitive 4–8 digit verification codes were redacted automatically from display logs.');
  }

  return {
    verdict,
    risk_score: riskScore,
    category: primaryCategory,
    confidence,
    indicators: indicators.length > 0 ? indicators : ['Insufficient scam or verification markers'],
    explanation: localized.explanation,
    recommended_action: localized.recommendedAction,
    language: LANGUAGE_LABELS[lang],
    language_code: lang,
    source: 'Hybrid detection engine (Rules + URL + Context + TF-IDF ML)',
    simple_warning: localized.simpleWarning,
    evidence,
    rule_matches: ruleMatches,
    ml_prediction: mlPrediction,
    url_reports: urlReports,
    context_notes: contextNotes,
    reporting_info: ui.reportingInfo,
    limitations: ui.limitationsText,
    safety_override_triggered: safetyOverrideTriggered,
  };
}

function deriveCategory(
  rules: RuleMatch[],
  urls: UrlRiskReport[],
  isOtpCall: boolean,
  mlLabel: string,
  verdict: Verdict
): string {
  if (isOtpCall) return 'OTP-related social engineering during active call';
  if (rules.length > 0) {
    const sorted = [...rules].sort((a, b) => b.severity - a.severity);
    return sorted[0].category;
  }
  if (urls.some((u) => u.indicators.length > 0)) {
    return 'Suspicious / Phishing URL';
  }
  if (verdict === 'UNKNOWN') return 'Insufficient context / Unverified communication';
  if (verdict === 'LOW RISK') return 'Routine or legitimate-looking communication';
  if (mlLabel && mlLabel !== 'Unknown' && mlLabel !== 'Safe-looking') return mlLabel;
  return 'General suspicious communication';
}
