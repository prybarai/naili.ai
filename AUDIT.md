# Naili.ai — Pre-Build Audit (Phase 0)

Date: 2026-07-31. Auditor: agent (autonomous). Repo root: `prybar/` (git: `naili-ai`, branch `main`).

## 1. Framework, language, versions, hosting

| Item | Value |
| ---- | ----- |
| Framework | Next.js **14.2.15** (App Router) |
| Language | TypeScript 5.6.2 |
| Styling | Tailwind CSS 3.4.13 + custom design tokens (`globals.css`) |
| Package mgr | npm + pnpm lockfiles both present (use **pnpm** per workspace notes) |
| Hosting | Vercel (auto-deploy from `main`). `vercel.json` present. |
| CI | None configured (Vercel git deploys only). |
| Build | ✅ **Green** — 26/26 routes compile, zero errors (verified 2026-07-31). |
| Lint | `next lint` script defined; no CI gate. |

## 2. Existing routes & state

### Public / marketing
| Route | State |
| ----- | ----- |
| `/` | ✅ Complete — AI photo→estimate wizard (homeowner). Strong. |
| `/pro` | ⚠️ Functional but **off-message** — sells "better briefs", has a "$29/mo Pro plan" and "priority lead matching" (pay-to-play, violates FREE-leads wedge). Needs rewrite. |
| `/for-pros` | ❌ Does not exist — **must build** (highest-priority page). |
| `/how-it-works` | ❌ Does not exist — **must build**. |
| `/trust` | ❌ Does not exist — **must build**. |
| `/pricing` | ❌ Does not exist — **must build**. |
| `/faq` | ❌ Does not exist — **must build**. |
| `/blog` + `/blog/[slug]` | ✅ Complete — 25 cost guides, SEO good. Keep. |
| `/cities` + `/cities/[slug]` | ⚠️ 52 pages, **all published, un-gated**. Violates "gate on real coverage" rule. **Must gate.** |
| `/calculators` | ✅ Complete. |
| `/privacy` | ⚠️ Exists but needs marketplace + CCPA/TCPA updates. |
| `/` blog cross-links | ✅ Good internal linking already. |

### Homeowner flow
| Route | State |
| ----- | ----- |
| `/get-quotes` | ⚠️ Multi-step lead form (4 steps) → `leads`. **No OTP, no photo, no qualifying questions, no consent checkbox (TCPA).** Needs Phase 2 overhaul. |
| `/get-quotes/success` | ✅ Basic confirmation exists; needs expectations + manage-request link. |
| `/vision/*` (start, results, unified, demo) | ⚠️ AI-estimate pipeline (real). `/vision/start` + `/vision/results/[project_id]` are the live flow. Keep as-is (works), do not break. `/vision/demo`, `/vision/unified` are legacy/demo — candidates to noindex. |
| `/my-projects` | ⚠️ localStorage vision board (auth-gated by middleware). Not marketplace-relevant. Keep. |

### Contractor
| Route | State |
| ----- | ----- |
| `/pro` | ⚠️ See above — needs full rewrite per Phase 1/3. |
| `/pro/success` | ✅ Basic. |
| Contractor dashboard | ❌ **Does not exist** — must build (Phase 3). |

### Auth / legal / infra
| Route | State |
| ----- | ----- |
| `/auth/login`, `/auth/signup`, `/auth/callback`, `/auth/signout` | ✅ Supabase Auth wired; used by /my-projects. Keep. |
| `/api/health` | ✅ Exists. |
| API routes | See §5. |

## 3. Database & schema (Supabase Postgres)

Tables (from migrations, verified against `supabase/migrations/`):
- `homeowners`, `projects`, `estimates`, `material_lists`, `project_briefs`, `leads`, `contractor_scans`, `quote_scans`, `dispute_letters`, `analytics_events`, `ai_analyses`, `contractor_signups`, `lead_connections`, `intelligence_reports`, `project_videos`.

Schema is **AI-estimate-centric**, not marketplace-centric. Missing for Phase 2–4:
- **Lead qualifying answers** (per-trade JSON answers), **photos**, **OTP verification**, **TCPA consent (text+timestamp+IP)**.
- **Contractor full profile** (license verification, insurance, capacity, service area radius, notification prefs, status/verification, claimed/unclaimed).
- **Matching engine tables** (match attempts, routing log, response times, accept/decline, scores/decay).
- **Review table** (verified-job reviews for flywheel).
- `leads` currently has partial columns added ad hoc (`scope_summary`, `photo_urls`, `estimate_*`, etc.) — the `leads/create` route does "full → core → minimal" fallback inserts to survive schema drift. Fragile.

## 4. Auth implementation

- Supabase Auth via `@supabase/ssr`. Middleware protects `/my-projects`, redirects authed users off `/auth/*`. Service-role client (`supabaseAdmin`) used by all API routes. RLS present on tables (service_role bypass, selected user policies).
- **No contractor auth role**; no admin auth. Admin gating is none (admin routes all redirect to `/pro` in next.config).

