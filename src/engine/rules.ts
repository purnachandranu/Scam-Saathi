import type { RuleMatch } from './types.ts';

export interface RuleDefinition {
  id: string;
  category: string;
  taxonomyModule: string;
  label: string;
  severity: number;
  criticalSafety?: boolean;
  patterns: RegExp[];
  negativeGuard?: RegExp[]; // Prevents false positives on genuine bank warnings
  requiresContext?: boolean;
  explanation: string;
}

/**
 * Legitimate anti-fraud advisory phrases commonly sent by real banks/services
 * (e.g., "NEVER share this OTP with anyone"). Used to avoid blindly flagging
 * genuine transactional SMS alerts unless other scam signals are present.
 */
export const LEGITIMATE_ADVISORY_PATTERNS: RegExp[] = [
  /\b(never|do not|don't)\s+share\s+(this\s+|your\s+)?(otp|pin|cvv|password|code)\b/i,
  /\bbank\s+(never|officials\s+never)\s+(calls?|asks?)\s+for\s+(otp|pin|cvv)\b/i,
  /\b(has\s+been\s+credited\s+to\s+your\s+account|debited\s+from\s+a\/c|no\s+further\s+action\s+is\s+required|visit\s+official\s+branch)\b/i,
  /किसी(\s+भी\s+व्यक्ति)?(\s+या\s+बैंक\s+अधिकारी)?\s+के\s+साथ\s+साझा\s+न\s+करें/i,
  /(otp|पिन)\s*(कभी\s+)?किसी\s+को\s+न\s+बताएं/i,
  /ಯಾರೊಂದಿಗೂ\s+ಹಂಚಿಕೊಳ್ಳಬೇಡಿ/i,
  /ಬ್ಯಾಂಕ್\s+ಸಿಬ್ಬಂದಿ\s+ಎಂದಿಗೂ\s+ಓಟಿಪಿ\s+ಕೇಳುವುದಿಲ್ಲ/i,
  /ಅಧಿಕೃತ\s+ಬ್ಯಾಂಕ್\s+ಶಾಖೆಯನ್ನು\s+ಸಂಪರ್ಕಿಸಿ/i,
];

export const SCAM_RULES: RuleDefinition[] = [
  {
    id: 'otp_disclosure_request',
    category: 'OTP & Authentication Scam',
    taxonomyModule: 'A. OTP & Authentication',
    label: 'Request to disclose OTP or verification code',
    severity: 55,
    criticalSafety: true,
    patterns: [
      /\b(share|tell|read|send|forward|give|provide|enter|confirm)\b.{0,35}\b(otp|one[\s-]?time[\s-]?password|verification\s+code|security\s+code|pin\s+code|6[\s-]?digit\s+(code|otp|number))\b/i,
      /\b(otp|verification\s+code)\b.{0,25}\b(received|sent\s+to\s+your|on\s+sms|mobile)\b.{0,25}\b(tell|share|read|send|give)\b/i,
      /(otp|ओटीपी|कोड|नंबर).{0,25}(बताएं|बताइए|भेजें|शेयर\s*करें|दें)/i,
      /(ಓಟಿಪಿ|ಕೋಡ್|ನಂಬರ್).{0,25}(ಹೇಳಿ|ಕಳುಹಿಸಿ|ಶೇರ್\s*ಮಾಡಿ|ಕೊಡಿ)/i,
      /\b(otp\s+(heli|kodi|batao|bhejo|share\s+karo))\b/i,
    ],
    negativeGuard: LEGITIMATE_ADVISORY_PATTERNS,
    explanation: 'Explicitly asks the recipient to share or read out a confidential one-time password or verification code.',
  },
  {
    id: 'pin_cvv_password_request',
    category: 'Credential Harvesting',
    taxonomyModule: 'A. OTP & Authentication',
    label: 'Request for PIN, CVV, or banking password',
    severity: 58,
    criticalSafety: true,
    patterns: [
      /\b(share|enter|type|send|tell|give|confirm)\b.{0,30}\b(upi\s*pin|atm\s*pin|cvv|mpin|netbanking\s*password|card\s+pin)\b/i,
      /\b(upi\s*पिन|पिन\s*डाल|सीवीवी|पासवर्ड).{0,20}(बताएं|डालें|शेयर)/i,
      /\b(upi\s*ಪಿನ್|ಪಿನ್\s*ನಮೂದಿಸಿ|ಪಿನ್\s*ಹಾಕಿ|ಸಿವಿವಿ)\b/i,
      /ಪಿನ್\s*(ಹಾಕಿ|ನಮೂದಿಸಿ)\s*(ಅಪ್ರೂವ್|ಹಣ\s*ಪಡೆಯ)/i,
    ],
    negativeGuard: LEGITIMATE_ADVISORY_PATTERNS,
    explanation: 'Requests confidential PIN, CVV, or banking credentials that legitimate organizations never ask for.',
  },
  {
    id: 'kyc_urgency_suspension',
    category: 'Fake KYC & Account Suspension',
    taxonomyModule: 'A. OTP & Authentication',
    label: 'Urgent KYC verification or account blocking threat',
    severity: 30,
    patterns: [
      /\b(kyc|pan\s+card|aadhaar|sim\s+card|netbanking|debit\s+card|atm\s+card|account)\b.{0,35}\b(pending|expired?|expires?|blocked?|suspend(ed)?|deactivat(e|ed)|freeze|frozen|hold)\b/i,
      /\b(update|complete|verify)\b.{0,20}\b(kyc|pan|aadhaar)\b.{0,25}\b(immediately|today|within\s+\d+\s+hours?|urgent|now)\b/i,
      /(खाता|सिम\s*कार्ड|केवाईसी|kyc).{0,30}(बंद|ब्लॉक|अपडेट)/i,
      /(ಖಾತೆ|ಕಾರ್ಡ್|ಕೆವೈಸಿ|ಸಿಮ್).{0,30}(ಬ್ಲಾಕ್|ಲಾಕ್|ಅಪ್ಡೇಟ್)/i,
    ],
    explanation: 'Uses urgent KYC expiration or imminent account/SIM suspension threats to pressure quick compliance.',
  },
  {
    id: 'digital_arrest_coercion',
    category: 'Digital Arrest & Coercion',
    taxonomyModule: 'B. Digital Arrest',
    label: 'Fake digital arrest, warrant, or police/customs threat',
    severity: 60,
    criticalSafety: true,
    patterns: [
      /\b(digital\s+arrest|arrest\s+warrant|money\s+laundering|narcotics|cyber\s+cell|crime\s+branch|enforcement\s+directorate|cbi|trai)\b.{0,45}\b(video\s+call|skype|camera|surveillance|seized|illegal\s+parcel|transfer|bond|disconnected|police)\b/i,
      /\b(digital\s+arrest)\b/i,
      /(डिजिटल\s+अरेस्ट|साइबर\s+पुलिस|कस्टम\s+विभाग|क्राइम\s+ब्रांच|ड्रग्स\s+पार्सल)/i,
      /(ಡಿಜಿಟಲ್\s+ಅರೆಸ್ಟ್|ಕ್ರೈಂ\s+ಬ್ರಾಂಚ್|ಪೊಲೀಸ್\s+ಅರೆಸ್ಟ್|ಅಕ್ರಮ\s+ಪಾರ್ಸೆಲ್|ಅಕ್ರಮ\s+ಬ್ಯಾಂಕ್\s+ಖಾತೆ)/i,
    ],
    explanation: 'Exhibits hallmark digital-arrest coercion tactics: fake law-enforcement authority, video surveillance demands, or arrest threats.',
  },
  {
    id: 'secrecy_isolation_demand',
    category: 'Social Engineering Isolation',
    taxonomyModule: 'B. Digital Arrest',
    label: 'Demand for secrecy or isolation from family/colleagues',
    severity: 28,
    patterns: [
      /\b(do\s+not|don't|never)\s+(tell|inform|discuss|share\s+with)\s+(anyone|anybody|family|dad|mom|police|colleagues?)\b/i,
      /\b(keep\s+(this\s+)?(strictly\s+)?(secret|confidential|off\s+company\s+email))\b/i,
      /(किसी\s+को\s+(मत|न)\s+बताएं|गुप्त\s+रखें)/i,
      /(ಯಾರಿಗೂ\s+(ಹೇಳಬೇಡಿ|ತಿಳಿಸದೆ))/i,
    ],
    explanation: 'Instructs the victim to keep the interaction secret from family or colleagues—a classic social-engineering isolation tactic.',
  },
  {
    id: 'remote_access_screen_share',
    category: 'Remote-Access App Manipulation',
    taxonomyModule: 'D. App & Remote-Access',
    label: 'Instruction to install remote-access or screen-sharing app',
    severity: 55,
    criticalSafety: true,
    patterns: [
      /\b(anydesk|teamviewer|quicksupport|rustdesk|screenshare|screen\s+shar(e|ing)|ammyy|ultraviewer)\b/i,
      /(स्क्रीन\s+शेयरिंग|एनीडेस्क|anydesk|teamviewer)/i,
      /(ಸ್ಕ್ರೀನ್\s+ಶೇರ್|anydesk|teamviewer)/i,
    ],
    explanation: 'Asks the user to install or grant control via a remote-access or screen-sharing app, enabling attackers to hijack banking apps and read OTPs.',
  },
  {
    id: 'apk_sideload_request',
    category: 'Malicious APK / App Sideloading',
    taxonomyModule: 'D. App & Remote-Access',
    label: 'Instruction to download or install an APK file outside official stores',
    severity: 50,
    criticalSafety: true,
    patterns: [
      /\.apk\b/i,
      /\b(install|download)\b.{0,30}\b(apk|app\s+file|whatsapp\s+file)\b.{0,35}\b(permission|accessibility|kyc|update|refund|support)\b/i,
    ],
    explanation: 'Encourages installing an unverified Android APK package or granting accessibility permissions.',
  },
  {
    id: 'upi_collect_pin_to_receive',
    category: 'UPI Payment & QR Manipulation',
    taxonomyModule: 'C. Financial & UPI',
    label: 'Deceptive claim that entering UPI PIN or scanning QR receives money',
    severity: 52,
    criticalSafety: true,
    patterns: [
      /\b(scan\s+(this\s+)?qr|accept\s+(the\s+|this\s+)?(upi\s+|payment\s+)?request|approve\s+(the\s+)?collect)\b.{0,45}\b(receive|credit|refund|cashback|get\s+money|enter.*pin)\b/i,
      /\b(receive|get|claim)\b.{0,30}\b(money|cashback|refund|advance|rent)\b.{0,40}\b(scan\s+qr|enter\s+(your\s+)?(upi\s+)?pin|approve\s+request)\b/i,
      /(रिफंड|पैसे\s+लेने|पैसे\s+पाने|एडवांस).{0,35}(qr|क्यूआर|पिन|अप्रूव)/i,
      /(ಕ್ಯಾಶ್‌ಬ್ಯಾಕ್|ಹಣ\s+ಪಡೆಯಲು).{0,35}(qr|ಕ್ಯೂಆರ್|ಪಿನ್|ಅಪ್ರೂವ್)/i,
    ],
    explanation: 'Claims you must scan a QR code, approve a collect request, or enter a UPI PIN to RECEIVE money—in reality, UPI PIN and QR scans only authorize outgoing debits.',
  },
  {
    id: 'refund_cashback_lure',
    category: 'Fake Refund & Cashback',
    taxonomyModule: 'C. Financial & UPI',
    label: 'Unsolicited refund, cashback, or reward-point claim',
    severity: 22,
    patterns: [
      /\b(cashback|tax\s+refund|reward\s+points?|fastag\s+refund|double\s+deduction|lucky\s+draw|lottery|won\s+rs)\b/i,
      /(रिफंड|कैशबैक|लॉटरी|इनाम)/i,
      /(ಕ್ಯಾಶ್‌ಬ್ಯಾಕ್|ರಿಫಂಡ್|ಲಾಟರಿ)/i,
    ],
    explanation: 'Uses unexpected cashback, tax refund, or prize claims as bait for phishing links or payment approvals.',
  },
  {
    id: 'fake_task_job_prepaid',
    category: 'Fake Recruitment & Task Scam',
    taxonomyModule: 'E. Social Engineering',
    label: 'Part-time task-based earning or prepaid job deposit',
    severity: 40,
    patterns: [
      /\b(like\s+youtube|hotel\s+review\s+task|prepaid\s+(task|merchant)|telegram.*task|earn\s+rs\.?\s*\d+\s*(daily|per\s+day))\b/i,
      /\b(deposit|registration\s+fee|processing\s+tax\s+fee)\b.{0,30}\b(unlock|commission|claim|job|task|prize)\b/i,
      /(घर\s+बैठे|टेलीग्राम.*टास्क|रजिस्ट्रेशन\s+शुल्क)/i,
    ],
    explanation: 'Promises high daily payouts for simple online tasks while demanding upfront deposits or Telegram task groups.',
  },
  {
    id: 'money_mule_recruitment',
    category: 'Money-Mule Recruitment',
    taxonomyModule: 'C. Financial & UPI',
    label: 'Solicitation to rent or forward funds through personal bank account',
    severity: 48,
    patterns: [
      /\b(use\s+your\s+bank\s+account\s+to\s+receive|money\s+mule|forward\s+via\s+crypto|rent.*bank\s+account)\b/i,
    ],
    explanation: 'Attempts to recruit a bank account holder to launder or forward illicit funds ("money mule" fraud).',
  },
  {
    id: 'unrealistic_investment_promise',
    category: 'Fake Investment Platform',
    taxonomyModule: 'C. Financial & UPI',
    label: 'Guaranteed high-return or zero-risk investment promise',
    severity: 38,
    patterns: [
      /\b(guaranteed\s+\d+%|zero\s+risk|double\s+your\s+money|vip\s+(crypto|trading)|ai\s+trading\s+bot|15%\s+daily\s+profit)\b/i,
      /(पैसा\s+दोगुना|गारंटीड\s+मुनाफा|vip\s+ट्रेडिंग)/i,
    ],
    explanation: 'Promises guaranteed, unrealistic, or zero-risk financial returns.',
  },
  {
    id: 'ai_voice_family_emergency',
    category: 'AI Voice / Family Emergency Impersonation',
    taxonomyModule: 'F. AI-Powered Scams',
    label: 'Urgent emergency money request claiming altered voice or new number',
    severity: 44,
    patterns: [
      /\b(voice\s+sounds?\s+(weird|strange)|mic\s+is\s+broken|bad\s+cold|lost\s+my\s+phone|new\s+whatsapp\s+number)\b.{0,65}\b(hospital|accident|police|gift\s+cards?|transfer|upi|send\s+rs)\b/i,
      /\b(hospital\s+emergency|minor\s+car\s+accident|stuck\s+in\s+a\s+confidential)\b.{0,50}\b(send|transfer|buy.*gift\s+cards?|stranger'?s\s+upi)\b/i,
    ],
    explanation: 'Combines an excuse for an altered voice or unknown number with an urgent demand for money or gift cards—a common AI voice-cloning or impersonation script.',
  },
  {
    id: 'fake_parcel_utility_threat',
    category: 'Fake Parcel, E-Challan & Utility Threat',
    taxonomyModule: 'G. Online Marketplace',
    label: 'Urgent parcel redelivery fee, power disconnection, or traffic fine link',
    severity: 28,
    patterns: [
      /\b(electricity\s+bill|power\s+connection\s+will\s+be\s+disconnected|redelivery\s+fee|incomplete\s+address|e-challan|traffic\s+fine)\b/i,
      /(बिजली\s+कनेक्शन|बिजली\s+बिल)/i,
      /(ಪಾರ್ಸೆಲ್\s+ವಿಳಾಸ\s+ತಪ್ಪಾಗಿದೆ)/i,
    ],
    explanation: 'Creates artificial panic around utility disconnection, parcel delivery fees, or overdue fines.',
  },
  {
    id: 'urgency_pressure_cue',
    category: 'Psychological Urgency',
    taxonomyModule: 'E. Social Engineering',
    label: 'High-pressure urgency or immediate deadline language',
    severity: 14,
    requiresContext: true,
    patterns: [
      /\b(immediately|within\s+\d+\s+hours?|tonight\s+at|urgent|act\s+now|expires?\s+today|right\s+now)\b/i,
      /(तुरंत|अभी|आज\s+रात)/i,
      /(ತಕ್ಷಣ|ಇಂದೇ)/i,
    ],
    explanation: 'Applies time pressure designed to discourage careful verification.',
  },
  {
    id: 'impersonation_authority_cue',
    category: 'Authority / Brand Impersonation',
    taxonomyModule: 'E. Social Engineering',
    label: 'Claims to represent bank, government, or customer care without verified context',
    severity: 16,
    requiresContext: true,
    patterns: [
      /\b(calling\s+from\s+(sbi|hdfc|icici|axis|rbi|bank|customer\s+care)|bank\s+verification\s+(desk|officer)|company\s+ceo|hr\s+director)\b/i,
      /(मैं.*पुलिस\s+से|बैंक\s+अधिकारी|कस्टमर\s+केयर)/i,
    ],
    explanation: 'Claims authority as a bank, executive, support agent, or government official.',
  },
];

export function hasLegitimateAdvisory(text: string): boolean {
  return LEGITIMATE_ADVISORY_PATTERNS.some((pattern) => pattern.test(text));
}

export function runRuleEngine(text: string): {
  matches: RuleMatch[];
  advisoryDetected: boolean;
} {
  const normalized = text.trim();
  if (!normalized) {
    return { matches: [], advisoryDetected: false };
  }

  const advisoryDetected = hasLegitimateAdvisory(normalized);
  const rawMatches: RuleMatch[] = [];

  for (const rule of SCAM_RULES) {
    if (rule.negativeGuard && rule.negativeGuard.some((g) => g.test(normalized))) {
      continue;
    }

    const evidence: string[] = [];
    for (const pattern of rule.patterns) {
      const m = normalized.match(pattern);
      if (m && m[0]) {
        const snippet = m[0].trim().slice(0, 90);
        if (!evidence.includes(snippet)) {
          evidence.push(snippet);
        }
      }
    }

    if (evidence.length > 0) {
      rawMatches.push({
        id: rule.id,
        category: rule.category,
        taxonomyModule: rule.taxonomyModule,
        label: rule.label,
        severity: rule.severity,
        evidence,
        explanation: rule.explanation,
        criticalSafety: rule.criticalSafety,
      });
    }
  }

  // Context-aware filtering: standalone urgency or authority cues without any substantive
  // fraud mechanism should stay mild rather than blindly flagging legitimate reminders.
  const substantiveCount = rawMatches.filter((m) => !SCAM_RULES.find((r) => r.id === m.id)?.requiresContext).length;
  const matches = rawMatches.map((m) => {
    const def = SCAM_RULES.find((r) => r.id === m.id);
    if (def?.requiresContext && substantiveCount === 0) {
      return { ...m, severity: Math.min(m.severity, 10) };
    }
    return m;
  });

  return { matches, advisoryDetected };
}
