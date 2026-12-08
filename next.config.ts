import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // next.config.js
  allowedDevOrigins: ['192.168.1.138'],

  /* config options here */
  experimental: {
    agentFeedback: true,
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
