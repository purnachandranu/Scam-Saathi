export type LanguageCode = 'en' | 'hi' | 'kn';

export type Verdict = 'LOW RISK' | 'CAUTION' | 'HIGH RISK' | 'UNKNOWN';

export type Confidence = 'LOW' | 'MEDIUM' | 'HIGH';

export type InputChannel =
  | 'sms'
  | 'whatsapp'
  | 'email'
  | 'url'
  | 'screenshot'
  | 'payment'
  | 'call_transcript'
  | 'social_media'
  | 'unknown';

export type MlLabel =
  | 'Safe-looking'
  | 'Suspicious'
  | 'Phishing'
  | 'OTP scam'
  | 'Financial impersonation'
  | 'Payment scam'
  | 'Threat or coercion'
  | 'Remote-access scam'
  | 'Fake job scam'
  | 'Investment scam'
  | 'Unknown';

export interface ContextSignals {
  activeCall?: boolean;
  callerClaim?: string;
  otpArrivedDuringCall?: boolean;
  askedForOtp?: boolean;
  askedForRemoteAccess?: boolean;
  askedForScreenShare?: boolean;
  askedForPaymentApproval?: boolean;
  askedForQrScan?: boolean;
  askedForSecrecy?: boolean;
  unknownSender?: boolean;
  channel?: InputChannel;
}

export interface RuleMatch {
  id: string;
  category: string;
  taxonomyModule: string;
  label: string;
  severity: number; // 0 - 100 contribution weight
  evidence: string[];
  explanation: string;
  criticalSafety?: boolean;
}

export interface UrlIndicator {
  id: string;
  label: string;
  severity: number;
  detail: string;
}

export interface UrlRiskReport {
  url: string;
  normalizedUrl: string;
  hostname: string;
  protocol: string;
  riskScore: number;
  verdict: Verdict;
  indicators: UrlIndicator[];
  explanation: string;
  visibleTextMismatch?: boolean;
  limitationNote: string;
}

export interface MlPrediction {
  available: boolean;
  label: MlLabel;
  confidenceScore: number; // 0 - 1 relative margin, NOT calibrated probability
  margin: number;
  topScores: Array<{ label: MlLabel; score: number }>;
  fallbackUsed: boolean;
  note: string;
}

export interface AnalysisRequest {
  text?: string;
  url?: string;
  visibleLinkText?: string;
  language?: LanguageCode;
  context?: ContextSignals;
}

export interface AnalysisResult {
  verdict: Verdict;
  risk_score: number; // 0 - 100 heuristic score, NOT calibrated probability
  category: string;
  confidence: Confidence;
  indicators: string[];
  explanation: string;
  recommended_action: string;
  language: 'English' | 'Hindi' | 'Kannada';
  language_code: LanguageCode;
  source: string;
  simple_warning: string;
  evidence: string[];
  rule_matches: RuleMatch[];
  ml_prediction: MlPrediction;
  url_reports: UrlRiskReport[];
  context_notes: string[];
  reporting_info: string;
  limitations: string;
  safety_override_triggered: boolean;
}

export interface DatasetSample {
  id: string;
  split: 'train' | 'validation' | 'test';
  text: string;
  url?: string;
  language: LanguageCode;
  label: 'scam' | 'legitimate' | 'ambiguous';
  ml_category: MlLabel;
  taxonomy_module: string;
  context?: ContextSignals;
  unseen?: boolean;
}

export interface ModeMetrics {
  name: 'Rules-Only' | 'ML-Only' | 'Hybrid Engine';
  totalEvaluated: number;
  scamSamples: number;
  legitimateSamples: number;
  truePositives: number;
  falsePositives: number;
  trueNegatives: number;
  falseNegatives: number;
  unknownOrCautionOnAmbiguous: number;
  precision: number;
  recall: number;
  f1Score: number;
  falsePositiveRate: number;
  falseNegativeRate: number;
}

export interface BreakdownMetric {
  key: string;
  total: number;
  flaggedScams: number;
  expectedScams: number;
  recall: number;
  falsePositives: number;
}

export interface EvaluationSampleResult {
  id: string;
  language: LanguageCode;
  taxonomyModule: string;
  expectedLabel: 'scam' | 'legitimate' | 'ambiguous';
  unseen: boolean;
  rulesVerdict: Verdict;
  mlLabel: MlLabel;
  hybridVerdict: Verdict;
  hybridScore: number;
  textPreview: string;
}

export interface EvaluationReport {
  datasetSummary: {
    totalSamples: number;
    trainCount: number;
    validationCount: number;
    testCount: number;
    leakageCheckPassed: boolean;
    languagesCovered: LanguageCode[];
  };
  comparisons: ModeMetrics[];
  perCategory: BreakdownMetric[];
  perLanguage: BreakdownMetric[];
  testCases: EvaluationSampleResult[];
  limitations: string[];
}
