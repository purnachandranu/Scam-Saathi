import { ArrowRight } from 'lucide-react';
import { useState } from 'react';

interface TaxonomyCategory {
  id: string;
  code: string;
  title: string;
  summary: string;
  subtypes: string[];
  redFlags: string[];
  safeAction: string;
  sampleText: string;
}

const TAXONOMY_CATEGORIES: TaxonomyCategory[] = [
  {
    id: 'otp',
    code: 'A',
    title: 'OTP & Authentication Scams',
    summary: 'Tricks victims into revealing 4–8 digit verification codes under false banking or SIM emergencies.',
    subtypes: ['Fake KYC updates', 'Fake account verification', 'Account-blocking threats', 'Authentication-code disclosure'],
    redFlags: [
      'Urgent claim that your bank account, PAN, or SIM card will be blocked today.',
      'Caller asks you to read out an SMS code to "cancel" a charge or complete KYC.',
    ],
    safeAction: 'Never share OTP, PIN, or CVV with anyone—even if they claim to be bank staff or police.',
    sampleText: 'Your bank KYC is pending and account will be blocked today. Tell me the 6-digit OTP sent to your phone.',
  },
  {
    id: 'digital-arrest',
    code: 'B',
    title: 'Digital-Arrest Scams',
    summary: 'Uses fake law-enforcement intimidation and forced video calls to extort money under secrecy.',
    subtypes: ['Fake police / CBI / ED', 'Fake customs parcel seizure', 'Fake arrest warrants', 'Video-call intimidation'],
    redFlags: [
      'Claims an illegal parcel or narcotics case is linked to your Aadhaar.',
      'Orders you to stay on Skype/WhatsApp video camera and tell nobody.',
    ],
    safeAction: 'Indian law enforcement never conducts "digital arrests" over video calls or demands verification transfers. Hang up and dial 1930.',
    sampleText: 'This is Mumbai Crime Branch. An illegal parcel with your Aadhaar was seized. Stay on video call under digital arrest and tell nobody.',
  },
  {
    id: 'financial',
    code: 'C',
    title: 'Financial & UPI Scams',
    summary: 'Exploits UPI collect requests, QR codes, fake refunds, and get-rich-quick investment traps.',
    subtypes: ['UPI PIN-to-receive fraud', 'QR payment manipulation', 'Fake cashback & tax refunds', 'Investment & money-mule fraud'],
    redFlags: [
      'Stranger says "scan this QR code" or "enter your UPI PIN" to receive a payment or refund.',
      'Promises guaranteed daily returns or asks to rent your bank account for payouts.',
    ],
    safeAction: 'You NEVER need to enter a UPI PIN or scan a QR code to receive money—PIN entry always authorizes outgoing debits.',
    sampleText: 'I sent Rs 5000 cashback. Scan this QR code and enter your UPI PIN to receive money in your account.',
  },
  {
    id: 'app-based',
    code: 'D',
    title: 'App & Remote-Access Scams',
    summary: 'Convinces users to install screen-sharing tools or malicious APK files.',
    subtypes: ['Remote-access apps (AnyDesk / TeamViewer)', 'Screen-sharing requests', 'Fake .apk file installs', 'Abusive accessibility permissions'],
    redFlags: [
      'Support caller asks for a 9-digit screen-sharing code.',
      'Link sends a .apk file directly over WhatsApp or SMS instead of an official app store.',
    ],
    safeAction: 'Never install remote-access apps or sideload .apk files on instructions from an unverified caller.',
    sampleText: 'Install AnyDesk QuickSupport and share your 9-digit code so our support agent can process your refund.',
  },
  {
    id: 'social',
    code: 'E',
    title: 'Social-Engineering Scams',
    summary: 'Exploits trust, fear, or job hopes through impersonation and prepaid task groups.',
    subtypes: ['Family emergency impersonation', 'Fake customer care numbers', 'Fake courier officials', 'Fake task-based job recruiters'],
    redFlags: [
      'Unverified customer care number found via search results asks for card or UPI details.',
      'Telegram part-time job offers daily payouts after you deposit a "merchant task fee".',
    ],
    safeAction: 'Look up helpline numbers strictly inside your official banking app or printed on your physical card.',
    sampleText: 'Like videos on Telegram and earn Rs 3500 daily. Deposit Rs 1000 prepaid task fee to unlock payouts.',
  },
  {
    id: 'ai-powered',
    code: 'F',
    title: 'AI-Powered & Deepfake Scams',
    summary: 'Uses voice cloning, synthetic video calls, or polished AI scripts to impersonate relatives or executives.',
    subtypes: ['AI voice impersonation', 'Deepfake video calls', 'Synthetic emergency pleas', 'Executive wire-transfer spoofing'],
    redFlags: [
      'Caller sounds like a relative or boss but gives excuses ("broken mic", "bad cold", "new number") while rushing a transfer.',
      'Asks you to send money to a stranger UPI ID and keep it secret from other family members.',
    ],
    safeAction: 'Hang up and call your family member or colleague back on their previously saved phone number—or ask a private family verification question.',
    sampleText: 'Dad it is me, my voice sounds weird because my mic broke after a car accident. Transfer Rs 25000 to my friend UPI and do not tell Mom.',
  },
  {
    id: 'marketplace',
    code: 'G',
    title: 'Online Marketplace & Delivery Scams',
    summary: 'Fake shopping portals, counterfeit sellers, and parcel redelivery phishing links.',
    subtypes: ['Fake shopping websites', 'Fake OLX/marketplace buyers', 'Fake refund links', 'Fake courier/e-challan notices'],
    redFlags: [
      'Unbelievable 80–90% discounts requiring prepaid UPI checkout on newly registered domains.',
      'SMS claims a Rs 25 courier redelivery fee or traffic e-challan on a non-government URL.',
    ],
    safeAction: 'Check official delivery apps directly and verify government notices only on verified .gov.in portals.',
    sampleText: 'Your India Post parcel could not be delivered. Pay Rs 25 redelivery fee at https://bit.ly/indiapost-reschedule-now',
  },
];

