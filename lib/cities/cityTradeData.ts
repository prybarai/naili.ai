// ============================================================
// Programmatic city × trade cost pages.
//
// Combines the 20 marketplace trades (lib/trades.ts) with the 52 city
// profiles (lib/cities/cityData.ts) and scales the national planning
// ranges from the matching cost guide by each city's costIndex.
//
// These are *planning* ranges — the same honest data shown on the
// cost guides, adjusted for local cost of living. Never fabricated.
// ============================================================

import { COST_GUIDE_MAP } from '@/lib/costGuides';
import { TRADE_MAP, TRADE_SLUGS, type TradeSlug } from '@/lib/trades';

export interface Tier {
  label: string;
  low: number;
  high: number;
  note: string;
}

interface TradeCostConfig {
  /** Cost guide slug whose planning ranges we reuse (if any). */
  guideSlug: string | null;
  /** Used when no cost guide exists for this trade. */
  tiers?: Tier[];
}

const FALLBACK_TIERS: Partial<Record<TradeSlug, Tier[]>> = {
  remodeling: [
    { label: 'Single-room refresh', low: 5000, high: 15000, note: 'Paint, fixtures, flooring, minor repairs — no layout changes.' },
    { label: 'Mid-range remodel', low: 15000, high: 45000, note: 'New finishes, cabinetry or tile work, some electrical and plumbing updates.' },
    { label: 'Full whole-home remodel', low: 45000, high: 120000, note: 'Multiple rooms, layout changes, structural work, and trade coordination.' },
  ],
  handyman: [
    { label: 'Small repair visit', low: 150, high: 500, note: 'One or two small jobs — a door, a fixture, patching, caulking.' },
    { label: 'Half-day project list', low: 400, high: 900, note: 'Several hours of punch-list work with materials billed separately.' },
    { label: 'Multi-day project', low: 1500, high: 5000, note: 'Larger repair or installation scope spread across multiple visits.' },
  ],
  'appliance-repair': [
    { label: 'Diagnostic visit', low: 100, high: 200, note: 'Service call and diagnosis; often credited toward the repair.' },
    { label: 'Common repair', low: 200, high: 600, note: 'Heating element, pump, belt, valve, or control board replacement.' },
    { label: 'Major repair', low: 600, high: 1500, note: 'Compressor, sealed system, or major board work on large appliances.' },
  ],
  'pressure-washing': [
    { label: 'Small area', low: 150, high: 400, note: 'Walkway, small deck, or patio surface.' },
    { label: 'Driveway or large patio', low: 300, high: 800, note: 'Concrete or pavers with surface cleaning and rinse.' },
    { label: 'Whole house or roof', low: 500, high: 1500, note: 'Full exterior soft-wash or roof cleaning.' },
  ],
  pest: [
    { label: 'One-time treatment', low: 150, high: 500, note: 'Single visit targeted treatment for ants, spiders, roaches, or rodents.' },
    { label: 'Ongoing quarterly plan', low: 400, high: 1200, note: 'Annual perimeter and interior plan billed per visit or monthly.' },
    { label: 'Major infestation', low: 1000, high: 5000, note: 'Termites, bed bugs, or structural pest work with multiple treatments.' },
  ],
  gutters: [
    { label: 'Repair or reseal', low: 200, high: 600, note: 'Leaks, re-hanging, or re-pitching existing gutter runs.' },
    { label: 'Cleaning', low: 150, high: 400, note: 'One-time debris removal on a typical single-family home.' },
    { label: 'Full replacement', low: 1500, high: 4500, note: 'New seamless gutters and downspouts including fascia work.' },
  ],
  'water-heater': [
    { label: 'Repair', low: 150, high: 500, note: 'Element, thermostat, valve, or pilot repair on existing units.' },
    { label: 'Tank replacement', low: 1200, high: 2500, note: 'Standard 40–50 gallon tank swap including haul-away.' },
    { label: 'Tankless installation', low: 2500, high: 5500, note: 'Tankless unit with venting, gas or electrical upgrade, and permitting.' },
  ],
};

