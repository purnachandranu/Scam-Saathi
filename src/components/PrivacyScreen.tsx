export function PrivacyScreen() {
  return (
    <div className="space-y-8 max-w-4xl">
      <div className="space-y-2">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
          Privacy-First Design, Security Guarantees & Future Scope
        </h1>
        <p className="text-sm sm:text-base text-slate-600">
          ScamShield is engineered on data minimization principles. We do not monetize user messages, record phone calls, or retain verification codes.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-slate-900">
            What ScamShield Processes
          </h2>
          <ul className="list-disc pl-5 space-y-2 text-sm text-slate-700">
            <li>Text, URLs, or context flags you explicitly submit inside Check Mode or Guard Mode.</li>
            <li>Uploaded screenshots only after you check the explicit privacy consent box.</li>
            <li>Microphone recordings or audio files you explicitly record/upload in Check Mode for transcription.</li>
            <li>Browser-local speech synthesis for spoken warnings in English, Hindi, and Kannada.</li>
          </ul>
        </section>

        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
          <h2 className="font-display text-lg font-bold text-slate-900">
            What ScamShield Never Stores or Does
          </h2>
          <ul className="list-disc pl-5 space-y-2 text-sm text-slate-700">
            <li>Never stores real OTP digits (any 4–8 digit OTP values are automatically redacted).</li>
            <li>Never collects banking credentials, UPI PINs, CVVs, or card numbers.</li>
            <li>Never secretly records phone calls or bypasses Android OS privacy permissions.</li>
            <li>Never visits suspicious URLs or executes downloaded `.apk` or web payloads.</li>
          </ul>
        </section>
      </div>

      <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
        <h2 className="font-display text-lg font-bold text-slate-900">
          Planned Future Scope (Not Yet Implemented)
        </h2>
        <p className="text-sm text-slate-600">
          The current hackathon prototype uses safe simulated call/OTP events in the browser and server-side hybrid scoring. Future extensions include:
        </p>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm text-slate-700 list-disc pl-5">
          <li>Native Android opt-in Notification & Call-State Listener wrapper</li>
          <li>Additional Indian languages (Tamil, Telugu, Marathi, Bengali)</li>
          <li>Optional Family Guardian alert notifications for elderly users</li>
          <li>On-device quantized model inference for offline rural coverage</li>
          <li>Verified threat-intelligence feeds & telecom spam header lookup</li>
          <li>Continuous evaluation against newly reported social-engineering scripts</li>
        </ul>
      </section>
    </div>
  );
}
