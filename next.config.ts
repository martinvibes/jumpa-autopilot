import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Chain clients run server-side only; keep them out of the bundler.
  serverExternalPackages: [
    "@qorechain/sdk",
    "@qorechain/qoresign",
    "@cosmjs/stargate",
  ],
};

export default nextConfig;
