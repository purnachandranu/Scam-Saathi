import type { UrlIndicator, UrlRiskReport, Verdict } from './types.ts';

const SHORTENER_DOMAINS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'rb.gy',
  'cutt.ly',
  'is.gd',
  'ow.ly',
  'shorturl.at',
  'tiny.cc',
  'rebrand.ly',
]);

const SUSPICIOUS_TLDS = new Set([
  'xyz',
  'top',
  'click',
  'tk',
  'ml',
  'ga',
  'cf',
  'gq',
  'loan',
  'buzz',
  'vip',
  'work',
  'info',
  'club',
]);

const TARGETED_BRANDS = [
  { brand: 'sbi', official: ['onlinesbi.sbi', 'sbi.co.in', 'bank.sbi'] },
  { brand: 'hdfc', official: ['hdfcbank.com', 'hdfc.com'] },
  { brand: 'icici', official: ['icicibank.com'] },
  { brand: 'axis', official: ['axisbank.com'] },
  { brand: 'rbi', official: ['rbi.org.in'] },
  { brand: 'uidai', official: ['uidai.gov.in'] },
  { brand: 'incometax', official: ['incometax.gov.in'] },
  { brand: 'parivahan', official: ['parivahan.gov.in'] },
  { brand: 'indiapost', official: ['indiapost.gov.in'] },
  { brand: 'bescom', official: ['bescom.karnataka.gov.in'] },
  { brand: 'paytm', official: ['paytm.com'] },
  { brand: 'phonepe', official: ['phonepe.com'] },
  { brand: 'npci', official: ['npci.org.in'] },
  { brand: 'amazon', official: ['amazon.in', 'amazon.com'] },
  { brand: 'flipkart', official: ['flipkart.com'] },
];

const SUSPICIOUS_PATH_KEYWORDS = [
  'kyc',
  'verify',
  'verification',
  'update',
  'login',
  'signin',
  'otp',
  'refund',
  'claim',
  'reward',
  'prize',
  'bill',
  'echallan',
  'settle',
  'suspend',
  'unlock',
  'wallet',
];

