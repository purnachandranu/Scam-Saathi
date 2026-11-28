import type { LanguageCode, Verdict } from './types.ts';

export const LANGUAGE_LABELS: Record<LanguageCode, 'English' | 'Hindi' | 'Kannada'> = {
  en: 'English',
  hi: 'Hindi',
  kn: 'Kannada',
};

export const LANGUAGE_NATIVE_NAMES: Record<LanguageCode, string> = {
  en: 'English',
  hi: 'हिन्दी (Hindi)',
  kn: 'ಕನ್ನಡ (Kannada)',
};

export const SPEECH_LANG_CODES: Record<LanguageCode, string> = {
  en: 'en-IN',
  hi: 'hi-IN',
  kn: 'kn-IN',
};

export interface UiStrings {
  brandName: string;
  navOverview: string;
  navCheck: string;
  navGuard: string;
  navGuide: string;
  navEvaluation: string;
  navPrivacy: string;
  ctaCheckNow: string;
  heroTitle: string;
  heroSubtitle: string;
  heroStartCheck: string;
  heroStartGuard: string;
  checkModeTitle: string;
  checkModeSubtitle: string;
  tabMessage: string;
  tabUrl: string;
  tabScreenshot: string;
  analyzeButton: string;
  clearButton: string;
  simpleModeLabel: string;
  detailedModeLabel: string;
  listenWarning: string;
  stopVoice: string;
  voiceNotSupported: string;
  guardTitle: string;
  guardSubtitle: string;
  activateGuard: string;
  deactivateGuard: string;
  verdictLabels: Record<Verdict, string>;
  simpleWarnings: Record<Verdict, string>;
  otpCallWarning: string;
  otpCallAction: string;
  safeActionByVerdict: Record<Verdict, string>;
  reportingInfo: string;
  limitationsText: string;
}

