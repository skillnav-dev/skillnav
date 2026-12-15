import type { Metadata } from "next";
import { siteConfig } from "@/lib/constants";
import { HeroSection } from "@/components/home/hero-section";
import { StatsBar } from "@/components/home/stats-bar";
import { ScenarioShortcuts } from "@/components/home/scenario-shortcuts";
import { RolePicks } from "@/components/home/role-picks";
import { EditorialHighlights } from "@/components/home/editorial-highlights";
import { FeaturedTools } from "@/components/home/featured-tools";
import { LatestArticles } from "@/components/home/latest-articles";
import { ModelsHub } from "@/components/home/models-hub";
import { NewsletterCta } from "@/components/home/newsletter-cta";
import { WebsiteJsonLd } from "@/components/shared/json-ld";
import { getFeaturedSkills, getFeaturedMcpServers } from "@/lib/data";

export const revalidate = 3600; // 1h ISR

export const metadata: Metadata = {
  alternates: {
    canonical: siteConfig.url,
  },
};

export default async function Home() {
  const [skills, mcpServers] = await Promise.all([
    getFeaturedSkills(10),
    getFeaturedMcpServers(10),
  ]);

  return (
    <>
      <WebsiteJsonLd />
      <HeroSection />
      <section className="border-b border-border/40 bg-muted/30">
        <StatsBar />
        <div className="mx-auto max-w-6xl px-4 sm:px-6">
          <div className="border-t border-border/40" />
        </div>
        <ScenarioShortcuts />
        <RolePicks />
      </section>
      <ModelsHub />
      <EditorialHighlights />
      <FeaturedTools skills={skills} mcpServers={mcpServers} />
      <LatestArticles />
      <NewsletterCta />
    </>
  );
}
