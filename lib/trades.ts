// ============================================================
// Marketplace trades — single source of truth for the 20 service
// categories in scope. Used by: service pages, lead wizard,
// contractor onboarding, matching engine, city pages.
// ============================================================

export type TradeSlug =
  | 'hvac' | 'plumbing' | 'electrical' | 'roofing' | 'remodeling'
  | 'painting' | 'flooring' | 'landscaping' | 'handyman' | 'appliance-repair'
  | 'garage-door' | 'concrete' | 'fencing' | 'drywall' | 'windows-doors'
  | 'pressure-washing' | 'pest' | 'pool' | 'gutters' | 'water-heater';

export interface TradeQuestion {
  id: string;
  question: string;
  type: 'single' | 'multi' | 'text' | 'number';
  options?: string[];          // for single/multi
  placeholder?: string;        // for text/number
  required?: boolean;
}

export interface TradeDefinition {
  slug: TradeSlug;
  label: string;
  shortLabel: string;          // nav / tight UI
  emoji: string;               // raw emoji (used in wizard grid + cards)
  tagline: string;             // one-line value prop for homeowner
  description: string;         // 1-2 sentence plain-language description
  questions: TradeQuestion[];  // per-trade qualifying config (Phase 2 wizard)
  relatedPricingGuide?: string; // blog cost-guide slug for internal linking
}

