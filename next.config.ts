import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    serverActions: {
      // Quote requests can carry artwork up to 20 MB (validated again in src/app/quote/actions.ts).
      bodySizeLimit: "21mb",
    },
  },
};

export default nextConfig;
