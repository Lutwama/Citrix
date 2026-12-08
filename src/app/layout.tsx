import type { Metadata, Viewport } from "next";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import { Provider } from "@/components/ui/provider";
import { siteUrl } from "@/lib/seo";
import { clearSans, exo } from "@/theme/fonts";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Citrix Solutions Ltd | Creative, Tech & Business Solutions, Kampala",
    template: "%s | Citrix Solutions",
  },
  description:
    "Printing, design, branding, signage, websites, events, photography, video and IT support in Kampala, Uganda — integrated solutions for modern brand growth.",
  applicationName: "Citrix Solutions",
  openGraph: { type: "website", locale: "en_UG", siteName: "Citrix Solutions Ltd" },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#004E9B" },
    { media: "(prefers-color-scheme: dark)", color: "#06172A" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${exo.variable} ${clearSans.variable}`} suppressHydrationWarning>
      <body>
        <Provider>{children}</Provider>
        <Analytics />
        <SpeedInsights />
      </body>
    </html>
  );
}
