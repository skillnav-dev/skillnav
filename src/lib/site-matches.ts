import { getModelCatalog } from "@/data/model-catalog";
import { TOPICS } from "@/data/topics";
import { navItems } from "./constants";

export function siteMatches(query: string) {
  const clean = (s: string) => s.toLowerCase().replace(/[\s._-]/g, "");
  const key = clean(query);
  if (!key) return [];
  const matches = (s: string) => clean(s).includes(key);
  return [
    { label: "栏目", items: navItems.filter(n => matches(n.title)) },
    { label: "专题", items: TOPICS
      .filter(t => [t.name, t.slug, ...t.keywords].some(matches))
      .map(t => ({ title: t.name, href: "/topics/" + t.slug })) },
    { label: "模型", items: getModelCatalog()
      .filter(m => matches(m.name) || matches(m.providerSlug))
      .sort((a, b) => Number(clean(b.name) === key) - Number(clean(a.name) === key))
      .map(m => ({ title: m.name, href: "/models/" + m.slug })) },
  ];
}
