"use client";

// Contractor signup form for the marketplace (for-pros page).
// Posts to /api/contractors/signup (writes contractor_signups).
// Uses the 20 marketplace trades from lib/trades.ts.
import { useState } from "react";
import {
  ArrowRight,
  ArrowLeft,
  CheckCircle2,
  Loader2,
  User,
  Building2,
  Wrench,
  MapPin,
  ShieldCheck,
} from "lucide-react";
import { TRADES } from "@/lib/trades";

type Step = "contact" | "business" | "trades" | "success";

export default function ForProsSignupForm() {
  const [step, setStep] = useState<Step>("contact");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // contact
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");

  // business
  const [companyName, setCompanyName] = useState("");
  const [yearsExperience, setYearsExperience] = useState("");
  const [licenseNumber, setLicenseNumber] = useState("");
  const [licenseState, setLicenseState] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [crewSize, setCrewSize] = useState("");

  // trades
  const [selectedTrades, setSelectedTrades] = useState<string[]>([]);
  const [serviceZips, setServiceZips] = useState("");
  const [leadVolume, setLeadVolume] = useState("");
  const [agreeTerms, setAgreeTerms] = useState(false);

  const toggleTrade = (id: string) =>
    setSelectedTrades((p) => (p.includes(id) ? p.filter((t) => t !== id) : [...p, id]));

  const canAdvanceContact = firstName.trim() && lastName.trim() && /\S+@\S+\.\S+/.test(email);
  const canSubmit =
    selectedTrades.length > 0 && serviceZips.trim() && agreeTerms;

  const handleSubmit = async () => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/contractors/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          email: email.trim(),
          phone: phone.trim() || null,
          company_name: companyName.trim() || null,
          years_experience: yearsExperience ? Number(yearsExperience) : null,
          license_number: licenseNumber.trim() || null,
          license_state: licenseState.trim() || null,
          website_url: websiteUrl.trim() || null,
          crew_size: crewSize ? Number(crewSize) : null,
          trades: selectedTrades,
          service_zip_codes: serviceZips,
          preferred_lead_volume: leadVolume || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Something went wrong. Please try again.");
        return;
      }
      setStep("success");
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  const stepIndex = step === "contact" ? 0 : step === "business" ? 1 : step === "trades" ? 2 : 3;

  const trackStep = (s: string) => {
    fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ event: "contractor_signup_step", properties: { step: s, index: stepIndex } }),
    }).catch(() => {});
  };

  if (step === "success") {
    return (
      <div className="text-center py-8 sm:py-10">
        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100">
          <CheckCircle2 className="h-8 w-8 text-emerald-600" />
        </div>
        <h3 className="text-xl sm:text-2xl font-bold text-ink">You&apos;re on the list.</h3>
        <p className="mx-auto mt-3 max-w-md text-sm sm:text-base text-ink-500">
          We&apos;ll review your info and verify your license + insurance. Once you&apos;re
          approved and active in your area, verified leads start flowing — free, no lead fees, ever.
        </p>
        <p className="mx-auto mt-3 max-w-md text-xs text-ink-400">
          In the meantime, get familiar with <a href="https://www.prybar.ai" target="_blank" rel="noopener noreferrer" className="underline">Prybar</a> — it&apos;s how you&apos;ll quote, schedule, invoice, and follow up on the leads you get here.
        </p>
      </div>
    );
  }

  return (
    <div>
      {/* Progress */}
      <div className="mb-6 flex items-center gap-2">
        {["Contact", "Business", "Trades"].map((label, i) => (
          <div key={label} className="flex items-center gap-2 flex-1">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1.5">
                <div
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-bold transition-colors ${
                    i < stepIndex
                      ? "bg-emerald-500 text-white"
                      : i === stepIndex
                        ? "bg-ink text-white"
                        : "bg-canvas-200 text-ink-400"
                  }`}
                >
                  {i < stepIndex ? <CheckCircle2 className="h-4 w-4" /> : i + 1}
                </div>
                <span className={`text-xs font-medium ${i <= stepIndex ? "text-ink-600" : "text-ink-400"}`}>{label}</span>
              </div>
              <div className="h-1 rounded-full bg-canvas-200 overflow-hidden">
                <div className="h-full rounded-full bg-ink transition-all duration-500" style={{ width: i < stepIndex ? "100%" : i === stepIndex ? "50%" : "0%" }} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {error && <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {/* Contact */}
      {step === "contact" && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <User className="h-5 w-5 text-ink-400" />
            <h3 className="text-lg font-semibold text-ink">Your contact info</h3>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-600">First name *</label>
              <input type="text" value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="John"
                className="w-full rounded-xl border border-panel bg-canvas-50 px-4 py-3 text-base text-ink placeholder:text-ink-400 focus:border-ink/30 focus:outline-none focus:ring-2 focus:ring-ink/10 transition" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-600">Last name *</label>
              <input type="text" value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Smith"
                className="w-full rounded-xl border border-panel bg-canvas-50 px-4 py-3 text-base text-ink placeholder:text-ink-400 focus:border-ink/30 focus:outline-none focus:ring-2 focus:ring-ink/10 transition" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-600">Email *</label>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="john@company.com"
              className="w-full rounded-xl border border-panel bg-canvas-50 px-4 py-3 text-base text-ink placeholder:text-ink-400 focus:border-ink/30 focus:outline-none focus:ring-2 focus:ring-ink/10 transition" />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-600">Phone <span className="text-ink-400">(lead notifications go here)</span></label>
            <input type="tel" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="(555) 123-4567"
              className="w-full rounded-xl border border-panel bg-canvas-50 px-4 py-3 text-base text-ink placeholder:text-ink-400 focus:border-ink/30 focus:outline-none focus:ring-2 focus:ring-ink/10 transition" />
            <p className="mt-1 text-xs text-ink-400">Enter your cell to accept leads from your phone in one tap.</p>
          </div>
          <button onClick={() => { trackStep("business"); setStep("business"); }} disabled={!canAdvanceContact}
            className="mt-2 w-full flex items-center justify-center gap-2 rounded-xl bg-ink px-6 py-3.5 text-base font-semibold text-canvas-50 shadow-md transition hover:opacity-90 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed">
            Continue <ArrowRight className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Business */}
      {step === "business" && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 mb-1">
            <Building2 className="h-5 w-5 text-ink-400" />
            <h3 className="text-lg font-semibold text-ink">Business details</h3>
          </div>
          <p className="text-sm text-ink-500 -mt-1">License + insurance are required to receive leads and appear publicly.</p>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-600">Company name</label>
            <input type="text" value={companyName} onChange={(e) => setCompanyName(e.target.value)} placeholder="Smith Renovations LLC"
              className="w-full rounded-xl border border-panel bg-canvas-50 px-4 py-3 text-base text-ink placeholder:text-ink-400 focus:border-ink/30 focus:outline-none focus:ring-2 focus:ring-ink/10 transition" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-600">License number</label>
              <input type="text" value={licenseNumber} onChange={(e) => setLicenseNumber(e.target.value)} placeholder="Required to verify"
                className="w-full rounded-xl border border-panel bg-canvas-50 px-4 py-3 text-base text-ink placeholder:text-ink-400 focus:border-ink/30 focus:outline-none focus:ring-2 focus:ring-ink/10 transition" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-600">License state</label>
              <input type="text" value={licenseState} onChange={(e) => setLicenseState(e.target.value)} placeholder="CA"
                className="w-full rounded-xl border border-panel bg-canvas-50 px-4 py-3 text-base text-ink placeholder:text-ink-400 focus:border-ink/30 focus:outline-none focus:ring-2 focus:ring-ink/10 transition" />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-600">Years experience</label>
              <input type="number" min="0" value={yearsExperience} onChange={(e) => setYearsExperience(e.target.value)} placeholder="10"
                className="w-full rounded-xl border border-panel bg-canvas-50 px-4 py-3 text-base text-ink placeholder:text-ink-400 focus:border-ink/30 focus:outline-none focus:ring-2 focus:ring-ink/10 transition" />
            </div>
            <div>
              <label className="mb-1 block text-sm font-medium text-ink-600">Crew size</label>
              <input type="number" min="1" value={crewSize} onChange={(e) => setCrewSize(e.target.value)} placeholder="3"
                className="w-full rounded-xl border border-panel bg-canvas-50 px-4 py-3 text-base text-ink placeholder:text-ink-400 focus:border-ink/30 focus:outline-none focus:ring-2 focus:ring-ink/10 transition" />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-600">Website</label>
            <input type="url" value={websiteUrl} onChange={(e) => setWebsiteUrl(e.target.value)} placeholder="https://smithrenovations.com"
              className="w-full rounded-xl border border-panel bg-canvas-50 px-4 py-3 text-base text-ink placeholder:text-ink-400 focus:border-ink/30 focus:outline-none focus:ring-2 focus:ring-ink/10 transition" />
          </div>
          <div className="flex gap-3 mt-2">
            <button onClick={() => setStep("contact")}
              className="flex items-center justify-center gap-2 rounded-xl border border-panel bg-canvas-50 px-5 py-3.5 text-base font-medium text-ink-600 transition hover:bg-canvas-100 active:scale-95">
              <ArrowLeft className="h-4 w-4" /> Back
            </button>
            <button onClick={() => { trackStep("trades"); setStep("trades"); }}
              className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-ink px-6 py-3.5 text-base font-semibold text-canvas-50 shadow-md transition hover:opacity-90 active:scale-95">
              Continue <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Trades & service area */}
      {step === "trades" && (
        <div className="space-y-4">
          <div className="flex items-center gap-2 mb-2">
            <Wrench className="h-5 w-5 text-ink-400" />
            <h3 className="text-lg font-semibold text-ink">Trades & service area</h3>
          </div>
          <div>
            <label className="mb-2 block text-sm font-medium text-ink-600">What trades do you cover? *</label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {TRADES.map((trade) => {
                const selected = selectedTrades.includes(trade.slug);
                return (
                  <button key={trade.slug} onClick={() => toggleTrade(trade.slug)}
                    className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition active:scale-95 ${
                      selected ? "border-ink bg-ink text-white shadow-md" : "border-hairline bg-canvas-50 text-ink-600 hover:border-panel hover:bg-canvas-100"
                    }`}>
                    <span className="mr-1.5">{trade.emoji}</span>{trade.shortLabel}
                  </button>
                );
              })}
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2 mb-1">
              <MapPin className="h-4 w-4 text-ink-400" />
              <label className="text-sm font-medium text-ink-600">ZIP codes you serve *</label>
            </div>
            <input type="text" value={serviceZips} onChange={(e) => setServiceZips(e.target.value)} placeholder="95118, 95120, 95123"
              className="w-full rounded-xl border border-panel bg-canvas-50 px-4 py-3 text-base text-ink placeholder:text-ink-400 focus:border-ink/30 focus:outline-none focus:ring-2 focus:ring-ink/10 transition" />
            <p className="mt-1 text-xs text-ink-400">Separate multiple ZIP codes with commas. Leave blank if you serve a broad region.</p>
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-ink-600">How many leads per week do you want?</label>
            <div className="grid grid-cols-3 gap-2">
              {["1–3", "4–8", "9+"].map((opt) => (
                <button key={opt} onClick={() => setLeadVolume(opt)}
                  className={`rounded-xl border px-3 py-2.5 text-sm font-medium transition active:scale-95 ${
                    leadVolume === opt ? "border-ink bg-ink text-white shadow-md" : "border-hairline bg-canvas-50 text-ink-600 hover:border-panel"
                  }`}>
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* TCPA consent */}
          <label className="flex items-start gap-3 rounded-xl border border-hairline bg-canvas-100/60 p-3.5 cursor-pointer">
            <input type="checkbox" checked={agreeTerms} onChange={(e) => setAgreeTerms(e.target.checked)}
              className="mt-0.5 h-4 w-4 rounded border-panel accent-ink" />
            <span className="text-xs text-ink-600 leading-relaxed">
              I agree to Naili&apos;s <a href="/privacy" className="underline">privacy policy</a> and{" "}
              <a href="/terms" className="underline">terms</a>, and I consent to receive lead notifications
              by text message and email at the number/address provided. Reply STOP to opt out of texts at any time.
              <span className="text-ink-400"> (Required — this is how you&apos;ll get leads fast.)</span>
            </span>
          </label>

          <div className="flex gap-3 mt-2">
            <button onClick={() => setStep("business")}
              className="flex items-center justify-center gap-2 rounded-xl border border-panel bg-canvas-50 px-5 py-3.5 text-base font-medium text-ink-600 transition hover:bg-canvas-100 active:scale-95">
              <ArrowLeft className="h-4 w-4" /> Back
            </button>
            <button onClick={handleSubmit} disabled={!canSubmit || loading}
              className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-ink px-6 py-3.5 text-base font-semibold text-canvas-50 shadow-md transition hover:opacity-90 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed">
              {loading ? (<><Loader2 className="h-4 w-4 animate-spin" /> Submitting...</>) : (<><ShieldCheck className="h-4 w-4" /> Request verification</>)}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