export const UI_STRINGS: Record<LanguageCode, UiStrings> = {
  en: {
    brandName: 'ScamShield',
    navOverview: 'Overview',
    navCheck: 'Check Mode',
    navGuard: 'Guard Mode',
    navGuide: 'Scam Guide',
    navEvaluation: 'Evaluation',
    navPrivacy: 'Privacy',
    ctaCheckNow: 'Check Now',
    heroTitle: 'Context-aware protection against OTP, UPI, and impersonation scams.',
    heroSubtitle:
      'ScamShield combines explainable rules, URL inspection, lightweight ML, and live call-context signals in English, Hindi, and Kannada—without storing your OTPs or private messages.',
    heroStartCheck: 'Open Check Mode',
    heroStartGuard: 'Launch Guard Mode',
    checkModeTitle: 'Check suspicious messages, links, or screenshots',
    checkModeSubtitle:
      'Submit SMS, WhatsApp, email, call transcripts, payment requests, or links for an explainable risk assessment.',
    tabMessage: 'Message & Transcript',
    tabUrl: 'URL Checker',
    tabScreenshot: 'Screenshot Checker',
    analyzeButton: 'Analyze Risk',
    clearButton: 'Clear',
    simpleModeLabel: 'Simple Mode',
    detailedModeLabel: 'Detailed Mode',
    listenWarning: 'Listen to Voice Warning',
    stopVoice: 'Stop Voice',
    voiceNotSupported: 'Voice output is unavailable in this browser; please read the warning above.',
    guardTitle: 'Guard Mode: OTP & Call Context Simulation',
    guardSubtitle:
      'Demonstrates real-time protection when a phone call, OTP arrival, screen-share request, or UPI approval happens together. Safe synthetic simulation only.',
    activateGuard: 'Activate Guard Mode',
    deactivateGuard: 'Pause Guard Mode',
    verdictLabels: {
      'HIGH RISK': 'HIGH RISK',
      CAUTION: 'CAUTION',
      'LOW RISK': 'LOW RISK',
      UNKNOWN: 'UNKNOWN',
    },
    simpleWarnings: {
      'HIGH RISK': 'STOP! This may be a scam. Do not share your code or send money.',
      CAUTION: 'Be careful. Check this carefully before you continue.',
      'LOW RISK': 'No major warning signs detected. Verify before you act.',
      UNKNOWN: "We couldn't check this properly. Please verify with someone you trust.",
    },
    otpCallWarning:
      'STOP! Someone may be trying to trick you into sharing your security code. Never share an OTP with a caller. End the call and contact your bank using its official number.',
    otpCallAction: 'End the call now and dial your bank official helpline',
    safeActionByVerdict: {
      'HIGH RISK': 'Do not share OTP, PIN, or money. End the interaction and contact the organization using its official number.',
      CAUTION: 'Pause and verify independently using the official app, website, or printed number on your bank card.',
      'LOW RISK': 'No major scam indicators found, but still verify the sender before sharing personal details or paying.',
      UNKNOWN: 'Not enough clear evidence. Verify directly through a trusted person or official channel before acting.',
    },
    reportingInfo: 'If targeted or defrauded in India, call 1930 (Cyber Crime Helpline) or report at cybercrime.gov.in.',
    limitationsText:
      'Risk scores are heuristic indicators, not probabilities. ScamShield cannot guarantee 100% fraud prevention and marks unclear inputs as CAUTION or UNKNOWN.',
  },
  hi: {
    brandName: 'ScamShield',
    navOverview: 'अवलोकन',
    navCheck: 'जाँच मोड',
    navGuard: 'गार्ड मोड',
    navGuide: 'धोखाधड़ी गाइड',
    navEvaluation: 'मूल्यांकन',
    navPrivacy: 'गोपनीयता',
    ctaCheckNow: 'अभी जाँचें',
    heroTitle: 'OTP, UPI और नकली पहचान वाले स्कैम से संदर्भ-आधारित सुरक्षा।',
    heroSubtitle:
      'ScamShield नियम-आधारित जाँच, लिंक विश्लेषण, हल्का ML मॉडल और कॉल-संदर्भ संकेतों को हिंदी, कन्नड़ और अंग्रेज़ी में जोड़ता है—बिना आपका OTP या निजी संदेश सेव किए।',
    heroStartCheck: 'जाँच मोड खोलें',
    heroStartGuard: 'गार्ड मोड शुरू करें',
    checkModeTitle: 'संदिग्ध संदेश, लिंक या स्क्रीनशॉट की जाँच करें',
    checkModeSubtitle:
      'SMS, WhatsApp, ईमेल, कॉल ट्रांसक्रिप्ट, पेमेंट रिक्वेस्ट या लिंक डालकर जोखिम की जाँच करें।',
    tabMessage: 'संदेश और कॉल टेक्स्ट',
    tabUrl: 'URL / लिंक जाँच',
    tabScreenshot: 'स्क्रीनशॉट जाँच',
    analyzeButton: 'जोखिम जाँचें',
    clearButton: 'साफ़ करें',
    simpleModeLabel: 'सरल मोड',
    detailedModeLabel: 'विस्तृत मोड',
    listenWarning: 'आवाज़ में चेतावनी सुनें',
    stopVoice: 'आवाज़ रोकें',
    voiceNotSupported: 'इस ब्राउज़र में आवाज़ उपलब्ध नहीं है; कृपया ऊपर दी गई चेतावनी पढ़ें।',
    guardTitle: 'गार्ड मोड: OTP और कॉल संदर्भ सिमुलेशन',
    guardSubtitle:
      'दिखाता है कि कॉल के दौरान OTP आने, स्क्रीन-शेयर या UPI अप्रूवल मांगने पर ScamShield कैसे चेतावनी देता है। यह सुरक्षित सिमुलेशन है।',
    activateGuard: 'गार्ड मोड चालू करें',
    deactivateGuard: 'गार्ड मोड रोकें',
    verdictLabels: {
      'HIGH RISK': 'उच्च जोखिम (HIGH RISK)',
      CAUTION: 'सावधान (CAUTION)',
      'LOW RISK': 'कम जोखिम (LOW RISK)',
      UNKNOWN: 'अस्पष्ट (UNKNOWN)',
    },
    simpleWarnings: {
      'HIGH RISK': 'रुकें! यह धोखाधड़ी हो सकती है। अपना OTP, पिन या पैसे साझा न करें।',
      CAUTION: 'सावधान रहें। आगे बढ़ने से पहले इसकी अच्छी तरह जाँच करें।',
      'LOW RISK': 'कोई बड़ा खतरा नहीं दिखा, फिर भी कार्रवाई से पहले सत्यापन करें।',
      UNKNOWN: 'हम इसकी पूरी जाँच नहीं कर सके। कृपया किसी भरोसेमंद व्यक्ति से पूछें।',
    },
    otpCallWarning:
      'रुकें! कोई व्यक्ति आपसे आपका सुरक्षा कोड (OTP) लेने की कोशिश कर सकता है। कॉल करने वाले को कभी OTP न बताएं। तुरंत कॉल काटें और बैंक के आधिकारिक नंबर पर संपर्क करें।',
    otpCallAction: 'तुरंत कॉल काटें और बैंक के आधिकारिक नंबर पर बात करें',
    safeActionByVerdict: {
      'HIGH RISK': 'OTP, पिन या पैसे न भेजें। बातचीत बंद करें और संस्था के आधिकारिक नंबर या ऐप से संपर्क करें।',
      CAUTION: 'रुकें और आधिकारिक बैंक ऐप, वेबसाइट या कार्ड के पीछे लिखे नंबर से पुष्टि करें।',
      'LOW RISK': 'कोई बड़ा धोखाधड़ी संकेत नहीं मिला, लेकिन किसी भी भुगतान से पहले स्वयं पुष्टि करें।',
      UNKNOWN: 'पर्याप्त जानकारी नहीं है। किसी विश्वसनीय व्यक्ति या आधिकारिक स्रोत से जाँच करें।',
    },
    reportingInfo: 'भारत में साइबर धोखाधड़ी की रिपोर्ट के लिए 1930 पर कॉल करें या cybercrime.gov.in पर शिकायत दर्ज करें।',
    limitationsText:
      'जोखिम स्कोर केवल सुरक्षा संकेतक है, सटीक संभावना नहीं। अस्पष्ट मामलों को ScamShield सावधान या अस्पष्ट मानता है।',
  },
  kn: {
    brandName: 'ScamShield',
    navOverview: 'ಮುಖಪುಟ',
    navCheck: 'ತಪಾಸಣೆ ಮೋಡ್',
    navGuard: 'ಗಾರ್ಡ್ ಮೋಡ್',
    navGuide: 'ವಂಚನೆ ಮಾರ್ಗದರ್ಶಿ',
    navEvaluation: 'ಮೌಲ್ಯಮಾಪನ',
    navPrivacy: 'ಗೌಪ್ಯತೆ',
    ctaCheckNow: 'ಈಗ ಪರಿಶೀಲಿಸಿ',
    heroTitle: 'OTP, UPI ಮತ್ತು ನಕಲಿ ಗುರುತಿನ ವಂಚನೆಗಳಿಂದ ಸಂದರ್ಭ-ಆಧಾರಿತ ರಕ್ಷಣೆ.',
    heroSubtitle:
      'ScamShield ನಿಯಮಗಳು, ಲಿಂಕ್ ತಪಾಸಣೆ, ಹಗುರ ML ಮತ್ತು ಕರೆ-ಸಂದರ್ಭ ಸಂಕೇತಗಳನ್ನು ಕನ್ನಡ, ಹಿಂದಿ ಮತ್ತು ಇಂಗ್ಲಿಷ್‌ನಲ್ಲಿ ಸಂಯೋಜಿಸುತ್ತದೆ—ನಿಮ್ಮ OTP ಅಥವಾ ಖಾಸಗಿ ಸಂದೇಶಗಳನ್ನು ಸಂಗ್ರಹಿಸದೆ.',
    heroStartCheck: 'ತಪಾಸಣೆ ಮೋಡ್ ತೆರೆಯಿರಿ',
    heroStartGuard: 'ಗಾರ್ಡ್ ಮೋಡ್ ಪ್ರಾರಂಭಿಸಿ',
    checkModeTitle: 'ಅನುಮಾನಾಸ್ಪದ ಸಂದೇಶ, ಲಿಂಕ್ ಅಥವಾ ಸ್ಕ್ರೀನ್‌ಶಾಟ್ ಪರಿಶೀಲಿಸಿ',
    checkModeSubtitle:
      'SMS, WhatsApp, ಇಮೇಲ್, ಕರೆ ವಿವರ, ಪೇಮೆಂಟ್ ವಿನಂತಿ ಅಥವಾ ಲಿಂಕ್ ನೀಡಿ ಅಪಾಯವನ್ನು ಪರಿಶೀಲಿಸಿ.',
    tabMessage: 'ಸಂದೇಶ ಮತ್ತು ಕರೆ ಪಠ್ಯ',
    tabUrl: 'URL / ಲಿಂಕ್ ತಪಾಸಣೆ',
    tabScreenshot: 'ಸ್ಕ್ರೀನ್‌ಶಾಟ್ ತಪಾಸಣೆ',
    analyzeButton: 'ಅಪಾಯ ಪರಿಶೀಲಿಸಿ',
    clearButton: 'ತೆರವುಗೊಳಿಸಿ',
    simpleModeLabel: 'ಸರಳ ಮೋಡ್',
    detailedModeLabel: 'ವಿವರವಾದ ಮೋಡ್',
    listenWarning: 'ಧ್ವನಿ ಎಚ್ಚರಿಕೆ ಕೇಳಿ',
    stopVoice: 'ಧ್ವನಿ ನಿಲ್ಲಿಸಿ',
    voiceNotSupported: 'ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಸೌಲಭ್ಯ ಲಭ್ಯವಿಲ್ಲ; ದಯವಿಟ್ಟು ಮೇಲಿನ ಎಚ್ಚರಿಕೆಯನ್ನು ಓದಿ.',
    guardTitle: 'ಗಾರ್ಡ್ ಮೋಡ್: OTP ಮತ್ತು ಕರೆ ಸಂದರ್ಭ ಸಿಮ್ಯುಲೇಶನ್',
    guardSubtitle:
      'ಫೋನ್ ಕರೆಯ ಸಮಯದಲ್ಲಿ OTP ಬಂದಾಗ, ಸ್ಕ್ರೀನ್ ಶೇರ್ ಅಥವಾ UPI ಅನುಮೋದನೆ ಕೇಳಿದಾಗ ScamShield ಹೇಗೆ ಎಚ್ಚರಿಸುತ್ತದೆ ಎಂಬುದನ್ನು ತೋರಿಸುತ್ತದೆ.',
    activateGuard: 'ಗಾರ್ಡ್ ಮೋಡ್ ಸಕ್ರಿಯಗೊಳಿಸಿ',
    deactivateGuard: 'ಗಾರ್ಡ್ ಮೋಡ್ ವಿರಾಮಗೊಳಿಸಿ',
    verdictLabels: {
      'HIGH RISK': 'ಹೆಚ್ಚಿನ ಅಪಾಯ (HIGH RISK)',
      CAUTION: 'ಎಚ್ಚರಿಕೆ (CAUTION)',
      'LOW RISK': 'ಕಡಿಮೆ ಅಪಾಯ (LOW RISK)',
      UNKNOWN: 'ಅಸ್ಪಷ್ಟ (UNKNOWN)',
    },
    simpleWarnings: {
      'HIGH RISK': 'ನಿಲ್ಲಿಸಿ! ಇದು ವಂಚನೆಯಾಗಿರಬಹುದು. ನಿಮ್ಮ OTP, ಪಿನ್ ಅಥವಾ ಹಣವನ್ನು ಹಂಚಿಕೊಳ್ಳಬೇಡಿ.',
      CAUTION: 'ಎಚ್ಚರಿಕೆಯಿಂದಿರಿ. ಮುಂದುವರಿಯುವ ಮೊದಲು ಇದನ್ನು ಸರಿಯಾಗಿ ಪರಿಶೀಲಿಸಿ.',
      'LOW RISK': 'ದೊಡ್ಡ ಅಪಾಯದ ಸಂಕೇತಗಳು ಕಂಡುಬಂದಿಲ್ಲ. ಕ್ರಮ ಕೈಗೊಳ್ಳುವ ಮೊದಲು ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.',
      UNKNOWN: 'ಇದನ್ನು ಸರಿಯಾಗಿ ಪರಿಶೀಲಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ. ದಯವಿಟ್ಟು ನಂಬಿಕಸ್ಥರೊಂದಿಗೆ ಪರಿಶೀಲಿಸಿ.',
    },
    otpCallWarning:
      'ನಿಲ್ಲಿಸಿ! ಯಾರೋ ನಿಮ್ಮ ಸುರಕ್ಷತಾ ಕೋಡ್ (OTP) ಪಡೆಯಲು ಮೋಸ ಮಾಡುತ್ತಿರಬಹುದು. ಕರೆ ಮಾಡಿದವರಿಗೆ ಎಂದಿಗೂ OTP ಹೇಳಬೇಡಿ. ತಕ್ಷಣ ಕರೆ ಕಡಿತಗೊಳಿಸಿ ಮತ್ತು ಬ್ಯಾಂಕಿನ ಅಧಿಕೃತ ಸಂಖ್ಯೆಗೆ ಕರೆ ಮಾಡಿ.',
    otpCallAction: 'ಈಗಲೇ ಕರೆ ಕಡಿತಗೊಳಿಸಿ ಮತ್ತು ಬ್ಯಾಂಕ್ ಅಧಿಕೃತ ಸಂಖ್ಯೆಗೆ ಕರೆ ಮಾಡಿ',
    safeActionByVerdict: {
      'HIGH RISK': 'OTP, ಪಿನ್ ಅಥವಾ ಹಣವನ್ನು ಹಂಚಿಕೊಳ್ಳಬೇಡಿ. ಕರೆ/ಸಂಪರ್ಕವನ್ನು ನಿಲ್ಲಿಸಿ ಅಧಿಕೃತ ಬ್ಯಾಂಕ್ ಸಂಖ್ಯೆಯನ್ನು ಸಂಪರ್ಕಿಸಿ.',
      CAUTION: 'ತಾಳಿರಿ ಮತ್ತು ಅಧಿಕೃತ ಆ್ಯಪ್, ವೆಬ್‌ಸೈಟ್ ಅಥವಾ ನಿಮ್ಮ ಬ್ಯಾಂಕ್ ಕಾರ್ಡ್‌ನಲ್ಲಿರುವ ಸಂಖ್ಯೆಯ ಮೂಲಕ ಪರಿಶೀಲಿಸಿ.',
      'LOW RISK': 'ಪ್ರಮುಖ ವಂಚನೆ ಲಕ್ಷಣಗಳು ಕಂಡುಬಂದಿಲ್ಲ, ಆದರೂ ಹಣ ಪಾವತಿಸುವ ಮೊದಲು ಕಳುಹಿಸಿದವರನ್ನು ಖಚಿತಪಡಿಸಿಕೊಳ್ಳಿ.',
      UNKNOWN: 'ಸ್ಪಷ್ಟ ಪುರಾವೆ ಇಲ್ಲ. ಮುಂದುವರಿಯುವ ಮೊದಲು ನಂಬಿಕಸ್ಥ ವ್ಯಕ್ತಿ ಅಥವಾ ಅಧಿಕೃತ ಚಾನೆಲ್ ಮೂಲಕ ಪರಿಶೀಲಿಸಿ.',
    },
    reportingInfo: 'ಸೈಬರ್ ವಂಚನೆ ದೂರು ನೀಡಲು ಭಾರತದಲ್ಲಿ 1930 ಕ್ಕೆ ಕರೆ ಮಾಡಿ ಅಥವಾ cybercrime.gov.in ನಲ್ಲಿ ವರದಿ ಮಾಡಿ.',
    limitationsText:
      'ಅಪಾಯದ ಅಂಕವು ಅಂದಾಜು ಸೂಚನೆಯೇ ಹೊರತು ನಿಖರ ಸಂಭವನೀಯತೆಯಲ್ಲ. ಅಸ್ಪಷ್ಟ ಪ್ರಕರಣಗಳನ್ನು ScamShield ಎಚ್ಚರಿಕೆ ಅಥವಾ ಅಸ್ಪಷ್ಟ ಎಂದು ಗುರುತಿಸುತ್ತದೆ.',
  },
};

