import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Blog posts are Markdown files read from disk at request time (so posts dated for later can go live without a
  // redeploy). Make sure they ship with the serverless functions that read them.
  outputFileTracingIncludes: {
    "/blog/**": ["./content/blog/**/*"],
    "/sitemap.xml": ["./content/blog/**/*"],
  },
  experimental: {
    serverActions: {
      // Quote requests can carry artwork up to 20 MB (validated again in src/app/quote/actions.ts).
      bodySizeLimit: "21mb",
    },
  },
};

export default nextConfig;
