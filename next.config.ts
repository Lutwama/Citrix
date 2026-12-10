import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [{ protocol: "https", hostname: "cdn.sanity.io" }],
  },
  // The customer portal is private: tell search engines not to index any of it,
  // pages and PDFs alike (robots.txt also blocks /portal).
  async headers() {
    return [{ source: "/portal/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }] }];
  },
  experimental: {
    // Tree-shake barrel imports from these UI/icon packages.
    optimizePackageImports: ["@chakra-ui/react", "lucide-react", "react-icons"],
  },
};

export default nextConfig;
