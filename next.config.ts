import type { NextConfig } from "next";
const config: NextConfig = {
  ...(process.env.STATIC_EXPORT === "1" ? { output: "export" as const, basePath: process.env.APP_BASE_PATH || "", trailingSlash: true } : {}),
  env: { NEXT_PUBLIC_BASE_PATH: process.env.APP_BASE_PATH || "", NEXT_PUBLIC_STATIC: process.env.STATIC_EXPORT || "" },
  poweredByHeader: false,
  devIndicators: false,
};
export default config;