import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import { analyzeHybrid, redactOtpDigits } from './src/engine/contextScoring.ts';
import { runEvaluationSuite } from './src/engine/evaluator.ts';
import { mlClassifier } from './src/engine/mlClassifier.ts';
import { SCAM_RULES } from './src/engine/rules.ts';
import type { AnalysisRequest, LanguageCode } from './src/engine/types.ts';
import { analyzeUrl } from './src/engine/urlAnalyzer.ts';

const app = express();
const PORT = Number(process.env.PORT || 3000);

app.use(express.json({ limit: '8mb' }));

function sanitizeLanguage(lang: unknown): LanguageCode {
  if (lang === 'hi' || lang === 'kn' || lang === 'en') {
    return lang;
  }
  return 'en';
}

app.get('/api/health', (_req, res) => {
  res.json({
    status: 'ok',
    rulesCount: SCAM_RULES.length,
    mlTrained: mlClassifier.isTrained(),
    mlVocabularySize: mlClassifier.getVocabularySize(),
    supportedLanguages: ['en', 'hi', 'kn'],
    privacyMode: 'zero-persistence',
  });
});

app.post('/api/analyze', (req, res) => {
  try {
    const body = req.body as AnalysisRequest;
    const text = typeof body?.text === 'string' ? body.text : '';
    const url = typeof body?.url === 'string' ? body.url : '';
    const visibleLinkText = typeof body?.visibleLinkText === 'string' ? body.visibleLinkText : undefined;

    if (!text.trim() && !url.trim() && !body?.context) {
      res.status(400).json({
        error: 'Please enter a message, URL, transcript, or payment detail to analyze.',
      });
      return;
    }

    const result = analyzeHybrid({
      text,
      url,
      visibleLinkText,
      language: sanitizeLanguage(body?.language),
      context: body?.context,
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Unexpected analysis error',
    });
  }
});

app.post('/api/analyze-url', (req, res) => {
  try {
    const url = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    const visibleLinkText =
      typeof req.body?.visibleLinkText === 'string' ? req.body.visibleLinkText.trim() : undefined;

    if (!url) {
      res.status(400).json({ error: 'Please provide a URL to inspect.' });
      return;
    }

    const report = analyzeUrl(url, visibleLinkText);
    const hybrid = analyzeHybrid({
      url,
      visibleLinkText,
      language: sanitizeLanguage(req.body?.language),
    });

    res.json({ report, hybrid });
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Failed to inspect URL',
    });
  }
});

app.post('/api/analyze-screenshot', async (req, res) => {
  try {
    const consentGranted = Boolean(req.body?.consentGranted);
    const manualText = typeof req.body?.manualText === 'string' ? req.body.manualText.trim() : '';
    const imageBase64 = typeof req.body?.imageBase64 === 'string' ? req.body.imageBase64.trim() : '';
    const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType : 'image/png';
    const language = sanitizeLanguage(req.body?.language);

    if (!consentGranted) {
      res.status(400).json({
        error: 'Privacy consent is required before extracting text from screenshots.',
      });
      return;
    }

    // If user pasted screenshot text manually without uploading an image, analyze locally
    if (!imageBase64 && manualText) {
      const result = analyzeHybrid({
        text: manualText,
        language,
        context: { channel: 'screenshot' },
      });
      res.json({
        extractedText: redactOtpDigits(manualText),
        extractionSource: 'Manual text fallback (local engine)',
        analysis: result,
      });
      return;
    }

    if (!imageBase64) {
      res.status(400).json({
        error: 'Please upload a screenshot image or paste the screenshot text below.',
      });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error:
          'Server-side screenshot OCR requires GEMINI_API_KEY in Secrets. You can paste the screenshot text in the manual text box below for instant offline analysis.',
      });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const cleanBase64 = imageBase64.replace(/^data:[^;]+;base64,/, '');
    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType,
              data: cleanBase64,
            },
          },
          {
            text: [
              'Transcribe all visible text, URLs, sender headers, UPI prompts, or remote-access app names from this screenshot accurately.',
              'IMPORTANT PRIVACY RULE: Replace any 4 to 8 digit OTP, PIN, or CVV numbers with [OTP-REDACTED].',
              'Return plain extracted text only, without inventing details not visible in the image.',
            ].join(' '),
          },
        ],
      },
    });

    const extracted = redactOtpDigits((response.text ?? '').trim());
    if (!extracted) {
      res.status(422).json({
        error: 'Could not read clear text from the screenshot. Try pasting the text manually.',
      });
      return;
    }

    const combinedText = manualText ? `${extracted}\n${manualText}` : extracted;
    const analysis = analyzeHybrid({
      text: combinedText,
      language,
      context: { channel: 'screenshot' },
    });

    res.json({
      extractedText: extracted,
      extractionSource: 'Server-side visual text extraction + Hybrid Engine',
      analysis,
    });
  } catch (err) {
    res.status(500).json({
      error:
        err instanceof Error
          ? err.message
          : 'Screenshot text extraction failed. Use manual text paste fallback.',
    });
  }
});

