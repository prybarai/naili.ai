"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle,
  Loader2,
  MapPin,
  Phone,
  Mail,
  User,
  Camera,
  ShieldCheck,
  Home,
  X,
  Search,
  Lock,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { TRADES, getTrade } from "@/lib/trades";
import type { TradeSlug } from "@/lib/trades";

interface Props {
  projectId?: string;
  zip?: string;
  category?: string;
  estimate?: string;
}

const TIMELINE_OPTIONS = [
  { value: "asap", label: "Emergency / ASAP", desc: "Need it done now", icon: "⚡" },
  { value: "this_week", label: "This week", desc: "Within a few days", icon: "📅" },
  { value: "within_month", label: "This month", desc: "Within the next month", icon: "🗓️" },
  { value: "planning_ahead", label: "Just planning", desc: "No rush yet", icon: "⏳" },
] as const;

const BUDGET_OPTIONS = [
  { value: "under_5k", label: "Under $5,000" },
  { value: "5k_15k", label: "$5,000 – $15,000" },
  { value: "15k_50k", label: "$15,000 – $50,000" },
  { value: "50k_plus", label: "$50,000+" },
] as const;

const MAX_PHOTOS = 4;

/* ── Shared input ── */
function TextInput({ icon: Icon, ...props }: { icon?: typeof User } & React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div className="relative">
      {Icon && <Icon className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400 pointer-events-none" />}
      <input
        {...props}
        className={cn(
          "w-full rounded-xl border border-hairline bg-canvas-50 text-ink placeholder:text-ink-400",
          "focus:outline-none focus:ring-2 focus:ring-ink/10 focus:border-ink/30 transition-all py-3.5 text-base",
          Icon ? "pl-10 pr-4" : "px-4"
        )}
      />
    </div>
  );
}

function OptionButton({ selected, onClick, children }: { selected: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "w-full flex items-center gap-3 px-4 py-3.5 rounded-xl border-2 text-left transition-all active:scale-[0.98]",
        selected ? "border-ink bg-canvas-50 shadow-soft" : "border-hairline bg-canvas-50 hover:border-panel"
      )}
    >
      {children}
      {selected && <CheckCircle className="w-4 h-4 ml-auto text-ink flex-shrink-0" />}
    </button>
  );
}

function ProgressBar({ current, total }: { current: number; total: number }) {
  const pct = Math.min(100, Math.round((current / total) * 100));
  return (
    <div className="mb-6">
      <div className="h-1.5 w-full rounded-full bg-canvas-200 overflow-hidden">
        <div className="h-full bg-emerald-500 rounded-full transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-1.5 text-right text-[11px] font-medium text-ink-400">Step {current} of {total}</div>
    </div>
  );
}

