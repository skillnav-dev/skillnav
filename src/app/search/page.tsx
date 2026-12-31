import { HeroSection } from "@/components/home/hero-section";
import { ScenarioShortcuts } from "@/components/home/scenario-shortcuts";

export const metadata = { title: "全站任务搜索", robots: { index: false, follow: true } };

export default function SearchPage() {
  return <><HeroSection standalone /><ScenarioShortcuts /></>;
}