app.post('/api/transcribe-audio', async (req, res) => {
  try {
    const audioBase64 = typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64.trim() : '';
    const rawMimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim() : 'audio/webm';
    const normalizedMimeType = (rawMimeType.split(';')[0] || 'audio/webm').toLowerCase();
    const language = sanitizeLanguage(req.body?.language);

    if (!audioBase64) {
      res.status(400).json({
        error: 'Please record audio with your microphone or upload an audio file to transcribe.',
      });
      return;
    }

    if (!normalizedMimeType.startsWith('audio/')) {
      res.status(400).json({
        error: 'Unsupported file type. Please provide a valid audio recording or audio file.',
      });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error:
          'Server-side audio transcription requires GEMINI_API_KEY in Secrets. You can still type or paste the call transcript text directly.',
      });
      return;
    }

    const ai = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const cleanBase64 = audioBase64.replace(/^data:[^;]+;base64,/, '');
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-transcribe',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: normalizedMimeType,
              data: cleanBase64,
            },
          },
          {
            text: [
              'Transcribe this audio accurately in its spoken language (English, Hindi, Kannada, or regional mix).',
              'IMPORTANT PRIVACY RULE: Replace any 4 to 8 digit OTP, PIN, or CVV numbers with [OTP-REDACTED].',
              'Return only the verbatim transcript text without extra commentary.',
            ].join(' '),
          },
        ],
      },
    });

    const transcript = redactOtpDigits((response.text ?? '').trim());
    if (!transcript) {
      res.status(422).json({
        error: 'No clear speech was detected in the audio. Please try again or paste the transcript text directly.',
      });
      return;
    }

    const analysis = analyzeHybrid({
      text: transcript,
      language,
      context: {
        channel: 'call_transcript',
        unknownSender: true,
      },
    });

    res.json({
      transcript,
      transcriptionSource: 'Server-side Audio Transcription (gemini-3.5-transcribe) + Hybrid Engine',
      analysis,
    });
  } catch (err) {
    res.status(500).json({
      error:
        err instanceof Error
          ? err.message
          : 'Audio transcription failed. Please try again or type the message directly.',
    });
  }
});

app.post('/api/guard-simulate', (req, res) => {
  try {
    const language = sanitizeLanguage(req.body?.language);
    const activeCall = Boolean(req.body?.activeCall);
    const otpArrivedDuringCall = Boolean(req.body?.otpArrivedDuringCall);
    const askedForOtp = Boolean(req.body?.askedForOtp);
    const askedForRemoteAccess = Boolean(req.body?.askedForRemoteAccess);
    const askedForScreenShare = Boolean(req.body?.askedForScreenShare);
    const askedForPaymentApproval = Boolean(req.body?.askedForPaymentApproval);
    const askedForQrScan = Boolean(req.body?.askedForQrScan);
    const askedForSecrecy = Boolean(req.body?.askedForSecrecy);
    const callerClaim = typeof req.body?.callerClaim === 'string' ? req.body.callerClaim : '';
    const simulatedText = typeof req.body?.text === 'string' ? req.body.text : '';

    const result = analyzeHybrid({
      text: simulatedText,
      language,
      context: {
        activeCall,
        otpArrivedDuringCall,
        askedForOtp,
        askedForRemoteAccess,
        askedForScreenShare,
        askedForPaymentApproval,
        askedForQrScan,
        askedForSecrecy,
        callerClaim,
        unknownSender: true,
        channel: 'call_transcript',
      },
    });

    res.json(result);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Guard simulation error',
    });
  }
});

app.get('/api/evaluation', (_req, res) => {
  try {
    const report = runEvaluationSuite();
    res.json(report);
  } catch (err) {
    res.status(500).json({
      error: err instanceof Error ? err.message : 'Evaluation suite failed',
    });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found. Run npm run build.');
      }
    });
  }

  app.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    if (err && typeof err === 'object' && 'status' in err) {
      const status = Number((err as { status?: number }).status) || 400;
      const message =
        status === 413
          ? 'Uploaded file is too large (max 8MB). Please choose a smaller file or paste the text directly.'
          : 'Invalid JSON request payload.';
      res.status(status).json({ error: message });
      return;
    }
    next(err);
  });

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ScamShield server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
