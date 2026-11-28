# ScamShield — Architecture, ML Pipeline & Hackathon Presentation Guide

## 1. Hybrid Context-Aware Detection Architecture

ScamShield avoids relying on any single keyword list, dataset, or AI model. Every submission passes through four independent defensive stages before generating an explainable verdict:

1. **Rule-Based Indicator Engine (`src/engine/rules.ts`)**
   - Covers 16+ structured rule families across OTP disclosure, PIN/CVV requests, fake KYC urgency, digital-arrest coercion, secrecy/isolation demands, remote-access apps (`AnyDesk`, `TeamViewer`, `QuickSupport`), `.apk` sideloading, UPI collect/QR manipulation, task/job scams, money-mule recruitment, and AI voice family emergency scripts.
   - Supports English, Hindi (Devanagari), and Kannada (Kannada script), plus transliterated cues.
   - Uses **anti-false-positive advisory guards** so legitimate bank messages containing *"NEVER share this OTP with anyone"* are not mistakenly flagged as OTP-theft requests.

2. **Static URL Risk Analyzer (`src/engine/urlAnalyzer.ts`)**
   - Inspects URLs statically without visiting them or executing remote content.
   - Evaluates protocol (`HTTP` vs `HTTPS`—never claiming `HTTPS` guarantees legitimacy), raw IP hostnames, URL shorteners (`bit.ly`, `tinyurl.com`, `rb.gy`, etc.), `@` obfuscation, `xn--` punycode homographs, high-abuse TLDs (`.xyz`, `.top`, `.click`, `.info`), brand lookalikes (`sbi`, `hdfc`, `icici`, `parivahan`, `indiapost`, etc.), `.apk` paths, and visible-link vs actual-destination mismatches.

3. **Lightweight ML Classifier (`src/engine/mlClassifier.ts`)**
   - Pure TypeScript TF-IDF (word unigrams + bigrams + 4-char subword n-grams) + Multinomial Naive Bayes classifier trained exclusively on the `train` split of `datasets/scam_dataset.json`.
   - Includes a low-margin / out-of-vocabulary fallback returning `Unknown` so the system functions reliably even when text is sparse or novel.
   - Never acts as the sole decision-maker.

4. **Context-Aware Scoring & Safety Overrides (`src/engine/contextScoring.ts`)**
   - Combines rule severity, URL score, ML relative signal, and live/simulated interaction context (`activeCall`, `otpArrivedDuringCall`, `askedForOtp`, `askedForRemoteAccess`, `askedForPaymentApproval`, `askedForSecrecy`).
   - Enforces **Critical Safety Overrides**: explicit requests for OTP/PIN/remote-access or OTP-during-active-call threats cannot be downgraded to `LOW RISK` by a low ML score.
   - Enforces **Honest Uncertainty**: sparse or ambiguous inputs return `UNKNOWN` or `CAUTION` instead of falsely reassuring the user.
   - Redacts 4–8 digit verification codes (`[OTP-REDACTED]`) before echoing evidence.

## 2. Python Training & FastAPI Reference Pipeline

For teams presenting a companion Python ML workflow alongside this live TypeScript/Node deployment:

- Use `scikit-learn` `Pipeline([("tfidf", TfidfVectorizer(ngram_range=(1, 2), analyzer="char_wb")), ("clf", LogisticRegression(class_weight="balanced"))])` trained strictly on `split == "train"`.
- Evaluate strictly on `split == "test"` (checking zero duplicate text leakage between `train` and `test`).
- Never report heuristic `risk_score` (0–100) as a calibrated fraud probability.

## 3. Privacy & Security Guarantees

- Zero database storage of submitted SMS/WhatsApp messages, transcripts, or screenshots.
- No actual OTP digits are stored or displayed in simulation logs.
- No covert call recording or Android accessibility permission bypasses.
- Screenshot OCR requires explicit user consent before sending image bytes to the server.

## 4. Future Scope (Planned, Not Yet Implemented)

- Native Android Accessibility / Notification Listener integration with explicit user opt-in.
- Expanded Indian regional languages (Tamil, Telugu, Marathi, Bengali, Malayalam).
- Community-verified threat-intelligence feed integration.
- Optional opt-in Family Guardian alert notifications for senior citizens.
