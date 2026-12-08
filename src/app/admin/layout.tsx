import type { Metadata } from "next";

// The dashboard is private: never indexed, never cached by search engines.
export const metadata: Metadata = {
  title: { default: "Dashboard", template: "%s | Citrix Admin" },
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