export function extractUrlsFromText(text: string): string[] {
  const regex = /(?:https?:\/\/|www\.)[^\s<>"')\]]+/gi;
  const matches = text.match(regex) || [];
  return Array.from(new Set(matches.map((u) => u.replace(/[.,;!?]+$/, ''))));
}

function isIpHostname(hostname: string): boolean {
  const ipv4 = /^(?:\d{1,3}\.){3}\d{1,3}$/;
  const ipv6 = /^\[?[0-9a-f:]+\]?$/i;
  return ipv4.test(hostname) || (hostname.includes(':') && ipv6.test(hostname));
}

export function analyzeUrl(rawUrl: string, visibleLinkText?: string): UrlRiskReport {
  const trimmed = rawUrl.trim();
  const normalizedUrl = /^https?:\/\//i.test(trimmed) ? trimmed : `http://${trimmed}`;
  const indicators: UrlIndicator[] = [];

  let parsed: URL | null = null;
  try {
    parsed = new URL(normalizedUrl);
  } catch {
    return {
      url: rawUrl,
      normalizedUrl,
      hostname: 'invalid-url',
      protocol: 'unknown',
      riskScore: 68,
      verdict: 'CAUTION',
      indicators: [
        {
          id: 'malformed_url',
          label: 'Malformed or non-standard URL formatting',
          severity: 45,
          detail: 'The URL could not be parsed cleanly as a standard web address.',
        },
      ],
      explanation: 'The submitted URL is malformed or uses unusual encoding.',
      limitationNote:
        'Structural analysis only. ScamShield never visits suspicious links or executes remote content.',
    };
  }

  const hostname = parsed.hostname.toLowerCase();
  const protocol = parsed.protocol.replace(':', '').toLowerCase();
  const fullPathAndQuery = `${parsed.pathname}${parsed.search}`.toLowerCase();
  const labels = hostname.split('.').filter(Boolean);
  const tld = labels[labels.length - 1] || '';

  // 1. Plain HTTP check (without claiming HTTPS = safe)
  if (protocol === 'http') {
    indicators.push({
      id: 'insecure_http',
      label: 'Unencrypted HTTP protocol',
      severity: 20,
      detail: 'Uses HTTP instead of HTTPS. Note: HTTPS alone never guarantees a site is legitimate.',
    });
  }

  // 2. IP-address hostname
  if (isIpHostname(hostname)) {
    indicators.push({
      id: 'ip_hostname',
      label: 'Raw IP-address hostname',
      severity: 45,
      detail: `Links directly to IP address (${hostname}) rather than an official domain name.`,
    });
  }

  // 3. URL Shortener
  if (SHORTENER_DOMAINS.has(hostname)) {
    indicators.push({
      id: 'url_shortener',
      label: 'URL shortener hides final destination',
      severity: 32,
      detail: `Uses shortening service (${hostname}) that conceals the true landing domain.`,
    });
  }

  // 4. @ userinfo obfuscation
  if (parsed.username || parsed.password || trimmed.includes('@')) {
    indicators.push({
      id: 'at_symbol_obfuscation',
      label: 'Credentials or "@" obfuscation in URL',
      severity: 45,
      detail: 'Contains "@" symbol before the true host, a common trick to disguise the real domain.',
    });
  }

  // 5. Punycode / IDN homograph indicator
  if (hostname.includes('xn--')) {
    indicators.push({
      id: 'punycode_homograph',
      label: 'Punycode (IDN) lookalike domain risk',
      severity: 40,
      detail: 'Domain uses xn-- punycode encoding, sometimes abused for visual lookalike spoofing.',
    });
  }

  // 6. Suspicious TLD
  if (SUSPICIOUS_TLDS.has(tld)) {
    indicators.push({
      id: 'suspicious_tld',
      label: `High-abuse top-level domain (.${tld})`,
      severity: 26,
      detail: `Uses .${tld}, a low-cost TLD frequently seen in short-lived phishing campaigns.`,
    });
  }

  // 7. Excessive subdomains or hyphenation
  if (labels.length >= 4) {
    indicators.push({
      id: 'excessive_subdomains',
      label: 'Unusual nested subdomain structure',
      severity: 22,
      detail: `Hostname contains ${labels.length} dot-separated levels (${hostname}).`,
    });
  }
  const hyphenCount = (hostname.match(/-/g) || []).length;
  if (hyphenCount >= 2) {
    indicators.push({
      id: 'excessive_hyphens',
      label: 'Multiple hyphens in hostname',
      severity: 20,
      detail: `Hostname has ${hyphenCount} hyphens, common in impersonation domains.`,
    });
  }

  // 8. Brand lookalike check
  for (const entry of TARGETED_BRANDS) {
    if (hostname.includes(entry.brand)) {
      const isOfficial = entry.official.some(
        (off) => hostname === off || hostname.endsWith(`.${off}`)
      );
      if (!isOfficial) {
        indicators.push({
          id: 'lookalike_brand_domain',
          label: `Potential "${entry.brand.toUpperCase()}" brand lookalike domain`,
          severity: 48,
          detail: `Hostname references "${entry.brand}" but does not match verified official domains (${entry.official.join(', ')}).`,
        });
        break;
      }
    }
  }

  // 9. APK download link
  if (/\.apk(\?|$)/i.test(fullPathAndQuery)) {
    indicators.push({
      id: 'apk_download_url',
      label: 'Direct Android APK file download link',
      severity: 55,
      detail: 'Points directly to an installable .apk package outside official app stores.',
    });
  }

  // 10. Suspicious path / query keywords
  const matchedKeywords = SUSPICIOUS_PATH_KEYWORDS.filter((kw) => fullPathAndQuery.includes(kw));
  if (matchedKeywords.length > 0) {
    indicators.push({
      id: 'suspicious_path_keywords',
      label: 'Sensitive action keywords in URL path/query',
      severity: Math.min(28, 12 + matchedKeywords.length * 6),
      detail: `Path/query includes high-risk lures: ${matchedKeywords.join(', ')}.`,
    });
  }

  // 11. Unusual length or percent-encoding
  if (trimmed.length > 100 || (trimmed.match(/%[0-9a-f]{2}/gi) || []).length >= 4) {
    indicators.push({
      id: 'long_or_encoded_url',
      label: 'Unusually long or heavily encoded URL',
      severity: 15,
      detail: 'Long URLs or repeated percent-encoding can obscure tracking or redirect targets.',
    });
  }

  // 12. Visible link text vs actual destination mismatch
  let visibleTextMismatch = false;
  if (visibleLinkText && visibleLinkText.trim()) {
    const visibleUrls = extractUrlsFromText(visibleLinkText);
    if (visibleUrls.length > 0) {
      try {
        const visibleParsed = new URL(
          /^https?:\/\//i.test(visibleUrls[0]) ? visibleUrls[0] : `http://${visibleUrls[0]}`
        );
        if (visibleParsed.hostname.toLowerCase() !== hostname) {
          visibleTextMismatch = true;
          indicators.push({
            id: 'visible_href_mismatch',
            label: 'Visible link text disagrees with actual destination',
            severity: 52,
            detail: `Displayed text points to "${visibleParsed.hostname}" while actual link goes to "${hostname}".`,
          });
        }
      } catch {
        // Ignore unparseable visible text URL
      }
    }
  }

  const rawSum = indicators.reduce((acc, item) => acc + item.severity, 0);
  const riskScore = Math.min(98, rawSum);

  let verdict: Verdict = 'LOW RISK';
  if (riskScore >= 65) {
    verdict = 'HIGH RISK';
  } else if (riskScore >= 25) {
    verdict = 'CAUTION';
  } else if (indicators.length === 0) {
    verdict = 'CAUTION';
  }

  const explanation =
    indicators.length === 0
      ? 'No obvious structural phishing markers were detected, but absence of flags does not prove the destination is safe. Verify the domain independently.'
      : `Detected ${indicators.length} structural URL risk signal(s): ${indicators
          .map((i) => i.label)
          .slice(0, 3)
          .join('; ')}.`;

  return {
    url: rawUrl,
    normalizedUrl,
    hostname,
    protocol,
    riskScore: indicators.length === 0 ? 18 : riskScore,
    verdict,
    indicators,
    explanation,
    visibleTextMismatch,
    limitationNote:
      'Assessment relies on static structural heuristics without visiting the URL. Never assume HTTPS or zero structural flags guarantees safety.',
  };
}
