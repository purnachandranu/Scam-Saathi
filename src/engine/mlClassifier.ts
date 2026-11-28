import { loadScamDataset } from './datasetLoader.ts';
import type { DatasetSample, MlLabel, MlPrediction } from './types.ts';

const DATASET = loadScamDataset();

const STOP_WORDS = new Set([
  'the',
  'is',
  'are',
  'was',
  'to',
  'of',
  'in',
  'on',
  'for',
  'and',
  'or',
  'a',
  'an',
  'your',
  'you',
  'this',
  'that',
  'with',
  'from',
  'by',
  'at',
  'it',
  'be',
]);

/**
 * Tokenizes English, Hindi (Devanagari), Kannada, and alphanumeric tokens
 * into word unigrams + bigrams + 4-char subword n-grams for multilingual robustness.
 */
export function tokenizeText(text: string): string[] {
  const cleaned = text
    .toLowerCase()
    .replace(/https?:\/\/[^\s]+/g, ' __url__ ')
    .replace(/\b\d{6}\b/g, ' __sixdigit__ ')
    .replace(/[^\p{L}\p{N}\s_]/gu, ' ')
    .trim();

  const rawWords = cleaned.split(/\s+/).filter((w) => w.length >= 2 && !STOP_WORDS.has(w));
  const tokens: string[] = [];

  for (let i = 0; i < rawWords.length; i++) {
    const w = rawWords[i];
    tokens.push(`w:${w}`);
    if (i + 1 < rawWords.length) {
      tokens.push(`b:${w}_${rawWords[i + 1]}`);
    }
    if (w.length >= 5 && !w.startsWith('__')) {
      for (let c = 0; c <= w.length - 4; c++) {
        tokens.push(`c:${w.slice(c, c + 4)}`);
      }
    }
  }

  return tokens;
}

class TfidfMultinomialClassifier {
  private vocab: Map<string, number> = new Map();
  private idf: number[] = [];
  private classPriors: Map<MlLabel, number> = new Map();
  private classTokenLogProbs: Map<MlLabel, number[]> = new Map();
  private classes: MlLabel[] = [];
  private trained = false;

  constructor(samples: DatasetSample[]) {
    this.train(samples);
  }

  public isTrained(): boolean {
    return this.trained;
  }

  public getVocabularySize(): number {
    return this.vocab.size;
  }

  private train(samples: DatasetSample[]): void {
    const trainSamples = samples.filter((s) => s.split === 'train');
    if (trainSamples.length === 0) {
      this.trained = false;
      return;
    }

    const docFreq = new Map<string, number>();
    const tokenizedDocs = trainSamples.map((s) => {
      const toks = tokenizeText(`${s.text} ${s.url ?? ''}`);
      const uniq = new Set(toks);
      for (const t of uniq) {
        docFreq.set(t, (docFreq.get(t) ?? 0) + 1);
      }
      return { label: s.ml_category, toks };
    });

    let idx = 0;
    for (const [term] of docFreq.entries()) {
      this.vocab.set(term, idx++);
    }

    const nDocs = trainSamples.length;
    this.idf = new Array(this.vocab.size).fill(1);
    for (const [term, termIdx] of this.vocab.entries()) {
      const df = docFreq.get(term) ?? 1;
      this.idf[termIdx] = Math.log((1 + nDocs) / (1 + df)) + 1;
    }

    const labelCounts = new Map<MlLabel, number>();
    const classFeatureTotals = new Map<MlLabel, number[]>();
    const classTotalWeight = new Map<MlLabel, number>();

    for (const doc of tokenizedDocs) {
      labelCounts.set(doc.label, (labelCounts.get(doc.label) ?? 0) + 1);
      if (!classFeatureTotals.has(doc.label)) {
        classFeatureTotals.set(doc.label, new Array(this.vocab.size).fill(0));
        classTotalWeight.set(doc.label, 0);
      }

      const vec = classFeatureTotals.get(doc.label)!;
      const tfCounts = new Map<number, number>();
      for (const t of doc.toks) {
        const tIdx = this.vocab.get(t);
        if (tIdx !== undefined) {
          tfCounts.set(tIdx, (tfCounts.get(tIdx) ?? 0) + 1);
        }
      }

      let docWeightSum = 0;
      for (const [tIdx, count] of tfCounts.entries()) {
        const tfidf = (1 + Math.log(count)) * this.idf[tIdx];
        vec[tIdx] += tfidf;
        docWeightSum += tfidf;
      }
      classTotalWeight.set(doc.label, (classTotalWeight.get(doc.label) ?? 0) + docWeightSum);
    }

    this.classes = Array.from(labelCounts.keys());
    const alpha = 0.5; // Laplace smoothing
    const vocabSize = this.vocab.size;

    for (const cls of this.classes) {
      this.classPriors.set(cls, Math.log((labelCounts.get(cls) ?? 1) / nDocs));
      const vec = classFeatureTotals.get(cls)!;
      const denom = (classTotalWeight.get(cls) ?? 0) + alpha * vocabSize;
      const logProbs = new Array(vocabSize);
      for (let i = 0; i < vocabSize; i++) {
        logProbs[i] = Math.log((vec[i] + alpha) / denom);
      }
      this.classTokenLogProbs.set(cls, logProbs);
    }

    this.trained = true;
  }