export function translateExplanation(
  lang: LanguageCode,
  verdict: Verdict,
  category: string,
  indicators: string[],
  isOtpCallContext: boolean
): { explanation: string; recommendedAction: string; simpleWarning: string } {
  const ui = UI_STRINGS[lang];
  if (isOtpCallContext) {
    return {
      explanation: ui.otpCallWarning,
      recommendedAction: ui.otpCallAction,
      simpleWarning: ui.otpCallWarning,
    };
  }

  if (lang === 'hi') {
    const indText =
      indicators.length > 0
        ? `पाए गए संकेत: ${indicators.slice(0, 3).join(', ')}।`
        : 'कोई स्पष्ट उच्च-जोखिम पैटर्न नहीं मिला।';
    const explanation =
      verdict === 'HIGH RISK'
        ? `श्रेणी "${category}" से जुड़े मजबूत धोखाधड़ी संकेत मिले हैं। ${indText}`
        : verdict === 'CAUTION'
        ? `इस संदेश या लिंक में सावधानी बरतने योग्य संकेत हैं (${category})। ${indText}`
        : verdict === 'UNKNOWN'
        ? 'संदेश बहुत छोटा या अस्पष्ट है, इसलिए बिना जाँच के इसे सुरक्षित नहीं माना जा सकता।'
        : 'कोई बड़ा धोखाधड़ी संकेत नहीं मिला, फिर भी आधिकारिक स्रोत से पुष्टि करना सुरक्षित रहता है।';
    return {
      explanation,
      recommendedAction: ui.safeActionByVerdict[verdict],
      simpleWarning: ui.simpleWarnings[verdict],
    };
  }

  if (lang === 'kn') {
    const indText =
      indicators.length > 0
        ? `ಕಂಡುಬಂದ ಸಂಕೇತಗಳು: ${indicators.slice(0, 3).join(', ')}.`
        : 'ಯಾವುದೇ ಪ್ರಮುಖ ಅಪಾಯದ ಸಂಕೇತಗಳು ಕಂಡುಬಂದಿಲ್ಲ.';
    const explanation =
      verdict === 'HIGH RISK'
        ? `"${category}" ವರ್ಗಕ್ಕೆ ಸಂಬಂಧಿಸಿದ ಬಲವಾದ ವಂಚನೆ ಸಂಕೇತಗಳು ಕಂಡುಬಂದಿವೆ. ${indText}`
        : verdict === 'CAUTION'
        ? `ಈ ಸಂದೇಶ ಅಥವಾ ಲಿಂಕ್‌ನಲ್ಲಿ ಎಚ್ಚರಿಕೆ ವಹಿಸಬೇಕಾದ ಅಂಶಗಳಿವೆ (${category}). ${indText}`
        : verdict === 'UNKNOWN'
        ? 'ಮಾಹಿತಿ ಅಪೂರ್ಣ ಅಥವಾ ಅಸ್ಪಷ್ಟವಾಗಿದೆ; ಆದ್ದರಿಂದ ಇದನ್ನು ಸುರಕ್ಷಿತವೆಂದು ಭಾವಿಸಬೇಡಿ.'
        : 'ದೊಡ್ಡ ವಂಚನೆ ಲಕ್ಷಣಗಳು ಕಂಡುಬಂದಿಲ್ಲ, ಆದರೂ ಅಧಿಕೃತ ಮೂಲದಿಂದ ಪರಿಶೀಲಿಸಿ.';
    return {
      explanation,
      recommendedAction: ui.safeActionByVerdict[verdict],
      simpleWarning: ui.simpleWarnings[verdict],
    };
  }

  const indText =
    indicators.length > 0
      ? `Triggered signals: ${indicators.slice(0, 3).join('; ')}.`
      : 'No strong scam patterns matched.';
  const explanation =
    verdict === 'HIGH RISK'
      ? `Multiple high-risk indicators align with ${category}. ${indText}`
      : verdict === 'CAUTION'
      ? `Suspicious or unverifiable patterns detected under ${category}. ${indText}`
      : verdict === 'UNKNOWN'
      ? 'Insufficient or ambiguous context to assess reliably. ScamShield avoids guessing safe when evidence is sparse.'
      : `No major scam indicators detected, though legitimate-looking texts can still be spoofed. ${indText}`;

  return {
    explanation,
    recommendedAction: ui.safeActionByVerdict[verdict],
    simpleWarning: ui.simpleWarnings[verdict],
  };
}
