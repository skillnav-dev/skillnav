import type { Metadata } from "next";
import { SiteAnalytics } from "@/components/site-analytics";
import { inter, jetBrainsMono, notoSerifSC, fraunces } from "@/lib/fonts";
import { siteConfig } from "@/lib/constants";
import { Providers } from "@/components/providers";
import { SiteHeader } from "@/components/layout/site-header";
import { SiteFooter } from "@/components/layout/site-footer";
import { Toaster } from "@/components/ui/sonner";
import "./globals.css";

export const metadata: Metadata = {
  title: {
    default: siteConfig.nameZh,
    template: `%s | ${siteConfig.name}`,
  },
  description: siteConfig.description,
  metadataBase: new URL(siteConfig.url),
  openGraph: {
    type: "website",
    locale: "zh_CN",
    url: siteConfig.url,
    title: siteConfig.nameZh,
    description: siteConfig.description,
    siteName: siteConfig.name,
    images: [{ url: siteConfig.ogImage, width: 1200, height: 630 }],
  },
  twitter: {
    card: "summary_large_image",
    title: siteConfig.nameZh,
    description: siteConfig.description,
    images: [siteConfig.ogImage],
  },
  robots: {
    index: true,
    follow: true,
  },
  // Search engine ownership verification (Google via env; Baidu code is public)
  verification: {
    google: process.env.NEXT_PUBLIC_GSC_VERIFICATION,
    other: { "baidu-site-verification": "codeva-zh4JiXa2n3" },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <body
        className={`${inter.variable} ${jetBrainsMono.variable} ${notoSerifSC.variable} ${fraunces.variable} font-sans antialiased`}
      >
        <Providers>
          <div className="relative flex min-h-svh flex-col">
            <SiteHeader />
            <main className="flex-1">{children}</main>
            <SiteFooter />
          </div>
          <Toaster richColors position="top-center" />
        </Providers>
        <SiteAnalytics />
      </body>
    </html>
  );
}
