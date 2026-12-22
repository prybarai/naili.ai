import { MetadataRoute } from "next";
import { COST_GUIDES_ALL } from "@/lib/costGuides";
import { TOP_50_CITIES } from "@/lib/cities/cityData";
import { TRADE_SLUGS } from "@/lib/trades";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticPages = [
    { url: "https://www.naili.ai", lastModified: new Date(), changeFrequency: "weekly" as const, priority: 1.0 },
    { url: "https://www.naili.ai/get-quotes", lastModified: new Date(), changeFrequency: "weekly" as const, priority: 0.9 },
    { url: "https://www.naili.ai/services", lastModified: new Date(), changeFrequency: "weekly" as const, priority: 0.9 },
    { url: "https://www.naili.ai/for-pros", lastModified: new Date(), changeFrequency: "weekly" as const, priority: 0.95 },
    { url: "https://www.naili.ai/how-it-works", lastModified: new Date(), changeFrequency: "monthly" as const, priority: 0.6 },
    { url: "https://www.naili.ai/pricing", lastModified: new Date(), changeFrequency: "monthly" as const, priority: 0.7 },
    { url: "https://www.naili.ai/trust", lastModified: new Date(), changeFrequency: "monthly" as const, priority: 0.6 },
    { url: "https://www.naili.ai/faq", lastModified: new Date(), changeFrequency: "monthly" as const, priority: 0.6 },
    { url: "https://www.naili.ai/blog", lastModified: new Date(), changeFrequency: "weekly" as const, priority: 0.85 },
    { url: "https://www.naili.ai/calculators", lastModified: new Date(), changeFrequency: "weekly" as const, priority: 0.8 },
    { url: "https://www.naili.ai/cities", lastModified: new Date(), changeFrequency: "weekly" as const, priority: 0.85 },
    { url: "https://www.naili.ai/terms", lastModified: new Date(), changeFrequency: "monthly" as const, priority: 0.4 },
    { url: "https://www.naili.ai/privacy", lastModified: new Date(), changeFrequency: "monthly" as const, priority: 0.4 },
  ];

  const servicePages = TRADE_SLUGS.map((slug) => ({
    url: `https://www.naili.ai/services/${slug}`,
    lastModified: new Date(),
    changeFrequency: "monthly" as const,
    priority: 0.85,
  }));

  const guidePages = COST_GUIDES_ALL.map((guide) => ({
    url: `https://www.naili.ai/blog/${guide.slug}`,
    lastModified: new Date(guide.updatedAt),
    changeFrequency: "monthly" as const,
    priority: 0.85,
  }));

  // City pages are local *content* (cost, permits, climate), not marketplace
  // listing pages. They never claim contractor availability/counts, so they stay
  // indexable as content. Marketplace coverage gating lives on the lead flow
  // (honest "limited coverage" states), not by hiding this content.
  const cityPages = TOP_50_CITIES.map((city) => ({
    url: `https://www.naili.ai/cities/${city.slug}`,
    lastModified: new Date("2026-07-13"),
    changeFrequency: "monthly" as const,
    priority: 0.8,
  }));

  const cityTradePages = TOP_50_CITIES.flatMap((city) =>
    TRADE_SLUGS.map((slug) => ({
      url: `https://www.naili.ai/cities/${city.slug}/${slug}`,
      lastModified: new Date("2026-07-13"),
      changeFrequency: "monthly" as const,
      priority: 0.75,
    }))
  );

  return [...staticPages, ...servicePages, ...guidePages, ...cityPages, ...cityTradePages];
}