export const TRADES: TradeDefinition[] = [
  {
    slug: 'hvac',
    label: 'Heating & AC',
    shortLabel: 'HVAC',
    emoji: '🌡️',
    tagline: 'Furnace, AC, heat pump — repair or replace.',
    description: 'Heating, cooling, and ventilation work. Repairs, replacements, and new installs for furnaces, air conditioners, heat pumps, and ductwork.',
    questions: [
      { id: 'hvac_system', question: 'What system needs help?', type: 'single', options: ['Furnace / heating', 'Central AC', 'Heat pump', 'Ductwork', 'Water heater-linked system', 'Not sure'], required: true },
      { id: 'hvac_age', question: 'How old is the system (if you know)?', type: 'single', options: ["Under 5 years", '5–10 years', '10–15 years', '15+ years', 'Not sure'] },
      { id: 'hvac_symptom', question: 'What\u2019s happening?', type: 'single', options: ['Not working at all', 'Running but not heating/cooling', 'Poor airflow', 'Strange noise', 'High energy bills', 'Just want a quote / replacement'], required: true },
      { id: 'hvac_fix', question: 'Repair or replace?', type: 'single', options: ['Try to repair it', 'Open to either', 'Plan to replace', 'Not sure'] },
    ],
    relatedPricingGuide: 'hvac-replacement-cost',
  },
  {
    slug: 'plumbing',
    label: 'Plumbing',
    shortLabel: 'Plumbing',
    emoji: '🚿',
    tagline: 'Leaks, clogs, installs, and emergency calls.',
    description: 'Plumbing repairs and installations — leaky faucets, clogged drains, water heater work, repipes, and new fixture installs.',
    questions: [
      { id: 'plumb_fixture', question: 'What\u2019s the issue?', type: 'single', options: ['Sink faucet', 'Toilet', 'Shower / tub', 'Drain / sewer line', 'Water heater', 'Outdoor / irrigation', 'Multiple or not sure'], required: true },
      { id: 'plumb_type', question: 'What kind of problem?', type: 'single', options: ['Leak', 'Clog / slow drain', 'No water / low pressure', 'Installing something new', 'Just needs inspection'], required: true },
      { id: 'plumb_emergency', question: 'Is this an emergency?', type: 'single', options: ['Yes — water is actively leaking', "No, it can wait"], required: true },
    ],
    relatedPricingGuide: 'plumbing-repair-cost',
  },
  {
    slug: 'electrical',
    label: 'Electrical',
    shortLabel: 'Electrical',
    emoji: '⚡',
    tagline: 'Outlets, panels, lighting, and rewiring.',
    description: 'Licensed electrical work — outlets and switches, panels, lighting installs, EV chargers, and whole-home rewiring.',
    questions: [
      { id: 'elec_scope', question: 'What electrical work do you need?', type: 'single', options: ['Outlet / switch repair or add', 'Light fixture / ceiling fan install', 'Panel or breaker work', 'EV charger install', 'Whole-home rewiring', 'Other / not sure'], required: true },
      { id: 'elec_safety', question: 'Any of these?', type: 'multi', options: ['Flickering lights', 'Breakers tripping often', 'Burning smell from outlet', 'None of these'] },
      { id: 'elec_permit', question: 'Does the property need a permit for this?', type: 'single', options: ['Yes', 'No', 'Not sure'] },
    ],
    relatedPricingGuide: 'electrical-repair-cost',
  },
  {
    slug: 'roofing',
    label: 'Roofing',
    shortLabel: 'Roofing',
    emoji: '🏠',
    tagline: 'Replacement, repair, and storm damage.',
    description: 'Roof repair and replacement for asphalt shingle, metal, tile, and flat systems, including storm damage and leak fixes.',
    questions: [
      { id: 'roof_type', question: 'What\u2019s the situation?', type: 'single', options: ['Leak / active problem', 'Storm or hail damage', 'Re-roof (old roof, no leak)', 'Just an inspection / quote'], required: true },
      { id: 'roof_age', question: 'How old is the current roof?', type: 'single', options: ['Under 10 years', '10–20 years', '20+ years', 'Not sure'] },
      { id: 'roof_roofline', question: 'Is the roof steep or multi-level?', type: 'single', options: ['Single story, easy access', 'Steep or multi-level', 'Not sure'] },
    ],
    relatedPricingGuide: 'roof-replacement-cost',
  },
  {
    slug: 'remodeling',
    label: 'Remodeling & Renovation',
    shortLabel: 'Remodeling',
    emoji: '🔨',
    tagline: 'Kitchens, baths, basements, and additions.',
    description: 'General remodeling — kitchens, bathrooms, basements, room additions, and whole-home renovations led by General Contractors.',
    questions: [
      { id: 'remo_room', question: 'Which space?', type: 'single', options: ['Kitchen', 'Bathroom', 'Basement', 'Whole home / multiple rooms', 'Addition', 'Other'], required: true },
      { id: 'remo_scope', question: 'How big a project?', type: 'single', options: ['Cosmetic update (paint, fixtures)', 'Mid-range remodel', 'Full gut renovation', 'Addition / structural'], required: true },
      { id: 'remo_timeline', question: 'When are you looking to start?', type: 'single', options: ['ASAP', 'Within a month', 'This season', 'Planning ahead'] },
    ],
    relatedPricingGuide: 'home-remodeling-cost',
  },
  {
    slug: 'painting',
    label: 'Painting',
    shortLabel: 'Painting',
    emoji: '🖌️',
    tagline: 'Interior and exterior painting.',
    description: 'Professional interior and exterior painting — walls, ceilings, trim, cabinets, and specialty finishes.',
    questions: [
      { id: 'paint_area', question: 'Interior or exterior?', type: 'single', options: ['Interior', 'Exterior', 'Both'], required: true },
      { id: 'paint_rooms', question: 'About how many rooms / how much area?', type: 'single', options: ['1 room', '2–3 rooms', '4+ rooms / whole home', 'Exterior (full house)', 'Exterior (partial)'], required: true },
      { id: 'paint_prep', question: 'Any repairs needed first?', type: 'single', options: ['No — just paint', 'Minor drywall / trim repairs', 'Cracked or peeling surfaces', 'Not sure'] },
    ],
    relatedPricingGuide: 'interior-painting-cost',
  },
  {
    slug: 'flooring',
    label: 'Flooring',
    shortLabel: 'Flooring',
    emoji: '🪵',
    tagline: 'Hardwood, tile, carpet, and LVP installs.',
    description: 'Flooring installation and replacement — hardwood, tile, carpet, laminate, LVP, and refinishing.',
    questions: [
      { id: 'floor_material', question: 'What flooring are you getting?', type: 'single', options: ['Hardwood / engineered wood', 'Tile', 'LVP / vinyl', 'Laminate', 'Carpet', 'Refinish existing'], required: true },
      { id: 'floor_area', question: 'Roughly how much space?', type: 'single', options: ['1 room', '2–3 rooms', 'Whole home'], required: true },
      { id: 'floor_subfloor', question: 'Any subfloor or leveling concerns?', type: 'single', options: ['No — flat and ready', 'Uneven spots / leveling needed', 'Removing old flooring first', 'Not sure'] },
    ],
    relatedPricingGuide: 'flooring-cost',
  },
  {
    slug: 'landscaping',
    label: 'Landscaping & Outdoor',
    shortLabel: 'Landscaping',
    emoji: '🌳',
    tagline: 'Yards, patios, gardens, and hardscape.',
    description: 'Landscaping — lawn, planting, irrigation, patios, walkways, retaining walls, and other outdoor hardscape.',
    questions: [
      { id: 'land_scope', question: 'What\u2019s the project?', type: 'single', options: ['Lawn / turf', 'Planting / garden beds', 'Patio / walkway / hardscape', 'Irrigation / sprinklers', 'Retaining wall', 'Full-yard redesign'], required: true },
      { id: 'land_size', question: 'Roughly how large is the area?', type: 'single', options: ['Small (under 500 sq ft)', 'Medium (500–2,000 sq ft)', 'Large (2,000+ sq ft)', 'Not sure'] },
      { id: 'land_inex', question: 'Design help needed, or just install?', type: 'single', options: ['Need design + install', 'Install only — I have a plan', 'Not sure'] },
    ],
    relatedPricingGuide: 'landscaping-cost',
  },
  {
    slug: 'handyman',
    label: 'Handyman',
    shortLabel: 'Handyman',
    emoji: '🛠️',
    tagline: 'Small jobs and to-do lists around the home.',
    description: 'General handyman work — small repairs, assembly, fixtures, drywall patches, and punch-list items.',
    questions: [
      { id: 'hand_scope', question: 'What kind of jobs?', type: 'multi', options: ['Fixture installs / mounting', 'Drywall & paint patches', 'Door / window fixes', 'Furniture assembly', 'Outdoor repairs', 'Plumbing / electrical basics', 'Other'], required: true },
      { id: 'hand_count', question: 'About how many separate tasks?', type: 'single', options: ['Just 1–2', 'A short to-do list (3–5)', 'A longer list (6+)'], required: true },
      { id: 'hand_material', question: 'Do you have the materials/parts?', type: 'single', options: ['Yes, have everything', 'Need help sourcing parts', 'Mixed / not sure'] },
    ],
  },
  {
    slug: 'appliance-repair',
    label: 'Appliance Repair',
    shortLabel: 'Appliances',
    emoji: '🧺',
    tagline: 'Washer, dryer, fridge, oven, and more.',
    description: 'Repair for major home appliances — washers, dryers, refrigerators, ovens, dishwashers, and more.',
    questions: [
      { id: 'appl_unit', question: 'Which appliance?', type: 'single', options: ['Washer / dryer', 'Refrigerator / freezer', 'Oven / range / cooktop', 'Dishwasher', 'Other'], required: true },
      { id: 'appl_issue', question: 'What\u2019s it doing?', type: 'single', options: ['Won\u2019t start / turn on', 'Not working properly', 'Leaking', 'Making noise', 'Error code'], required: true },
      { id: 'appl_age', question: 'How old is it?', type: 'single', options: ['Under 3 years', '3–7 years', '7+ years', 'Not sure'] },
    ],
  },
  {
    slug: 'garage-door',
    label: 'Garage Door',
    shortLabel: 'Garage Door',
    emoji: '🚪',
    tagline: 'Repair, springs, openers, and new doors.',
    description: 'Garage door repair and installation — springs, openers, panels, and full door replacement.',
    questions: [
      { id: 'gd_scope', question: 'What\u2019s needed?', type: 'single', options: ['Repair (won\u2019t open/close)', 'Spring / cable replacement', 'New opener', 'New door / panels', 'Inspection'], required: true },
      { id: 'gd_safety', question: 'Any of these?', type: 'multi', options: ['Door off track', 'Loud grinding noise', 'Door stuck partway', 'None of these'] },
      { id: 'gd_residential', question: 'Residential or commercial?', type: 'single', options: ['Residential', 'Commercial'] },
    ],
  },
  {
    slug: 'concrete',
    label: 'Concrete',
    shortLabel: 'Concrete',
    emoji: '🧱',
    tagline: 'Driveways, patios, walkways, and foundations.',
    description: 'Concrete work — driveways, patios, walkways, steps, slabs, and foundation repairs.',
    questions: [
      { id: 'conc_type', question: 'What\u2019s the project?', type: 'single', options: ['Driveway', 'Patio / porch slab', 'Walkway / steps', 'Foundation / footing repair', 'Other'], required: true },
      { id: 'conc_scope', question: 'New pour or repair?', type: 'single', options: ['Brand new pour', 'Replace existing', 'Repair cracks / leveling'], required: true },
      { id: 'conc_access', question: 'Is there good access for a truck?', type: 'single', options: ['Yes, easy access', 'Somewhat tight', 'Limited / no truck access', 'Not sure'] },
    ],
  },
  {
    slug: 'fencing',
    label: 'Fencing',
    shortLabel: 'Fencing',
    emoji: '⛺',
    tagline: 'Wood, vinyl, metal, and privacy fences.',
    description: 'Fence installation and repair — wood, vinyl, aluminum, chain-link, and privacy fences.',
    questions: [
      { id: 'fence_type', question: 'What kind of fence?', type: 'single', options: ['Wood / privacy', 'Vinyl / PVC', 'Metal / aluminum', 'Chain-link', 'Repair existing'], required: true },
      { id: 'fence_extent', question: 'Roughly how much fencing?', type: 'single', options: ['Under 100 ft', '100–300 ft', '300+ ft', 'Not sure'] },
      { id: 'fence_permit', question: 'Need a permit / HOA approval?', type: 'single', options: ['Yes', 'No', 'Not sure'] },
    ],
    relatedPricingGuide: 'fencing-cost',
  },
  {
    slug: 'drywall',
    label: 'Drywall',
    shortLabel: 'Drywall',
    emoji: '🧰',
    tagline: 'Install, repair, and finishing.',
    description: 'Drywall installation and repair — hanging, taping, mudding, texturing, and patching.',
    questions: [
      { id: 'dry_scope', question: 'Install or repair?', type: 'single', options: ['New install (new walls / rooms)', 'Repair holes / damage', 'Patch small holes', 'Texturing / skim coat'], required: true },
      { id: 'dry_size', question: 'Roughly how much?', type: 'single', options: ['A few patches', '1–2 rooms', 'Whole home / large area'], required: true },
      { id: 'dry_finish', question: 'Finish level needed?', type: 'single', options: ['Standard (paint-ready)', 'Level 5 / smooth finish', 'Textured finish', 'Not sure'] },
    ],
  },
  {
    slug: 'windows-doors',
    label: 'Windows & Doors',
    shortLabel: 'Windows & Doors',
    emoji: '🪟',
    tagline: 'Replacement windows and entry doors.',
    description: 'Window and door replacement and installation — energy-efficient windows, entry doors, and patio doors.',
    questions: [
      { id: 'wd_scope', question: 'Windows, doors, or both?', type: 'single', options: ['Windows only', 'Entry door', 'Patio / sliding door', 'Both windows and doors'], required: true },
      { id: 'wd_count', question: 'How many?', type: 'single', options: ['1–3', '4–8', '9+', 'Not sure'] },
      { id: 'wd_reason', question: 'Why replace?', type: 'single', options: ['Energy efficiency / drafts', 'Old / broken', 'Aesthetic / curb appeal', 'New build / addition'] },
    ],
    relatedPricingGuide: 'window-replacement-cost',
  },
  {
    slug: 'pressure-washing',
    label: 'Pressure Washing',
    shortLabel: 'Pressure Washing',
    emoji: '💦',
    tagline: 'Driveways, siding, decks, and more.',
    description: 'Pressure washing and soft-washing for driveways, siding, decks, patios, roofs, and commercial surfaces.',
    questions: [
      { id: 'pw_surface', question: 'What\u2019s being cleaned?', type: 'single', options: ['Driveway / concrete', 'House siding', 'Deck / patio', 'Roof', 'Multiple surfaces'], required: true },
      { id: 'pw_build', question: 'Roughly how big?', type: 'single', options: ['Small area', 'Average house / driveway', 'Large property / commercial'], required: true },
      { id: 'pw_stain', question: 'Main concern?', type: 'single', options: ['Dirt / grime', 'Mold / mildew / algae', 'Oil / stains', 'General maintenance'] },
    ],
  },
  {
    slug: 'pest',
    label: 'Pest Control',
    shortLabel: 'Pest Control',
    emoji: '🐜',
    tagline: 'Termites, rodents, and household pests.',
    description: 'Pest control and extermination — termites, rodents, ants, roaches, bed bugs, wasps, and wildlife exclusion.',
    questions: [
      { id: 'pest_type', question: 'What pest?', type: 'single', options: ['Termites', 'Rodents (mice / rats)', 'Ants', 'Roaches', 'Bed bugs', 'Wasps / bees', 'Other / not sure'], required: true },
      { id: 'pest_severity', question: 'How bad is it?', type: 'single', options: ['Just spotted a few', 'Regular sightings', 'Infestation / damage found'], required: true },
      { id: 'pest_owner', question: 'Own or rent?', type: 'single', options: ['I own the property', 'I rent'], required: true },
    ],
  },
  {
    slug: 'pool',
    label: 'Pool Services',
    shortLabel: 'Pool',
    emoji: '🏊',
    tagline: 'Install, repair, and maintenance.',
    description: 'Pool services — installation, repairs, equipment, and maintenance for residential and commercial pools.',
    questions: [
      { id: 'pool_scope', question: 'What do you need?', type: 'single', options: ['New pool install', 'Repair / equipment', 'Maintenance / cleaning service', 'Inspection'], required: true },
      { id: 'pool_type', question: 'What kind of pool?', type: 'single', options: ['In-ground', 'Above-ground', 'Planning to build'], required: true },
      { id: 'pool_time', question: 'When do you need it?', type: 'single', options: ['ASAP', 'Before summer', 'This season', 'Planning ahead'] },
    ],
  },
  {
    slug: 'gutters',
    label: 'Gutters & Downspouts',
    shortLabel: 'Gutters',
    emoji: '🌧️',
    tagline: 'Install, repair, cleaning, and guards.',
    description: 'Gutter services — installation, repair, cleaning, and gutter guard installation.',
    questions: [
      { id: 'gutt_scope', question: 'What\u2019s needed?', type: 'single', options: ['New gutters', 'Repair existing', 'Cleaning', 'Gutter guards'], required: true },
      { id: 'gutt_material', question: 'Material preference?', type: 'single', options: ['Seamless aluminum', 'Copper', 'Vinyl', 'No preference'], required: true },
      { id: 'gutt_story', question: 'Single or multi-story?', type: 'single', options: ['Single story', 'Two story', 'Multi-level / steep'] },
    ],
  },
  {
    slug: 'water-heater',
    label: 'Water Heater',
    shortLabel: 'Water Heater',
    emoji: '♨️',
    tagline: 'Repair, replacement, and tankless installs.',
    description: 'Water heater services — repair, replacement, and tankless installation for gas and electric units.',
    questions: [
      { id: 'wh_issue', question: 'What\u2019s going on?', type: 'single', options: ['No hot water', 'Not enough hot water', 'Leaking', 'Old unit — replacing proactively', 'Just a quote'], required: true },
      { id: 'wh_type', question: 'Current type?', type: 'single', options: ['Tank (gas)', 'Tank (electric)', 'Tankless', 'Not sure'], required: true },
      { id: 'wh_pref', question: 'Replacement type preference?', type: 'single', options: ['Same type', 'Tankless', 'Open to recommendation', 'Not sure'] },
    ],
  },
];

export const TRADE_MAP: Record<TradeSlug, TradeDefinition> =
  Object.fromEntries(TRADES.map((t) => [t.slug, t])) as Record<TradeSlug, TradeDefinition>;

export function getTrade(slug: string): TradeDefinition | undefined {
  return TRADE_MAP[slug as TradeSlug];
}

export const TRADE_SLUGS: TradeSlug[] = TRADES.map((t) => t.slug);