export default function LeadCaptureForm({ projectId, zip, category: initialCategory, estimate }: Props) {
  const router = useRouter();
  const [screenIndex, setScreenIndex] = useState(0);

  const [category, setCategory] = useState<TradeSlug | null>(
    (initialCategory && (getTrade(initialCategory) ? (initialCategory as TradeSlug) : null)) || null
  );
  const [answers, setAnswers] = useState<Record<string, string | string[]>>({});
  const [photos, setPhotos] = useState<{ file: File; url: string }[]>([]);
  const [previewUrls, setPreviewUrls] = useState<string[]>([]);
  const [address, setAddress] = useState("");
  const [zipCode, setZipCode] = useState(zip || "");
  const [timeline, setTimeline] = useState<string>("within_month");
  const [budget, setBudget] = useState<string>("");
  const [priority, setPriority] = useState<string>("quality");
  const [notes, setNotes] = useState("");
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [search, setSearch] = useState("");

  const [smsConsent, setSmsConsent] = useState(false);
  const [otpStage, setOtpStage] = useState<"idle" | "requested" | "verified">("idle");
  const [otpCode, setOtpCode] = useState("");
  const [otpToken, setOtpToken] = useState<string | null>(null);
  const [otpError, setOtpError] = useState("");
  const [otpSentTo, setOtpSentTo] = useState("");
  const [otpDevOnly, setOtpDevOnly] = useState(false);

  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const trade = category ? getTrade(category) : undefined;

  /* ── Flatten wizard into linear screens ── */
  const screens = useMemo(() => {
    const list: Array<{ id: string; title: string; sub?: string }> = [];
    list.push({ id: "category", title: "What do you need help with?", sub: "Pick a trade to get started." });
    if (trade?.questions.length) {
      for (const q of trade.questions) list.push({ id: `q:${q.id}`, title: q.question });
    }
    list.push({ id: "photos", title: "Add photos? (optional)", sub: "Helps pros quote more accurately." });
    list.push({ id: "location", title: "Where is the project?" });
    list.push({ id: "timeline", title: "When do you want to start?" });
    list.push({ id: "budget", title: "Rough budget? (optional)", sub: "Helps match the right pros. Skip if unsure." });
    list.push({ id: "contact", title: "How can pros reach you?" });
    list.push({ id: "verify", title: "Confirm your phone", sub: "We verify your number so real pros only get real requests." });
    return list;
  }, [trade]);

  const currentScreen = screens[Math.min(screenIndex, screens.length - 1)];
  const isLastScreen = screenIndex === screens.length - 1;
  const currentQuestion = useMemo(() => {
    if (!currentScreen?.id.startsWith("q:")) return null;
    const qid = currentScreen.id.slice(2);
    return trade?.questions.find((q) => q.id === qid) || null;
  }, [currentScreen, trade]);

  useEffect(() => {
    if (initialCategory && !category) {
      const t = getTrade(initialCategory);
      if (t) setCategory(t.slug);
    }
  }, [initialCategory, category]);

  // Track drop-off when a user leaves mid-wizard without submitting.
  const submittedRef = useRef(false);
  useEffect(() => {
    const onLeave = () => {
      if (!submittedRef.current && screenIndex > 0) {
        fetch("/api/track", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ event: "lead_wizard_dropoff", properties: { step: currentScreen?.id, index: screenIndex } }),
        }).catch(() => {});
      }
    };
    window.addEventListener("pagehide", onLeave);
    return () => window.removeEventListener("pagehide", onLeave);
  }, [screenIndex, currentScreen?.id]);

  function canAdvance(): boolean {
    const id = currentScreen?.id;
    if (id === "category") return !!category;
    if (id?.startsWith("q:")) {
      const q = currentQuestion;
      if (!q) return true;
      const val = answers[q.id];
      if (q.required) return Array.isArray(val) ? val.length > 0 : !!val;
      return true;
    }
    if (id === "photos") return true;
    if (id === "location") return zipCode.replace(/\D/g, "").length === 5;
    if (id === "timeline") return true;
    if (id === "budget") return true;
    if (id === "contact") {
      const emailValid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
      const nameValid = firstName.trim().length > 0 && lastName.trim().length > 0;
      return nameValid && emailValid && phone.replace(/\D/g, "").length === 10;
    }
    if (id === "verify") return smsConsent && otpStage === "verified";
    return true;
  }

  const handlePhotoFiles = useCallback((files: FileList | File[]) => {
    const arr = Array.from(files).slice(0, MAX_PHOTOS - photos.length);
    if (arr.length === 0) return;
    setPhotos((p) => [...p, ...arr.map((f) => ({ file: f, url: URL.createObjectURL(f) }))]);
    setPreviewUrls((p) => [...p, ...arr.map((f) => URL.createObjectURL(f))]);
    setError("");
  }, [photos.length]);

  function removePhoto(index: number) {
    setPhotos((p) => p.filter((_, i) => i !== index));
    setPreviewUrls((p) => p.filter((_, i) => i !== index));
  }

  async function uploadPhotos(): Promise<string[]> {
    if (photos.length === 0) return [];
    const urls: string[] = [];
    for (const photo of photos) {
      try {
        const signRes = await fetch("/api/leads/upload-url", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ file_name: photo.file.name, content_type: photo.file.type }),
        });
        if (!signRes.ok) continue;
        const { signedUrl, publicUrl } = await signRes.json();
        const up = await fetch(signedUrl, { method: "PUT", body: photo.file, headers: { "Content-Type": photo.file.type } });
        if (up.ok) urls.push(publicUrl);
      } catch {
        /* photos are optional — skip failures */
      }
    }
    return urls;
  }

  async function requestCode() {
    setOtpError("");
    setOtpStage("requested");
    try {
      const res = await fetch("/api/leads/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: phone.replace(/\D/g, ""), email: email.trim().toLowerCase() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOtpError(data.error || "Could not send a code. Please try again.");
        setOtpStage("idle");
        return;
      }
      setOtpSentTo(phone);
      setOtpDevOnly(!!data.devOnly);
    } catch {
      setOtpError("Could not send a code. Please try again.");
      setOtpStage("idle");
    }
  }

  async function verifyCode() {
    setOtpError("");
    try {
      const res = await fetch("/api/leads/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: phone.replace(/\D/g, ""), code: otpCode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setOtpError(data.error || "Incorrect code.");
        return;
      }
      setOtpToken(data.otpToken);
      setOtpStage("verified");
    } catch {
      setOtpError("Could not verify. Please try again.");
    }
  }

  function next() {
    if (!canAdvance()) {
      if (currentScreen?.id === "verify" && !smsConsent) setError("Please agree to be contacted by matched pros.");
      else if (currentScreen?.id === "verify" && otpStage !== "verified") setError("Please verify your phone number first.");
      return;
    }
    setError("");
    if (screenIndex < screens.length - 1) {
      // Analytics: track each wizard step server-side
      fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ event: "lead_wizard_step", properties: { step: currentScreen?.id, index: screenIndex } }),
      }).catch(() => {});
      setScreenIndex(screenIndex + 1);
    }
  }

  function back() {
    setError("");
    if (screenIndex > 0) setScreenIndex(screenIndex - 1);
  }

  async function handleSubmit() {
    if (otpStage !== "verified" || !smsConsent) {
      setError("Please verify your phone and agree to be contacted before submitting.");
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const photoUrls = await uploadPhotos();
      const qualifying = trade
        ? Object.fromEntries(Object.entries(answers).filter(([k]) => trade.questions.some((q) => q.id === k)))
        : {};
      const res = await fetch("/api/leads/create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          project_id: projectId || null,
          first_name: firstName.trim(),
          last_name: lastName.trim(),
          email: email.trim().toLowerCase(),
          phone: phone.replace(/\D/g, ""),
          address: address.trim() || null,
          zip_code: zipCode.replace(/\D/g, "").slice(0, 5),
          preferred_timing: timeline,
          priority,
          project_type: category || null,
          notes: notes.trim() || null,
          estimate_mid: estimate ? parseFloat(estimate) : null,
          source: "naili_wizard",
          budget_range: budget || null,
          otp_token: otpToken,
          sms_consent: smsConsent,
          consent_text: "I agree to be contacted by up to 3 matched contractors by phone and/or text about this request.",
          qualifying_answers: qualifying,
          photo_urls: photoUrls,
          website: "",
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Something went wrong. Please try again.");
      submittedRef.current = true;
      router.push(`/get-quotes/success?name=${encodeURIComponent(firstName.trim())}&category=${encodeURIComponent(category || "")}`);
    } catch (err: any) {
      setError(err.message || "Something went wrong. Please try again.");
      setSubmitting(false);
    }
  }

  function setAnswer(qid: string, val: string | string[]) {
    setAnswers((a) => ({ ...a, [qid]: val }));
  }

  function toggleMulti(qid: string, option: string) {
    const cur = (answers[qid] as string[]) || [];
    const next = cur.includes(option) ? cur.filter((o) => o !== option) : [...cur, option];
    setAnswer(qid, next);
  }

  function handlePhoneChange(value: string) {
    const digits = value.replace(/\D/g, "").slice(0, 10);
    if (digits.length >= 7) setPhone(`(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`);
    else if (digits.length >= 4) setPhone(`(${digits.slice(0, 3)}) ${digits.slice(3)}`);
    else setPhone(digits);
  }

  const filteredTrades = TRADES.filter(
    (t) => t.label.toLowerCase().includes(search.toLowerCase()) || t.shortLabel.toLowerCase().includes(search.toLowerCase())
  );
  const estimateNum = estimate ? parseFloat(estimate) : null;

  return (
    <div className="mx-auto max-w-lg px-4 py-6 sm:py-12">
      {/* Header */}
      <div className="text-center mb-6">
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-canvas-100 text-xs font-medium text-ink-500 mb-3">
          <ShieldCheck className="w-3.5 h-3.5" /> Free &middot; Up to 3 pros &middot; No spam
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight">Get free quotes</h1>
        <p className="mt-1.5 text-sm text-ink-500">One quick form. Up to 3 verified pros contact you.</p>
      </div>

      {(category || estimateNum) && (
        <div className="mb-6 flex items-center gap-3 rounded-xl border border-hairline bg-canvas-50 p-3.5">
          <div className="w-10 h-10 rounded-lg bg-canvas-50 border border-hairline flex items-center justify-center flex-shrink-0 text-xl">
            {trade?.emoji || <Home className="w-5 h-5 text-ink-400" />}
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-ink text-sm">{trade?.label || "Home Project"}</p>
            {estimateNum && <p className="text-xs text-ink-500">Estimate: ${estimateNum.toLocaleString()}</p>}
          </div>
          {zip && <div className="text-xs text-ink-400 flex items-center gap-1"><MapPin className="w-3 h-3" />{zip}</div>}
        </div>
      )}

      {screens.length > 0 && <ProgressBar current={screenIndex + 1} total={screens.length} />}

      {/* SCREEN: CATEGORY */}
      {currentScreen?.id === "category" && (
        <div>
          <div className="relative mb-4">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-ink-400" />
            <input
              type="text"
              placeholder="Search (e.g. HVAC, plumbing…)"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-xl border border-hairline bg-canvas-50 py-3 pl-10 pr-4 text-base text-ink placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-ink/10 focus:border-ink/30"
              autoFocus
            />
          </div>
          <div className="grid grid-cols-2 gap-2.5 max-h-[52vh] overflow-y-auto pr-1 pb-2">
            {filteredTrades.map((t) => (
              <button
                key={t.slug}
                type="button"
                onClick={() => setCategory(t.slug)}
                className={cn(
                  "flex flex-col items-start gap-1.5 rounded-2xl border-2 p-4 text-left transition-all active:scale-[0.98]",
                  category === t.slug ? "border-ink bg-canvas-50 shadow-soft" : "border-hairline bg-canvas-50 hover:border-panel"
                )}
              >
                <span className="text-2xl">{t.emoji}</span>
                <span className="text-sm font-semibold text-ink leading-tight">{t.label}</span>
                <span className="text-[11px] text-ink-400 leading-tight">{t.tagline}</span>
                {category === t.slug && <CheckCircle className="w-4 h-4 text-ink ml-auto" />}
              </button>
            ))}
            {filteredTrades.length === 0 && (
              <p className="col-span-2 text-center text-sm text-ink-400 py-8">No matches. Try a different search.</p>
            )}
          </div>
        </div>
      )}

      {/* SCREEN: QUALIFYING QUESTION */}
      {currentQuestion && (
        <div className="space-y-2.5 max-h-[52vh] overflow-y-auto pr-1 pb-2">
          {currentQuestion.type === "single" && currentQuestion.options &&
            currentQuestion.options.map((opt) => (
              <OptionButton key={opt} selected={answers[currentQuestion.id] === opt} onClick={() => setAnswer(currentQuestion.id, opt)}>
                <span className="text-sm text-ink-600">{opt}</span>
              </OptionButton>
            ))}
          {currentQuestion.type === "multi" && currentQuestion.options &&
            currentQuestion.options.map((opt) => {
              const cur = (answers[currentQuestion.id] as string[]) || [];
              const sel = cur.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => toggleMulti(currentQuestion.id, opt)}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-3.5 rounded-xl border-2 text-left transition-all active:scale-[0.98]",
                    sel ? "border-ink bg-canvas-50 shadow-soft" : "border-hairline bg-canvas-50 hover:border-panel"
                  )}
                >
                  <span className={cn("h-5 w-5 rounded border-2 flex items-center justify-center flex-shrink-0", sel ? "bg-ink border-ink" : "border-ink-300")}>
                    {sel && <CheckCircle className="h-3.5 w-3.5 text-canvas-50" />}
                  </span>
                  <span className="text-sm text-ink-600">{opt}</span>
                </button>
              );
            })}
          {currentQuestion.type === "text" && (
            <TextInput type="text" placeholder={currentQuestion.placeholder} value={(answers[currentQuestion.id] as string) || ""} onChange={(e) => setAnswer(currentQuestion.id, e.target.value)} autoFocus />
          )}
          {currentQuestion.type === "number" && (
            <TextInput type="number" inputMode="numeric" placeholder={currentQuestion.placeholder || "Enter a number"} value={(answers[currentQuestion.id] as string) || ""} onChange={(e) => setAnswer(currentQuestion.id, e.target.value)} autoFocus />
          )}
          {currentQuestion.required && <p className="text-xs text-ink-400 pt-1">Required</p>}
        </div>
      )}

      {/* SCREEN: PHOTOS */}
      {currentScreen?.id === "photos" && (
        <div>
          <div className="grid grid-cols-2 gap-2.5">
            {previewUrls.map((u, i) => (
              <div key={u} className="relative aspect-[4/3] rounded-xl overflow-hidden border border-hairline bg-canvas-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={u} alt={`Upload ${i + 1}`} className="h-full w-full object-cover" />
                <button type="button" onClick={() => removePhoto(i)} className="absolute top-1.5 right-1.5 flex h-6 w-6 items-center justify-center rounded-full bg-black/60 text-white" aria-label="Remove photo">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
            {previewUrls.length < MAX_PHOTOS && (
              <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-panel bg-canvas-50 text-ink-400 transition hover:border-ink/30">
                <Camera className="h-6 w-6" />
                <span className="text-xs font-medium">Add photo</span>
                <input type="file" accept="image/jpeg,image/png,image/webp,image/heic" className="hidden" multiple onChange={(e) => e.target.files && handlePhotoFiles(e.target.files)} />
              </label>
            )}
          </div>
          <p className="mt-2 text-xs text-ink-400">Optional — up to {MAX_PHOTOS} photos. Helps pros quote accurately.</p>
        </div>
      )}

      {/* SCREEN: LOCATION */}
      {currentScreen?.id === "location" && (
        <div className="space-y-4">
          <TextInput icon={Home} type="text" placeholder="Street address (optional)" value={address} onChange={(e) => setAddress(e.target.value)} autoFocus />
          <TextInput icon={MapPin} type="text" inputMode="numeric" placeholder="ZIP code" value={zipCode} onChange={(e) => setZipCode(e.target.value.replace(/\D/g, "").slice(0, 5))} />
        </div>
      )}

      {/* SCREEN: TIMELINE */}
      {currentScreen?.id === "timeline" && (
        <div className="space-y-2.5">
          {TIMELINE_OPTIONS.map((opt) => (
            <OptionButton key={opt.value} selected={timeline === opt.value} onClick={() => setTimeline(opt.value)}>
              <span className="text-lg">{opt.icon}</span>
              <div className="flex-1">
                <p className="text-sm font-medium text-ink">{opt.label}</p>
                <p className="text-xs text-ink-400">{opt.desc}</p>
              </div>
            </OptionButton>
          ))}
        </div>
      )}

      {/* SCREEN: BUDGET */}
      {currentScreen?.id === "budget" && (
        <div className="space-y-2.5">
          {BUDGET_OPTIONS.map((opt) => (
            <OptionButton key={opt.value} selected={budget === opt.value} onClick={() => setBudget(opt.value)}>
              <span className="text-sm text-ink-600">{opt.label}</span>
            </OptionButton>
          ))}
          <button type="button" onClick={() => { setBudget(""); next(); }} className="w-full py-1.5 text-sm text-ink-400 hover:text-ink-600 transition">
            Skip — I&apos;m not sure
          </button>
        </div>
      )}

      {/* SCREEN: CONTACT */}
      {currentScreen?.id === "contact" && (
        <div className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <TextInput icon={User} type="text" placeholder="First name" value={firstName} onChange={(e) => setFirstName(e.target.value)} autoFocus />
            <TextInput type="text" placeholder="Last name" value={lastName} onChange={(e) => setLastName(e.target.value)} />
          </div>
          <TextInput icon={Mail} type="email" placeholder="Email address" value={email} onChange={(e) => setEmail(e.target.value)} />
          <TextInput icon={Phone} type="tel" placeholder="Phone number" value={phone} onChange={(e) => handlePhoneChange(e.target.value)} />
          <div>
            <label className="block text-sm font-medium text-ink-600 mb-1.5">Anything else? <span className="text-ink-400">(optional)</span></label>
            <textarea
              placeholder="e.g. keep the existing layout, upgrade all fixtures…"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="w-full px-4 py-3 rounded-xl border border-hairline bg-canvas-50 text-ink placeholder:text-ink-400 focus:outline-none focus:ring-2 focus:ring-ink/10 focus:border-ink/30 transition-all resize-none text-base"
            />
          </div>
        </div>
      )}

      {/* SCREEN: VERIFY + CONSENT */}
      {currentScreen?.id === "verify" && (
        <div className="space-y-4">
          <label className="flex items-start gap-3 rounded-xl border border-hairline bg-canvas-50 p-4 cursor-pointer">
            <input type="checkbox" checked={smsConsent} onChange={(e) => setSmsConsent(e.target.checked)} className="mt-0.5 h-4 w-4 accent-ink" />
            <span className="text-sm text-ink-600 leading-relaxed">
              I agree to be contacted by up to 3 matched contractors by phone and/or text about this request. I can opt out anytime. See our{" "}
              <a href="/privacy" className="underline hover:text-ink" target="_blank" rel="noopener">Privacy Policy</a>.
            </span>
          </label>

          <div className="rounded-xl border border-hairline bg-canvas-50 p-4">
            {otpStage === "idle" && (
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-sm font-medium text-ink">
                  <Lock className="h-4 w-4 text-ink-400" /> Verify your number
                </div>
                <button type="button" onClick={requestCode} disabled={phone.replace(/\D/g, "").length !== 10} className="rounded-lg bg-ink px-4 py-2 text-sm font-semibold text-canvas-50 transition hover:opacity-90 disabled:opacity-40">
                  Send code
                </button>
              </div>
            )}
            {otpStage === "requested" && (
              <div className="space-y-3">
                <p className="text-sm text-ink-600">
                  Enter the code sent to <span className="font-semibold">{otpSentTo}</span>
                  {otpDevOnly && <span className="text-amber-600"> (dev mode — check server logs for the code)</span>}.
                </p>
                <div className="flex gap-2">
                  <input
                    type="text" inputMode="numeric" maxLength={6} placeholder="6-digit code" value={otpCode}
                    onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    className="flex-1 rounded-xl border border-hairline bg-canvas-50 px-4 py-3 text-center text-xl font-bold tracking-[0.3em] text-ink focus:outline-none focus:ring-2 focus:ring-ink/10 focus:border-ink/30" autoFocus
                  />
                  <button type="button" onClick={verifyCode} disabled={otpCode.length !== 6} className="rounded-xl bg-ink px-5 py-3 text-sm font-semibold text-canvas-50 transition hover:opacity-90 disabled:opacity-40">
                    Verify
                  </button>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <button type="button" onClick={requestCode} className="text-ink-400 hover:text-ink-600">Resend code</button>
                  <button type="button" onClick={() => { setOtpStage("idle"); setOtpCode(""); }} className="text-ink-400 hover:text-ink-600">Change number</button>
                </div>
              </div>
            )}
            {otpStage === "verified" && (
              <div className="flex items-center gap-2 text-sm font-medium text-emerald-600">
                <CheckCircle className="h-4 w-4" /> Phone verified
              </div>
            )}
            {otpError && <p className="mt-2 text-sm text-red-600">{otpError}</p>}
          </div>
        </div>
      )}

      {/* Error */}
      {error && <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</div>}

      {/* Nav */}
      <div className="mt-8 flex gap-3">
        {screenIndex > 0 && (
          <button type="button" onClick={back} className="flex items-center justify-center gap-1.5 px-5 py-3.5 rounded-xl border border-hairline text-ink-600 font-medium hover:bg-canvas-100 transition-all active:scale-[0.98]">
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
        )}
        {!isLastScreen ? (
          <button type="button" onClick={next} disabled={!canAdvance()} className={cn(
            "flex-1 flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-semibold transition-all duration-200 text-base",
            canAdvance() ? "bg-ink text-canvas-50 hover:opacity-90 active:scale-[0.98] shadow-lg shadow-ink/20" : "bg-canvas-200 text-ink-400 cursor-not-allowed"
          )}>
            Continue <ArrowRight className="w-4 h-4" />
          </button>
        ) : (
          <button type="button" onClick={handleSubmit} disabled={submitting || !canAdvance()} className={cn(
            "flex-1 flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl font-semibold transition-all duration-200 text-base",
            submitting || !canAdvance() ? "bg-canvas-200 text-ink-400 cursor-not-allowed" : "bg-ink text-canvas-50 hover:opacity-90 active:scale-[0.98] shadow-lg shadow-ink/20"
          )}>
            {submitting ? (<><Loader2 className="w-4 h-4 animate-spin" /> Submitting...</>) : (<><Sparkles className="w-4 h-4" /> Get my free quotes</>)}
          </button>
        )}
      </div>

      {/* Trust signals */}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-ink-400">
        <span className="flex items-center gap-1"><ShieldCheck className="w-3.5 h-3.5" /> Info never sold</span>
        <span className="flex items-center gap-1"><Lock className="w-3.5 h-3.5" /> Phone verified</span>
        <span className="flex items-center gap-1"><ArrowRight className="w-3.5 h-3.5" /> Up to 3 pros</span>
      </div>
    </div>
  );
}
