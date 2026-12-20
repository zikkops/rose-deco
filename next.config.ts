import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Only nudge coding agents about security upgrades
    agentUpgrade: "security",
    // Some hosts (e.g. Hostinger) block the loopback sockets Turbopack uses to talk to
    // its loader child processes; worker threads avoid that.
    turbopackPluginRuntimeStrategy: "workerThreads",
  },
  images: {
    // Demo photography (Unsplash) + product uploads (ImageKit)
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com", pathname: "/photo-*" },
      { protocol: "https", hostname: "ik.imagekit.io", pathname: "/**" },
    ],
  },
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
