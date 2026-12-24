import type { NextConfig } from "next";
import { buildHeaderRules } from "./src/lib/security-headers";

const nextConfig: NextConfig = {
  async headers() {
    return buildHeaderRules();
  },
};

export default nextConfig;
