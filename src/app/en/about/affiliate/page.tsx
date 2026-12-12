import type { Metadata } from "next";
import Link from "next/link";
import { getLiveAffiliatePrograms } from "@/data/affiliate-programs";
import { getLiveOwnedProducts } from "@/data/owned-products";
import { siteConfig } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Affiliate Disclosure",
  description:
    "Which SkillNav links are affiliate links, how they are labeled, and why they do not affect prices or rankings.",
  alternates: {
    canonical: `${siteConfig.url}/en/about/affiliate`,
    languages: {
      "zh-CN": `${siteConfig.url}/about/affiliate`,
      en: `${siteConfig.url}/en/about/affiliate`,
    },
  },
};

const UPDATED_AT = "2026-12-12";

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2">
      <h2 className="text-base font-semibold text-foreground">{title}</h2>
      {children}
    </section>
  );
}

export default function AffiliateDisclosurePageEn() {
  const programs = getLiveAffiliatePrograms();
  const owned = getLiveOwnedProducts();

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
      <h1 className="mb-2 text-2xl font-semibold tracking-tight text-foreground">Affiliate disclosure</h1>
      <p className="mb-6 text-xs text-muted-foreground">
        Last updated: {UPDATED_AT} ·{" "}
        <Link href="/about/affiliate" className="underline-offset-4 hover:underline">
          中文
        </Link>
      </p>
      <div className="space-y-6 text-sm leading-relaxed text-muted-foreground">
        <p>
          Some links on SkillNav are affiliate links. If you sign up or buy through them, the vendor may pay
          SkillNav a commission at no extra cost to you. This income pays for data syncing and running the site.
        </p>

        <Section title="How we label them">
          <ul className="list-disc space-y-1 pl-5">
            <li>
              Every affiliate link is marked next to the link (as &quot;广告&quot; (ad) on Chinese pages, &quot;Affiliate&quot;
              on English pages), and each section with affiliate links links back to this page.
            </li>
            <li>Affiliate links open the vendor&apos;s own page. Prices, quotas and offers are set by the vendor and may change.</li>
            <li>Affiliate links carry rel=&quot;sponsored&quot; so search engines can identify them.</li>
            {owned.length > 0 && (
              <li>Products run by SkillNav&apos;s operator are labeled &quot;自营&quot; (own product), separately from affiliate links.</li>
            )}
          </ul>
        </Section>

        <Section title="Commissions do not affect listings or rankings">
          <p>
            Rankings use third-party public benchmarks only; prices are used only for value-for-money. Whether a
            platform has an affiliate program never affects whether or where it is listed.
          </p>
        </Section>

        <Section title="Platforms with affiliate links today">
          {programs.length > 0 ? (
            <ul className="list-disc space-y-1 pl-5">
              {programs.map((p) => (
                <li key={p.id} className="text-foreground">
                  {p.vendor}
                </li>
              ))}
            </ul>
          ) : (
            <p>None at the moment.</p>
          )}
          <p>This list is generated from the site&apos;s data and changes when links are added or removed.</p>
        </Section>

        {owned.length > 0 && (
          <Section title="Our own products">
            <p>These products are run by SkillNav&apos;s operator. They are labeled and never enter any ranking.</p>
            <ul className="list-disc space-y-1 pl-5">
              {owned.map((o) => (
                <li key={o.id} className="text-foreground">
                  {o.name}
                </li>
              ))}
            </ul>
          </Section>
        )}

        <Section title="Sponsorship">
          <p>
            SkillNav does not currently accept paid listings, paid placement or sponsored content. If that changes,
            sponsored items will be labeled &quot;Sponsored&quot;, name the sponsor, and stay out of every ranking.
          </p>
        </Section>

        <Section title="Contact">
          <p>
            Questions or corrections:{" "}
            <a href="mailto:hello@skillnav.dev" className="text-foreground underline-offset-4 hover:underline">
              hello@skillnav.dev
            </a>
          </p>
        </Section>
      </div>
    </div>
  );
}
