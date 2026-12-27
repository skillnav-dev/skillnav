import type { Metadata } from "next";
import { parseSkillSource } from "@/lib/skill-install";
import { isDeadSourceUrl } from "@/lib/skill-source";
import type { Skill } from "@/data/types";
import { siteConfig } from "@/lib/constants";
import { HeroSection } from "@/components/home/hero-section";
import { StatsBar } from "@/components/home/stats-bar";
import { ScenarioShortcuts } from "@/components/home/scenario-shortcuts";
import { RolePicks } from "@/components/home/role-picks";
import { EditorialHighlights } from "@/components/home/editorial-highlights";
import { FeaturedTools } from "@/components/home/featured-tools";
import { LatestArticles } from "@/components/home/latest-articles";
import { ShowcaseEntry } from "@/components/showcase/feature";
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

// Keep the first ranked skill per repository ahead of its siblings.
// Cap the candidate window so the home page never fetches the whole catalog.
function mixSources(candidates: Skill[], limit: number) {
  const seen = new Set<string>();
  const first: Skill[] = [];
  const rest: Skill[] = [];
  for (const skill of candidates) {
    if (isDeadSourceUrl(skill.githubUrl)) continue;
    const repo = parseSkillSource(skill.githubUrl)?.repo.toLowerCase();
    if (repo && seen.has(repo)) {
      rest.push(skill);
    } else {
      first.push(skill);
      if (repo) seen.add(repo);
    }
  }
  return first.concat(rest).slice(0, limit);
}

export default async function Home() {
  const [skills, mcpServers] = await Promise.all([
    getFeaturedSkills(30),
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
      <FeaturedTools skills={mixSources(skills, 10)} mcpServers={mcpServers} />
      <ShowcaseEntry />
      <LatestArticles />
      <NewsletterCta />
    </>
  );
}
