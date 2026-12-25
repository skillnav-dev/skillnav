import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import {
  MODEL_COMPARE_PAIRS,
  comparePairSlug,
  reversedPairSlug,
} from "./src/data/model-compare-pairs";
import { LEGACY_SKILL_SLUGS } from "./src/data/legacy-skill-slugs";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      // Reversed model-compare URLs (b-vs-a) 301 to the canonical alphabetical slug.
      ...MODEL_COMPARE_PAIRS.map((p) => ({
        source: `/models/compare/${reversedPairSlug(p.a, p.b)}`,
        destination: `/models/compare/${comparePairSlug(p.a, p.b)}`,
        statusCode: 301 as const,
      })),
      // Duplicate Anthropic skill pages 301 to the complete ones.
      ...["/skills", "/en/skills"].flatMap((base) =>
        LEGACY_SKILL_SLUGS.map(({ from, to }) => ({
          source: `${base}/${from}`,
          destination: `${base}/${to}`,
          statusCode: 301 as const,
        })),
      ),
    ];
  },
};

export default nextConfig;

initOpenNextCloudflareForDev();
