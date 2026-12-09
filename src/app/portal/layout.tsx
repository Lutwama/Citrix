import type { Metadata } from "next";

// The customer portal is private: never indexed or cached by search engines.
export const metadata: Metadata = {
  title: { default: "Customer portal", template: "%s | Citrix Solutions" },
  robots: { index: false, follow: false, nocache: true },
};

export default function PortalLayout({ children }: { children: React.ReactNode }) {
  return children;
}
