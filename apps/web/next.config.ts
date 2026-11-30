import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@mnst/core"],
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.yuluowo.com",
      },
      {
        protocol: "https",
        hostname: "patchwiki.biligame.com",
      },
      {
        protocol: "https",
        hostname: "img.gamewith.jp",
      },
    ],
  },
};

export default nextConfig;
