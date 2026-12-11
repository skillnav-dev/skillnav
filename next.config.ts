import type { NextConfig } from "next";
import { initOpenNextCloudflareForDev } from "@opennextjs/cloudflare";
import {
  MODEL_COMPARE_PAIRS,
  comparePairSlug,
  reversedPairSlug,
} from "./src/data/model-compare-pairs";

const nextConfig: NextConfig = {
  async redirects() {
    // Reversed model-compare URLs (b-vs-a) 301 to the canonical alphabetical slug.
    return MODEL_COMPARE_PAIRS.map((p) => ({
      source: `/models/compare/${reversedPairSlug(p.a, p.b)}`,
      destination: `/models/compare/${comparePairSlug(p.a, p.b)}`,
      statusCode: 301 as const,
    }));
  },
};

export default nextConfig;

initOpenNextCloudflareForDev();
