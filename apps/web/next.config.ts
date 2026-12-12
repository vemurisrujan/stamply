
import path from "node:path";
import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";

const appDirectory = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({
  path: path.resolve(appDirectory, "../../.env"),
});

const nextConfig: NextConfig = {
   output: "standalone",
   outputFileTracingRoot: path.join(appDirectory, "../.."),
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
