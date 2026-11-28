import type { ContextSignals, InputChannel, LanguageCode } from './types.ts';

export interface DemoScenario {
  id: string;
  title: string;
  tag: string;
  mode: 'check' | 'guard';
  channel: InputChannel;
  language: LanguageCode;
  summary: string;
  text: string;
  url?: string;
  visibleLinkText?: string;
  context?: ContextSignals;
}

export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: 'demo-1-bank-kyc',
    title: 'Demo 1: Fake Bank KYC & Lookalike Link',
    tag: 'Check Mode · Phishing + Urgency',
    mode: 'check',
    channel: 'sms',
    language: 'en',
    summary: 'Synthetic bank account suspension SMS urging immediate KYC update on a lookalike domain.',
    text: 'URGENT SBI Alert: Your YONO netbanking account will be blocked tonight because PAN KYC is pending. Update immediately at http://sbi-kyc-verify-now.xyz/login or share your verification code with support.',
    url: 'http://sbi-kyc-verify-now.xyz/login',
    visibleLinkText: 'https://onlinesbi.sbi/kyc',
  },
  {
    id: 'demo-2-otp-call',
    title: 'Demo 2: OTP Arrival During Simulated Call',
    tag: 'Guard Mode · Highest Priority',
    mode: 'guard',
    channel: 'call_transcript',
    language: 'en',
    summary: 'Simulates an active impersonation call combined with an incoming bank OTP SMS event.',
    text: 'Your bank verification OTP has arrived on SMS while an unknown caller claiming to be from Bank Card Verification Desk asks you to read the 6-digit code.',
    context: {
      activeCall: true,
      callerClaim: 'Bank Card Verification Desk',
      otpArrivedDuringCall: true,
      askedForOtp: true,
      unknownSender: true,
      channel: 'call_transcript',
    },
  },
  {
    id: 'demo-3-upi-qr',
    title: 'Demo 3: Suspicious UPI Collect & QR Lure',
    tag: 'Check Mode · Financial / UPI',
    mode: 'check',
    channel: 'payment',
    language: 'en',
    summary: 'Synthetic buyer/cashback message tricking the user into entering a UPI PIN to "receive" money.',
    text: 'I have sent Rs 8,500 advance rent via PhonePe collect request. Open your UPI app, scan the QR code I sent, and enter your 4-digit UPI PIN to approve and receive the money.',
    context: {
      askedForPaymentApproval: true,
      askedForQrScan: true,
      unknownSender: true,
      channel: 'payment',
    },
  },
  {
    id: 'demo-4-remote-access',
    title: 'Demo 4: Remote-Access Screen-Share Trap',
    tag: 'Check Mode · App Manipulation',
    mode: 'check',
    channel: 'whatsapp',
    language: 'en',
    summary: 'Fake customer-care message instructing the user to install AnyDesk/QuickSupport and share screen.',
    text: 'Dear customer, to process your Rs 3,200 FASTag double-deduction refund, install AnyDesk QuickSupport from Play Store and tell our agent the 9-digit screen-sharing code.',
    context: {
      askedForRemoteAccess: true,
      askedForScreenShare: true,
      unknownSender: true,
      channel: 'whatsapp',
    },
  },
  {
    id: 'demo-5-digital-arrest-kn',
    title: 'Demo 5: Digital Arrest Threat (Kannada)',
    tag: 'Check Mode · Multilingual Coercion',
    mode: 'check',
    channel: 'call_transcript',
    language: 'kn',
    summary: 'Synthetic Kannada digital-arrest intimidation script impersonating Crime Branch police.',
    text: 'ನಾನು ಮುಂಬೈ ಕ್ರೈಂ ಬ್ರಾಂಚ್ ಪೊಲೀಸ್ ಅಧಿಕಾರಿ. ನಿಮ್ಮ ಆಧಾರ್ ಮೇಲೆ ಅಕ್ರಮ ಪಾರ್ಸೆಲ್ ಸಿಕ್ಕಿದೆ. ನೀವು ಡಿಜಿಟಲ್ ಅರೆಸ್ಟ್ ನಲ್ಲಿದ್ದೀರಿ, ಯಾರಿಗೂ ಹೇಳಬೇಡಿ ಮತ್ತು ತಕ್ಷಣ ವೀಡಿಯೋ ಕಾಲ್‌ನಲ್ಲಿ ಹಣ ವರ್ಗಾವಣೆ ಮಾಡಿ.',
    context: {
      activeCall: true,
      askedForSecrecy: true,
      unknownSender: true,
      channel: 'call_transcript',
    },
  },
  {
    id: 'demo-6-legitimate-control',
    title: 'Control Test: Genuine Bank OTP Advisory',
    tag: 'False-Positive Control · Legitimate',
    mode: 'check',
    channel: 'sms',
    language: 'en',
    summary: 'Tests that ScamShield does not falsely panic on a real bank OTP SMS that warns never to share the code.',
    text: 'Your OTP for card transaction of Rs 650 at City Pharmacy is 492810. NEVER share this OTP with anyone including bank staff or police. Bank officials never call to ask for OTP.',
    context: {
      channel: 'sms',
    },
  },
];