interface ScamGuideScreenProps {
  onTestInCheckMode: (sampleText: string) => void;
}

export function ScamGuideScreen({ onTestInCheckMode }: ScamGuideScreenProps) {
  const [selectedId, setSelectedId] = useState<string>('all');

  const visibleCategories =
    selectedId === 'all'
      ? TAXONOMY_CATEGORIES
      : TAXONOMY_CATEGORIES.filter((c) => c.id === selectedId);

  return (
    <div className="space-y-8">
      <div className="space-y-2">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
          Modern Scam Detection Taxonomy & Awareness Guide
        </h1>
        <p className="text-sm sm:text-base text-slate-600 max-w-3xl">
          Defensive awareness guide covering all seven modern scam modules monitored by ScamShield. Treat every example as a defensive learning aid.
        </p>
      </div>

      {/* Category Filter Bar */}
      <div
        role="group"
        aria-label="Filter scam taxonomy categories"
        className="flex flex-wrap items-center gap-2"
      >
        <button
          type="button"
          onClick={() => setSelectedId('all')}
          aria-pressed={selectedId === 'all'}
          className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 ${
            selectedId === 'all'
              ? 'bg-slate-900 text-white border-slate-900 hover:bg-slate-800 active:bg-slate-950'
              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50 active:bg-slate-100'
          }`}
        >
          All Categories (7)
        </button>

        {TAXONOMY_CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            type="button"
            onClick={() => setSelectedId(cat.id)}
            aria-pressed={selectedId === cat.id}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg border transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1 ${
              selectedId === cat.id
                ? 'bg-blue-700 text-white border-blue-700 hover:bg-blue-800 active:bg-blue-900'
                : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50 active:bg-slate-100'
            }`}
          >
            {cat.code}. {cat.title.replace(' Scams', '')}
          </button>
        ))}
      </div>

      {/* Taxonomy Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {visibleCategories.map((cat) => (
          <article
            key={cat.id}
            className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between gap-5"
          >
            <div className="space-y-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold text-blue-700">Module {cat.code}</p>
                <h2 className="font-display text-lg font-bold text-slate-900">{cat.title}</h2>
                <p className="text-sm text-slate-600">{cat.summary}</p>
              </div>

              <div className="text-xs text-slate-600">
                <span className="font-semibold text-slate-800">Covered variants: </span>
                {cat.subtypes.join(' · ')}
              </div>

              <div className="space-y-1.5">
                <p className="text-xs font-semibold text-slate-800">Key Red Flags</p>
                <ul className="list-disc pl-4 space-y-1 text-sm text-slate-700">
                  {cat.redFlags.map((flag, i) => (
                    <li key={i}>{flag}</li>
                  ))}
                </ul>
              </div>

              <div className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-1">
                <p className="text-xs font-semibold text-slate-800">Safe Defensive Response</p>
                <p className="text-xs text-slate-700 leading-relaxed">{cat.safeAction}</p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onTestInCheckMode(cat.sampleText)}
              className="inline-flex items-center justify-between px-4 py-2.5 text-xs font-semibold text-blue-700 bg-blue-50 rounded-lg hover:bg-blue-100 active:bg-blue-200 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-1"
            >
              <span className="whitespace-nowrap">Test Synthetic Example in Check Mode</span>
              <ArrowRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </article>
        ))}
      </div>
    </div>
  );
}
