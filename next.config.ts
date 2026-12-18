import type { NextConfig } from "next";
const nextConfig: NextConfig = {
  // Keep the Anthropic SDK on the server only.
  serverExternalPackages: ["@anthropic-ai/sdk"],
};
export default nextConfig;