  public predict(text: string): MlPrediction {
    if (!this.trained || !text.trim()) {
      return {
        available: this.trained,
        label: 'Unknown',
        confidenceScore: 0,
        margin: 0,
        topScores: [],
        fallbackUsed: true,
        note: 'Insufficient text for TF-IDF classifier; using safe rule and context fallback.',
      };
    }

    const toks = tokenizeText(text);
    const matchedIdxWeights = new Map<number, number>();
    let matchedTokenCount = 0;

    for (const t of toks) {
      const tIdx = this.vocab.get(t);
      if (tIdx !== undefined) {
        matchedTokenCount++;
        matchedIdxWeights.set(tIdx, (matchedIdxWeights.get(tIdx) ?? 0) + 1);
      }
    }

    if (matchedTokenCount < 2) {
      return {
        available: true,
        label: 'Unknown',
        confidenceScore: 0.15,
        margin: 0,
        topScores: [],
        fallbackUsed: true,
        note: 'Input contains too few known vocabulary features; deferring to rule/context heuristics and uncertainty handling.',
      };
    }

    const logScores: Array<{ label: MlLabel; rawLog: number }> = [];
    for (const cls of this.classes) {
      let score = this.classPriors.get(cls) ?? -10;
      const logProbs = this.classTokenLogProbs.get(cls)!;
      for (const [tIdx, count] of matchedIdxWeights.entries()) {
        const tfidf = (1 + Math.log(count)) * this.idf[tIdx];
        score += tfidf * logProbs[tIdx];
      }
      logScores.push({ label: cls, rawLog: score });
    }

    // Softmax normalization solely for relative ranking margin (NOT calibrated probability)
    const maxLog = Math.max(...logScores.map((s) => s.rawLog));
    const exps = logScores.map((s) => ({
      label: s.label,
      exp: Math.exp(Math.max(-30, s.rawLog - maxLog)),
    }));
    const expSum = exps.reduce((a, b) => a + b.exp, 0) || 1;

    const ranked = exps
      .map((e) => ({
        label: e.label,
        score: Number((e.exp / expSum).toFixed(4)),
      }))
      .sort((a, b) => b.score - a.score);

    const top = ranked[0];
    const second = ranked[1] ?? { label: 'Unknown' as MlLabel, score: 0 };
    const margin = Number((top.score - second.score).toFixed(4));

    if (margin < 0.08 && top.score < 0.4) {
      return {
        available: true,
        label: 'Unknown',
        confidenceScore: top.score,
        margin,
        topScores: ranked.slice(0, 3),
        fallbackUsed: true,
        note: 'ML margin between categories is low; returning Unknown so critical safety rules and context govern the verdict.',
      };
    }

    return {
      available: true,
      label: top.label,
      confidenceScore: top.score,
      margin,
      topScores: ranked.slice(0, 3),
      fallbackUsed: false,
      note: 'TF-IDF + Multinomial Naive Bayes relative class score (not a calibrated probability).',
    };
  }
}

export const mlClassifier = new TfidfMultinomialClassifier(DATASET);

export function classifyTextWithMl(text: string): MlPrediction {
  return mlClassifier.predict(text);
}
