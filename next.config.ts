import type { NextConfig } from "next";
import bundleAnalyzer from "@next/bundle-analyzer";
import { getCloudinarySettings } from "./src/lib/cloudinary-settings.mjs";
const cloud = getCloudinarySettings();
const config: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  output: process.env.DOCKER_BUILD === "1" ? "standalone" : undefined,
  poweredByHeader: false,
  experimental: { serverActions: { bodySizeLimit: "26mb" } },
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: cloud
      ? [
          {
            protocol: "https",
            hostname: "res.cloudinary.com",
            pathname: `/${cloud.cloud_name}/image/upload/**`,
            search: "",
          },
        ]
      : [],
  },
  async redirects() {
    return [
      { source: "/shop/:id", destination: "/products/:id", permanent: true },
      {
        source: "/old-help/:path*",
        destination: "/help/:path*",
        permanent: false,
      },
    ];
  },
  async rewrites() {
    return [{ source: "/s/:slug", destination: "/vendors/:slug" }];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};
export default bundleAnalyzer({ enabled: process.env.ANALYZE === "true" })(
  config,
);