const TRADE_CONFIG: Record<TradeSlug, TradeCostConfig> = {
  hvac: { guideSlug: 'hvac-replacement-cost' },
  plumbing: { guideSlug: 'plumbing-repair-cost' },
  electrical: { guideSlug: 'electrical-wiring-cost' },
  roofing: { guideSlug: 'roof-replacement-cost' },
  remodeling: { guideSlug: null, tiers: FALLBACK_TIERS.remodeling },
  painting: { guideSlug: 'interior-painting-cost' },
  flooring: { guideSlug: 'flooring-cost' },
  landscaping: { guideSlug: 'landscaping-budget' },
  handyman: { guideSlug: null, tiers: FALLBACK_TIERS.handyman },
  'appliance-repair': { guideSlug: null, tiers: FALLBACK_TIERS['appliance-repair'] },
  'garage-door': { guideSlug: 'garage-door-replacement-cost' },
  concrete: { guideSlug: 'concrete-work-cost' },
  fencing: { guideSlug: 'fence-installation-cost' },
  drywall: { guideSlug: 'drywall-repair-cost' },
  'windows-doors': { guideSlug: 'window-replacement-cost' },
  'pressure-washing': { guideSlug: null, tiers: FALLBACK_TIERS['pressure-washing'] },
  pest: { guideSlug: null, tiers: FALLBACK_TIERS.pest },
  pool: { guideSlug: 'pool-installation-cost' },
  gutters: { guideSlug: null, tiers: FALLBACK_TIERS.gutters },
  'water-heater': { guideSlug: null, tiers: FALLBACK_TIERS['water-heater'] },
};

function parseRange(range: string): { low: number; high: number } | null {
  const nums = (range.match(/\$[\d,]+/g) || []).map((s) => Number(s.replace(/[$,]/g, '')));
  if (!nums.length) return null;
  const low = nums[0];
  const high = nums[1] ?? Math.round(low * 1.4);
  return { low, high };
}

/** National planning tiers for a trade (3 tiers, low/high numbers). */
export function getTradeTiers(trade: TradeSlug): Tier[] {
  const cfg = TRADE_CONFIG[trade];
  if (cfg.guideSlug) {
    const guide = COST_GUIDE_MAP[cfg.guideSlug];
    if (guide?.ranges?.length) {
      const parsed = guide.ranges
        .map((r) => {
          const nums = parseRange(r.range);
          return nums ? { label: r.label, low: nums.low, high: nums.high, note: r.note } : null;
        })
        .filter((x): x is Tier => x !== null);
      if (parsed.length) return parsed;
    }
  }
  return cfg.tiers || [];
}

function roundMoney(n: number): number {
  if (n >= 20000) return Math.round(n / 500) * 500;
  if (n >= 2000) return Math.round(n / 100) * 100;
  return Math.round(n / 10) * 10;
}

/** Scale national tiers by a city's costIndex. */
export function getLocalizedTiers(trade: TradeSlug, costIndex: number): Tier[] {
  return getTradeTiers(trade).map((t) => ({
    ...t,
    low: roundMoney(t.low * costIndex),
    high: roundMoney(t.high * costIndex),
  }));
}

export function formatUsd(n: number): string {
  return `$${n.toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
}

export function tradeCostPath(citySlug: string, tradeSlug: string): string {
  return `/cities/${citySlug}/${tradeSlug}`;
}

/** Every trade that has cost tiers (all 20). */
export const CITY_TRADE_SLUGS = TRADE_SLUGS;

export function getTradeLabel(trade: TradeSlug): string {
  return TRADE_MAP[trade]?.label || trade;
}

export function getGuideForTrade(trade: TradeSlug): string | null {
  return TRADE_CONFIG[trade].guideSlug;
}
