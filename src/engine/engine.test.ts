import test from 'node:test';
import assert from 'node:assert/strict';
import { analyzeHybrid, redactOtpDigits } from './contextScoring.ts';
import { runEvaluationSuite } from './evaluator.ts';
import { classifyTextWithMl } from './mlClassifier.ts';
import { runRuleEngine } from './rules.ts';
import { analyzeUrl } from './urlAnalyzer.ts';

test('Rule engine detects explicit OTP request while sparing genuine bank advisory', () => {
  const scam = runRuleEngine('Your KYC is pending. Please share the 6-digit OTP sent to your phone.');
  assert.ok(scam.matches.some((m) => m.id === 'otp_disclosure_request'));

  const genuine = runRuleEngine(
    'Your OTP for login is 482910. NEVER share this OTP with anyone including bank staff.'
  );
  assert.equal(genuine.advisoryDetected, true);
  assert.equal(
    genuine.matches.some((m) => m.id === 'otp_disclosure_request'),
    false
  );
});

test('URL analyzer flags lookalike domains, shorteners, IP hosts, and visible-link mismatches without claiming HTTPS=safe', () => {
  const lookalike = analyzeUrl('https://sbi-kyc-verify.xyz/login', 'https://onlinesbi.sbi/kyc');
  assert.equal(lookalike.verdict, 'HIGH RISK');
  assert.equal(lookalike.visibleTextMismatch, true);
  assert.ok(lookalike.indicators.some((i) => i.id === 'lookalike_brand_domain'));

  const ipUrl = analyzeUrl('http://192.168.10.22/update.apk');
  assert.equal(ipUrl.verdict, 'HIGH RISK');
  assert.ok(ipUrl.indicators.some((i) => i.id === 'ip_hostname'));
  assert.ok(ipUrl.indicators.some((i) => i.id === 'apk_download_url'));

  const plainHttps = analyzeUrl('https://example.org/notice');
  assert.notEqual(plainHttps.verdict, 'HIGH RISK');
  assert.match(plainHttps.limitationNote, /Never assume HTTPS/i);
});

test('Hybrid context scoring triggers HIGH RISK on OTP-during-call attack and redacts OTP digits', () => {
  const result = analyzeHybrid({
    text: 'Verification code is 948271. Caller asked me to read it out.',
    language: 'en',
    context: {
      activeCall: true,
      otpArrivedDuringCall: true,
      askedForOtp: true,
      callerClaim: 'Bank Security',
    },
  });

  assert.equal(result.verdict, 'HIGH RISK');
  assert.equal(result.safety_override_triggered, true);
  assert.ok(result.risk_score >= 80);
  const redacted = redactOtpDigits('Your OTP is 948271');
  assert.equal(redacted.includes('948271'), false);
  assert.ok(redacted.includes('[OTP-REDACTED]'));
});

test('Passive OTP arrival during call warns with CAUTION without claiming automatic proof of fraud', () => {
  const result = analyzeHybrid({
    text: 'One-time password SMS arrived.',
    language: 'en',
    context: {
      activeCall: true,
      otpArrivedDuringCall: true,
      askedForOtp: false,
    },
  });
  assert.equal(result.verdict, 'CAUTION');
  assert.ok(result.context_notes.some((n) => n.includes('does not automatically prove fraud')));
});

test('Sparse ambiguous input returns UNKNOWN rather than falsely reassuring LOW RISK', () => {
  const result = analyzeHybrid({
    text: 'Call me back asap',
    language: 'en',
  });
  assert.equal(result.verdict, 'UNKNOWN');
});

test('ML classifier trains cleanly and returns safe fallback on empty/OOV text', () => {
  const emptyPred = classifyTextWithMl('');
  assert.equal(emptyPred.fallbackUsed, true);
  assert.equal(emptyPred.label, 'Unknown');

  const scamPred = classifyTextWithMl('Download AnyDesk QuickSupport and share 9-digit screen share code');
  assert.equal(scamPred.available, true);
  assert.equal(scamPred.label, 'Remote-access scam');
});

test('Evaluation suite enforces zero train-test leakage and produces real metrics', () => {
  const report = runEvaluationSuite();
  assert.equal(report.datasetSummary.leakageCheckPassed, true);
  assert.ok(report.datasetSummary.testCount >= 20);
  assert.equal(report.comparisons.length, 3);
  const hybrid = report.comparisons.find((c) => c.name === 'Hybrid Engine')!;
  assert.ok(hybrid.recall >= 0.9);
  assert.ok(hybrid.precision >= 0.85);
});