## 5. API surface (existing)

| Route | Purpose | Status |
| ----- | ------- | ------ |
| `/api/projects/{create,get,update,count}` | AI project lifecycle | ✅ real |
| `/api/projects/{upload-image,signed-upload-url}` | Supabase storage upload | ✅ real |
| `/api/leads/create` | Homeowner lead → `leads` | ⚠️ no OTP/TCPA |
| `/api/vision/*` (analyze, estimate, materials, brief, concepts, annotate, update-estimate, results-data, intelligence-report) | AI pipeline | ✅ real, works |
| `/api/vision/submit-lead` | Vision results lead capture | ✅ real |
| `/api/contractors/signup` | Contractor signup → `contractor_signups` | ✅ real (pending only) |
| `/api/stripe/{create-checkout,check-status,create-portal,webhook}` | Subscriptions | ⚠️ stubbed (no keys) |
| `/api/health` | Uptime | ✅ |

## 6. Providers / env

| Provider | Env keys | Status |
| -------- | -------- | ------ |
| Supabase (DB/auth/storage) | ✅ configured | ✅ Working |
| OpenAI (image gen) | ✅ configured | ✅ Working |
| Anthropic (Claude materials) | ✅ configured | ✅ Working |
| DeepSeek (vision) | (via lib) | ✅ Working |
| Google Maps (address autocomplete) | ✅ configured | ✅ |
| Replicate | token | ❌ **Expired** (commented out) |
| Stripe | keys/price ids | ❌ **Missing** |
| Resend (email) | RESEND_API_KEY | ❌ **Missing** — no email at all today |
| SMS provider | none configured | ❌ **Missing** — none today |
| PostHog | key | ❌ **Missing** (client lib present, no key) |
| CareerOneStop (license verify) | user id/token | ❌ **Missing** |
| **Prybar Core** | **webhook URL + secret** | ❌ **Missing — BLOCKS Phase 5** |

## 7. Analytics / monitoring / SEO

- Analytics: PostHog (client + server) present but **unconfigured (no key)**. Server events also write to `analytics_events` table (works). **No GA4, no server-side conversion tracking.**
- Error monitoring: **None** (no Sentry). `app/error.tsx` exists.
- SEO: sitemap.ts + robots.ts exist. Schema.org on homepage only. No per-page OG cards beyond title/desc on a few pages. No `AggregateRating` (correct — no real reviews). City pages have good local content but are **un-gated**.

## 8. Prybar API surface available to integrate against

**None discoverable in repo or env.** No prybar codebase in this workspace, no webhook URL, no secret, no documented endpoint contract. The only references are marketing copy on `/pro`. 

**Implication:** Phase 5 (the point) **cannot be exercised** without Prybar credentials/API docs. I will build the full **integration layer** (provisioning, lead-push, idempotency, dead-letter, attribution funnel, upgrade-moment hooks, review-loop) as **config-ready, feature-flagged code** that activates the moment `PRYBAR_CORE_WEBHOOK_URL` + secret are set and the contract is confirmed. This is the honest, non-breaking path.

## 9. Broken links / errors / dead code

- Build: zero errors, zero type errors.
- `next.config.js` redirects several paths to `/pro` or `/` (cost-guides → `/`, share → my-projects, admin → /pro). Some are dead-end UX; `/cost-guides/*` redirect is questionable now that cost guides live under `/blog`. 
- Demo/legacy: `/vision/demo`, `/vision/unified`, `/test-*.html`, `test-*.sh` files are dead/dev artifacts.
- No lorem/placeholder text found in shipped pages.

## 10. What's genuinely blocking (no credentials/access)

1. **Prybar integration** (webhook URL + secret + API contract) — Phase 5.
2. **Email** (Resend key) — homeowner/pro email confirmations.
3. **SMS** (no provider configured) — lead notifications + OTP-by-SMS + STOP/HELP. Will need a provider (Twilio/others); **no provider chosen/credentialed**.
4. **Stripe** (keys + price ids) — Prybar upgrade billing.
5. **PostHog key / GA4 + GSC** — analytics instrumentation.
6. **CareerOneStop** (license verification) — will fall back to manual admin review.
7. **Legal review** — Terms/Privacy/Contractor Agreement must be attorney-reviewed before launch (flag only).
8. **Contractor coverage data** — no real verified contractors exist yet; city pages must be gated on coverage, not fabricated.

## Verdict / approach

Keep: the working AI-estimate pipeline, the design system, blog/cost-guide SEO, Supabase infra, auth scaffolding. 
Rewrite: `/pro` messaging, lead flow (add OTP/TCPA/photos/qualifying), city-page gating. 
Build new: `/for-pros`, `/how-it-works`, `/trust`, `/pricing`, `/faq`, service-category pages, contractor onboarding+dashboard+admin, matching engine, Prybar integration layer (config-ready).
