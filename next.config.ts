/** Teachly Next.js config: standalone image for web + worker deploy. */
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  serverExternalPackages: [
    "pg",
    "pg-boss",
    "pino",
    "isomorphic-dompurify",
    "@prisma/client",
    "@prisma/adapter-pg",
  ],
};

export default nextConfig;
